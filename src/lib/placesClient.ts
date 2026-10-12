import type { LatLng, Station } from './detour'

export interface SearchNearbyOptions {
  location: LatLng
  /** Google's Nearby Search (New) hard caps this at 50,000m (~31 mi); our server also enforces it. */
  radiusMeters?: number
  /** Kept low by default to control API cost during initial testing. */
  maxResultCount?: number
  /** Injectable for testing; defaults to the global fetch. */
  fetchImpl?: typeof fetch
}

export type PlacesSearchResult = { ok: true; stations: Station[] } | { ok: false; reason: string }

interface ServerResponse {
  ok: boolean
  stations?: Station[]
  reason?: string
}

const GOOGLE_MAX_RADIUS_METERS = 50_000

/** Calls our own backend (server/index.js /api/places-nearby), never Google directly —
 * the API key lives server-side only. See .project-state/PLAN.md for why. */
export async function searchNearbyGasStations(options: SearchNearbyOptions): Promise<PlacesSearchResult> {
  const { location, radiusMeters = GOOGLE_MAX_RADIUS_METERS, maxResultCount = 5, fetchImpl = fetch } = options

  try {
    const response = await fetchImpl('/api/places-nearby', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat: location.lat, lng: location.lng, radiusMeters, maxResultCount }),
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
