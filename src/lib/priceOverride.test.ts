import { describe, it, expect } from 'vitest'
import { withPriceOverride } from './priceOverride'
import type { Station } from './detour'

const station: Station = {
  id: 's1',
  name: 'Test Station',
  address: '1 Test Way',
  lat: 43.02,
  lng: -83.69,
  prices: {},
}

describe('withPriceOverride', () => {
  it('sets a user-entered price for the given fuel type', () => {
    const updated = withPriceOverride(station, 'regular', 3.79)
    expect(updated.prices.regular?.pricePerGallon).toBe(3.79)
    expect(updated.prices.regular?.source).toBe('user-entered')
  })

  it('does not mutate the original station', () => {
    withPriceOverride(station, 'regular', 3.79)
    expect(station.prices.regular).toBeUndefined()
  })

  it('preserves other existing fuel prices on the station', () => {
    const withDiesel: Station = {
      ...station,
      prices: { diesel: { type: 'diesel', pricePerGallon: 4.5, updatedAt: '2026-01-01T00:00:00Z' } },
    }
    const updated = withPriceOverride(withDiesel, 'regular', 3.79)
    expect(updated.prices.diesel?.pricePerGallon).toBe(4.5)
    expect(updated.prices.regular?.pricePerGallon).toBe(3.79)
  })
})
