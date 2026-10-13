import type { LatLng } from '../lib/detour'

export interface SearchRegion {
  name: string
  center: LatLng
  /** Capped to Google's actual max (50,000m / ~31mi) by placesClient regardless of this value. */
  radiusMeters: number
  /** Google's Nearby Search (New) hard caps this at 20 regardless of this value. Was
   * deliberately 5 during early cost-control testing -- raised to Google's actual max once
   * real usage showed too few candidates were both returned AND close enough to a GasBuddy
   * station to match (see .project-state/STATE.md v1.6). */
  maxResultCount: number
}

// Coordinates verified via OpenStreetMap/Nominatim, not estimated.
// Adding a new region later = adding one more object here with its own verified center.
export const UM_FLINT_31MI: SearchRegion = {
  name: 'University of Michigan–Flint (31 mi radius)',
  center: { lat: 43.0190005, lng: -83.6889868 },
  radiusMeters: 50_000, // Google's hard cap, ~31 miles
  maxResultCount: 20, // Google's hard cap per Nearby Search call
}

export const regions: SearchRegion[] = [UM_FLINT_31MI]
