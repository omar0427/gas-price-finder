import type { Station } from '../lib/detour'
import { UM_FLINT_31MI } from '../regions'

// Demo data only — not live prices. Coordinates are within Genesee County's real bounding
// box (verified via OpenStreetMap/Nominatim: south 42.7808, north 43.2231, west -83.9321,
// east -83.4533), but addresses/names are fabricated, not real businesses.
export const DEMO_USER_LOCATION = UM_FLINT_31MI.center

const now = '2026-10-12T09:00:00Z'
const stale = '2026-09-28T14:00:00Z'

export const mockStations: Station[] = [
  {
    id: 'st-1',
    name: 'Downtown Flint Fuel',
    address: '401 S Saginaw St, Flint, MI 48502',
    lat: 43.0145,
    lng: -83.6908,
    prices: {
      regular: { type: 'regular', pricePerGallon: 3.19, updatedAt: now },
      midgrade: { type: 'midgrade', pricePerGallon: 3.49, updatedAt: now },
      premium: { type: 'premium', pricePerGallon: 3.79, updatedAt: now },
      diesel: { type: 'diesel', pricePerGallon: 3.69, updatedAt: now },
    },
  },
  {
    id: 'st-2',
    name: 'Burton Corner Gas',
    address: '4200 Davison Rd, Burton, MI 48509',
    lat: 43.0125,
    lng: -83.6208,
    prices: {
      regular: { type: 'regular', pricePerGallon: 3.09, updatedAt: now },
      premium: { type: 'premium', pricePerGallon: 3.69, updatedAt: stale },
    },
  },
  {
    id: 'st-3',
    name: 'Grand Blanc Discount Fuel',
    address: '8450 S Saginaw Rd, Grand Blanc, MI 48439',
    lat: 42.9289,
    lng: -83.6322,
    prices: {
      regular: { type: 'regular', pricePerGallon: 2.99, updatedAt: now },
      midgrade: { type: 'midgrade', pricePerGallon: 3.29, updatedAt: now },
      diesel: { type: 'diesel', pricePerGallon: 3.59, updatedAt: stale },
    },
  },
  {
    id: 'st-4',
    name: 'Clio Quick Stop',
    address: '1100 W Vienna Rd, Clio, MI 48420',
    lat: 43.1764,
    lng: -83.7372,
    prices: {
      regular: { type: 'regular', pricePerGallon: 3.15, updatedAt: now },
      premium: { type: 'premium', pricePerGallon: 3.85, updatedAt: now },
    },
  },
  {
    id: 'st-5',
    name: 'Davison Crossing Fuel',
    address: '9200 Davison Rd, Davison, MI 48423',
    lat: 43.0364,
    lng: -83.5261,
    prices: {
      regular: { type: 'regular', pricePerGallon: 3.05, updatedAt: now },
      midgrade: { type: 'midgrade', pricePerGallon: 3.35, updatedAt: now },
      premium: { type: 'premium', pricePerGallon: 3.65, updatedAt: now },
      diesel: { type: 'diesel', pricePerGallon: 3.55, updatedAt: now },
    },
  },
  {
    id: 'st-6',
    name: 'Swartz Creek Fuel Depot',
    address: '8191 Miller Rd, Swartz Creek, MI 48473',
    lat: 42.9581,
    lng: -83.8238,
    prices: {
      regular: { type: 'regular', pricePerGallon: 3.25, updatedAt: stale },
    },
  },
  {
    id: 'st-7',
    name: 'Mount Morris Gateway Gas',
    address: '11080 N Saginaw St, Mount Morris, MI 48458',
    lat: 43.1178,
    lng: -83.6975,
    prices: {
      regular: { type: 'regular', pricePerGallon: 3.12, updatedAt: now },
      diesel: { type: 'diesel', pricePerGallon: 3.62, updatedAt: now },
    },
  },
  {
    id: 'st-8',
    name: 'No-Price Test Station',
    address: '1 Unknown Way, Flint, MI 48502',
    lat: 43.02,
    lng: -83.68,
    prices: {},
  },
]
