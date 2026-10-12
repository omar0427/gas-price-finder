# Current state

- Milestone: v1.4 — default-location bug fixed, UI contrast overhaul, map-click logic bug fixed. Fuel-price source decision still needs the user to create a third-party account.
- Completed:
  - v1-v1.3: see git log (detour calculator, backend proxy, map view, live-distance fallback, both API keys live-verified, fuel-price coverage resolved as not viable via Google).
  - v1.4 — **root-caused and fixed the San Francisco default**: `dataMode` started as `'demo'` and the demo fallback location was literally SF coordinates in `mockStations.ts`. Fixed two ways: (1) relocated all demo station data to real Genesee County coordinates (verified against the county's actual bounding box), (2) added an on-load effect that tries the user's real geolocation, uses it only if `resolveSearchOrigin()` (tested) confirms it's inside our 31-mile region, otherwise falls back to the UM-Flint center — either way a live search now runs automatically on page load instead of requiring a button click.
  - v1.4 — **UI contrast root-caused and fixed**: `index.css` had `color-scheme: light dark` with no explicit background/text color set anywhere, so the page silently flipped to a dark background on OS dark-mode while all component CSS assumed white — real contrast failure, not a preference issue. Committed to one explicit light theme (`color-scheme: light`, explicit colors everywhere), replaced borderline-contrast grays (`#888` was failing WCAG AA against white), added visible card backgrounds/borders to station rows, controls, and the detour card.
  - v1.4 — **real logic bug fixed**: map marker clicks used `cheaperId ? setCheaperId(id) : setAlternativeId(id)`, which meant once both stations were set once, every future marker click only ever updated "cheaper," with no way to pick a new "alternative" from the map. Now mirrors the station list's two-step logic.
  - Fuel-price data sources researched directly (not guessed): Google Places (tested, 0% coverage here), EIA (free, government, but state/city averages only — no per-station data, doesn't cover Genesee County specifically), GasBuddy (no public self-serve API), and commercial aggregators like Zylalabs' Gas Price Locator API (real per-station data, free 7-day/50-request trial, then $49.99/mo minimum).
- In progress: Nothing active in this pass.
- Next: **needs the user to create a free trial account** with a commercial fuel-price API (e.g. Zylalabs) to test real coverage for Genesee County stations before any paid commitment — this requires an email/account signup that can't be done on the user's behalf. Separately, the map still needs a human's eyes in a real browser to confirm the contrast/layout changes actually look right.
- Known problems/blockers:
  - No free, zero-cost, per-station live fuel-price source exists for this region — user-entered prices remain the only zero-cost real-price mechanism.
  - Map visual rendering not confirmed in a real browser (no browser available in this environment).
  - Google key restrictions in Cloud Console still not independently audited.
- Latest successful verification: `npx vitest run` — 39/39 passing (includes 4 new tests for `resolveSearchOrigin`). `npm run build` — clean. Full server+proxy re-verified live after all changes — `/api/places-nearby` and `/api/route-matrix` both still return real data.
- Working/deployed state: Runs locally via `npm run dev:all`. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
