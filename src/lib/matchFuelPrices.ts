import { haversineDistanceMiles, type FuelType, type Station } from './detour'
import type { FuelPriceStation } from './fuelPriceProvider'

export interface MatchResult {
  /** Google stations, enriched with GasBuddy prices only where exactly one safe match
   * existed. Stations with no match, or an ambiguous one, are returned with their prices
   * unchanged rather than guessed. */
  matchedStations: Station[]
  /** Google stations that had more than one plausible GasBuddy match within tolerance --
   * intentionally left unpriced rather than risking an incorrect assignment. */
  ambiguousCount: number
}

const DEFAULT_TOLERANCE_MILES = 0.1

/** Matches GasBuddy stations to Google Places stations by geographic proximity only (not
 * name/address text matching, which is unreliable across two different data providers).
 * Exactly one candidate within tolerance = merge. Zero = leave unpriced. More than one =
 * flag as ambiguous and leave unpriced -- never assign a price we can't be sure is correct. */
export function matchFuelPrices(
  googleStations: Station[],
  gasBuddyStations: FuelPriceStation[],
  toleranceMiles = DEFAULT_TOLERANCE_MILES,
): MatchResult {
  let ambiguousCount = 0

  const matchedStations = googleStations.map((station) => {
    const candidates = gasBuddyStations.filter(
      (gb) => haversineDistanceMiles(station, gb) <= toleranceMiles,
    )

    if (candidates.length !== 1) {
      if (candidates.length > 1) ambiguousCount += 1
      return station
    }

    const match = candidates[0]
    const mergedPrices: Station['prices'] = { ...station.prices }
    for (const [fuelType, reading] of Object.entries(match.prices)) {
      if (!reading) continue
      mergedPrices[fuelType as FuelType] = {
        type: fuelType as FuelType,
        pricePerGallon: reading.pricePerGallon,
        updatedAt: reading.postedAt,
        source: 'gasbuddy',
      }
    }

    return { ...station, prices: mergedPrices }
  })

  return { matchedStations, ambiguousCount }
}
