import { useEffect, useRef, useState } from 'react'
import { loadGoogleMaps } from '../lib/googleMapsLoader'
import type { FuelType, LatLng, Station } from '../lib/detour'
import { formatCurrency } from '../lib/format'

interface StationMapProps {
  apiKey: string
  center: LatLng
  /** "You" when center is the user's real location, otherwise e.g. "Search center". */
  centerLabel?: string
  stations: Station[]
  fuelType?: FuelType
  selectedId: string | null
  alternativeId?: string | null
  cheaperId?: string | null
  cheapestId?: string | null
  closestId?: string | null
  loading?: boolean
  onSelectStation: (id: string) => void
}

// Night-navigation basemap: deep navy land, slate-blue streets, warm highways, clear water.
// Works with the classic Map (no mapId), which is what this app uses.
const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#0f1b2d' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8fa6c4' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0b1422' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#2a3f5f' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#c4d3e8' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#10291f' }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1d3250' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#132238' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#24406a' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#7a5524' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#3d2a10' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#f3c98a' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0a2a4a' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4f7fae' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#12203a' }] },
]

const COLORS = {
  default: '#8fa6c4',
  cheapest: '#3fbf86',
  closest: '#6aa2e8',
  a: '#f2f4f7',
  b: '#f0a03c',
  you: '#4da3ff',
}

/** An HTML element pinned to a lat/lng, for markers that need real styling and animation
 * (the pulsing "you" dot and the labelled A/B pins). Defined lazily because the
 * google.maps namespace only exists after the script loads. */
interface HtmlMarker {
  setMap(map: google.maps.Map | null): void
}

function createHtmlMarker(map: google.maps.Map, position: LatLng, element: HTMLElement, zIndex: number): HtmlMarker {
  class Overlay extends google.maps.OverlayView {
    onAdd() {
      element.style.position = 'absolute'
      element.style.zIndex = String(zIndex)
      this.getPanes()?.overlayMouseTarget.appendChild(element)
    }
    draw() {
      const point = this.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(position.lat, position.lng))
      if (!point) return
      element.style.left = `${point.x}px`
      element.style.top = `${point.y}px`
    }
    onRemove() {
      element.remove()
    }
  }
  const overlay = new Overlay()
  overlay.setMap(map)
  return overlay
}

function pinElement(letter: 'A' | 'B', station: Station, fuelType: FuelType | undefined, onClick: () => void): HTMLElement {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = `map-pin map-pin-${letter.toLowerCase()}`
  el.setAttribute('aria-label', `Option ${letter}: ${station.name}`)
  const price = fuelType ? station.prices[fuelType] : undefined
  const head = document.createElement('span')
  head.className = 'map-pin-head'
  const glyph = document.createElement('span')
  glyph.textContent = letter
  head.appendChild(glyph)
  const label = document.createElement('span')
  label.className = 'map-pin-label'
  const name = document.createElement('strong')
  name.textContent = station.name
  label.appendChild(name)
  if (price) {
    const p = document.createElement('span')
    p.textContent = `${formatCurrency(price.pricePerGallon)}/gal`
    label.appendChild(p)
  }
  el.append(head, label)
  el.addEventListener('click', onClick)
  return el
}

function youElement(label: string): HTMLElement {
  const el = document.createElement('div')
  el.className = 'map-you'
  el.innerHTML = '<span class="map-you-pulse"></span><span class="map-you-dot"></span>'
  const tag = document.createElement('span')
  tag.className = 'map-you-tag'
  tag.textContent = label
  el.appendChild(tag)
  return el
}

function dashedLine(map: google.maps.Map, from: LatLng, to: LatLng, color: string): google.maps.Polyline {
  return new google.maps.Polyline({
    map,
    path: [from, to],
    strokeOpacity: 0,
    icons: [
      {
        icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.9, strokeColor: color, strokeWeight: 2.5, scale: 3 },
        offset: '0',
        repeat: '14px',
      },
    ],
    clickable: false,
    zIndex: 5,
  })
}

/** Not unit-tested beyond the URL builder in googleMapsLoader.test.ts — rendering a real
 * Google Map requires a browser, which jsdom can't provide. Verified manually via the dev
 * server instead (see .project-state/STATE.md). */
