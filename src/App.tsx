import { describeGeolocationError, geolocationPrecheck } from './lib/geolocationStatus'
import { useEffect, useRef, useState } from 'react'
import './App.css'
import { DemoBanner } from './components/DemoBanner'
import { StationList, type SortMode } from './components/StationList'
import { DetourCalculator } from './components/DetourCalculator'
import { StationMap } from './components/StationMap'
import { mockStations, DEMO_USER_LOCATION } from './data/mockStations'
import { searchNearbyGasStations } from './lib/placesClient'
import { withPriceOverride } from './lib/priceOverride'
import { resolveSearchOrigin } from './lib/resolveSearchOrigin'
import { gasBuddyFuelPriceProvider } from './lib/gasBuddyFuelPriceProvider'
import { matchFuelPrices } from './lib/matchFuelPrices'
import { fillMissingPricesWithAverage } from './lib/fillMissingPricesWithAverage'
import { findFeaturedStations } from './lib/featuredStations'
import { FeaturedStations } from './components/FeaturedStations'
import { FuelTypeSelector } from './components/FuelTypeSelector'
import { fuelColor } from './lib/fuelOptions'
import { Backdrop } from './components/Backdrop'
import { UM_FLINT_31MI } from './regions'
import type { FuelType, LatLng, Station } from './lib/detour'

const FUEL_TYPES: { value: FuelType; label: string }[] = [
  { value: 'regular', label: 'Regular' },
  { value: 'midgrade', label: 'Midgrade' },
  { value: 'premium', label: 'Premium' },
  { value: 'diesel', label: 'Diesel' },
]

type DataMode = 'demo' | 'live'
type LocationSource = 'user' | 'region' | null

