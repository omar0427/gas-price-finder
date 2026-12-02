import { describe, it, expect } from 'vitest'
import { findFeaturedStations } from './featuredStations'
import type { Station } from './detour'

const user = { lat: 43.0, lng: -83.7 }

function station(id: string, lat: number, price?: number, source?: 'area-average' | 'gasbuddy'): Station {
  return {
    id,
    name: id,
    address: '',
    lat,
    lng: -83.7,
    prices: price == null ? {} : { regular: { type: 'regular', pricePerGallon: price, updatedAt: '2026-10-01T00:00:00Z', source } },
  }
}

describe('findFeaturedStations', () => {
  it('returns nulls for an empty list', () => {
    expect(findFeaturedStations([], 'regular', user)).toEqual({ cheapest: null, closest: null })
  })

  it('picks the lowest real price and the shortest distance independently', () => {
    const stations = [station('near-pricey', 43.001, 3.5), station('far-cheap', 43.05, 3.1), station('mid', 43.02, 3.3)]
    const { cheapest, closest } = findFeaturedStations(stations, 'regular', user)
    expect(cheapest?.station.id).toBe('far-cheap')
    expect(closest?.station.id).toBe('near-pricey')
  })

  it('never treats an area-average estimate as the cheapest price', () => {
    const stations = [station('estimate', 43.01, 2.0, 'area-average'), station('real', 43.02, 3.2, 'gasbuddy')]
    expect(findFeaturedStations(stations, 'regular', user).cheapest?.station.id).toBe('real')
  })

  it('has no cheapest when no station has a real price, but still has a closest', () => {
    const stations = [station('a', 43.01), station('b', 43.02, 3.0, 'area-average')]
    const { cheapest, closest } = findFeaturedStations(stations, 'regular', user)
    expect(cheapest).toBeNull()
    expect(closest?.station.id).toBe('a')
  })

  it('breaks a price tie by distance', () => {
    const stations = [station('far', 43.05, 3.0), station('near', 43.01, 3.0)]
    expect(findFeaturedStations(stations, 'regular', user).cheapest?.station.id).toBe('near')
  })
})
