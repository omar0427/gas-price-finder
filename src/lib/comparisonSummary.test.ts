import { describe, it, expect } from 'vitest'
import { calculateDetourWithKnownDistances, type DetourSuccess, type Station } from './detour'
import { summarizeComparison } from './comparisonSummary'

function station(id: string, price: number): Station {
  return {
    id,
    name: id,
    address: '',
    lat: 43,
    lng: -83,
    prices: { regular: { type: 'regular', pricePerGallon: price, updatedAt: '2026-10-01T00:00:00Z' } },
  }
}

function run(altPrice: number, cheapPrice: number, altMiles: number, cheapMiles: number, gallons = 10, mpg = 25) {
  const alt = station('Nearby', altPrice)
  const cheap = station('Cheaper', cheapPrice)
  const result = calculateDetourWithKnownDistances({
    mpg,
    gallons,
    fuelType: 'regular',
    alternativeStation: alt,
    cheaperStation: cheap,
    distanceToAlternativeMiles: altMiles,
    distanceToCheaperMiles: cheapMiles,
  }) as DetourSuccess
  return { result, summary: summarizeComparison(result, alt, cheap, 'regular', gallons)! }
}

describe('summarizeComparison', () => {
  it('recommends the cheaper stop when savings beat the detour, with hand-checked totals', () => {
    // 10 gal: $35.00 vs $30.00 fuel. Extra 2 mi round trip at 25 mpg × $3.00 = $0.24.
    const { result, summary } = run(3.5, 3.0, 1, 2)
    expect(summary.recommended).toBe('cheaper')
    expect(summary.nearby.totalCost).toBeCloseTo(35)
    expect(summary.cheaper.fuelCost).toBeCloseTo(30)
    expect(summary.cheaper.drivingCost).toBeCloseTo(0.24)
    expect(summary.cheaper.totalCost).toBeCloseTo(30.24)
    expect(summary.savings).toBeCloseTo(4.76)
    expect(summary.nearby.totalCost - summary.cheaper.totalCost).toBeCloseTo(result.netSavings)
    expect(summary.pricePerGallonDifference).toBeCloseTo(0.5)
    expect(summary.headline).toBe('You save $4.76 by choosing Cheaper instead of Nearby.')
    expect(summary.pumpPriceWinnerLosesOverall).toBe(false)
  })

  it('recommends the nearby stop when the detour costs more than the pump savings', () => {
    // Saves $0.20 at the pump but an extra 20 mi round trip at 25 mpg × $3.48 = $2.784.
    const { summary } = run(3.5, 3.48, 1, 11)
    expect(summary.recommended).toBe('nearby')
    expect(summary.lowerPumpPrice).toBe('cheaper')
    expect(summary.pumpPriceWinnerLosesOverall).toBe(true)
    expect(summary.savings).toBeCloseTo(2.584)
    expect(summary.headline).toBe('You save $2.58 by choosing Nearby instead of Cheaper.')
    expect(summary.explanation).toMatch(/lower pump price/)
  })

  it('handles a "cheaper" pick that is actually more expensive', () => {
    const { summary } = run(3.0, 3.2, 1, 1)
    expect(summary.recommended).toBe('nearby')
    expect(summary.lowerPumpPrice).toBe('nearby')
    expect(summary.savings).toBeCloseTo(2)
  })

  it('reports a tie when net savings round to zero', () => {
    const { summary } = run(3.0, 3.0, 1, 1)
    expect(summary.recommended).toBe('tie')
    expect(summary.savings).toBe(0)
  })
  it('returns null when a price is missing for the fuel type (stale result)', () => {
    const { result } = run(3.5, 3.0, 1, 2)
    expect(summarizeComparison(result, station('A', 3.5), station('B', 3.0), 'diesel', 10)).toBeNull()
  })
})
