import type { Station } from '../lib/detour'

// Demo data only — not live prices. Coordinates are real San Francisco locations;
// prices and timestamps are fabricated for demonstration and clearly labeled as such in the UI.
export const DEMO_USER_LOCATION = { lat: 37.7749, lng: -122.4194 }

const now = '2026-10-12T09:00:00Z'
const stale = '2026-09-28T14:00:00Z'

export const mockStations: Station[] = [
  {
    id: 'st-1',
    name: 'Market Street Fuel',
    address: '1 Market St, San Francisco, CA',
    lat: 37.7793,
    lng: -122.4193,
    prices: {
      regular: { type: 'regular', pricePerGallon: 4.59, updatedAt: now },
      midgrade: { type: 'midgrade', pricePerGallon: 4.79, updatedAt: now },
      premium: { type: 'premium', pricePerGallon: 4.99, updatedAt: now },
      diesel: { type: 'diesel', pricePerGallon: 4.89, updatedAt: now },
    },
  },
  {
    id: 'st-2',
    name: 'Mission Corner Gas',
    address: '450 Mission St, San Francisco, CA',
    lat: 37.7897,
    lng: -122.3972,
    prices: {
      regular: { type: 'regular', pricePerGallon: 4.35, updatedAt: now },
      premium: { type: 'premium', pricePerGallon: 4.85, updatedAt: stale },
    },
  },
  {
    id: 'st-3',
    name: 'Bayview Discount Fuel',
    address: '1800 Evans Ave, San Francisco, CA',
    lat: 37.7446,
    lng: -122.3892,
    prices: {
      regular: { type: 'regular', pricePerGallon: 4.09, updatedAt: now },
      midgrade: { type: 'midgrade', pricePerGallon: 4.29, updatedAt: now },
      diesel: { type: 'diesel', pricePerGallon: 4.49, updatedAt: stale },
    },
  },
  {
    id: 'st-4',
    name: 'Sunset Quick Stop',
    address: '2200 Sunset Blvd, San Francisco, CA',
    lat: 37.7489,
    lng: -122.4941,
    prices: {
      regular: { type: 'regular', pricePerGallon: 4.65, updatedAt: now },
      premium: { type: 'premium', pricePerGallon: 5.05, updatedAt: now },
    },
  },
  {
    id: 'st-5',
    name: 'Oakland Crossing Fuel',
    address: '500 Broadway, Oakland, CA',
    lat: 37.8044,
    lng: -122.2712,
    prices: {
      regular: { type: 'regular', pricePerGallon: 3.95, updatedAt: now },
      midgrade: { type: 'midgrade', pricePerGallon: 4.15, updatedAt: now },
      premium: { type: 'premium', pricePerGallon: 4.45, updatedAt: now },
      diesel: { type: 'diesel', pricePerGallon: 4.25, updatedAt: now },
    },
  },
  {
    id: 'st-6',
    name: 'Castro Fuel Depot',
    address: '400 Castro St, San Francisco, CA',
    lat: 37.7609,
    lng: -122.435,
    prices: {
      regular: { type: 'regular', pricePerGallon: 4.75, updatedAt: stale },
    },
  },
  {
    id: 'st-7',
    name: 'Presidio Gateway Gas',
    address: '100 Lincoln Blvd, San Francisco, CA',
    lat: 37.7989,
    lng: -122.4662,
    prices: {
      regular: { type: 'regular', pricePerGallon: 4.55, updatedAt: now },
      diesel: { type: 'diesel', pricePerGallon: 4.95, updatedAt: now },
    },
  },
  {
    id: 'st-8',
    name: 'No-Price Test Station',
    address: '1 Unknown Way, San Francisco, CA',
    lat: 37.77,
    lng: -122.41,
    prices: {},
  },
]
