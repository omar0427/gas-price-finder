import type { LatLng } from './detour'

export interface GetDrivingDistancesOptions {
  origin: LatLng
  destinations: LatLng[]
  fetchImpl?: typeof fetch
}

export interface DrivingDistance {
  destinationIndex: number
  miles: number
  minutes: number
}

export type RouteMatrixResult = { ok: true; distances: DrivingDistance[] } | { ok: false; reason: string }

interface ServerElement {
  destinationIndex: number
  distanceMeters: number | null
  durationSeconds: number | null
  condition: string
}

interface ServerResponse {
  ok: boolean
  elements?: ServerElement[]
  reason?: string
}

/** Calls our own backend (server/index.js /api/route-matrix) for real driving distance —
 * never Google directly; the Routes API key lives server-side only (see .project-state/PLAN.md). */
export async function getDrivingDistances(options: GetDrivingDistancesOptions): Promise<RouteMatrixResult> {
  const { origin, destinations, fetchImpl = fetch } = options

  try {
    const response = await fetchImpl('/api/route-matrix', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ origin, destinations }),
    })

    const data = (await response.json()) as ServerResponse

    if (!data.ok) {
      return { ok: false, reason: data.reason ?? `Request failed (status ${response.status}).` }
    }

    const distances: DrivingDistance[] = (data.elements ?? [])
      .filter((e) => e.distanceMeters != null && e.durationSeconds != null)
      .map((e) => ({
        destinationIndex: e.destinationIndex,
        miles: e.distanceMeters! / 1609.34,
        minutes: e.durationSeconds! / 60,
      }))

    return { ok: true, distances }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { ok: false, reason: `Network error reaching the API server: ${message}` }
  }
}
