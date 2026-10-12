# Current state

- Milestone: v1.3 — real driving distance wired into the actual detour calculation, with automatic fallback.
- Completed:
  - v1: detour-calculator core logic (TDD), mock dataset, StationList/DetourCalculator/DemoBanner UI.
  - v1.1: live Places search, region config (UM-Flint, 31mi), manual price entry.
  - v1.2: backend proxy (`server/index.js`), Places calls moved server-side, map view (`StationMap.tsx`).
  - v1.3: `calculateDetourWithKnownDistances` added alongside the original `calculateDetour` (both share validation logic now, `DetourResult` carries a `distanceSource: 'estimated' | 'live'` field). `resolveDetour.ts` orchestrates: try real Route Matrix distances first, fall back to the haversine estimate automatically if the live call fails for any reason (no key yet, network error, partial response). `DetourCalculator.tsx` now calls this asynchronously with a loading state, and shows which distance source was actually used.
  - End-to-end verified: started the server + Vite dev proxy together, confirmed `/api/places-nearby` returns real stations and `/api/route-matrix` returns a clean "missing key" error through the proxy (not a crash) — exactly the path `resolveDetour`'s fallback is built to handle.
- In progress: User is setting up `VITE_GOOGLE_MAPS_API_KEY` (Maps JavaScript API, HTTP-referrer restricted) and `GOOGLE_ROUTES_API_KEY` (Routes API, server-only) in Google Cloud right now.
- Next: once those two keys exist, re-run `npm run dev:all` and verify in a real browser — the map should render, and the detour calculator should show "Distance source: Google Routes (real)" instead of "Straight-line estimate" once both keys work. No code changes needed for that to happen; it activates automatically.
- Known problems/blockers:
  - Map component (`StationMap.tsx`) still not visually verified in a real browser — can't be unit-tested (no real browser in this environment).
  - Live fuel-price data (`fuelOptions`) still intentionally not requested.
  - Key restrictions in Google Cloud Console not independently confirmed this session.
- Latest successful verification: `npx vitest run` — 35/35 passing (includes a component test proving the UI actually falls back to the estimated path when live routing fails, not just the underlying logic). `npm run build` — clean. Full server+Vite dev-proxy smoke test — both endpoints respond correctly end-to-end.
- Working/deployed state: Runs locally via `npm run dev:all`. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
