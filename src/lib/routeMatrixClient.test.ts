import { describe, it, expect, vi } from 'vitest'
import { getDrivingDistances } from './routeMatrixClient'

function mockFetch(response: unknown, ok = true, status = 200) {
  return vi.fn().mockResolvedValue({ ok, status, json: async () => response })
}

describe('getDrivingDistances', () => {
  const origin = { lat: 43.019, lng: -83.689 }
  const destinations = [
    { lat: 43.02, lng: -83.69 },
    { lat: 43.03, lng: -83.7 },
  ]

  it('calls our own /api/route-matrix proxy with origin and destinations', async () => {
    const fetchImpl = mockFetch({ ok: true, elements: [] })
    await getDrivingDistances({ origin, destinations, fetchImpl })

    const [url, options] = fetchImpl.mock.calls[0]
    expect(url).toBe('/api/route-matrix')
    const body = JSON.parse(options.body as string)
    expect(body.origin).toEqual(origin)
    expect(body.destinations).toEqual(destinations)
  })

  it('maps a successful response to distance/duration per destination index', async () => {
    const fetchImpl = mockFetch({
      ok: true,
      elements: [
        { destinationIndex: 0, distanceMeters: 1609, durationSeconds: 180, condition: 'ROUTE_EXISTS' },
        { destinationIndex: 1, distanceMeters: 3218, durationSeconds: 360, condition: 'ROUTE_EXISTS' },
      ],
    })
    const result = await getDrivingDistances({ origin, destinations, fetchImpl })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.distances).toHaveLength(2)
    expect(result.distances[0].miles).toBeCloseTo(1, 1)
    expect(result.distances[0].minutes).toBeCloseTo(3, 1)
  })

  it('returns an error result when the server reports failure', async () => {
    const fetchImpl = mockFetch({ ok: false, reason: 'Server is missing GOOGLE_ROUTES_API_KEY.' })
    const result = await getDrivingDistances({ origin, destinations, fetchImpl })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error')
    expect(result.reason).toMatch(/routes_api_key/i)
  })

  it('returns an error result when fetch throws', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('offline'))
    const result = await getDrivingDistances({ origin, destinations, fetchImpl })
    expect(result.ok).toBe(false)
  })
})
