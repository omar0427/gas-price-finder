// Minimal dev/prod backend: proxies Google Places + Routes calls so API keys never
// reach the browser. Keys come from .env.local locally, or environment variables in production.
// - VITE_GOOGLE_PLACES_API_KEY: reused from the client env file (the VITE_ prefix only
//   controls Vite's client bundling; a plain Node process can read it from the same file).
// - GOOGLE_ROUTES_API_KEY: deliberately NOT VITE_-prefixed, so it can never be bundled
//   into client code even by mistake.
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import express from 'express'

// Vite's .env.local convention isn't dotenv's default (.env) -- load it explicitly. In
// production (e.g. Render) there is no .env.local; keys come from real environment variables.
dotenv.config({ path: '.env.local', quiet: true })

const app = express()
app.use(express.json())

const PLACES_KEY = process.env.VITE_GOOGLE_PLACES_API_KEY ?? ''
const ROUTES_KEY = process.env.GOOGLE_ROUTES_API_KEY ?? ''
const APIFY_TOKEN = process.env.APIFY_TOKEN ?? ''
const GOOGLE_MAX_RADIUS_METERS = 50_000
const EARTH_RADIUS_MILES = 3958.8
// diopside~gasbuddy-prices on Apify -- see .project-state/BRIEF.md for why this one was
// chosen (real lat/lng + per-grade postedTime, unlike alternatives that lack coordinates).
const GASBUDDY_ACTOR_ID = 'diopside~gasbuddy-prices'
const FUEL_GRADE_MAP = { Regular: 'regular', Midgrade: 'midgrade', Premium: 'premium', Diesel: 'diesel' }
// Hard cap regardless of what the client requests -- cost control during development.
const MAX_STATIONS_PER_FUEL_PRICE_REQUEST = 25

function haversineMiles(a, b) {
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return EARTH_RADIUS_MILES * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

// Nearby Search with rankPreference: DISTANCE returns the N physically-closest stations --
// in a dense downtown area that can mean all N are within ~2mi, crowding out well-known
// chains (Costco, Sam's Club, BJ's) that people specifically look for even if slightly
// farther away. Confirmed live: a real Costco 5.76mi from UM-Flint didn't make the top 20
// because 20+ other stations were all within 2mi. This merges those chains in separately so
// they're never missing just because a dense area filled up the distance-ranked slots.
const WAREHOUSE_CLUB_QUERIES = ['Costco gas station', "Sam's Club gas station", "BJ's gas station"]

async function searchWarehouseClubStations(lat, lng, radiusMeters) {
  const maxDistanceMiles = radiusMeters / 1609.34
  const results = await Promise.all(
    WAREHOUSE_CLUB_QUERIES.map(async (textQuery) => {
      try {
        const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': PLACES_KEY,
            'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
          },
          body: JSON.stringify({
            textQuery,
            locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: radiusMeters } },
            maxResultCount: 3,
          }),
        })
        if (!response.ok) return []
        const data = await response.json()
        return (data.places ?? [])
          .filter((p) => p.location)
          // locationBias is a soft hint, not a hard filter -- some results can come back
          // from well outside our radius (confirmed live), so enforce the boundary ourselves.
          .filter((p) => haversineMiles({ lat, lng }, { lat: p.location.latitude, lng: p.location.longitude }) <= maxDistanceMiles)
      } catch {
        return []
      }
    }),
  )
  return results.flat()
}

app.post('/api/places-nearby', async (req, res) => {
  if (!PLACES_KEY) {
    return res.json({ ok: false, reason: 'Server is missing VITE_GOOGLE_PLACES_API_KEY in .env.local.' })
  }
  const { lat, lng, radiusMeters = GOOGLE_MAX_RADIUS_METERS, maxResultCount = 5 } = req.body ?? {}
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ ok: false, reason: 'Request must include numeric lat and lng.' })
  }
  const clampedRadius = Math.min(radiusMeters, GOOGLE_MAX_RADIUS_METERS)

  try {
    const response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': PLACES_KEY,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
      },
      body: JSON.stringify({
        includedTypes: ['gas_station'],
        maxResultCount,
        // Default ranking is relevance/popularity across the whole radius -- confirmed via a
        // live test that this returned stations 7-30mi away, nowhere near the GasBuddy
        // candidates fetched for the same point, so almost nothing could ever match. DISTANCE
        // ranking returns the physically nearest stations instead, matching how the fuel-price
        // lookup already searches -- see .project-state/STATE.md v1.7 for the full comparison.
        rankPreference: 'DISTANCE',
        locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius: clampedRadius } },
      }),
    })
    const data = await response.json()
    if (!response.ok) {
      return res.json({ ok: false, reason: data.error?.message ?? `Places API request failed (status ${response.status}).` })
    }
    const maxDistanceMiles = clampedRadius / 1609.34
    const stations = (data.places ?? [])
      .filter((p) => p.location)
      .filter((p) => haversineMiles({ lat, lng }, { lat: p.location.latitude, lng: p.location.longitude }) <= maxDistanceMiles)
      .map((p) => ({
        id: p.id,
        name: p.displayName?.text ?? 'Unnamed station',
        address: p.formattedAddress ?? 'Address unavailable',
        lat: p.location.latitude,
        lng: p.location.longitude,
        prices: {},
      }))

    const knownIds = new Set(stations.map((s) => s.id))
    const warehouseClubPlaces = await searchWarehouseClubStations(lat, lng, clampedRadius)
    for (const p of warehouseClubPlaces) {
      if (knownIds.has(p.id)) continue
      knownIds.add(p.id)
      stations.push({
        id: p.id,
        name: p.displayName?.text ?? 'Unnamed station',
        address: p.formattedAddress ?? 'Address unavailable',
        lat: p.location.latitude,
        lng: p.location.longitude,
        prices: {},
      })
    }

    res.json({ ok: true, stations })
  } catch (err) {
    res.json({ ok: false, reason: `Network error reaching Google Places API: ${err.message}` })
  }
})

