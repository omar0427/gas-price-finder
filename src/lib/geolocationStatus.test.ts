import { describe, it, expect } from 'vitest'
import { describeGeolocationError, geolocationPrecheck } from './geolocationStatus'

describe('describeGeolocationError', () => {
  it('names each W3C error code specifically', () => {
    expect(describeGeolocationError({ code: 1, message: 'User denied Geolocation' })).toMatch(/permission denied.*User denied/i)
    expect(describeGeolocationError({ code: 2 })).toMatch(/could not determine/i)
    expect(describeGeolocationError({ code: 3 })).toMatch(/timed out/i)
    expect(describeGeolocationError({ code: 9 })).toMatch(/code 9/)
  })
})

describe('geolocationPrecheck', () => {
  it('flags insecure contexts and missing API, passes otherwise', () => {
    expect(geolocationPrecheck({ hasGeolocation: true, isSecureContext: false })).toMatch(/secure/)
    expect(geolocationPrecheck({ hasGeolocation: false, isSecureContext: true })).toMatch(/not support/)
    expect(geolocationPrecheck({ hasGeolocation: true, isSecureContext: true })).toBeNull()
  })
})
