export function buildGoogleMapsScriptUrl(apiKey: string): string {
  const params = new URLSearchParams({ key: apiKey, v: 'weekly', libraries: 'marker' })
  return `https://maps.googleapis.com/maps/api/js?${params.toString()}`
}

let loadPromise: Promise<void> | null = null

/** Loads the Google Maps JS script once (singleton) and resolves when window.google.maps is ready.
 * This is a browser-only side effect (DOM script injection) and is not unit-tested beyond the URL
 * it builds — verified instead via the manual dev-server/browser check. */
export function loadGoogleMaps(apiKey: string): Promise<void> {
  if (typeof google !== 'undefined' && google.maps) {
    return Promise.resolve()
  }
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = buildGoogleMapsScriptUrl(apiKey)
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load the Google Maps script.'))
    document.head.appendChild(script)
  })
  return loadPromise
}
