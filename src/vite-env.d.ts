/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Server-side only now (read by server/index.js) — kept here only for the key's
   * historical name; no client code reads this anymore. */
  readonly VITE_GOOGLE_PLACES_API_KEY?: string
  /** The only Google key actually exposed to the browser — must be HTTP-referrer restricted
   * to Maps JavaScript API only. */
  readonly VITE_GOOGLE_MAPS_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
