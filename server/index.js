// Minimal dev/prod backend: proxies Google Places + Routes calls so API keys never
// reach the browser. Both keys are read from .env.local server-side only.
// - VITE_GOOGLE_PLACES_API_KEY: reused from the client env file (the VITE_ prefix only
//   controls Vite's client bundling; a plain Node process can read it from the same file).
// - GOOGLE_ROUTES_API_KEY: deliberately NOT VITE_-prefixed, so it can never be bundled
//   into client code even by mistake.
import dotenv from 'dotenv'
import express from 'express'

// Vite's .env.local convention isn't dotenv's default (.env) -- load it explicitly.
dotenv.config({ path: '.env.local' })

const app = express()
app.use(express.json())

const PLACES_KEY = process.env.VITE_GOOGLE_PLACES_API_KEY ?? ''
const ROUTES_KEY = process.env.GOOGLE_ROUTES_API_KEY ?? ''
const GOOGLE_MAX_RADIUS_METERS = 50_000
const EARTH_RADIUS_MILES = 3958.8

function haversineMiles(a, b) {
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return EARTH_RADIUS_MILES * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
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

const PORT = process.env.API_SERVER_PORT ?? 3001
app.listen(PORT, () => {
  console.log(`API proxy server listening on http://localhost:${PORT}`)
  console.log(`Places key present: ${Boolean(PLACES_KEY)}`)
  console.log(`Routes key present: ${Boolean(ROUTES_KEY)}`)
})