function App() {
  const [dataMode, setDataMode] = useState<DataMode>('demo')
  const [demoStations, setDemoStations] = useState<Station[]>(mockStations)
  const [liveStations, setLiveStations] = useState<Station[]>([])
  const [liveLoading, setLiveLoading] = useState(false)
  const [liveError, setLiveError] = useState<string | null>(null)
  const [fuelPriceError, setFuelPriceError] = useState<string | null>(null)
  const [ambiguousMatchCount, setAmbiguousMatchCount] = useState(0)
  // Always starts at our region's center — never San Francisco, never undefined.
  const [mapCenter, setMapCenter] = useState<LatLng>(UM_FLINT_31MI.center)
  // Tracks WHY mapCenter is what it is, so the UI can say which one happened.
  const [locationSource, setLocationSource] = useState<LocationSource>(null)
  // Specific reason the user's real location wasn't used (null when it was, or not yet known).
  const [geoMessage, setGeoMessage] = useState<string | null>(null)

  const [fuelType, setFuelType] = useState<FuelType>('regular')
  const [sortMode, setSortMode] = useState<SortMode>('price')
  const [alternativeId, setAlternativeId] = useState<string | null>(null)
  const [cheaperId, setCheaperId] = useState<string | null>(null)

  // Each search gets an id; only the newest one may update state, so a slower, older
  // search can never overwrite a newer one's results.
  const latestSearchId = useRef(0)
  // React StrictMode runs mount effects twice in dev; this keeps the initial search to one.
  const didInitialSearch = useRef(false)

  const rawActiveStations = dataMode === 'live' ? liveStations : demoStations
  // DEMO-ONLY: fills stations with no real price with the average of the ones that do have
  // one, clearly labeled 'area-average' in the UI -- never presented as a real per-station
  // price. Applied at display time only; the underlying fetched/matched data is untouched.
  const activeStations = fillMissingPricesWithAverage(rawActiveStations, fuelType)
  const activeLocation = dataMode === 'live' ? mapCenter : DEMO_USER_LOCATION

  const alternativeStation = activeStations.find((s) => s.id === alternativeId) ?? null
  const cheaperStation = activeStations.find((s) => s.id === cheaperId) ?? null

  async function fetchLiveStations(origin: LatLng, source: LocationSource) {
    const searchId = ++latestSearchId.current
    const isStale = () => searchId !== latestSearchId.current
    setLiveLoading(true)
    setLiveError(null)
    setFuelPriceError(null)
    setAmbiguousMatchCount(0)
    setMapCenter(origin)
    setLocationSource(source)

    const result = await searchNearbyGasStations({
      location: origin,
      radiusMeters: UM_FLINT_31MI.radiusMeters,
      maxResultCount: UM_FLINT_31MI.maxResultCount,
    })
    if (isStale()) return
    if (!result.ok) {
      setLiveLoading(false)
      setLiveError(result.reason)
      return
    }

    // Real prices are a separate, independent fetch -- if this fails, the stations above
    // still show (just unpriced), they're never blocked on prices succeeding.
    const priceResult = await gasBuddyFuelPriceProvider.getFuelPrices(origin)
    if (isStale()) return
    setLiveLoading(false)

    if (!priceResult.ok) {
      setFuelPriceError(priceResult.reason)
      setLiveStations(result.stations)
    } else {
      const { matchedStations, ambiguousCount } = matchFuelPrices(result.stations, priceResult.stations)
      setAmbiguousMatchCount(ambiguousCount)
      setLiveStations(matchedStations)
    }

    setAlternativeId(null)
    setCheaperId(null)
    setDataMode('live')
  }

  // Tries the user's real location fresh every time it's called, but only uses it if it's
  // inside our supported area; otherwise (denied, unsupported, or outside the area) searches
  // our region's center instead. Shared by the initial load and the refresh button, so
  // refreshing always re-checks location rather than reusing a stale one.
  function locateAndSearch() {
    setGeoMessage(null)
    const precheck = geolocationPrecheck({
      hasGeolocation: typeof navigator !== 'undefined' && !!navigator.geolocation,
      isSecureContext: typeof window === 'undefined' || window.isSecureContext !== false,
    })
    if (precheck) {
      console.warn('[location]', precheck)
      setGeoMessage(precheck)
      fetchLiveStations(UM_FLINT_31MI.center, 'region')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLocation = { lat: position.coords.latitude, lng: position.coords.longitude }
        const { origin, usedUserLocation } = resolveSearchOrigin(userLocation, UM_FLINT_31MI)
        console.info('[location] got position', userLocation, 'accuracy(m)=', position.coords.accuracy, 'usedForSearch=', usedUserLocation)
        if (!usedUserLocation) {
          setGeoMessage(`Your location was found, but it is outside the ${UM_FLINT_31MI.name} service area, so the search uses the area's center.`)
        }
        fetchLiveStations(origin, usedUserLocation ? 'user' : 'region')
      },
      (err) => {
        console.warn('[location] getCurrentPosition failed', { code: err.code, message: err.message })
        setGeoMessage(describeGeolocationError(err))
        fetchLiveStations(UM_FLINT_31MI.center, 'region')
      },
      // Phones often need more than 5s for a first fix; a recent cached fix is fine for gas prices.
      { timeout: 15000, maximumAge: 120000, enableHighAccuracy: false },
    )
  }

  // On load: always fetches real Genesee-area stations by default — never a San Francisco
  // placeholder, and never a search outside our boundary.
  useEffect(() => {
    if (didInitialSearch.current) return
    didInitialSearch.current = true
    locateAndSearch()
    // Intentionally run once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleEnterPrice(stationId: string, price: number) {
    const updater = (prev: Station[]) => prev.map((s) => (s.id === stationId ? withPriceOverride(s, fuelType, price) : s))
    if (dataMode === 'live') setLiveStations(updater)
    else setDemoStations(updater)
  }

  function handleSelectStation(id: string) {
    // Mirrors the station list's two-step logic: first click sets the alternative,
    // second sets the cheaper option; after both are set, further clicks only update
    // the cheaper option (use the list's "Set as alternative" button to change that one).
    if (!alternativeId) setAlternativeId(id)
    else setCheaperId(id)
  }

  const featured = findFeaturedStations(activeStations, fuelType, activeLocation)
  const cheapestId = featured.cheapest?.station.id ?? null
  const closestId = featured.closest?.station.id ?? null
  const fuelLabel = FUEL_TYPES.find((f) => f.value === fuelType)?.label ?? fuelType
  const areaLabel = dataMode === 'live' && locationSource === 'user' ? 'Near your location' : UM_FLINT_31MI.name

  return (
    <div className="app" style={{ '--fuel': fuelColor(fuelType) } as React.CSSProperties}>
      <Backdrop accent={fuelColor(fuelType)} />

      <header className="topbar">
        <div className="brand">
          <img className="brand-logo" src="/logo.svg" alt="" width="56" height="56" />
          <div>
            <h1>Gas Price Finder</h1>
            <p className="brand-sub">Compare pump prices and see if a detour actually saves you money.</p>
          </div>
        </div>
        <div className="topbar-status">
          <span className={`status-pill ${dataMode === 'live' ? 'is-live' : 'is-demo'}`}>
            <span className="status-dot" aria-hidden="true" />
            {liveLoading ? 'Loading live data…' : dataMode === 'live' ? 'Live data' : 'Demo data'}
          </span>
          <button type="button" className="btn btn-primary" onClick={locateAndSearch} disabled={liveLoading}>
            {liveLoading ? 'Searching…' : 'Update my location & refresh'}
          </button>
        </div>
      </header>

      <section className="toolbar" aria-label="Search options">
        <div className="toolbar-group">
          <span className="toolbar-label" id="fuel-type-label">
            Fuel type
          </span>
          <FuelTypeSelector value={fuelType} onChange={setFuelType} />
        </div>
        <div className="toolbar-group">
          <span className="toolbar-label" id="sort-label">
            Sort stations by
          </span>
          <div className="segmented" role="radiogroup" aria-labelledby="sort-label">
            <button
              type="button"
              role="radio"
              aria-checked={sortMode === 'price'}
              className={sortMode === 'price' ? 'is-active' : undefined}
              onClick={() => setSortMode('price')}
            >
              Lowest price
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={sortMode === 'distance'}
              className={sortMode === 'distance' ? 'is-active' : undefined}
              onClick={() => setSortMode('distance')}
            >
              Closest
            </button>
          </div>
        </div>
        <div className="toolbar-group toolbar-area">
          <span className="toolbar-label">Search area</span>
          <span className="toolbar-value">{areaLabel}</span>
        </div>
      </section>

      {dataMode === 'demo' && <DemoBanner loading={liveLoading} />}
      {geoMessage && (
        <p className="alert alert-demo" role="status">
          <strong>Location:</strong> {geoMessage}
        </p>
      )}
      {liveError && (
        <p className="alert alert-error" role="alert">
          Live search failed, showing demo data instead: {liveError}
        </p>
      )}
      {fuelPriceError && (
        <p className="alert alert-error" role="alert">
          Live prices unavailable this time (showing station locations only): {fuelPriceError}
        </p>
      )}
      {dataMode === 'live' && (
        <details className="data-notes">
          <summary>About this data</summary>
          <p>
            Station locations are real, from Google Places.{' '}
            {locationSource === 'user' ? (
              <>
                Using <strong>your current location</strong> as the search center.
              </>
            ) : (
              <>
                Using {UM_FLINT_31MI.name} as the search center
                .
              </>
            )}{' '}
            Prices are real, crowd-sourced figures from GasBuddy users. They are not Google data and not guaranteed
            current for every station. Each price shows how long ago it was posted; stations with no recent report show
            "price unavailable" so you can enter one you've observed instead.
            {ambiguousMatchCount > 0 && (
              <>
                {' '}
                {ambiguousMatchCount} station{ambiguousMatchCount === 1 ? '' : 's'} had more than one possible price match
                nearby and {ambiguousMatchCount === 1 ? 'was' : 'were'} left unpriced rather than risk assigning the wrong
                one.
              </>
            )}
          </p>
        </details>
      )}

      <main className="layout">
        <div className="layout-main">
          <section className="map-section" aria-labelledby="map-title">
            <div className="section-head">
              <h2 id="map-title">Station map</h2>
              <span className="section-note">
                {activeStations.length} stations · click a marker to add it to the comparison
              </span>
            </div>
            <StationMap
              apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''}
              center={activeLocation}
              centerLabel={dataMode === 'live' && locationSource === 'user' ? 'You' : 'Search center'}
              stations={activeStations}
              fuelType={fuelType}
              selectedId={cheaperId ?? alternativeId}
              alternativeId={alternativeId}
              cheaperId={cheaperId}
              cheapestId={cheapestId}
              closestId={closestId}
              loading={liveLoading}
              onSelectStation={handleSelectStation}
            />
          </section>

          <FeaturedStations
            featured={featured}
            fuelType={fuelType}
            onUseAsAlternative={setAlternativeId}
            onUseAsCheaper={setCheaperId}
          />

          <section className="list-section" aria-labelledby="list-title">
            <div className="section-head">
              <h2 id="list-title">All stations</h2>
              <span className="section-note">
                {fuelLabel} · sorted by {sortMode === 'price' ? 'lowest price' : 'distance'}
              </span>
            </div>
            <StationList
              stations={activeStations}
              userLocation={activeLocation}
              fuelType={fuelType}
              sortMode={sortMode}
              alternativeId={alternativeId}
              cheaperId={cheaperId}
              cheapestId={cheapestId}
              closestId={closestId}
              onSetAlternative={setAlternativeId}
              onSetCheaper={setCheaperId}
              onEnterPrice={handleEnterPrice}
            />
          </section>
        </div>

        <aside className="layout-side">
          <DetourCalculator
            userLocation={activeLocation}
            fuelType={fuelType}
            alternativeStation={alternativeStation}
            cheaperStation={cheaperStation}
            onClearAlternative={() => setAlternativeId(null)}
            onClearCheaper={() => setCheaperId(null)}
          />
        </aside>
      </main>

      <footer className="footer">
        Prices are crowd-sourced and may be out of date. Distances in the station list are straight-line; the
        comparison uses real driving routes when available.
      </footer>
    </div>
  )
}

export default App
