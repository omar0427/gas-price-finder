# Plan

## Architecture and stack
- **Frontend:** React 19 + TypeScript + Vite. No framework router needed (single page).
- **Backend (v1):** none. **Backend (v2):** a thin serverless function (e.g. a Vercel/Netlify function) solely to proxy Google Routes API Compute Route Matrix calls with an IP-restricted key — browsers can't be meaningfully IP-restricted, and that's the mechanism Google's own docs specify for this API.
- **Database:** not needed for v1 or v2 in the current scope (no persistence requirement). Revisit only if user accounts/favorites get added later.
- **Testing:** Vitest + @testing-library/react, jsdom environment.

## Components, data flow, integrations, persistence, deployment
- `src/lib/detour.ts` — pure calculation module (haversine distance, detour math). No React dependency, fully unit-testable in isolation.
- `src/data/mockStations.ts` — demo dataset (real SF coordinates, fabricated prices), swapped for a live Places API client in v2.
- `src/components/StationList.tsx`, `DetourCalculator.tsx`, `DemoBanner.tsx` — presentation layer.
- `src/App.tsx` — wiring/state (fuel type filter, sort mode, selected alternative/cheaper station).
- Deployment (when ready): static build (`npm run build`) to Vercel/Netlify free tier. No deployment done yet.

## Major technical decisions and risks
- **Detour formula:** `extraRoundTripMiles = 2 * max(0, distanceToCheaper - distanceToAlternative)` — floors at 0 so a cheaper station that's also closer never shows a false detour penalty. This is a simplifying assumption (real roads aren't symmetric); labeled to the user as an estimate.
- **Distance source (v1):** haversine straight-line, not real driving distance. Explicitly surfaced in the UI (`distanceAssumptionNote`) per the spec's "disclose assumptions" requirement. v2 replaces this with Route Matrix.
- **Missing price data:** returns a typed `{ ok: false, reason }` result rather than throwing or silently defaulting to 0 — UI surfaces the exact reason.
- **Risk:** live fuel-price coverage from Google is unverified — see BRIEF.md known risks.

## Vertical demo slices (build order — all done this session for v1)
1. Detour calculator core logic, test-first (9 tests, all passing).
2. Mock station data.
3. Station list UI (sort/filter/select).
4. Detour calculator UI (inputs + result display + error states).
5. Wire into App shell with demo-mode banner.
6. Build/typecheck verification + dev-server smoke check.

## UI direction and core UX flow
ZIP input (cosmetic in v1, no real geocoding) → fuel-type filter + sort control → station list with per-row "set as alternative" / "set as cheaper" actions → detour calculator panel updates live with MPG/gallons inputs and a clear worth-it/not-worth-it verdict plus full breakdown.

## Approach approval
CONFIRMED — approved 2026-10-12, implemented same session.
