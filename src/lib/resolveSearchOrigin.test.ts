import { describe, it, expect } from 'vitest'
import { resolveSearchOrigin } from './resolveSearchOrigin'
import { UM_FLINT_31MI } from '../regions'

describe('resolveSearchOrigin', () => {
  it('returns the region center and usedUserLocation=false when no user location is available', () => {
    const result = resolveSearchOrigin(null, UM_FLINT_31MI)
    expect(result.origin).toEqual(UM_FLINT_31MI.center)
    expect(result.usedUserLocation).toBe(false)
  })

  it('returns the user location and usedUserLocation=true when it falls within the region radius', () => {
    const nearby = { lat: 43.02, lng: -83.69 } // ~0.1mi from UM-Flint, well within 31mi
    const result = resolveSearchOrigin(nearby, UM_FLINT_31MI)
    expect(result.origin).toEqual(nearby)
    expect(result.usedUserLocation).toBe(true)
  })

  it('falls back to the region center and usedUserLocation=false when the user location is outside the radius', () => {
    const farAway = { lat: 37.7749, lng: -122.4194 } // San Francisco — nowhere near Genesee County
    const result = resolveSearchOrigin(farAway, UM_FLINT_31MI)
    expect(result.origin).toEqual(UM_FLINT_31MI.center)
    expect(result.usedUserLocation).toBe(false)
  })

  it('treats a point right at the edge of the radius as within bounds', () => {
    // ~30 miles north of UM-Flint, inside the 31mi cap
    const edgeCase = { lat: 43.45, lng: -83.69 }
    const result = resolveSearchOrigin(edgeCase, UM_FLINT_31MI)
    expect(result.origin).toEqual(edgeCase)
    expect(result.usedUserLocation).toBe(true)
  })
})
