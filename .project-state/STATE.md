# Current state

- Milestone: v1.3 complete and live-verified — both new API keys work; real Routes distance confirmed end-to-end; live fuel-price coverage question resolved with a real answer (not viable for this region).
- Completed:
  - v1-v1.3: see git log for full detail (detour calculator, mock data, backend proxy, map view, resolveDetour fallback orchestration — all previously logged here).
  - **Live-verified with the user's real Routes key**: `/api/route-matrix` returned real distances/durations for 2 destinations from UM-Flint (e.g. 4,333m / 379s to one point) — the detour calculator will now show "Distance source: Google Routes (real)" for genuine live calculations.
  - **Live-verified the Maps JS key**: fetched the actual Maps JavaScript script with the real key — HTTP 200, valid script content, no `InvalidKeyMapError`/`RefererNotAllowedMapError`/`ApiNotActivatedMapError` strings present.
  - **Resolved the fuel-price coverage question for real**: one-off diagnostic call against 3 real Genesee-area stations — 0 of 3 had any `fuelOptions` data. Decision made (see BRIEF.md v1.3 update): live fuel prices are not worth building for this region; demo/user-entered prices are the permanent design.
  - Caught and fixed a process-management issue during testing: a stale/ambiguous server process briefly caused a false "missing key" result; resolved by explicit PID tracking and confirming the port was actually clear before retesting — not a code bug, a test-hygiene one.
- In progress: Nothing active — this cycle of work is complete.
- Next: open `npm run dev:all` in a real browser and visually confirm the map renders (the one thing that genuinely cannot be verified from this environment — no real browser available here). Everything else has been verified by direct API calls.
- Known problems/blockers:
  - Map rendering itself (not just the key/script) still needs a human's eyes in an actual browser.
  - Key restrictions (HTTP referrer scoping, API restriction) in Google Cloud Console not independently audited — recommend a quick look to confirm they're scoped as intended, not just "it works."
- Latest successful verification: `npx vitest run` — 35/35 passing. `npm run build` — clean. Live Routes API call — real distances returned. Live Maps JS script fetch — valid, no error strings. Live fuel-price diagnostic — 0/3 coverage, informing a real product decision.
- Working/deployed state: Runs locally via `npm run dev:all`, now with both Google services fully live. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