app.post('/api/route-matrix', async (req, res) => {
  if (!ROUTES_KEY) {
    return res.json({ ok: false, reason: 'Server is missing GOOGLE_ROUTES_API_KEY in .env.local.' })
  }
  const { origin, destinations } = req.body ?? {}
  if (!origin || !Array.isArray(destinations) || destinations.length === 0) {
    return res.status(400).json({ ok: false, reason: 'Request must include an origin and a non-empty destinations array.' })
  }

  try {
    const response = await fetch('https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': ROUTES_KEY,
        'X-Goog-FieldMask': 'originIndex,destinationIndex,distanceMeters,duration,condition',
      },
      body: JSON.stringify({
        origins: [{ waypoint: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } } }],
        destinations: destinations.map((d) => ({ waypoint: { location: { latLng: { latitude: d.lat, longitude: d.lng } } } })),
        travelMode: 'DRIVE',
      }),
    })
    const data = await response.json()
    if (!response.ok) {
      return res.json({ ok: false, reason: data.error?.message ?? `Routes API request failed (status ${response.status}).` })
    }
    // computeRouteMatrix returns a flat array (optionally only successful elements).
    const elements = Array.isArray(data) ? data : []
    res.json({
      ok: true,
      elements: elements.map((e) => ({
        destinationIndex: e.destinationIndex,
        distanceMeters: e.distanceMeters ?? null,
        durationSeconds: e.duration ? parseInt(e.duration, 10) : null,
        condition: e.condition ?? 'UNKNOWN',
      })),
    })
  } catch (err) {
    res.json({ ok: false, reason: `Network error reaching Google Routes API: ${err.message}` })
  }
})

app.post('/api/fuel-prices', async (req, res) => {
  if (!APIFY_TOKEN) {
    return res.json({ ok: false, reason: 'Server is missing APIFY_TOKEN in .env.local.' })
  }
  const { lat, lng, maxStationsPerSearch = MAX_STATIONS_PER_FUEL_PRICE_REQUEST } = req.body ?? {}
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ ok: false, reason: 'Request must include numeric lat and lng.' })
  }
  const cappedCount = Math.min(maxStationsPerSearch, MAX_STATIONS_PER_FUEL_PRICE_REQUEST)

  try {
    const url = `https://api.apify.com/v2/actors/${GASBUDDY_ACTOR_ID}/run-sync-get-dataset-items?token=${APIFY_TOKEN}`
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng, maxStationsPerSearch: cappedCount }),
    })
    const data = await response.json()
    if (!response.ok) {
      return res.json({ ok: false, reason: data.error?.message ?? `Apify request failed (status ${response.status}).` })
    }

    const items = Array.isArray(data) ? data : []
    const now = Date.now()
    const stations = items
      .filter((item) => typeof item.latitude === 'number' && typeof item.longitude === 'number')
      .map((item) => {
        const prices = {}
        for (const [gradeName, fuelType] of Object.entries(FUEL_GRADE_MAP)) {
          const gradeData = item.prices?.[gradeName]
          const reading = gradeData?.credit ?? gradeData?.cash
          if (reading && typeof reading.price === 'number') {
            const postedAt = reading.postedTime ?? item.pricesUpdatedAt ?? new Date().toISOString()
            const ageHours = (now - new Date(postedAt).getTime()) / 3_600_000
            prices[fuelType] = { pricePerGallon: reading.price, postedAt, ageHours }
          }
        }
        return {
          id: String(item.stationId ?? `${item.latitude},${item.longitude}`),
          name: item.name ?? 'Unnamed station',
          lat: item.latitude,
          lng: item.longitude,
          prices,
        }
      })

    res.json({ ok: true, stations })
  } catch (err) {
    res.json({ ok: false, reason: `Network error reaching Apify: ${err.message}` })
  }
})

app.get('/api/health', (_req, res) => res.json({ ok: true }))

// Production: serve the built frontend (npm run build -> dist/) from this same server, so the
// site and /api share one origin. In local dev, Vite serves the frontend and dist/ may not exist.
const DIST_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
if (existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { index: false, maxAge: '1h' }))
  // Single-page app: any non-API GET returns index.html.
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next()
    res.sendFile(join(DIST_DIR, 'index.html'))
  })
}

// Render (and most hosts) assign the port via PORT; API_SERVER_PORT/3001 is the local default.
const PORT = process.env.PORT ?? process.env.API_SERVER_PORT ?? 3001
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}${existsSync(DIST_DIR) ? ' (serving built frontend from dist/)' : ''}`)
  console.log(`Places key present: ${Boolean(PLACES_KEY)}`)
  console.log(`Routes key present: ${Boolean(ROUTES_KEY)}`)
  console.log(`Apify token present: ${Boolean(APIFY_TOKEN)}`)
})
