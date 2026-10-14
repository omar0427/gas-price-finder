import { describe, it, expect, vi } from 'vitest'
import { resolveDetour } from './resolveDetour'
import type { Station } from './detour'

const userLocation = { lat: 43.019, lng: -83.689 }

const alternative: Station = {
  id: 'alt-1',
  name: 'Convenient Station',
  address: '1 Main St',
  lat: 43.02,
  lng: -83.69,
  prices: { regular: { type: 'regular', pricePerGallon: 4.5, updatedAt: '2026-10-01T00:00:00Z' } },
}

const cheaper: Station = {
  id: 'cheap-1',
  name: 'Cheaper Station',
  address: '2 Main St',
  lat: 43.05,
  lng: -83.72,
  prices: { regular: { type: 'regular', pricePerGallon: 4.0, updatedAt: '2026-10-01T00:00:00Z' } },
}

describe('resolveDetour', () => {
  it('uses live Route Matrix distances when the fetch succeeds for both stations', async () => {
    const fetchDistances = vi.fn().mockResolvedValue({
      ok: true,
      distances: [
        { destinationIndex: 0, miles: 1, minutes: 3 },
        { destinationIndex: 1, miles: 3, minutes: 8 },
      ],
    })

    const result = await resolveDetour({
      mpg: 30,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper,
      fetchDistances,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.distanceSource).toBe('live')
    expect(result.extraRoundTripMiles).toBeCloseTo(4, 5) // (3-1)*2
    // Real minutes (3 and 8) must reach the final result, not a speed-based guess from miles.
    expect(result.extraDrivingMinutesEstimate).toBeCloseTo(10, 5) // (8-3)*2
  })

  it('falls back to the estimated (haversine) path when the live fetch fails', async () => {
    const fetchDistances = vi.fn().mockResolvedValue({ ok: false, reason: 'no Routes API key configured' })

    const result = await resolveDetour({
      mpg: 30,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper,
      fetchDistances,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.distanceSource).toBe('estimated')
  })

  it('falls back to estimated when the live response is missing one of the two distances', async () => {
    const fetchDistances = vi.fn().mockResolvedValue({
      ok: true,
      distances: [{ destinationIndex: 0, miles: 1, minutes: 3 }], // missing index 1
    })

    const result = await resolveDetour({
      mpg: 30,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper,
      fetchDistances,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.distanceSource).toBe('estimated')
  })

  it('still validates mpg/gallons/missing price even on the live path', async () => {
    const fetchDistances = vi.fn().mockResolvedValue({
      ok: true,
      distances: [
        { destinationIndex: 0, miles: 1, minutes: 3 },
        { destinationIndex: 1, miles: 3, minutes: 8 },
      ],
    })

    const result = await resolveDetour({
      mpg: 0,
      gallons: 10,
      fuelType: 'regular',
      userLocation,
      alternativeStation: alternative,
      cheaperStation: cheaper,
      fetchDistances,
    })

    expect(result.ok).toBe(false)
  })
})
