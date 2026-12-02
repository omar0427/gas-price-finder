import { useEffect, useState } from 'react'
import { haversineDistanceMiles, type DetourResult, type FuelType, type Station } from '../lib/detour'
import { resolveDetour } from '../lib/resolveDetour'
import { summarizeComparison, type ComparisonSummary, type StationTripCost } from '../lib/comparisonSummary'
import { formatCurrency, formatMiles, formatMinutes } from '../lib/format'

interface DetourCalculatorProps {
  userLocation: { lat: number; lng: number }
  fuelType: FuelType
  alternativeStation: Station | null
  cheaperStation: Station | null
  onClearAlternative?: () => void
  onClearCheaper?: () => void
}

function StationSlot({
  letter,
  role,
  station,
  fuelType,
  userLocation,
  onClear,
}: {
  letter: 'A' | 'B'
  role: string
  station: Station | null
  fuelType: FuelType
  userLocation: { lat: number; lng: number }
  onClear?: () => void
}) {
  const price = station?.prices[fuelType]
  return (
    <div className={`option option-${letter.toLowerCase()} ${station ? 'is-filled' : ''}`}>
      <div className="option-top">
        <span className="option-letter" aria-hidden="true">
          {letter}
        </span>
        <span className="option-role">
          <span className="option-title">Option {letter}</span>
          <span className="option-sub">{role}</span>
        </span>
        {station && onClear && (
          <button type="button" className="icon-btn" onClick={onClear} aria-label={`Clear option ${letter}`}>
            ×
          </button>
        )}
      </div>
      {station ? (
        <div className="option-body" key={station.id}>
          <span className="option-name">{station.name}</span>
          <span className="option-price" key={fuelType}>
            {price ? formatCurrency(price.pricePerGallon) : '—'}
            <small>{price ? (price.source === 'area-average' ? '/gal est.' : '/gal') : 'no price'}</small>
          </span>
          <span className="option-dist">{formatMiles(haversineDistanceMiles(userLocation, station))} away</span>
        </div>
      ) : (
        <div className="option-empty">Choose from the list, map or featured cards</div>
      )}
    </div>
  )
}

