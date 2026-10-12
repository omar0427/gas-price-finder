import { describe, it, expect, vi } from 'vitest'
import { searchNearbyGasStations } from './placesClient'

function mockFetch(response: unknown, ok = true, status = 200) {
  return vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => response,
  })
}

describe('searchNearbyGasStations', () => {
  const location = { lat: 37.7749, lng: -122.4194 }

  it('maps a successful Places API response to Station objects with empty prices', async () => {
    const fetchImpl = mockFetch({
      places: [
        {
          id: 'place-1',
          displayName: { text: 'Real Gas Co' },
          formattedAddress: '123 Real St, San Francisco, CA',
          location: { latitude: 37.78, longitude: -122.42 },
        },
      ],
    })

    const result = await searchNearbyGasStations({ apiKey: 'test-key', location, fetchImpl })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.stations).toHaveLength(1)
    expect(result.stations[0]).toMatchObject({
      id: 'place-1',
      name: 'Real Gas Co',
      address: '123 Real St, San Francisco, CA',
      lat: 37.78,
      lng: -122.42,
      prices: {},
    })
  })

  it('never requests fuelOptions in the field mask (cost control)', async () => {
    const fetchImpl = mockFetch({ places: [] })
    await searchNearbyGasStations({ apiKey: 'test-key', location, fetchImpl })

    const [, options] = fetchImpl.mock.calls[0]
    const fieldMask = (options.headers as Record<string, string>)['X-Goog-FieldMask']
    expect(fieldMask).not.toMatch(/fuelOptions/)
  })

  it('returns an error result when the API responds with a non-OK status', async () => {
    const fetchImpl = mockFetch({ error: { message: 'API key not valid' } }, false, 403)
    const result = await searchNearbyGasStations({ apiKey: 'bad-key', location, fetchImpl })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error')
    expect(result.reason).toMatch(/api key not valid/i)
  })

  it('returns an error result when fetch itself throws (network failure)', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('network down'))
    const result = await searchNearbyGasStations({ apiKey: 'test-key', location, fetchImpl })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error')
    expect(result.reason).toMatch(/network/i)
  })

  it('returns an empty station list (not an error) when no stations are nearby', async () => {
    const fetchImpl = mockFetch({})
    const result = await searchNearbyGasStations({ apiKey: 'test-key', location, fetchImpl })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.stations).toEqual([])
  })

  it('rejects a missing API key before making a network call', async () => {
    const fetchImpl = vi.fn()
    const result = await searchNearbyGasStations({ apiKey: '', location, fetchImpl })

    expect(result.ok).toBe(false)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('drops results beyond the requested radius even if Google returns them (defense-in-depth)', async () => {
    const fetchImpl = mockFetch({
      places: [
        {
          id: 'near',
          displayName: { text: 'Nearby Station' },
          formattedAddress: 'Close by',
          location: { latitude: 37.78, longitude: -122.42 }, // ~1 mi away
        },
        {
          id: 'far',
          displayName: { text: 'Far Away Station' },
          formattedAddress: 'Not actually close',
          location: { latitude: 38.5, longitude: -121.5 }, // >50 mi away
        },
      ],
    })

    const result = await searchNearbyGasStations({ apiKey: 'test-key', location, radiusMeters: 50_000, fetchImpl })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.stations.map((s) => s.id)).toEqual(['near'])
  })
})
