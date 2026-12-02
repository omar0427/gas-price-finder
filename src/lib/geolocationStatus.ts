/** Turns a browser GeolocationPositionError (or a pre-check failure) into a specific,
 * human-readable reason, so the UI never shows a generic "location failed". */
export function describeGeolocationError(err: { code: number; message?: string }): string {
  const detail = err.message ? ` (${err.message})` : ''
  switch (err.code) {
    case 1:
      return `Location permission denied${detail}. Allow location for this site in your browser/phone settings, then press Refresh.`
    case 2:
      return `Your device could not determine its position${detail}. Check that Location Services are on.`
    case 3:
      return `Timed out waiting for your location${detail}.`
    default:
      return `Location error code ${err.code}${detail}.`
  }
}

/** Reasons we can't even ask for location, checked before calling getCurrentPosition. */
export function geolocationPrecheck(env: { hasGeolocation: boolean; isSecureContext: boolean }): string | null {
  if (!env.isSecureContext) return 'Location needs a secure (https) page; this page is not a secure context.'
  if (!env.hasGeolocation) return 'This browser does not support location (navigator.geolocation is missing).'
  return null
}