function CostColumn({
  letter,
  cost,
  isWinner,
  gallons,
}: {
  letter: 'A' | 'B'
  cost: StationTripCost
  isWinner: boolean
  gallons: number
}) {
  return (
    <div className={`cost-col ${isWinner ? 'is-winner' : ''}`}>
      {isWinner && <span className="tag tag-win cost-col-tag">Recommended</span>}
      <div className="cost-col-head">
        <span className={`mini-letter mini-${letter.toLowerCase()}`}>{letter}</span>
        <span className="cost-col-name" title={cost.station.name}>
          {cost.station.name}
        </span>
      </div>
      <dl className="cost-lines">
        <div>
          <dt>Fuel ({gallons} gal × {formatCurrency(cost.pricePerGallon)})</dt>
          <dd>{formatCurrency(cost.fuelCost)}</dd>
        </div>
        <div>
          <dt>Extra driving</dt>
          <dd>{cost.drivingCost > 0 ? `+${formatCurrency(cost.drivingCost)}` : formatCurrency(0)}</dd>
        </div>
        <div className="cost-total">
          <dt>Total trip cost</dt>
          <dd>{formatCurrency(cost.totalCost)}</dd>
        </div>
      </dl>
      {cost.isEstimatedPrice && <p className="cost-warn">Price is an area-average estimate, not this station's real price.</p>}
    </div>
  )
}

function Results({ summary, result, gallons }: { summary: ComparisonSummary; result: Extract<DetourResult, { ok: true }>; gallons: number }) {
  const { recommended } = summary
  const winner = recommended === 'cheaper' ? summary.cheaper : recommended === 'nearby' ? summary.nearby : null
  const diff = summary.pricePerGallonDifference
  const pumpLeader = summary.lowerPumpPrice === 'cheaper' ? summary.cheaper : summary.lowerPumpPrice === 'nearby' ? summary.nearby : null
  const detourFavorable = result.worthIt

  return (
    <div className="results" aria-live="polite">
      <div className={`verdict-card ${recommended === 'tie' ? 'is-tie' : ''}`}>
        <span className="eyebrow">{winner ? 'Recommended station' : 'Result'}</span>
        <div className="verdict-name">
          {winner ? (
            <>
              <span className={`mini-letter mini-${recommended === 'cheaper' ? 'b' : 'a'}`}>{recommended === 'cheaper' ? 'B' : 'A'}</span>
              {winner.station.name}
            </>
          ) : (
            'It’s a tie'
          )}
        </div>
        <div className="verdict-savings">
          <span className="verdict-amount">{formatCurrency(summary.savings)}</span>
          <span className="verdict-amount-label">{winner ? 'saved overall' : 'difference'}</span>
        </div>
        <p className="verdict-headline">{summary.headline}</p>
        <p className="verdict-why">
          <strong>Why: </strong>
          {summary.explanation}
        </p>
      </div>

      <div className="stat-strip">
        <div className="stat">
          <span className="stat-label">Price difference</span>
          <span className="stat-value">{formatCurrency(Math.abs(diff))}<small>/gal</small></span>
          <span className="stat-sub">
            {pumpLeader ? `${pumpLeader === summary.cheaper ? 'B' : 'A'} is cheaper at the pump` : 'Same pump price'}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Lowest pump price</span>
          <span className="stat-value">{pumpLeader ? (pumpLeader === summary.cheaper ? 'B' : 'A') : 'Tie'}</span>
          <span className="stat-sub">{pumpLeader ? pumpLeader.station.name : 'Both stations'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Best overall</span>
          <span className="stat-value">{winner ? (winner === summary.cheaper ? 'B' : 'A') : 'Tie'}</span>
          <span className="stat-sub">after driving cost</span>
        </div>
      </div>
      {summary.pumpPriceWinnerLosesOverall && (
        <p className="callout callout-warn">
          The cheapest price per gallon isn't the best deal here. The extra driving to B costs more than its lower price saves.
        </p>
      )}

      <div className="cost-compare">
        <CostColumn letter="A" cost={summary.nearby} isWinner={recommended === 'nearby'} gallons={gallons} />
        <CostColumn letter="B" cost={summary.cheaper} isWinner={recommended === 'cheaper'} gallons={gallons} />
      </div>

      <section className="detour-table" aria-labelledby="detour-table-title">
        <header className="detour-table-head">
          <h3 id="detour-table-title">Detour breakdown</h3>
          <span className={`tag ${detourFavorable ? 'tag-good' : 'tag-bad'}`}>
            {detourFavorable ? 'Detour pays off' : 'Detour not worth it'}
          </span>
        </header>
        <div className="detour-metrics">
          <div className="metric">
            <span className="metric-label">Extra distance</span>
            <span className="metric-value">{formatMiles(result.extraRoundTripMiles)}</span>
            <span className="metric-sub">round trip</span>
          </div>
          <div className="metric">
            <span className="metric-label">Extra time</span>
            <span className="metric-value">~{formatMinutes(result.extraDrivingMinutesEstimate)}</span>
            <span className="metric-sub">round trip</span>
          </div>
          <div className="metric">
            <span className="metric-label">Detour fuel cost</span>
            <span className="metric-value tone-bad">{result.detourCost > 0 ? `−${formatCurrency(result.detourCost)}` : formatCurrency(0)}</span>
            <span className="metric-sub">at B's price</span>
          </div>
        </div>
        <dl className="detour-rows">
          <div className="detour-row">
            <dt>Pump savings at B</dt>
            <dd className={result.grossSavings >= 0 ? 'tone-good' : 'tone-bad'}>
              {result.grossSavings >= 0 ? '+' : '−'}
              {formatCurrency(Math.abs(result.grossSavings))}
            </dd>
          </div>
          <div className="detour-row">
            <dt>Minus detour fuel cost</dt>
            <dd className={result.detourCost > 0 ? 'tone-bad' : undefined}>−{formatCurrency(result.detourCost)}</dd>
          </div>
          <div className="detour-row detour-row-total">
            <dt>Net savings from the detour</dt>
            <dd className={result.netSavings > 0 ? 'tone-good' : result.netSavings < 0 ? 'tone-bad' : undefined}>
              {result.netSavings >= 0 ? '+' : '−'}
              {formatCurrency(Math.abs(result.netSavings))}
            </dd>
          </div>
          <div className="detour-row">
            <dt>Price used for detour fuel</dt>
            <dd>{formatCurrency(result.priceUsedForEstimate)} / gal</dd>
          </div>
          <div className="detour-row">
            <dt>Distance source</dt>
            <dd>
              <span className={`source-chip ${result.distanceSource === 'live' ? 'is-live' : ''}`}>
                {result.distanceSource === 'live' ? 'Google Routes (real)' : 'Straight-line estimate'}
              </span>
            </dd>
          </div>
        </dl>
        <p className="detour-assumption">{result.distanceAssumptionNote}</p>
      </section>
    </div>
  )
}

export function DetourCalculator({
  userLocation,
  fuelType,
  alternativeStation,
  cheaperStation,
  onClearAlternative,
  onClearCheaper,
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

  const bothSelected = alternativeStation && cheaperStation

  return (
    <div className="panel compare-panel">
      <header className="panel-head">
        <span className="eyebrow">Compare two stations</span>
        <h2>Is the detour worth it?</h2>
      </header>

      <div className="options">
        <StationSlot letter="A" role="Nearby stop" station={alternativeStation} fuelType={fuelType} userLocation={userLocation} onClear={onClearAlternative} />
        <span className="options-vs" aria-hidden="true">
          VS
        </span>
        <StationSlot letter="B" role="Cheaper stop" station={cheaperStation} fuelType={fuelType} userLocation={userLocation} onClear={onClearCheaper} />
      </div>

      <div className="field-row">
        <label className="field">
          <span className="field-label">Vehicle fuel economy</span>
          <span className="field-input">
            <input type="number" value={mpgInput} onChange={(e) => setMpgInput(e.target.value)} min="0" step="1" aria-label="Vehicle MPG" />
            <span className="field-unit">MPG</span>
          </span>
          <span className="field-hint">Most cars: 25–35</span>
        </label>
        <label className="field">
          <span className="field-label">Gallons to purchase</span>
          <span className="field-input">
            <input
              type="number"
              value={gallonsInput}
              onChange={(e) => setGallonsInput(e.target.value)}
              min="0"
              step="1"
              aria-label="Gallons to purchase"
            />
            <span className="field-unit">gal</span>
          </span>
          <span className="field-hint">A full tank is often 12–16</span>
        </label>
      </div>

      {!bothSelected ? (
        <div className="empty-state">
          <p>
            Pick a convenient alternative station <strong>(A)</strong> and a cheaper station <strong>(B)</strong> from the list
            or the featured cards. We'll compare the total cost of each trip, including the fuel you burn driving there.
          </p>
        </div>
      ) : loading && !result ? (
        <p className="detour-loading">
          <span className="spinner" aria-hidden="true" /> Checking real driving distance…
        </p>
      ) : !result ? null : !result.ok ? (
        <p className="alert alert-error" role="alert">
          {result.reason}
        </p>
      ) : (
        (() => {
          const summary = summarizeComparison(result, alternativeStation, cheaperStation, fuelType, gallons)
          return summary ? <Results summary={summary} result={result} gallons={gallons} /> : null
        })()
      )}
    </div>
  )
}
