# Current state

- Milestone: v1.8 — "share my location" feature made explicit and transparent; refresh now re-checks location fresh instead of reusing a stale one.
- Completed:
  - v1-v1.7: see git log (detour calculator, backend proxy, map view, GasBuddy/Apify integration, maxResultCount 5→20, rankPreference:DISTANCE fix for the matching bug, diagnostic logging removed after the bug was confirmed fixed with evidence).
  - v1.8 — geolocation-based search (already built since v1.4, via `resolveSearchOrigin`) was working correctly but invisibly — no UI ever showed whether "your location" or the fallback region center was actually used. Fixed:
    - `resolveSearchOrigin.ts` now returns `{ origin, usedUserLocation }` instead of a bare `LatLng` (tested — 4 passing cases including the boolean flag).
    - `App.tsx`: extracted `locateAndSearch()`, shared by the initial page-load effect and the refresh button — previously "Refresh live stations" reused the last resolved `mapCenter` and never re-checked geolocation, so moving and refreshing wouldn't update to the new position. Now every refresh re-asks for a fresh GPS reading.
    - New `locationSource` state (`'user' | 'region' | null`) and `geoDenied` state surfaced directly in the live-mode banner and the station-list heading — the UI now explicitly says "Using your current location" vs "Using {region name} (location access was denied or unavailable)".
    - Button relabeled "Update my location & refresh" to reflect what it now actually does.
- In progress: Nothing active.
- Next: user to retest in a clean session (their own `npm run dev:all`, no agent interference this time) and confirm: (1) the rankPreference fix holds — real prices show and stay shown; (2) the new location-source messaging displays correctly for both the "near you" and "fallback to region" cases.
- Known problems/blockers:
  - 20 is Google's hard per-call ceiling for Nearby Search — more than that needs multi-call pagination, not built.
  - GasBuddy data remains crowd-sourced, not verified/official — disclosed in the UI.
  - This agent caused real interference in the previous session by killing the user's own dev server on a shared port and triggering HMR reloads during live testing — noted so it isn't repeated; avoid touching port 3001 or editing files while the user is actively testing a live session.
- Latest successful verification: `npx vitest run` — 48/48 passing. `npm run build` — clean.
- Working/deployed state: Runs locally via `npm run dev:all`. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
