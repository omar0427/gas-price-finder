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

  it('calls our own /api/places-nearby proxy, never Google directly', async () => {
    const fetchImpl = mockFetch({ ok: true, stations: [] })
    await searchNearbyGasStations({ location, fetchImpl })

    const [url] = fetchImpl.mock.calls[0]
    expect(url).toBe('/api/places-nearby')
  })

  it('sends lat/lng/radius/maxResultCount in the request body', async () => {
    const fetchImpl = mockFetch({ ok: true, stations: [] })
    await searchNearbyGasStations({ location, radiusMeters: 50_000, maxResultCount: 5, fetchImpl })

    const [, options] = fetchImpl.mock.calls[0]
    const body = JSON.parse(options.body as string)
    expect(body).toMatchObject({ lat: location.lat, lng: location.lng, radiusMeters: 50_000, maxResultCount: 5 })
  })

  it('passes through a successful response from the server', async () => {
    const fetchImpl = mockFetch({
      ok: true,
      stations: [{ id: 's1', name: 'Real Gas Co', address: '123 Real St', lat: 37.78, lng: -122.42, prices: {} }],
    })
    const result = await searchNearbyGasStations({ location, fetchImpl })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.stations).toHaveLength(1)
    expect(result.stations[0].name).toBe('Real Gas Co')
  })

  it('passes through a server-reported error without throwing', async () => {
    const fetchImpl = mockFetch({ ok: false, reason: 'Server is missing an API key.' })
    const result = await searchNearbyGasStations({ location, fetchImpl })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error')
    expect(result.reason).toMatch(/api key/i)
  })

  it('returns an error result when fetch itself throws (server unreachable)', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('connection refused'))
    const result = await searchNearbyGasStations({ location, fetchImpl })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error')
    expect(result.reason).toMatch(/connection refused|network/i)
  })

  it('returns an error result on a non-OK HTTP status from our own server', async () => {
    const fetchImpl = mockFetch({ ok: false, reason: 'bad request' }, false, 400)
    const result = await searchNearbyGasStations({ location, fetchImpl })

    expect(result.ok).toBe(false)
  })
})
