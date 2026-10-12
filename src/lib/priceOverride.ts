import type { FuelType, Station } from './detour'

/** Returns a new Station with a user-typed price for the given fuel type, clearly
 * marked `source: 'user-entered'` so the UI never confuses it with live or demo data. */
export function withPriceOverride(station: Station, fuelType: FuelType, pricePerGallon: number): Station {
  return {
    ...station,
    prices: {
      ...station.prices,
      [fuelType]: {
        type: fuelType,
        pricePerGallon,
        updatedAt: new Date().toISOString(),
        source: 'user-entered',
      },
    },
  }
}
