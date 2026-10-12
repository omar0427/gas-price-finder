import type { LatLng } from '../lib/detour'

export interface SearchRegion {
  name: string
  center: LatLng
  /** Capped to Google's actual max (50,000m / ~31mi) by placesClient regardless of this value. */
  radiusMeters: number
  /** Kept low during initial testing to control Places API cost. */
  maxResultCount: number
}

// Coordinates verified via OpenStreetMap/Nominatim, not estimated.
// Adding a new region later = adding one more object here with its own verified center.
export const UM_FLINT_31MI: SearchRegion = {
  name: 'University of Michigan–Flint (31 mi radius)',
  center: { lat: 43.0190005, lng: -83.6889868 },
  radiusMeters: 50_000, // Google's hard cap, ~31 miles
  maxResultCount: 5,
}

export const regions: SearchRegion[] = [UM_FLINT_31MI]
