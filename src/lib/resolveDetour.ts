import { calculateDetour, calculateDetourWithKnownDistances, type DetourResult, type FuelType, type LatLng, type Station } from './detour'
import { getDrivingDistances } from './routeMatrixClient'

export interface ResolveDetourInput {
  mpg: number
  gallons: number
  fuelType: FuelType
  userLocation: LatLng
  alternativeStation: Station
  cheaperStation: Station
  /** Injectable for testing; defaults to the real Route Matrix client. */
  fetchDistances?: typeof getDrivingDistances
}

/** Tries real driving distances first (Google Routes, via our server proxy). Falls back to
 * the straight-line estimate if that fails for any reason (no key yet, network error, one of
 * the two distances missing) — the app should never break just because live routing isn't
 * configured, it should just say so in the result's distanceAssumptionNote. */
export async function resolveDetour(input: ResolveDetourInput): Promise<DetourResult> {
  const { mpg, gallons, fuelType, userLocation, alternativeStation, cheaperStation, fetchDistances = getDrivingDistances } = input

  const liveResult = await fetchDistances({
    origin: userLocation,
    destinations: [
      { lat: alternativeStation.lat, lng: alternativeStation.lng },
      { lat: cheaperStation.lat, lng: cheaperStation.lng },
    ],
  })

  if (liveResult.ok) {
    const altDistance = liveResult.distances.find((d) => d.destinationIndex === 0)
    const cheapDistance = liveResult.distances.find((d) => d.destinationIndex === 1)
    if (altDistance && cheapDistance) {
      return calculateDetourWithKnownDistances({
        mpg,
        gallons,
        fuelType,
        alternativeStation,
        cheaperStation,
        distanceToAlternativeMiles: altDistance.miles,
        distanceToCheaperMiles: cheapDistance.miles,
        durationToAlternativeMinutes: altDistance.minutes,
        durationToCheaperMinutes: cheapDistance.minutes,
      })
    }
  }

  return calculateDetour({ mpg, gallons, fuelType, userLocation, alternativeStation, cheaperStation })
}
