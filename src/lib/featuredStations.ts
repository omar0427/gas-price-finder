import { haversineDistanceMiles, type FuelPrice, type FuelType, type LatLng, type Station } from './detour'

export interface FeaturedStation {
  station: Station
  distanceMiles: number
  price: FuelPrice | undefined
}

export interface FeaturedStations {
  cheapest: FeaturedStation | null
  closest: FeaturedStation | null
}

/** Picks the cheapest and closest stations from whatever is currently shown. "Cheapest" only
 * considers a station's own price (demo, GasBuddy or user-entered) — never an area-average
 * estimate, which by definition isn't that station's real price. Ties break by distance.
 * Distance is straight-line, matching the station list. */
export function findFeaturedStations(stations: Station[], fuelType: FuelType, userLocation: LatLng): FeaturedStations {
  const rows: FeaturedStation[] = stations.map((station) => ({
    station,
    distanceMiles: haversineDistanceMiles(userLocation, station),
    price: station.prices[fuelType],
  }))

  let cheapest: FeaturedStation | null = null
  let closest: FeaturedStation | null = null

  for (const row of rows) {
    if (!closest || row.distanceMiles < closest.distanceMiles) closest = row

    if (!row.price || row.price.source === 'area-average') continue
    if (
      !cheapest ||
      row.price.pricePerGallon < cheapest.price!.pricePerGallon ||
      (row.price.pricePerGallon === cheapest.price!.pricePerGallon && row.distanceMiles < cheapest.distanceMiles)
    ) {
      cheapest = row
    }
  }

  return { cheapest, closest }
}
