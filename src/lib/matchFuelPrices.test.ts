import { describe, it, expect } from 'vitest'
import { matchFuelPrices } from './matchFuelPrices'
import type { Station } from './detour'
import type { FuelPriceStation } from './fuelPriceProvider'

function googleStation(id: string, lat: number, lng: number): Station {
  return { id, name: `Google Station ${id}`, address: '1 Test St', lat, lng, prices: {} }
}

function gasBuddyStation(id: string, lat: number, lng: number, regularPrice: number): FuelPriceStation {
  return {
    id,
    name: `GasBuddy Station ${id}`,
    lat,
    lng,
    prices: { regular: { pricePerGallon: regularPrice, postedAt: '2026-10-12T21:18:43.045Z', ageHours: 3.38 } },
  }
}

describe('matchFuelPrices', () => {
  it('merges a GasBuddy price into the Google station when exactly one match is within tolerance', () => {
    const google = [googleStation('g1', 43.019, -83.689)]
    const gasBuddy = [gasBuddyStation('gb1', 43.0191, -83.6891, 4.65)] // ~0.01mi away, well within tolerance

    const result = matchFuelPrices(google, gasBuddy)

    expect(result.matchedStations).toHaveLength(1)
    expect(result.matchedStations[0].prices.regular?.pricePerGallon).toBe(4.65)
    expect(result.matchedStations[0].prices.regular?.source).toBe('gasbuddy')
    expect(result.ambiguousCount).toBe(0)
  })

  it('leaves the Google station unpriced when no GasBuddy station is within tolerance', () => {
    const google = [googleStation('g1', 43.019, -83.689)]
    const gasBuddy = [gasBuddyStation('gb1', 43.5, -83.5, 4.65)] // far away

    const result = matchFuelPrices(google, gasBuddy)

    expect(result.matchedStations[0].prices.regular).toBeUndefined()
    expect(result.ambiguousCount).toBe(0)
  })

  it('flags as ambiguous and assigns no price when multiple GasBuddy stations are within tolerance', () => {
    const google = [googleStation('g1', 43.019, -83.689)]
    const gasBuddy = [
      gasBuddyStation('gb1', 43.0191, -83.6891, 4.65),
      gasBuddyStation('gb2', 43.0192, -83.6892, 4.80), // also within tolerance, different price
    ]

    const result = matchFuelPrices(google, gasBuddy)

    expect(result.matchedStations[0].prices.regular).toBeUndefined()
    expect(result.ambiguousCount).toBe(1)
  })

  it('does not mutate the input station objects', () => {
    const google = [googleStation('g1', 43.019, -83.689)]
    const gasBuddy = [gasBuddyStation('gb1', 43.0191, -83.6891, 4.65)]

    matchFuelPrices(google, gasBuddy)

    expect(google[0].prices.regular).toBeUndefined()
  })

  it('respects a custom distance tolerance', () => {
    const google = [googleStation('g1', 43.019, -83.689)]
    // ~0.3mi away -- within a loose tolerance, outside a tight one
    const gasBuddy = [gasBuddyStation('gb1', 43.023, -83.689, 4.65)]

    const loose = matchFuelPrices(google, gasBuddy, 0.5)
    const tight = matchFuelPrices(google, gasBuddy, 0.05)

    expect(loose.matchedStations[0].prices.regular?.pricePerGallon).toBe(4.65)
    expect(tight.matchedStations[0].prices.regular).toBeUndefined()
  })
})
