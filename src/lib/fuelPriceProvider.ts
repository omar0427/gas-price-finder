import type { FuelType, LatLng } from './detour'

export interface FuelPriceReading {
  pricePerGallon: number
  postedAt: string // ISO timestamp
  ageHours: number
}

export interface FuelPriceStation {
  id: string
  name: string
  lat: number
  lng: number
  prices: Partial<Record<FuelType, FuelPriceReading>>
}

export type FuelPriceResult = { ok: true; stations: FuelPriceStation[] } | { ok: false; reason: string }

/** Any fuel-price provider (GasBuddy via Apify today, something else later) implements
 * this one shape. Swapping providers means writing a new file matching this interface and
 * passing it to matchFuelPrices — nothing else in the app needs to change. */
export interface FuelPriceProvider {
  getFuelPrices(location: LatLng): Promise<FuelPriceResult>
}
