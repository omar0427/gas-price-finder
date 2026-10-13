import type { LatLng } from './detour'
import type { FuelPriceProvider, FuelPriceResult, FuelPriceStation } from './fuelPriceProvider'

interface ServerResponse {
  ok: boolean
  stations?: FuelPriceStation[]
  reason?: string
}

/** GasBuddy (via Apify's diopside~gasbuddy-prices actor), reached through our own server
 * proxy — the Apify token lives server-side only. Conforms to FuelPriceProvider so a
 * different provider can be swapped in later without touching callers. */
async function getFuelPrices(location: LatLng, fetchImpl: typeof fetch = fetch): Promise<FuelPriceResult> {
  try {
    const response = await fetchImpl('/api/fuel-prices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat: location.lat, lng: location.lng }),
    })

    const data = (await response.json()) as ServerResponse

    if (!data.ok) {
      return { ok: false, reason: data.reason ?? `Request failed (status ${response.status}).` }
    }

    return { ok: true, stations: data.stations ?? [] }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { ok: false, reason: `Network error reaching the API server: ${message}` }
  }
}

export const gasBuddyFuelPriceProvider = { getFuelPrices } satisfies FuelPriceProvider
