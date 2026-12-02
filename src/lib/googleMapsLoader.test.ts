import { describe, it, expect } from 'vitest'
import { buildGoogleMapsScriptUrl } from './googleMapsLoader'

describe('buildGoogleMapsScriptUrl', () => {
  it('includes the provided API key', () => {
    const url = buildGoogleMapsScriptUrl('test-key-123')
    expect(url).toContain('key=test-key-123')
  })

  it('points at the official Google Maps JS endpoint', () => {
    const url = buildGoogleMapsScriptUrl('test-key-123')
    expect(url.startsWith('https://maps.googleapis.com/maps/api/js?')).toBe(true)
  })

  it('requests the marker library', () => {
    const url = buildGoogleMapsScriptUrl('test-key-123')
    expect(url).toContain('libraries=marker')
  })
})

describe('buildGoogleMapsScriptUrl async loading', () => {
  it('uses Google-recommended loading=async with a callback', () => {
    const url = buildGoogleMapsScriptUrl('k')
    expect(url).toContain('loading=async')
    expect(url).toContain('callback=')
  })
})
