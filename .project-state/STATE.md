# Current state

- Milestone: v1.1 — live Google Places search added (station location/name/address only), real detour calculator now usable on real locations via manual price entry.
- Completed:
  - v1: detour-calculator core logic (TDD), mock dataset, StationList/DetourCalculator/DemoBanner UI.
  - v1.1: `placesClient.ts` (Places API Nearby Search, no `fuelOptions` requested — cost control), `src/regions/` config (University of Michigan–Flint, 31mi radius — Google's actual max for one request, coordinates verified via OpenStreetMap/Nominatim, not estimated), a client-side distance filter as defense-in-depth (a real live test showed Google's `locationRestriction` returning at least one result right at/near the boundary — don't fully trust it as a hard cutoff), and manual price entry (`priceOverride.ts`) so the calculator works on live stations despite no live price data.
  - Live API call tested for real against the user's key: 200 OK, 5 real Genesee-area stations returned, confirms the integration works end-to-end.
- In progress: Nothing active.
- Next: User to try the live-search button in a running `npm run dev` session. Map view (Maps JavaScript API) and real driving distance (Routes API Compute Route Matrix) remain unbuilt — those still need their own backend proxy per the original research (Routes API keys should be IP-restricted, not browser-exposed).
- Known problems/blockers: Live fuel-price data (`fuelOptions`) still intentionally not requested — cost ($40/1,000 calls) and coverage both unverified. The Google API key's restrictions (HTTP referrer, API scoping) were not independently confirmed in this session — recommend checking Google Cloud Console directly.
- Latest successful verification: `npx vitest run` — 19/19 passing (includes a defense-in-depth test proving an out-of-radius result gets dropped even if the API returns it). `npm run build` — clean. Live API call — real 200 response, 5 stations, verified against the user's actual key (value never entered this conversation).
- Working/deployed state: Runs locally via `npm run dev`. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
