# Current state

- Milestone: v1.2 — backend proxy added; map view added; Places calls moved server-side.
- Completed:
  - v1: detour-calculator core logic (TDD), mock dataset, StationList/DetourCalculator/DemoBanner UI.
  - v1.1: live Places search, region config (UM-Flint, 31mi), manual price entry.
  - v1.2 (architecture correction): moved Places calls from client-side (key exposed in browser) to a new `server/index.js` Express proxy — the original research only confirmed Maps JavaScript API keys as safe for browser exposure; Places API (New) was never confirmed safe the same way, so it now follows the same server-side pattern as Routes API. Added `/api/places-nearby` and `/api/route-matrix` endpoints, a Vite dev proxy (`/api` → `localhost:3001`), `routeMatrixClient.ts` (tested, not yet wired into the detour calculator's math — still uses haversine), `googleMapsLoader.ts` + `StationMap.tsx` for the interactive map (markers synced with station selection).
  - Real bug caught and fixed during this pass: `dotenv` only loads `.env` by default, not Vite's `.env.local` convention — the server silently had no key until this was found via a live test and fixed (`dotenv.config({ path: '.env.local' })`).
  - Live-tested end-to-end through the new server (not Google directly): 200 OK, real stations returned, all independently confirmed within ~25-29 miles via manual distance check (the "borderline" concern from the v1.1 test was a rough-math overestimate, not a real boundary problem).
- In progress: Nothing active.
- Next: wire `routeMatrixClient` into the detour calculator as the real distance source (currently still haversine, clearly labeled as an estimate) once a Routes API key exists. Map needs its own key (`VITE_GOOGLE_MAPS_API_KEY`, HTTP-referrer restricted) and a manual browser check (can't be unit-tested — no real browser in this environment).
- Known problems/blockers:
  - `GOOGLE_ROUTES_API_KEY` not set yet — route-matrix endpoint verified to fail gracefully (clear error, no crash), not yet tested with a real key.
  - `VITE_GOOGLE_MAPS_API_KEY` not set yet — map component built and type-checked but not visually verified in a real browser.
  - Live fuel-price data (`fuelOptions`) still intentionally not requested.
  - Key restrictions in Google Cloud Console not independently confirmed this session.
- Latest successful verification: `npx vitest run` — 25/25 passing. `npm run build` — clean. Live Places call through the new server proxy — real 200 response, 3-5 stations depending on run, all within the configured radius. Route-matrix endpoint confirmed to return a clean error (not a crash) when its key is absent.
- Working/deployed state: Runs locally via `npm run dev:all` (starts both Vite and the API server; `npm run dev` alone only starts Vite, map/live-search calls will fail without the server). Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
