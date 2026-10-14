import { describe, it, expect } from 'vitest'
import { fillMissingPricesWithAverage } from './fillMissingPricesWithAverage'
import type { Station } from './detour'

function station(id: string, regularPrice: number | undefined): Station {
  return {
    id,
    name: `Station ${id}`,
    address: '1 Test St',
    lat: 43.0,
    lng: -83.0,
    prices: regularPrice != null
      ? { regular: { type: 'regular', pricePerGallon: regularPrice, updatedAt: '2026-10-01T00:00:00Z' } }
      : {},
  }
}

describe('fillMissingPricesWithAverage', () => {
  it('leaves stations with a real price untouched', () => {
    const stations = [station('a', 4.0), station('b', undefined)]
    const result = fillMissingPricesWithAverage(stations, 'regular')
    expect(result[0]).toEqual(stations[0])
  })

  it('fills a missing price with the average of the known prices', () => {
    const stations = [station('a', 4.0), station('b', 6.0), station('c', undefined)]
    const result = fillMissingPricesWithAverage(stations, 'regular')
    expect(result[2].prices.regular?.pricePerGallon).toBeCloseTo(5.0, 5) // (4+6)/2
  })

  it('labels the filled-in price as an area average, never as real data', () => {
    const stations = [station('a', 4.0), station('b', undefined)]
    const result = fillMissingPricesWithAverage(stations, 'regular')
    expect(result[1].prices.regular?.source).toBe('area-average')
  })

  it('does not mutate the input stations', () => {
    const stations = [station('a', 4.0), station('b', undefined)]
    fillMissingPricesWithAverage(stations, 'regular')
    expect(stations[1].prices.regular).toBeUndefined()
  })

  it('leaves stations unpriced when there is no known price to average from at all', () => {
    const stations = [station('a', undefined), station('b', undefined)]
    const result = fillMissingPricesWithAverage(stations, 'regular')
    expect(result[0].prices.regular).toBeUndefined()
    expect(result[1].prices.regular).toBeUndefined()
  })

  it('only fills the requested fuel type, leaving other fuel types alone', () => {
    const withDiesel: Station = {
      ...station('c', undefined),
      prices: { diesel: { type: 'diesel', pricePerGallon: 5.5, updatedAt: '2026-10-01T00:00:00Z' } },
    }
    const stations = [station('a', 4.0), withDiesel]
    const result = fillMissingPricesWithAverage(stations, 'regular')
    expect(result[1].prices.regular?.pricePerGallon).toBeCloseTo(4.0, 5)
    expect(result[1].prices.diesel?.pricePerGallon).toBe(5.5) // untouched
  })
})
