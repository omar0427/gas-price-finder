import { useState } from 'react'
import './App.css'
import { DemoBanner } from './components/DemoBanner'
import { StationList, type SortMode } from './components/StationList'
import { DetourCalculator } from './components/DetourCalculator'
import { mockStations, DEMO_USER_LOCATION } from './data/mockStations'
import type { FuelType } from './lib/detour'

const FUEL_TYPES: { value: FuelType; label: string }[] = [
  { value: 'regular', label: 'Regular' },
  { value: 'midgrade', label: 'Midgrade' },
  { value: 'premium', label: 'Premium' },
  { value: 'diesel', label: 'Diesel' },
]

function App() {
  const [zip, setZip] = useState('')
  const [fuelType, setFuelType] = useState<FuelType>('regular')
  const [sortMode, setSortMode] = useState<SortMode>('price')
  const [alternativeId, setAlternativeId] = useState<string | null>(null)
  const [cheaperId, setCheaperId] = useState<string | null>(null)

  const alternativeStation = mockStations.find((s) => s.id === alternativeId) ?? null
  const cheaperStation = mockStations.find((s) => s.id === cheaperId) ?? null

  return (
    <div className="app">
      <header className="app-header">
        <h1>Gas Price Finder &amp; Detour Calculator</h1>
        <p className="subtitle">Find nearby stations, compare prices, and see if driving to a cheaper one actually saves you money.</p>
      </header>

      <DemoBanner />

      <section className="controls">
        <label>
          ZIP code
          <input
            type="text"
            value={zip}
            onChange={(e) => setZip(e.target.value)}
            placeholder="e.g. 94103 (demo data only)"
            inputMode="numeric"
          />
        </label>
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

      <main className="main-grid">
        <section className="station-section">
          <h2>Nearby stations</h2>
          <StationList
            stations={mockStations}
            userLocation={DEMO_USER_LOCATION}
            fuelType={fuelType}
            sortMode={sortMode}
            alternativeId={alternativeId}
            cheaperId={cheaperId}
            onSetAlternative={setAlternativeId}
            onSetCheaper={setCheaperId}
          />
        </section>

        <section className="calculator-section">
          <DetourCalculator
            userLocation={DEMO_USER_LOCATION}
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
