import { describe, it, expect } from 'vitest'
import { calculateDetour, calculateDetourWithKnownDistances, haversineDistanceMiles, type Station } from './detour'

const userLocation = { lat: 37.7749, lng: -122.4194 } // San Francisco

const alternative: Station = {
  id: 'alt-1',
  name: 'Convenient Station',
  address: '1 Market St',
  lat: 37.7793,
  lng: -122.4193, // ~0.3 mi north of user
  prices: { regular: { type: 'regular', pricePerGallon: 4.5, updatedAt: '2026-10-01T00:00:00Z' } },
}

const cheaper: Station = {
  id: 'cheap-1',
  name: 'Cheaper Station',
  address: '99 Mission St',
  lat: 37.8044,
  lng: -122.2712, // noticeably further east
  prices: { regular: { type: 'regular', pricePerGallon: 4.0, updatedAt: '2026-10-01T00:00:00Z' } },
}

describe('haversineDistanceMiles', () => {
  it('returns ~0 for identical coordinates', () => {
    expect(haversineDistanceMiles(userLocation, userLocation)).toBeCloseTo(0, 2)
  })

  it('returns a known approximate distance between two real coordinates', () => {
    // San Francisco -> Oakland city halls, ~8 miles straight-line
    const oakland = { lat: 37.8044, lng: -122.2712 }
    const miles = haversineDistanceMiles(userLocation, oakland)
    expect(miles).toBeGreaterThan(7)
    expect(miles).toBeLessThan(10)
  })
})

describe('calculateDetour', () => {
  it('computes net savings when the detour is worth it', () => {
    const result = calculateDetour({
      mpg: 30,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: { ...cheaper, lat: 37.78, lng: -122.41 }, // very close, cheap, barely any detour
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok result')
    expect(result.grossSavings).toBeCloseTo(5, 2) // (4.5 - 4.0) * 10
    expect(result.netSavings).toBeGreaterThan(0)
    expect(result.worthIt).toBe(true)
  })

  it('flags a detour as not worth it when extra driving outweighs the savings', () => {
    const result = calculateDetour({
      mpg: 20,
      gallons: 5,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper, // far away, small gallon amount
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok result')
    expect(result.worthIt).toBe(false)
    expect(result.netSavings).toBeLessThanOrEqual(0)
  })

  it('floors extra round-trip miles at 0 when the cheaper station is actually closer than the alternative', () => {
    const closerCheaper: Station = { ...cheaper, lat: 37.775, lng: -122.419 } // closer than alternative
    const result = calculateDetour({
      mpg: 25,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: closerCheaper,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok result')
    expect(result.extraRoundTripMiles).toBe(0)
    expect(result.detourCost).toBe(0)
    expect(result.netSavings).toBeCloseTo(result.grossSavings, 2)
  })

  it('rejects zero MPG', () => {
    const result = calculateDetour({
      mpg: 0,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper,
    })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error result')
    expect(result.reason).toMatch(/mpg/i)
  })

  it('rejects negative MPG', () => {
    const result = calculateDetour({
      mpg: -5,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper,
    })
    expect(result.ok).toBe(false)
  })

  it('rejects zero or negative gallons', () => {
    const result = calculateDetour({
      mpg: 25,
      gallons: 0,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper,
    })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error result')
    expect(result.reason).toMatch(/gallons/i)
  })

  it('reports missing price data instead of crashing', () => {
    const noPriceStation: Station = { ...cheaper, prices: {} }
    const result = calculateDetour({
      mpg: 25,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: noPriceStation,
    })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error result')
    expect(result.reason).toMatch(/price/i)
  })
})

describe('calculateDetourWithKnownDistances', () => {
  it('uses the provided real distances instead of computing haversine', () => {
    const result = calculateDetourWithKnownDistances({
      mpg: 30,
      gallons: 10,
      fuelType: 'regular',
      alternativeStation: alternative,
      cheaperStation: cheaper,
      distanceToAlternativeMiles: 1,
      distanceToCheaperMiles: 2, // 1 extra mile each way = 2 extra round-trip miles
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok result')
    expect(result.extraRoundTripMiles).toBeCloseTo(2, 5)
    expect(result.distanceSource).toBe('live')
    expect(result.distanceAssumptionNote).toMatch(/real driving|route/i)
  })

  it('floors extra round-trip miles at 0 when the cheaper station is closer per real distances', () => {
    const result = calculateDetourWithKnownDistances({
      mpg: 30,
      gallons: 10,
      fuelType: 'regular',
      alternativeStation: alternative,
      cheaperStation: cheaper,
      distanceToAlternativeMiles: 5,
      distanceToCheaperMiles: 2,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok result')
    expect(result.extraRoundTripMiles).toBe(0)
  })

  it('still validates mpg/gallons/missing price the same way', () => {
    const result = calculateDetourWithKnownDistances({
      mpg: 0,
      gallons: 10,
      fuelType: 'regular',
      alternativeStation: alternative,
      cheaperStation: cheaper,
      distanceToAlternativeMiles: 1,
      distanceToCheaperMiles: 2,
    })
    expect(result.ok).toBe(false)
  })
})

describe('calculateDetour (estimated path still labels its source)', () => {
  it('marks the result as an estimated distance source', () => {
    const result = calculateDetour({
      mpg: 30,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok result')
    expect(result.distanceSource).toBe('estimated')
  })
})
