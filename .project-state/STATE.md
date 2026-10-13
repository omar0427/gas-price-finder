# Current state

- Milestone: v1.6 — fixed real-browser bugs: low station count and a confusing demo→live transition that looked like prices "disappearing."
- Completed:
  - v1-v1.5: see git log (detour calculator, backend proxy, map view, GasBuddy/Apify price integration with proximity matching).
  - v1.6 — **user reported two real bugs after actually opening the app in a browser**:
    1. "Prices show for 3-10 seconds then revert to needing manual entry." Root cause: `maxResultCount` was still `5` (a leftover cost-control cap from early testing). With only 5 Google stations to match against GasBuddy's independently-returned list, very few fell within the ~0.1mi matching tolerance — so after the real ~3-10s it takes for both API calls to finish, most of the small live set ended up priceless. What looked like "prices disappearing" was actually demo data (which has fake prices) showing during the load, then switching to a small, poorly-matched live set.
    2. "Not seeing all the stations I see on Google Maps." Same root cause — same `maxResultCount: 5` cap.
  - Fix: raised `maxResultCount` to **20** (Google's actual hard per-call maximum for Nearby Search) in `src/regions/index.ts`. Live-verified: 20 Google stations returned (was 5), 25 GasBuddy candidates available to match against (unchanged, already at the server's cap) — much better overlap.
  - Added an explicit "Loading real stations near you…" banner shown only during the initial demo→live transition, so that swap reads as an intentional loading state instead of looking like data vanished.
  - Note: a request-staleness guard (`latestSearchId`/`isStale`/`didInitialSearch` refs in `App.tsx`) was already present protecting against React StrictMode's dev-only double-effect-invocation — confirmed correct, not the cause of either reported bug, left as-is.
- In progress: Nothing active.
- Next: user to reload the app and confirm both fixes hold in the real browser — more stations visible, and a clearer loading state instead of a confusing flash.
- Known problems/blockers:
  - 20 is Google's hard per-call ceiling — if the user wants more than that (Google Maps' consumer app shows more via scrolling/pagination), that requires building multi-call pagination, not yet done.
  - GasBuddy data remains crowd-sourced, not verified/official — disclosed in the UI.
  - Map visual rendering still not independently confirmed by this agent (no browser in this environment) — but now confirmed working by the user's own real-browser testing, which is what surfaced these two bugs.
- Latest successful verification: `npx vitest run` — 48/48 passing (no regressions). `npm run build` — clean. Live-verified both endpoints with the new cap: Places returns 20 stations, GasBuddy returns 25 candidates.
- Working/deployed state: Runs locally via `npm run dev:all`. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
