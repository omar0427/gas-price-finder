import { describe, it, expect, vi } from 'vitest'
import { gasBuddyFuelPriceProvider } from './gasBuddyFuelPriceProvider'

function mockFetch(response: unknown, ok = true, status = 200) {
  return vi.fn().mockResolvedValue({ ok, status, json: async () => response })
}

describe('gasBuddyFuelPriceProvider', () => {
  const location = { lat: 43.019, lng: -83.689 }

  it('calls our own /api/fuel-prices proxy, never Apify directly', async () => {
    const fetchImpl = mockFetch({ ok: true, stations: [] })
    await gasBuddyFuelPriceProvider.getFuelPrices(location, fetchImpl)

    const [url, options] = fetchImpl.mock.calls[0]
    expect(url).toBe('/api/fuel-prices')
    const body = JSON.parse(options.body as string)
    expect(body).toMatchObject({ lat: location.lat, lng: location.lng })
  })

  it('passes through a successful response', async () => {
    const fetchImpl = mockFetch({
      ok: true,
      stations: [
        {
          id: 'gb-1',
          name: 'Amoco',
          lat: 43.007,
          lng: -83.702,
          prices: { regular: { pricePerGallon: 4.65, postedAt: '2026-10-12T21:18:43.045Z', ageHours: 3.38 } },
        },
      ],
    })
    const result = await gasBuddyFuelPriceProvider.getFuelPrices(location, fetchImpl)

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected ok')
    expect(result.stations).toHaveLength(1)
    expect(result.stations[0].name).toBe('Amoco')
  })

  it('passes through a server-reported error', async () => {
    const fetchImpl = mockFetch({ ok: false, reason: 'Server is missing APIFY_TOKEN.' })
    const result = await gasBuddyFuelPriceProvider.getFuelPrices(location, fetchImpl)

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected error')
    expect(result.reason).toMatch(/apify/i)
  })

  it('returns an error result when fetch itself throws', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('offline'))
    const result = await gasBuddyFuelPriceProvider.getFuelPrices(location, fetchImpl)
    expect(result.ok).toBe(false)
  })
})
