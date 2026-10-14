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
  const [geoDenied, setGeoDenied] = useState(false)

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
    setGeoDenied(false)
    if (!navigator.geolocation) {
      fetchLiveStations(UM_FLINT_31MI.center, 'region')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLocation = { lat: position.coords.latitude, lng: position.coords.longitude }
        const { origin, usedUserLocation } = resolveSearchOrigin(userLocation, UM_FLINT_31MI)
        fetchLiveStations(origin, usedUserLocation ? 'user' : 'region')
      },
      () => {
        setGeoDenied(true)
        fetchLiveStations(UM_FLINT_31MI.center, 'region')
      },
      { timeout: 5000 },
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

  return (
    <div className="app">
      <header className="app-header">
        <h1>Gas Price Finder &amp; Detour Calculator</h1>
        <p className="subtitle">Find nearby stations, compare prices, and see if driving to a cheaper one actually saves you money.</p>
      </header>

      {dataMode === 'demo' && liveLoading && (
        <div className="info-banner" role="status">
          <strong>Loading real stations near you…</strong> showing demo data below until that finishes
          (Google Places + GasBuddy price lookups take a few seconds for real data, this isn't an error).
        </div>
      )}
      {dataMode === 'demo' ? <DemoBanner /> : (
        <div className="info-banner" role="status">
          <strong>Live data:</strong> real station locations from Google Places.{' '}
          {locationSource === 'user' ? (
            <>Using <strong>your current location</strong> as the search center.</>
          ) : (
            <>Using {UM_FLINT_31MI.name} as the search center{geoDenied ? ' (location access was denied or unavailable)' : ''}.</>
          )}{' '}
          Prices are real, crowd-sourced figures from GasBuddy users — not Google data, and not guaranteed
          current for every station. Each price shows how long ago it was posted; stations with no recent
          report show "price unavailable" so you can enter one you've observed instead.
          {ambiguousMatchCount > 0 && (
            <> {ambiguousMatchCount} station{ambiguousMatchCount === 1 ? '' : 's'} had more than one possible
            price match nearby and {ambiguousMatchCount === 1 ? 'was' : 'were'} left unpriced rather than risk
            assigning the wrong one.</>
          )}
        </div>
      )}
      {fuelPriceError && (
        <p className="detour-error" role="alert">
          Live prices unavailable this time (showing station locations only): {fuelPriceError}
        </p>
      )}

      <section className="controls">
        <button type="button" className="btn" onClick={locateAndSearch} disabled={liveLoading}>
          {liveLoading ? 'Searching…' : 'Update my location & refresh'}
        </button>
        {dataMode === 'live' && (
          <button type="button" className="btn" onClick={() => setDataMode('demo')}>
            Switch to demo data
          </button>
        )}
        <label>
          Fuel type
          <select value={fuelType} onChange={(e) => setFuelType(e.target.value as FuelType)}>
            {FUEL_TYPES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}>
            <option value="price">Lowest price</option>
            <option value="distance">Closest</option>
          </select>
        </label>
      </section>

      {liveError && (
        <p className="detour-error" role="alert">
          Live search failed, showing demo data instead: {liveError}
        </p>
      )}

      <main className="main-grid">
        <section className="station-section">
          <h2>
            {dataMode === 'live' ? 'Live stations' : 'Demo stations'} —{' '}
            {dataMode === 'live' && locationSource === 'user' ? 'near you' : UM_FLINT_31MI.name}
          </h2>
          <StationMap
            apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''}
            center={activeLocation}
            stations={activeStations}
            selectedId={cheaperId ?? alternativeId}
            onSelectStation={handleSelectStation}
          />
          <StationList
            stations={activeStations}
            userLocation={activeLocation}
            fuelType={fuelType}
            sortMode={sortMode}
            alternativeId={alternativeId}
            cheaperId={cheaperId}
            onSetAlternative={setAlternativeId}
            onSetCheaper={setCheaperId}
            onEnterPrice={handleEnterPrice}
          />
        </section>

        <section className="calculator-section">
          <DetourCalculator
            userLocation={activeLocation}
            fuelType={fuelType}
            alternativeStation={alternativeStation}
            cheaperStation={cheaperStation}
          />
        </section>
      </main>
    </div>
  )
}

export default App
