import { describe, it, expect } from 'vitest'
import { resolveSearchOrigin } from './resolveSearchOrigin'
import { UM_FLINT_31MI } from '../regions'

describe('resolveSearchOrigin', () => {
  it('returns the region center when no user location is available', () => {
    expect(resolveSearchOrigin(null, UM_FLINT_31MI)).toEqual(UM_FLINT_31MI.center)
  })

  it('returns the user location when it falls within the region radius', () => {
    const nearby = { lat: 43.02, lng: -83.69 } // ~0.1mi from UM-Flint, well within 31mi
    expect(resolveSearchOrigin(nearby, UM_FLINT_31MI)).toEqual(nearby)
  })

  it('falls back to the region center when the user location is outside the radius', () => {
    const farAway = { lat: 37.7749, lng: -122.4194 } // San Francisco — nowhere near Genesee County
    expect(resolveSearchOrigin(farAway, UM_FLINT_31MI)).toEqual(UM_FLINT_31MI.center)
  })

  it('treats a point right at the edge of the radius as within bounds', () => {
    // ~30 miles north of UM-Flint, inside the 31mi cap
    const edgeCase = { lat: 43.45, lng: -83.69 }
    expect(resolveSearchOrigin(edgeCase, UM_FLINT_31MI)).toEqual(edgeCase)
  })
})
