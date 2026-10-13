import { haversineDistanceMiles, type LatLng } from './detour'
import type { SearchRegion } from '../regions'

export interface ResolvedOrigin {
  origin: LatLng
  /** True if the user's real location was used (and was inside the region); false if we
   * fell back to the region's center (no location, denied, or genuinely outside bounds). */
  usedUserLocation: boolean
}

/** Decides where to center the search: the user's real location if it's inside our
 * supported region, otherwise the region's own center. Never searches outside the
 * region just because geolocation permission was granted. */
export function resolveSearchOrigin(userLocation: LatLng | null, region: SearchRegion): ResolvedOrigin {
  if (!userLocation) return { origin: region.center, usedUserLocation: false }

  const maxMiles = region.radiusMeters / 1609.34
  const distanceFromCenter = haversineDistanceMiles(region.center, userLocation)

  return distanceFromCenter <= maxMiles
    ? { origin: userLocation, usedUserLocation: true }
    : { origin: region.center, usedUserLocation: false }
}