export function StationMap(props: StationMapProps) {
  const {
    apiKey,
    center,
    centerLabel = 'You',
    stations,
    fuelType,
    alternativeId,
    cheaperId,
    cheapestId,
    closestId,
    loading,
    onSelectStation,
  } = props
  const mapDivRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const markersRef = useRef<google.maps.Marker[]>([])
  const overlaysRef = useRef<{ setMap(m: google.maps.Map | null): void }[]>([])
  const youRef = useRef<HtmlMarker | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Markers must redraw once the map exists, even if stations arrived before it loaded.
  const [mapReady, setMapReady] = useState(false)

  useEffect(() => {
    if (!apiKey) {
      setError('Missing Google Maps API key — set VITE_GOOGLE_MAPS_API_KEY in .env.local.')
      return
    }
    let cancelled = false
    loadGoogleMaps(apiKey)
      .then(() => {
        if (cancelled || !mapDivRef.current) return
        mapRef.current = new google.maps.Map(mapDivRef.current, {
          center: { lat: center.lat, lng: center.lng },
          zoom: 12,
          styles: MAP_STYLES,
          backgroundColor: '#0f1b2d',
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          clickableIcons: false,
        })
        setMapReady(true)
      })
      .catch((err: Error) => setError(err.message))
    return () => {
      cancelled = true
    }
    // Deliberately only re-run if the key changes, not on every center move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey])

  // "You" marker: pulsing dot at the search origin.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.setCenter({ lat: center.lat, lng: center.lng })
    youRef.current?.setMap(null)
    youRef.current = createHtmlMarker(map, center, youElement(centerLabel), 40)
  }, [center.lat, center.lng, centerLabel, mapReady]) // eslint-disable-line react-hooks/exhaustive-deps

  // Station markers, A/B pins and route lines.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach((m) => m.setMap(null))
    markersRef.current = []
    overlaysRef.current.forEach((o) => o.setMap(null))
    overlaysRef.current = []

    stations.forEach((station) => {
      if (station.id === alternativeId || station.id === cheaperId) return // drawn as pins below
      const isCheapest = station.id === cheapestId
      const isClosest = station.id === closestId
      const featured = isCheapest || isClosest
      const price = fuelType ? station.prices[fuelType] : undefined
      // Estimate-only stations are drawn smaller and dimmer, matching the list order.
      const isEstimate = !featured && price?.source === 'area-average'
      const marker = new google.maps.Marker({
        position: { lat: station.lat, lng: station.lng },
        map,
        title: station.name,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: featured ? 10 : isEstimate ? 4.5 : 6.5,
          fillColor: isCheapest ? COLORS.cheapest : isClosest ? COLORS.closest : COLORS.default,
          fillOpacity: isEstimate ? 0.45 : 1,
          strokeColor: '#0b1422',
          strokeWeight: 2,
        },
        zIndex: featured ? 20 : 10,
      })
      marker.addListener('click', () => onSelectStation(station.id))
      markersRef.current.push(marker)
    })

    const pins: [('A' | 'B'), string | null | undefined, string][] = [
      ['A', alternativeId, COLORS.a],
      ['B', cheaperId, COLORS.b],
    ]
    for (const [letter, id, color] of pins) {
      const station = stations.find((s) => s.id === id)
      if (!station) continue
      overlaysRef.current.push(dashedLine(map, center, station, color))
      overlaysRef.current.push(
        createHtmlMarker(map, station, pinElement(letter, station, fuelType, () => onSelectStation(station.id)), letter === 'B' ? 31 : 30),
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stations, fuelType, alternativeId, cheaperId, cheapestId, closestId, onSelectStation, mapReady, center.lat, center.lng])

  // When A or B changes, frame you + the chosen stations so all of them are visible.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const chosen = stations.filter((s) => s.id === alternativeId || s.id === cheaperId)
    if (chosen.length === 0) return
    const bounds = new google.maps.LatLngBounds()
    bounds.extend(center)
    chosen.forEach((s) => bounds.extend({ lat: s.lat, lng: s.lng }))
    map.fitBounds(bounds, { top: 90, bottom: 80, left: 70, right: 70 })
    if ((map.getZoom() ?? 0) > 15) map.setZoom(15)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alternativeId, cheaperId, mapReady])

  function centerOnMe() {
    const map = mapRef.current
    if (!map) return
    map.panTo(center)
    map.setZoom(13)
  }

  return (
    <div className="map-frame">
      {error ? (
        <div className="map-error">Map unavailable: {error}</div>
      ) : (
        <div ref={mapDivRef} className="station-map" role="application" aria-label="Map of nearby gas stations" />
      )}
      {loading && (
        <div className="map-loading" role="status">
          <span className="spinner" aria-hidden="true" /> Finding stations near you…
        </div>
      )}
      {!error && (
        <button type="button" className="map-recenter" onClick={centerOnMe}>
          <span className="map-recenter-dot" aria-hidden="true" /> Center on {centerLabel === 'You' ? 'me' : 'search center'}
        </button>
      )}
      <ul className="map-legend" aria-label="Map legend">
        <li>
          <i className="legend-you" /> {centerLabel}
        </li>
        <li>
          <i className="legend-pin" style={{ background: COLORS.a }}>A</i> Option A
        </li>
        <li>
          <i className="legend-pin" style={{ background: COLORS.b }}>B</i> Option B
        </li>
        <li>
          <i style={{ background: COLORS.cheapest }} /> Cheapest
        </li>
        <li>
          <i style={{ background: COLORS.closest }} /> Closest
        </li>
        <li>
          <i style={{ background: COLORS.default }} /> Other
        </li>
      </ul>
    </div>
  )
}
