# Current state

- Milestone: v1.5 — real crowd-sourced fuel prices live via GasBuddy (through Apify), fully wired into the app, proximity-matched to Google Places stations with ambiguous-match protection.
- Completed:
  - v1-v1.4: see git log (detour calculator, backend proxy, map view, default-location fix, contrast overhaul, map-click bug fix).
  - v1.5 — **real prices added**: after exhausting OPIS/TomTom/HERE (enterprise-only), EIA/AAA/MapQuest (averages only), and OpenStreetMap (queried the entire county, found no real price data), settled on GasBuddy's public crowd-sourced prices via Apify's `diopside~gasbuddy-prices` actor.
  - New files: `fuelPriceProvider.ts` (replaceable interface — swapping providers later means writing one new file matching this shape, nothing else changes), `gasBuddyFuelPriceProvider.ts` (tested, calls our own server), `matchFuelPrices.ts` (tested — proximity-only matching within ~0.1mi, zero matches = unpriced, multiple matches = flagged ambiguous and left unpriced, never guessed).
  - New server endpoint `/api/fuel-prices` in `server/index.js` — Apify token server-side only (`APIFY_TOKEN`, no `VITE_` prefix), hard-capped at 25 stations per request regardless of what's requested (cost control).
  - `detour.ts`'s `FuelPrice.source` extended to include `'gasbuddy'`, surfaced distinctly in the UI (`StationList` shows "GasBuddy, updated Xh ago" vs "user-entered price").
  - App.tsx now fetches GasBuddy prices automatically alongside the Google station search on every live load/refresh; shows an ambiguous-match count when relevant; shows a separate, non-blocking error if price fetching fails while station locations still load fine.
  - Caught a real bug during setup: the user initially pasted their Apify token after the `.env.local` placeholder text instead of replacing it (twice) — caught via a 401 and length/prefix checks before any real test ran, no secret was ever printed in full.
  - Caught a second real bug: a stale server process on port 3001 from earlier testing caused one `Cannot POST /api/fuel-prices` failure — resolved by killing the port and restarting fresh, confirmed via explicit PID tracking.
  - Live-tested end-to-end multiple times: direct to the server, and through the actual Vite dev proxy — both return real stations (Amoco, BP, Marathon, Speedway) with real per-grade prices and timestamps (e.g. Amoco Regular $4.65, posted 3.4h before the test — matches the Michigan state average almost exactly).
- In progress: Nothing active.
- Next: open `npm run dev:all` in a real browser and confirm the full flow visually — map, real stations, real prices, and the detour calculator all together. This is the one thing that genuinely can't be verified from this environment.
- Known problems/blockers:
  - GasBuddy data is crowd-sourced, not verified/official — explicitly disclosed in the UI and in BRIEF.md, not hidden.
  - Scraping GasBuddy's public pages via Apify is a ToS gray area, accepted knowingly per the user's explicit decision.
  - Map visual rendering still not confirmed in a real browser.
  - Google and Apify key/token restrictions not independently audited in Cloud Console / Apify Console.
- Latest successful verification: `npx vitest run` — 48/48 passing. `npm run build` — clean. Live Apify call (real token) — real stations/prices returned, both directly against the server and through the Vite dev proxy.
- Working/deployed state: Runs locally via `npm run dev:all`. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
