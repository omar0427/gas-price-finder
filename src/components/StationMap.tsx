import { useEffect, useRef, useState } from 'react'
import { loadGoogleMaps } from '../lib/googleMapsLoader'
import type { LatLng, Station } from '../lib/detour'

interface StationMapProps {
  apiKey: string
  center: LatLng
  stations: Station[]
  selectedId: string | null
  onSelectStation: (id: string) => void
}

/** Not unit-tested beyond the URL builder in googleMapsLoader.test.ts — rendering a real
 * Google Map requires a browser, which jsdom can't provide. Verified manually via the dev
 * server instead (see .project-state/STATE.md). */
export function StationMap({ apiKey, center, stations, selectedId, onSelectStation }: StationMapProps) {
  const mapDivRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map())
  const [error, setError] = useState<string | null>(null)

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
          zoom: 11,
        })
      })
      .catch((err: Error) => setError(err.message))
    return () => {
      cancelled = true
    }
    // Deliberately only re-run if the key changes, not on every center move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.setCenter({ lat: center.lat, lng: center.lng })
  }, [center.lat, center.lng])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach((marker) => marker.setMap(null))
    markersRef.current.clear()

    stations.forEach((station) => {
      const marker = new google.maps.Marker({
        position: { lat: station.lat, lng: station.lng },
        map,
        title: station.name,
        icon:
          station.id === selectedId
            ? { url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png' }
            : undefined,
      })
      marker.addListener('click', () => onSelectStation(station.id))
      markersRef.current.set(station.id, marker)
    })
  }, [stations, selectedId, onSelectStation])

  if (error) {
    return <div className="map-error">Map unavailable: {error}</div>
  }

  return <div ref={mapDivRef} className="station-map" role="application" aria-label="Map of nearby gas stations" />
}
