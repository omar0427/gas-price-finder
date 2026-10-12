import { haversineDistanceMiles, type LatLng } from './detour'
import type { SearchRegion } from '../regions'

/** Decides where to center the search: the user's real location if it's inside our
 * supported region, otherwise the region's own center. Never searches outside the
 * region just because geolocation permission was granted. */
export function resolveSearchOrigin(userLocation: LatLng | null, region: SearchRegion): LatLng {
  if (!userLocation) return region.center

  const maxMiles = region.radiusMeters / 1609.34
  const distanceFromCenter = haversineDistanceMiles(region.center, userLocation)

  return distanceFromCenter <= maxMiles ? userLocation : region.center
}
