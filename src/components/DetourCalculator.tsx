import { useEffect, useState } from 'react'
import type { DetourResult, FuelType, Station } from '../lib/detour'
import { resolveDetour } from '../lib/resolveDetour'
import { formatCurrency, formatMiles, formatMinutes } from '../lib/format'

interface DetourCalculatorProps {
  userLocation: { lat: number; lng: number }
  fuelType: FuelType
  alternativeStation: Station | null
  cheaperStation: Station | null
}

export function DetourCalculator({
  userLocation,
  fuelType,
  alternativeStation,
  cheaperStation,
}: DetourCalculatorProps) {
  const [mpgInput, setMpgInput] = useState('30')
  const [gallonsInput, setGallonsInput] = useState('10')
  const [result, setResult] = useState<DetourResult | null>(null)
  const [loading, setLoading] = useState(false)

  const mpg = Number(mpgInput)
  const gallons = Number(gallonsInput)

  useEffect(() => {
    if (!alternativeStation || !cheaperStation) {
      setResult(null)
      return
    }
    let cancelled = false
    setLoading(true)
    // Tries real Google Routes driving distance first, falls back to the labeled
    // straight-line estimate if that isn't available yet (e.g. no Routes API key).
    resolveDetour({ mpg, gallons, fuelType, userLocation, alternativeStation, cheaperStation }).then((r) => {
      if (!cancelled) {
        setResult(r)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [mpg, gallons, fuelType, userLocation, alternativeStation, cheaperStation])

  if (!alternativeStation || !cheaperStation) {
    return (
      <div className="detour-card detour-empty">
        Pick a convenient alternative station and a cheaper station from the list above to run
        the calculator.
      </div>
    )
  }

  return (
    <div className="detour-card">
      <h2>Is the detour worth it?</h2>
      <div className="detour-stations">
        <div>
          <span className="label">Convenient alternative</span>
          <div>{alternativeStation.name}</div>
        </div>
        <div>
          <span className="label">Cheaper station</span>
          <div>{cheaperStation.name}</div>
        </div>
      </div>

      <div className="detour-inputs">
        <label>
          Vehicle MPG
          <input
            type="number"
            value={mpgInput}
            onChange={(e) => setMpgInput(e.target.value)}
            min="0"
            step="1"
          />
        </label>
        <label>
          Gallons to purchase
          <input
            type="number"
            value={gallonsInput}
            onChange={(e) => setGallonsInput(e.target.value)}
            min="0"
            step="1"
          />
        </label>
      </div>

      {loading && !result ? (
        <p className="detour-loading">Checking real driving distance…</p>
      ) : !result ? null : !result.ok ? (
        <p className="detour-error" role="alert">
          {result.reason}
        </p>
      ) : (
        <div className="detour-result">
          <p className={result.worthIt ? 'verdict verdict-good' : 'verdict verdict-bad'}>
            {result.worthIt
              ? `Worth it — you'd net ${formatCurrency(result.netSavings)}.`
              : `Not worth it — the detour costs more than you'd save.`}
          </p>
          <dl className="detour-breakdown">
            <dt>Gross fuel savings</dt>
            <dd>{formatCurrency(result.grossSavings)}</dd>
            <dt>Estimated detour fuel cost</dt>
            <dd>{formatCurrency(result.detourCost)}</dd>
            <dt>Net savings</dt>
            <dd>{formatCurrency(result.netSavings)}</dd>
            <dt>Extra round-trip driving</dt>
            <dd>
              {formatMiles(result.extraRoundTripMiles)} (~{formatMinutes(result.extraDrivingMinutesEstimate)})
            </dd>
            <dt>Price used for estimate</dt>
            <dd>{formatCurrency(result.priceUsedForEstimate)} / gal</dd>
            <dt>Distance source</dt>
            <dd>{result.distanceSource === 'live' ? 'Google Routes (real)' : 'Straight-line estimate'}</dd>
          </dl>
          <p className="detour-assumption">{result.distanceAssumptionNote}</p>
        </div>
      )}
    </div>
  )
}
