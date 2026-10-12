import { useState } from 'react'
import './App.css'
import { DemoBanner } from './components/DemoBanner'
import { StationList, type SortMode } from './components/StationList'
import { DetourCalculator } from './components/DetourCalculator'
import { StationMap } from './components/StationMap'
import { mockStations, DEMO_USER_LOCATION } from './data/mockStations'
import { searchNearbyGasStations } from './lib/placesClient'
import { withPriceOverride } from './lib/priceOverride'
import { UM_FLINT_31MI } from './regions'
import type { FuelType, Station } from './lib/detour'

const FUEL_TYPES: { value: FuelType; label: string }[] = [
  { value: 'regular', label: 'Regular' },
  { value: 'midgrade', label: 'Midgrade' },
  { value: 'premium', label: 'Premium' },
  { value: 'diesel', label: 'Diesel' },
]

type DataMode = 'demo' | 'live'

function App() {
  const [dataMode, setDataMode] = useState<DataMode>('demo')
  const [demoStations, setDemoStations] = useState<Station[]>(mockStations)
  const [liveStations, setLiveStations] = useState<Station[]>([])
  const [liveLoading, setLiveLoading] = useState(false)
  const [liveError, setLiveError] = useState<string | null>(null)

  const [fuelType, setFuelType] = useState<FuelType>('regular')
  const [sortMode, setSortMode] = useState<SortMode>('price')
  const [alternativeId, setAlternativeId] = useState<string | null>(null)
  const [cheaperId, setCheaperId] = useState<string | null>(null)

  const activeStations = dataMode === 'live' ? liveStations : demoStations
  const activeLocation = dataMode === 'live' ? UM_FLINT_31MI.center : DEMO_USER_LOCATION

  const alternativeStation = activeStations.find((s) => s.id === alternativeId) ?? null
  const cheaperStation = activeStations.find((s) => s.id === cheaperId) ?? null

  async function handleUseLiveData() {
    setLiveLoading(true)
    setLiveError(null)
    const result = await searchNearbyGasStations({
      location: UM_FLINT_31MI.center,
      radiusMeters: UM_FLINT_31MI.radiusMeters,
      maxResultCount: UM_FLINT_31MI.maxResultCount,
    })
    setLiveLoading(false)
    if (!result.ok) {
      setLiveError(result.reason)
      return
    }
    setLiveStations(result.stations)
    setAlternativeId(null)
    setCheaperId(null)
    setDataMode('live')
  }

  function handleEnterPrice(stationId: string, price: number) {
    const updater = (prev: Station[]) => prev.map((s) => (s.id === stationId ? withPriceOverride(s, fuelType, price) : s))
    if (dataMode === 'live') setLiveStations(updater)
    else setDemoStations(updater)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Gas Price Finder &amp; Detour Calculator</h1>
        <p className="subtitle">Find nearby stations, compare prices, and see if driving to a cheaper one actually saves you money.</p>
      </header>

      {dataMode === 'demo' ? <DemoBanner /> : (
        <div className="demo-banner" role="status">
          <strong>Live mode:</strong> real station locations from Google Places, within {UM_FLINT_31MI.name}.
          Prices are not requested from Google (cost control) — enter a price you've observed to use the
          calculator, or switch back to demo data.
        </div>
      )}

      <section className="controls">
        <button type="button" className="btn" onClick={handleUseLiveData} disabled={liveLoading}>
          {liveLoading ? 'Searching…' : `Search live near ${UM_FLINT_31MI.name}`}
        </button>
        {dataMode === 'live' && (
          <button type="button" className="btn" onClick={() => setDataMode('demo')}>
            Back to demo data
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
          Live search failed: {liveError}
        </p>
      )}

      <main className="main-grid">
        <section className="station-section">
          <h2>{dataMode === 'live' ? 'Live stations' : 'Nearby stations'}</h2>
          <StationMap
            apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''}
            center={activeLocation}
            stations={activeStations}
            selectedId={cheaperId ?? alternativeId}
            onSelectStation={(id) => (cheaperId ? setCheaperId(id) : setAlternativeId(id))}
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
