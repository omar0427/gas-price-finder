# Current state

- Milestone: v1.9 (on `demo` branch only) — fixed a real driving-time accuracy bug; added a clearly-labeled demo-only price fallback.
- Branch structure: `main` has everything through v1.8 (geolocation transparency). `demo` branches off `main` and adds the two items below — these are intentionally NOT merged into `main` per explicit instruction, since item 2 is a demo-specific compromise on the "never invent prices" rule.
- Completed (on `demo`):
  - **Real bug found and fixed**: the UI claimed driving *time* was "from Google Routes (real)" on the live path, but the code silently used a generic 30mph guess for time even when real Google Routes duration data was already fetched and available. `routeMatrixClient.ts` always had real `minutes` per destination; `resolveDetour.ts` was only extracting `.miles` and discarding `.minutes`. Fixed: `detour.ts`'s `DetourWithKnownDistancesInput` now accepts optional `durationToAlternativeMinutes`/`durationToCheaperMinutes`; when both are present, `extraDrivingMinutesEstimate` uses the real round-trip time difference instead of deriving time from distance. `distanceAssumptionNote` now also only claims real time when real time was actually used. Proven with two "golden scenario" tests using fully hand-computed expected values (gross savings, detour cost, net savings, extra miles, extra minutes, price used) for both the real-duration and speed-estimate paths — not just internal consistency checks.
  - **New demo-only feature**: `fillMissingPricesWithAverage.ts` (tested, 6 cases) — fills any station missing a price for the selected fuel type with the average of whatever real prices ARE known among currently visible stations. Never invents a price when there are zero real prices to average from. Always marked `source: 'area-average'`, rendered distinctly in `StationList.tsx` (italic, different color, "area average estimate, not this station's real price" label) and still offers the manual-entry override even when a price is showing, specifically for `area-average` prices (confirmed via 4 component tests) — so a real observed price can still replace an estimate.
- In progress: Nothing active.
- Next: user to verify visually (map + price display) in a real browser, then decide whether/when to merge any of this into `main` — not done automatically per instruction.
- Known problems/blockers:
  - The area-average fallback is explicitly a demo compromise, not real per-station data — by design, confined to the `demo` branch.
  - 20 is still Google's hard per-call ceiling for Nearby Search.
  - GasBuddy data remains crowd-sourced, not verified/official.
- Latest successful verification: `npx vitest run` — 63/63 passing (was 48 on `main`, +15 new tests across 3 new files). `npm run build` — clean.
- Working/deployed state: Runs locally via `npm run dev:all`. Not deployed anywhere.

Update this file after each meaningful working slice. Keep it shorter than git history.
