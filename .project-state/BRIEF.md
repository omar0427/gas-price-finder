# Brief

## Problem
CONFIRMED: Drivers want to know whether driving to a cheaper gas station actually saves money once the extra driving (fuel + time) is accounted for — not just "which station is cheapest."

## Target user
CONFIRMED: Primary — the developer, as a college portfolio piece for IT/tech internship applications. Secondary (real-world framing) — any driver comparing nearby gas stations.

## Solution and differentiator
CONFIRMED: A web app that finds nearby stations, compares fuel prices by type, and runs a detour-cost calculator: gross savings minus estimated extra fuel cost from the detour, factoring in only the *incremental* round-trip miles beyond a defined "convenient alternative" station — not the full distance to the cheaper station. The detour calculator is the differentiator; station-finding alone is commodity.

## Non-goals (v1)
- No user accounts, no persisted favorites, no database.
- No live Google Maps Platform data in v1 — demo/mock data only (see below).
- No real driving-route geometry in v1 — straight-line (haversine) distance, clearly labeled as an estimate.

## Scope approval
CONFIRMED — approved 2026-10-12. Two-phase build:
- **v1 (built, this session):** fully mocked data, no external APIs, no backend. Real detour-calculator logic with full edge-case handling and automated tests.
- **v2 (fast-follow, after user sets up Google Cloud):** swap mock data for live Maps JavaScript API (map+markers, client-side, referrer-restricted key) and Routes API Compute Route Matrix (real driving distance, via a thin backend/serverless proxy, IP-restricted key). Live fuel-price data (`fuelOptions.fuelPrices`) is a stretch goal — it bills at Google's most expensive tier ($40/1,000 calls, only 1,000 free/month) with undocumented real-world coverage; evaluate with a small live test before committing further engineering time to it.

## Known risks (carried from research)
- Google Places `fuelOptions.fuelPrices` coverage is undocumented — may be sparse for real stations. App already handles "price unavailable" gracefully, so this degrades, doesn't break.
- Routes API needs a backend/serverless proxy (IP-restricted key) — Maps JS API does not (referrer-restricted key, safe client-side).
- Estimated cost once live: ~$0/month at portfolio-scale traffic, if station/price data is cached client-side per session rather than re-fetched on every sort/filter.

## v1.1 update — initial geographic scope
CONFIRMED — 2026-10-12: initial live search scoped to a 31-mile radius (Google's actual API maximum, 50,000m) centered on University of Michigan–Flint, Genesee County. Originally discussed as "stay inside Genesee County," then explicitly changed to "31 miles from UM-Flint" instead — the two are different shapes (the 31mi circle extends into Lapeer/Saginaw/Oakland/Shiawassee counties), and the circle-from-UM-Flint framing is what's actually implemented. `src/regions/index.ts` is structured so additional regions (other counties/cities) can be added without touching the search logic.
CONFIRMED: live search requests location/name/address only, never `fuelOptions` — matches the cost-control decision above. Users can manually enter a price they've observed at a live station to use the detour calculator; this is visibly labeled "user-entered," never presented as live Google data.
CONFIRMED (live-tested): Google's `locationRestriction` circle is not fully trusted as a hard boundary — a real test call returned at least one result at/near the edge of the radius. The app enforces the radius itself in code (`placesClient.ts`) regardless of what Google returns.

## v1.3 update — live fuel-price coverage resolved (not just flagged)
CONFIRMED (live-tested, 2026-10-12): a one-off diagnostic call requesting `fuelOptions` for 3 real Genesee-area stations (Love's Travel Stop, a Costco, Alex's Gourmet Market) returned **0 of 3 with any fuel-price data**. Re-confirmed a second time via raw-response inspection on Place Details (not just Nearby Search) — the `fuelOptions` key is completely absent from Google's JSON, not present-but-empty. This resolves the "undocumented coverage" risk with a real answer for this region: coverage is genuinely sparse, and the field bills at Google's most expensive tier for data that mostly isn't there. **Decision: live `fuelOptions` via Google is not viable for this region.**

## v1.5 update — real crowd-sourced prices added (GasBuddy via Apify)
CONFIRMED — 2026-10-12: after exhausting every other lead (OPIS, TomTom, HERE — all enterprise-only with no self-serve tier; EIA/AAA/MapQuest — averages only, never per-station; OpenStreetMap — queried the entire county, found one tagged station with a grade-availability flag, zero actual prices), the decision is to use **GasBuddy's public, crowd-sourced prices via the Apify actor `diopside~gasbuddy-prices`**, reached through our own server (Apify token server-side only, same pattern as the Google keys).

**Explicitly accepted tradeoffs, not hidden:**
- This is user-submitted data, not verified/official — a price can be wrong or stale. Every price carries GasBuddy's own `postedTime`, surfaced in the UI so staleness is visible, not asserted away.
- Scraping GasBuddy's public price pages is a ToS gray area (the actor explicitly avoids `robots.txt`-disallowed member/account pages, but does scrape public listings GasBuddy likely didn't sanction for this use).
- Google Maps JS, Places, and Routes are all **unchanged** — this only adds a fourth, independent data source for prices specifically.

**Live-tested, not assumed:** a real call against UM-Flint returned real stations (Amoco, BP, Marathon, Speedway) with real per-grade prices and timestamps — e.g. Amoco at 1324 W Court St, Flint: Regular $4.65 (matches the Michigan state average almost exactly), posted 3.4 hours before the test.

## v1.9 update — demo-only exception to "never invent prices" (branch `demo` only)
CONFIRMED — 2026-10-14, explicit user instruction: for demo purposes only, stations with no real price (no GasBuddy match, no user entry) are filled with the average of whatever real prices ARE visible, so every station has a number to show during a live demo. This is a deliberate, narrow exception to the "never invent prices" rule carried since the original spec — scoped to the `demo` git branch only, never merged into `main` automatically. Guardrails kept even within the exception: never invents a price when there are zero real prices to average from; always labeled `source: 'area-average'` and rendered visibly differently (not confused with real data); the manual-entry override remains available even on a filled estimate, so a real observed price can still replace it.

**Matching rule:** GasBuddy stations are matched to Google Places stations by geographic proximity only (within ~0.1 mi), never by name/address text. Zero matches within tolerance = station stays unpriced (user can enter a price manually). More than one match within tolerance = flagged as ambiguous and left unpriced rather than risk assigning the wrong price to the wrong station.

---
## Optional: competition mode
Not applicable — this is a portfolio project, not a competition entry. Section intentionally left out.
