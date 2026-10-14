import type { FuelType, Station } from './detour'

/** DEMO-ONLY helper: fills stations missing a price for the given fuel type with the
 * average of whatever real prices ARE known among the currently visible stations, so the
 * demo always has a number to show. Never invents a price when there's nothing real to
 * average from. Always marked `source: 'area-average'` so it's never confused with a real,
 * per-station price (demo/user-entered/gasbuddy) in the UI. */
export function fillMissingPricesWithAverage(stations: Station[], fuelType: FuelType): Station[] {
  const knownPrices = stations
    .map((s) => s.prices[fuelType]?.pricePerGallon)
    .filter((p): p is number => typeof p === 'number')

  if (knownPrices.length === 0) return stations

  const average = knownPrices.reduce((sum, p) => sum + p, 0) / knownPrices.length

  return stations.map((station) => {
    if (station.prices[fuelType]) return station
    return {
      ...station,
      prices: {
        ...station.prices,
        [fuelType]: {
          type: fuelType,
          pricePerGallon: average,
          updatedAt: new Date().toISOString(),
          source: 'area-average' as const,
        },
      },
    }
  })
}
