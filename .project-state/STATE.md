# Current state

- Milestone: v1.10 (main) — Costco/Sam's Club/BJ's gas stations no longer missing from results. `demo` branch (v1.9, not merged into main) still holds the math-accuracy fix and the demo-only average-price fallback — see that branch's own history.
- Completed:
  - v1-v1.7: see git log (detour calculator, backend proxy, map view, GasBuddy/Apify integration, maxResultCount 5→20, rankPreference:DISTANCE fix for the matching bug, diagnostic logging removed after the bug was confirmed fixed with evidence).
  - v1.8 — geolocation-based search (already built since v1.4, via `resolveSearchOrigin`) was working correctly but invisibly — no UI ever showed whether "your location" or the fallback region center was actually used. Fixed:
    - `resolveSearchOrigin.ts` now returns `{ origin, usedUserLocation }` instead of a bare `LatLng` (tested — 4 passing cases including the boolean flag).
    - `App.tsx`: extracted `locateAndSearch()`, shared by the initial page-load effect and the refresh button — previously "Refresh live stations" reused the last resolved `mapCenter` and never re-checked geolocation, so moving and refreshing wouldn't update to the new position. Now every refresh re-asks for a fresh GPS reading.
    - New `locationSource` state (`'user' | 'region' | null`) and `geoDenied` state surfaced directly in the live-mode banner and the station-list heading — the UI now explicitly says "Using your current location" vs "Using {region name} (location access was denied or unavailable)".
    - Button relabeled "Update my location & refresh" to reflect what it now actually does.
  - v1.10 (main) — fixed Costco missing from Flint results. Root cause, confirmed live: `rankPreference: DISTANCE` (the v1.7 fix) returns only the N physically-closest stations; in dense downtown Flint, 20+ small stations are all within ~2mi, so the real Costco (5.76mi away) never made the top-20 cut even though it's well within the 31mi search radius. Fixed in `server/index.js`'s `/api/places-nearby`: added `searchWarehouseClubStations()`, a parallel Text Search (`places:searchText`) for "Costco gas station" / "Sam's Club gas station" / "BJ's gas station" using `locationBias` with the same raw lat/lng, filtered by the same haversine distance boundary already enforced on the main query, and merged into the response deduped by place ID. Live-verified: Costco (both the real Flint location and one in Auburn Hills, both within 31mi) and two Sam's Club locations now appear with zero duplicates; BJ's correctly stays excluded since the nearest real BJ's is 46+ miles away — confirming the distance boundary is still honestly enforced, not bypassed for these chains.
- In progress: Nothing active.
- Next: user to retest in a clean session (their own `npm run dev:all`) and confirm Costco/Sam's Club now show up near Flint; decide whether/when to merge `demo` branch's math-accuracy fix into `main` (it's currently demo-only due to being bundled with the explicitly-scoped average-price-fallback request, not because the math fix itself needs to stay demo-only).
- Known problems/blockers:
  - 20 is Google's hard per-call ceiling for Nearby Search — more than that needs multi-call pagination, not built.
  - GasBuddy data remains crowd-sourced, not verified/official — disclosed in the UI.
  - The warehouse-club merge adds up to 3 extra Places Text Search calls per `/api/places-nearby` request (one per chain) — small, bounded cost increase, not currently cached.
  - This agent caused real interference in the previous session by killing the user's own dev server on a shared port and triggering HMR reloads during live testing — noted so it isn't repeated; avoid touching port 3001 or editing files while the user is actively testing a live session.
- Latest successful verification: `npx vitest run` — 48/48 passing (main). `npm run build` — clean. Live-verified the warehouse-club merge directly against the Places API in an isolated test instance (not the user's own running session).
- Working/deployed state: Runs locally via `npm run dev:all`. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
