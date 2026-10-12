import { haversineDistanceMiles, type LatLng, type Station } from './detour'

export interface SearchNearbyOptions {
  apiKey: string
  location: LatLng
  /** Google's Nearby Search (New) hard caps this at 50,000m (~31 mi). */
  radiusMeters?: number
  /** Kept low by default to control API cost during initial testing. */
  maxResultCount?: number
  /** Injectable for testing; defaults to the global fetch. */
  fetchImpl?: typeof fetch
}

export type PlacesSearchResult = { ok: true; stations: Station[] } | { ok: false; reason: string }

const PLACES_SEARCH_NEARBY_URL = 'https://places.googleapis.com/v1/places:searchNearby'
const GOOGLE_MAX_RADIUS_METERS = 50_000

// Deliberately excludes `fuelOptions` — that field bills at Google's most expensive
// SKU (Enterprise + Atmosphere) and has undocumented real-world coverage. See
// .project-state/BRIEF.md "Known risks". Live search here is location/name/address only;
// prices stay demo-labeled or user-entered.
const FIELD_MASK = 'places.id,places.displayName,places.formattedAddress,places.location'

interface PlacesApiPlace {
  id: string
  displayName?: { text?: string }
  formattedAddress?: string
  location?: { latitude: number; longitude: number }
}

interface PlacesApiResponse {
  places?: PlacesApiPlace[]
  error?: { message?: string }
}

export async function searchNearbyGasStations(options: SearchNearbyOptions): Promise<PlacesSearchResult> {
  const {
    apiKey,
    location,
    radiusMeters = GOOGLE_MAX_RADIUS_METERS,
    maxResultCount = 5,
    fetchImpl = fetch,
  } = options

  if (!apiKey) {
    return { ok: false, reason: 'Missing Google Places API key — set VITE_GOOGLE_PLACES_API_KEY in .env.local.' }
  }

  const clampedRadius = Math.min(radiusMeters, GOOGLE_MAX_RADIUS_METERS)

  try {
    const response = await fetchImpl(PLACES_SEARCH_NEARBY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify({
        includedTypes: ['gas_station'],
        maxResultCount,
        locationRestriction: {
          circle: {
            center: { latitude: location.lat, longitude: location.lng },
            radius: clampedRadius,
          },
        },
      }),
    })

    const data = (await response.json()) as PlacesApiResponse

    if (!response.ok) {
      return { ok: false, reason: data.error?.message ?? `Places API request failed (status ${response.status}).` }
    }

    // Defense-in-depth: do not fully trust Google's locationRestriction as a hard cutoff.
    // A live test turned up results right at/near the requested boundary, so enforce the
    // radius ourselves against the coordinates Google actually returned.
    const maxDistanceMiles = clampedRadius / 1609.34

    const stations: Station[] = (data.places ?? [])
      .filter((place) => place.location)
      .filter((place) => haversineDistanceMiles(location, { lat: place.location!.latitude, lng: place.location!.longitude }) <= maxDistanceMiles)
      .map((place) => ({
        id: place.id,
        name: place.displayName?.text ?? 'Unnamed station',
        address: place.formattedAddress ?? 'Address unavailable',
        lat: place.location!.latitude,
        lng: place.location!.longitude,
        prices: {},
      }))

    return { ok: true, stations }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { ok: false, reason: `Network error reaching Google Places API: ${message}` }
  }
}
