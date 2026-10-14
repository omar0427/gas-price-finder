export type FuelType = 'regular' | 'midgrade' | 'premium' | 'diesel'

export interface FuelPrice {
  type: FuelType
  pricePerGallon: number
  updatedAt: string // ISO timestamp
  /** 'user-entered' for manually typed prices; 'gasbuddy' for crowd-sourced prices pulled
   * from the fuel-price provider; 'area-average' for a filled-in estimate (demo-mode only —
   * see fillMissingPricesWithAverage.ts) computed from other visible stations' real prices,
   * never a guess invented from nothing. Absent means demo/mock data. Never silently treated
   * as more authoritative than it is — the UI always surfaces which one this is. */
  source?: 'user-entered' | 'gasbuddy' | 'area-average'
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

export interface DetourWithKnownDistancesInput {
  mpg: number
  gallons: number
  fuelType: FuelType
  alternativeStation: Station
  cheaperStation: Station
  /** One-way miles, from whatever source the caller already resolved (e.g. Google Routes). */
  distanceToAlternativeMiles: number
  distanceToCheaperMiles: number
  /** One-way real driving minutes, if the caller has them (e.g. Google Routes duration).
   * When both are provided, extraDrivingMinutesEstimate uses the real difference instead of
   * a speed-based guess -- distance and time can disagree (a farther route can be faster on
   * a highway), and when we have real data for one we should use real data for both. */
  durationToAlternativeMinutes?: number
  durationToCheaperMinutes?: number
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
  distanceSource: 'estimated' | 'live'
  distanceAssumptionNote: string
}

export interface DetourFailure {
  ok: false
  reason: string
}

export type DetourResult = DetourSuccess | DetourFailure

const EARTH_RADIUS_MILES = 3958.8
// Rough average including stops/turns — only used for the estimated (haversine) path's
// driving-time guess. The live path gets real duration from Google Routes instead.
const ASSUMED_AVERAGE_MPH = 30

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** Straight-line ("as the crow flies") distance in miles. A stand-in for real driving
 * distance until real route data is available for both stations — always surfaced to the
 * user as an estimate. */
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

interface ValidatedPrices {
  altPrice: number
  cheapPrice: number
}

function validateCommonInputs(
  mpg: number,
  gallons: number,
  fuelType: FuelType,
  alternativeStation: Station,
  cheaperStation: Station,
): ValidatedPrices | DetourFailure {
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

  return { altPrice: altPrice.pricePerGallon, cheapPrice: cheapPrice.pricePerGallon }
}

function isFailure(x: ValidatedPrices | DetourFailure): x is DetourFailure {
  return 'ok' in x
}

function computeDetourResult(
  mpg: number,
  gallons: number,
  altPrice: number,
  cheapPrice: number,
  distanceToAltMiles: number,
  distanceToCheaperMiles: number,
  distanceSource: 'estimated' | 'live',
  durationToAltMinutes?: number,
  durationToCheaperMinutes?: number,
): DetourSuccess {
  const grossSavings = (altPrice - cheapPrice) * gallons

  // Only the incremental round-trip driving beyond what the alternative already costs counts
  // as the "detour" — never the miles the user would drive anyway.
  const extraOneWayMiles = Math.max(0, distanceToCheaperMiles - distanceToAltMiles)
  const extraRoundTripMiles = extraOneWayMiles * 2

  const priceUsedForEstimate = cheapPrice
  const detourCost = (extraRoundTripMiles / mpg) * priceUsedForEstimate
  const netSavings = grossSavings - detourCost

  // Use real driving time when we have it for both stations -- distance and time can
  // disagree (a farther route can be faster on a highway), so don't derive time from miles
  // when real minutes are already known. Only fall back to the flat-speed guess otherwise.
  const hasRealDurations = durationToAltMinutes != null && durationToCheaperMinutes != null
  const extraDrivingMinutesEstimate = hasRealDurations
    ? Math.max(0, durationToCheaperMinutes - durationToAltMinutes) * 2
    : (extraRoundTripMiles / ASSUMED_AVERAGE_MPH) * 60

  return {
    ok: true,
    grossSavings,
    detourCost,
    netSavings,
    extraRoundTripMiles,
    extraDrivingMinutesEstimate,
    worthIt: netSavings > 0,
    priceUsedForEstimate,
    distanceSource,
    distanceAssumptionNote:
      distanceSource === 'live' && hasRealDurations
        ? 'Distance and driving time are from Google Routes (real driving route), not a straight-line estimate.'
        : distanceSource === 'live'
          ? 'Distance is from Google Routes (real driving route). Driving time assumes a flat 30 mph average (real duration wasn’t available).'
          : 'Distance is a straight-line estimate, not a real driving route — actual road distance may be longer. Driving time assumes a flat 30 mph average.',
  }
}

/** Estimated path: computes haversine distance itself. Use when real route data isn't
 * available (e.g. no Routes API key configured yet). */
export function calculateDetour(input: DetourInput): DetourResult {
  const { mpg, gallons, fuelType, userLocation, alternativeStation, cheaperStation } = input

  const validated = validateCommonInputs(mpg, gallons, fuelType, alternativeStation, cheaperStation)
  if (isFailure(validated)) return validated

  const distanceToAlt = haversineDistanceMiles(userLocation, alternativeStation)
  const distanceToCheaper = haversineDistanceMiles(userLocation, cheaperStation)

  return computeDetourResult(mpg, gallons, validated.altPrice, validated.cheapPrice, distanceToAlt, distanceToCheaper, 'estimated')
}

/** Live path: caller already resolved real driving distances (e.g. via Google Routes'
 * Compute Route Matrix) and passes them in directly — this function does no geography. */
export function calculateDetourWithKnownDistances(input: DetourWithKnownDistancesInput): DetourResult {
  const {
    mpg,
    gallons,
    fuelType,
    alternativeStation,
    cheaperStation,
    distanceToAlternativeMiles,
    distanceToCheaperMiles,
    durationToAlternativeMinutes,
    durationToCheaperMinutes,
  } = input

  const validated = validateCommonInputs(mpg, gallons, fuelType, alternativeStation, cheaperStation)
  if (isFailure(validated)) return validated

  return computeDetourResult(
    mpg,
    gallons,
    validated.altPrice,
    validated.cheapPrice,
    distanceToAlternativeMiles,
    distanceToCheaperMiles,
    'live',
    durationToAlternativeMinutes,
    durationToCheaperMinutes,
  )
}
