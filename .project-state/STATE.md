# Current state

- Milestone: v1 MVP built and verified (demo-mode, no external dependencies).
- Completed: Detour-calculator core logic (TDD, 9 tests passing, covers invalid MPG/gallons, missing prices, zero-detour-floor, worth-it/not-worth-it). Mock station dataset (8 stations, intentionally includes one with no price data to exercise the missing-price path). StationList + DetourCalculator + DemoBanner components. App wiring. Production build verified clean (`npm run build`). Dev server smoke-tested (boots, serves correct HTML, `main.tsx` resolves 200).
- In progress: Nothing active.
- Next: User to open the app locally (`npm run dev`) and try it for real. Then, when ready: Google Cloud setup (project, billing, API key, restrictions) for the v2 fast-follow (live map + Route Matrix; evaluate live fuel-price coverage cautiously given cost).
- Known problems/blockers: None in v1. v2 is blocked on the user creating a Google Cloud project — by design, not an oversight (requires account/billing action only the user can take).
- Latest successful verification: `npx vitest run` — 9/9 passing. `npm run build` — clean, no TypeScript errors. `security-scan` checklist run manually against `src/` — no hardcoded secrets, no `dangerouslySetInnerHTML`, no `eval`. Dev server HTTP smoke check — 200 on app shell and `main.tsx`.
- Working/deployed state: Runs locally via `npm run dev`. Not deployed anywhere yet.

Update this file after each meaningful working slice. Keep it shorter than git history.
