import type { DetourSuccess, FuelType, Station } from './detour'
import { formatCurrency, formatMiles } from './format'

export type Slot = 'nearby' | 'cheaper'

export interface StationTripCost {
  station: Station
  pricePerGallon: number
  /** gallons × price per gallon — what you pay at the pump. */
  fuelCost: number
  /** Fuel burned on extra driving. Mirrors detour.ts: only the cheaper stop (B) is ever
   * charged for extra miles; the nearby stop (A) is the baseline. */
  drivingCost: number
  totalCost: number
  /** True when the price is an area-average estimate rather than this station's own price. */
  isEstimatedPrice: boolean
}

export interface ComparisonSummary {
  nearby: StationTripCost
  cheaper: StationTripCost
  /** Best overall once extra driving is included. */
  recommended: Slot | 'tie'
  /** Absolute money saved by following the recommendation (|netSavings|). */
  savings: number
  /** nearby price − cheaper price. Positive means B is cheaper at the pump. */
  pricePerGallonDifference: number
  /** Which stop has the lower pump price, ignoring driving. */
  lowerPumpPrice: Slot | 'tie'
  /** True when the lowest pump price is NOT the best overall choice. */
  pumpPriceWinnerLosesOverall: boolean
  headline: string
  explanation: string
}

const CENT = 0.005

/** Turns an existing detour result into the plain-language comparison the UI shows. Adds
 * no new math beyond what detour.ts already computed: totals are fuel cost + that same
 * detour cost, so totalNearby − totalCheaper always equals result.netSavings. */
export function summarizeComparison(
  result: DetourSuccess,
  nearbyStation: Station,
  cheaperStation: Station,
  fuelType: FuelType,
  gallons: number,
): ComparisonSummary | null {
  const nearbyPrice = nearbyStation.prices[fuelType]
  const cheaperPrice = cheaperStation.prices[fuelType]
  // A result computed for a previous fuel type can briefly outlive a fuel-type switch.
  if (!nearbyPrice || !cheaperPrice) return null

  const nearby: StationTripCost = {
    station: nearbyStation,
    pricePerGallon: nearbyPrice.pricePerGallon,
    fuelCost: nearbyPrice.pricePerGallon * gallons,
    drivingCost: 0,
    totalCost: nearbyPrice.pricePerGallon * gallons,
    isEstimatedPrice: nearbyPrice.source === 'area-average',
  }
  const cheaper: StationTripCost = {
    station: cheaperStation,
    pricePerGallon: cheaperPrice.pricePerGallon,
    fuelCost: cheaperPrice.pricePerGallon * gallons,
    drivingCost: result.detourCost,
    totalCost: cheaperPrice.pricePerGallon * gallons + result.detourCost,
    isEstimatedPrice: cheaperPrice.source === 'area-average',
  }

  const diff = nearby.pricePerGallon - cheaper.pricePerGallon
  const lowerPumpPrice: Slot | 'tie' = Math.abs(diff) < CENT / 10 ? 'tie' : diff > 0 ? 'cheaper' : 'nearby'
  const recommended: Slot | 'tie' =
    Math.abs(result.netSavings) < CENT ? 'tie' : result.netSavings > 0 ? 'cheaper' : 'nearby'
  const savings = Math.abs(result.netSavings)

  const a = nearbyStation.name
  const b = cheaperStation.name
  const perGal = `${formatCurrency(Math.abs(diff))}/gal`
  const extraTrip = formatMiles(result.extraRoundTripMiles)

  let headline: string
  let explanation: string

  if (recommended === 'tie') {
    headline = `Both stops cost the same: ${formatCurrency(nearby.totalCost)}.`
    explanation =
      result.detourCost > 0
        ? `${b} is ${perGal} cheaper at the pump, but the extra ${extraTrip} round trip costs about ${formatCurrency(result.detourCost)} in fuel, which cancels out the savings.`
        : `Both stops charge the same price and neither needs extra driving.`
  } else if (recommended === 'cheaper') {
    headline = `You save ${formatCurrency(savings)} by choosing ${b} instead of ${a}.`
    explanation =
      result.detourCost > 0
        ? `${b} is ${perGal} cheaper, which saves ${formatCurrency(result.grossSavings)} on ${gallons} gal. The extra ${extraTrip} round trip burns about ${formatCurrency(result.detourCost)} in fuel, so you still come out ${formatCurrency(savings)} ahead.`
        : `${b} is ${perGal} cheaper and is no farther away than ${a}, so you keep the full ${formatCurrency(result.grossSavings)} saved on ${gallons} gal.`
  } else {
    headline = `You save ${formatCurrency(savings)} by choosing ${a} instead of ${b}.`
    explanation =
      lowerPumpPrice === 'cheaper'
        ? `${b} has the lower pump price (${perGal} less), but the extra ${extraTrip} round trip costs about ${formatCurrency(result.detourCost)} in fuel. That's more than the ${formatCurrency(result.grossSavings)} you'd save at the pump.`
        : lowerPumpPrice === 'tie'
          ? `Both stops charge the same price, so the extra ${extraTrip} round trip to ${b} only adds cost.`
          : `${a} is already ${perGal} cheaper than ${b}, so there's no reason to drive to ${b}.`
  }

  return {
    nearby,
    cheaper,
    recommended,
    savings,
    pricePerGallonDifference: diff,
    lowerPumpPrice,
    pumpPriceWinnerLosesOverall: lowerPumpPrice !== 'tie' && recommended !== 'tie' && lowerPumpPrice !== recommended,
    headline,
    explanation,
  }
}
