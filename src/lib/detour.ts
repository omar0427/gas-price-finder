export type FuelType = 'regular' | 'midgrade' | 'premium' | 'diesel'

export interface FuelPrice {
  type: FuelType
  pricePerGallon: number
  updatedAt: string // ISO timestamp
  /** Set when a user typed this price in manually (e.g. for a live station with no API price data). */
  source?: 'user-entered'
}

export interface LatLng {
  lat: number
  lng: number
}

export interface Station {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  prices: Partial<Record<FuelType, FuelPrice>>
}

export interface DetourInput {
  mpg: number
  gallons: number
  fuelType: FuelType
  userLocation: LatLng
  alternativeStation: Station
  cheaperStation: Station
}

export interface DetourSuccess {
  ok: true
  grossSavings: number
  detourCost: number
  netSavings: number
  extraRoundTripMiles: number
  extraDrivingMinutesEstimate: number
  worthIt: boolean
  priceUsedForEstimate: number
  distanceAssumptionNote: string
}

export interface DetourFailure {
  ok: false
  reason: string
}

export type DetourResult = DetourSuccess | DetourFailure

const EARTH_RADIUS_MILES = 3958.8
// Rough average including stops/turns — not a real routing estimate, see distanceAssumptionNote.
const ASSUMED_AVERAGE_MPH = 30

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** Straight-line ("as the crow flies") distance in miles. A stand-in for real driving
 * distance until the Routes API is wired in — always surfaced to the user as an estimate. */
export function haversineDistanceMiles(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat)
  const dLng = toRadians(b.lng - a.lng)
  const lat1 = toRadians(a.lat)
  const lat2 = toRadians(b.lat)

  const sinDLat = Math.sin(dLat / 2)
  const sinDLng = Math.sin(dLng / 2)
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))

  return EARTH_RADIUS_MILES * c
}

function getPrice(station: Station, fuelType: FuelType): FuelPrice | undefined {
  return station.prices[fuelType]
}

export function calculateDetour(input: DetourInput): DetourResult {
  const { mpg, gallons, fuelType, userLocation, alternativeStation, cheaperStation } = input

  if (!Number.isFinite(mpg) || mpg <= 0) {
    return { ok: false, reason: 'Invalid MPG: must be a positive number.' }
  }
  if (!Number.isFinite(gallons) || gallons <= 0) {
    return { ok: false, reason: 'Invalid gallons: must be a positive number.' }
  }

  const altPrice = getPrice(alternativeStation, fuelType)
  if (!altPrice) {
    return {
      ok: false,
      reason: `Price unavailable for ${fuelType} at ${alternativeStation.name}. Try a different station or fuel type.`,
    }
  }

  const cheapPrice = getPrice(cheaperStation, fuelType)
  if (!cheapPrice) {
    return {
      ok: false,
      reason: `Price unavailable for ${fuelType} at ${cheaperStation.name}. Try a different station or fuel type.`,
    }
  }

  const grossSavings = (altPrice.pricePerGallon - cheapPrice.pricePerGallon) * gallons

  const distanceToAlt = haversineDistanceMiles(userLocation, alternativeStation)
  const distanceToCheaper = haversineDistanceMiles(userLocation, cheaperStation)

  // Only the incremental round-trip driving beyond what the alternative already costs counts
  // as the "detour" — never the miles the user would drive anyway.
  const extraOneWayMiles = Math.max(0, distanceToCheaper - distanceToAlt)
  const extraRoundTripMiles = extraOneWayMiles * 2

  const priceUsedForEstimate = cheapPrice.pricePerGallon
  const detourCost = (extraRoundTripMiles / mpg) * priceUsedForEstimate
  const netSavings = grossSavings - detourCost
  const extraDrivingMinutesEstimate = (extraRoundTripMiles / ASSUMED_AVERAGE_MPH) * 60

  return {
    ok: true,
    grossSavings,
    detourCost,
    netSavings,
    extraRoundTripMiles,
    extraDrivingMinutesEstimate,
    worthIt: netSavings > 0,
    priceUsedForEstimate,
    distanceAssumptionNote:
      'Distance is a straight-line estimate, not a real driving route — actual road distance may be longer. Driving time assumes a flat 30 mph average.',
  }
}
