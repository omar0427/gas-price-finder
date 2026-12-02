const CALLBACK_NAME = '__gpfMapsReady'

export function buildGoogleMapsScriptUrl(apiKey: string): string {
  // loading=async + callback is Google's recommended way to load the Maps JS API directly.
  const params = new URLSearchParams({ key: apiKey, v: 'weekly', libraries: 'marker', loading: 'async', callback: CALLBACK_NAME })
  return `https://maps.googleapis.com/maps/api/js?${params.toString()}`
}

let loadPromise: Promise<void> | null = null

/** Loads the Google Maps JS script once (singleton) and resolves when Google calls our callback,
 * i.e. when google.maps is actually ready (with loading=async, script onload is too early). */
export function loadGoogleMaps(apiKey: string): Promise<void> {
  if (typeof google !== 'undefined' && google.maps?.Map) {
    return Promise.resolve()
  }
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    ;(window as unknown as Record<string, unknown>)[CALLBACK_NAME] = () => resolve()
    const script = document.createElement('script')
    script.src = buildGoogleMapsScriptUrl(apiKey)
    script.async = true
    script.onerror = () => {
      loadPromise = null
      reject(new Error('Failed to load the Google Maps script.'))
    }
    document.head.appendChild(script)
  })
  return loadPromise
}
