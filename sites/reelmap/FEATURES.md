# Reelmap: feature map

Read this before a change, then open only the files listed for the feature.

## Test commands

| Command | What it runs | When |
|---|---|---|
| `npm run test:quick` | typecheck + `scripts/lint.mjs` + Vitest unit and Worker tests (a few seconds) | every change |
| `npm run check` | `scripts/guard.mjs`: repeat-mistake checks (names, paths, secrets, theme switch, root scripts) | every change |
| `npm run test:e2e` | Playwright at 390 and 1280 px (plus layout checks from 320 to 1920) against local preview and mocked-live servers. `PW_BROWSER=webkit` runs it in WebKit | UI changes |
| `node scripts/shots.mjs <dir>` | WebKit screenshots of first run, home, search, title, watch sheet and settings at 320 to 1920 px, light and dark | UI changes; look at each |
| `npm run check:links` | asks each service search link if it still exists (the weekly Action runs this with `--prune`) | when editing `service-search.json` |
| `npm run fuzz` | the Vitest suites three times in random order (seeded) | releases (CI on `v*` tags) |

## Features → files

| Feature (user's view) | Files | Tests |
|---|---|---|
| Routes: home (first-run setup, then search), search, title, settings, about, not found | `src/client/router.ts`, `src/client/views/*.ts`, `src/client/main.ts`, `src/worker/app.ts` (`isAppRoute`) | `e2e/app.spec.ts` |
| First run: which services you pay for and your VPN, saved in this browser; shown on `/` until done or skipped | `src/client/views/setup.ts`, `src/client/pickers.ts`, `src/client/store.ts` (`setupDone`) | `e2e/app.spec.ts` |
| Instant search with keyboard support | `src/client/search.ts`, `src/client/api.ts` | `e2e/app.spec.ts` |
| Title page leads with the watch action: "Watch on Netflix via Japan" from your services, with the steps; your country first (no VPN), then the last country you chose, then common VPN countries | `src/shared/pick.ts`, `src/client/views/title.ts` | `pick.test.ts`, `e2e/app.spec.ts` |
| Same service under several TMDB ids (Prime Video 9 and 119) is one row: merged by identical name, lowest id wins, `Provider.ids` keeps all; Amazon Video, "with Ads" and Channel add-ons stay separate | `src/shared/normalize.ts` (`mergeProviders`), `src/shared/types.ts` (`isMineProvider`) | `normalize.test.ts`, `availability.test.ts` |
| Every service and country (closed by default), filters | `src/shared/availability.ts`, `src/client/views/title.ts`, `src/client/countries.ts` | `availability.test.ts` |
| My services (saved ids stay as TMDB ids; a saved 9 or 119 both match the merged service, ticking saves every id) | `src/client/pickers.ts`, `src/client/services-sheet.ts`, `src/client/store.ts` | `e2e/app.spec.ts` |
| Watch sheet: country, VPN, steps you tick off, the link that opens the service, and the Shortcuts recipe. No command-line commands (removed 2026-12-21) | `src/client/watch-sheet.ts`, `src/shared/watch.ts`, `docs/vpn-support.md` | `watch.test.ts` |
| Service search links, and the weekly check that drops dead ones by pull request | `src/shared/service-search.json`, `scripts/check-service-links.mjs`, `.github/workflows/reelmap-service-links.yml` (repo root) | `service-links.test.ts`, `watch.test.ts` |
| Settings: appearance (Automatic, Light, Dark), my services, my VPN | `src/client/views/settings.ts`, `src/client/theme.ts` | `e2e/app.spec.ts`, root `scripts/theme-toggle.test.mjs` |
| Look: the front of a cinema (sign, fluted wall, light cases, red poster frames; Josefin Sans text, Stint Ultra Condensed headings), as token overrides on the shared design system | `src/client/styles.css`, `public/fonts`, `packages/nk-design-system` copied to `/ds` by `scripts/build.mjs`, `src/client/index.html` | `ds-copy.test.ts` |
| Motion: sheet slides up 240 ms, results settle with a 30 ms stagger, steps tick; reduced motion gets a cross-fade | `src/client/styles.css` | `e2e/app.spec.ts` |
| Theme: follows the device; the manual choice is on Settings and uses the family's shared `theme` cookie. No header button | `src/client/theme.ts`, header marker in `src/client/index.html` (`settings`), `packages/nk-design-system/chrome/chrome.mjs` | root `scripts/theme-toggle.test.mjs` (`CHOICE_ON_SETTINGS_PAGE`) |
| Preview mode (no TMDB token) | `src/client/preview.ts`, `src/fixtures/index.ts`, `src/client/poster.ts` | `worker.test.ts`, `e2e/app.spec.ts` |
| API proxy `/api/meta`, `/api/search`, `/api/regions`, `/api/providers`, titles | `src/worker/api.ts`, `src/worker/app.ts`, `src/shared/validate.ts`, `src/shared/normalize.ts` | `worker.test.ts`, `validate.test.ts`, `normalize.test.ts` |
| Security headers, caching | `src/worker/headers.ts`, `src/worker/app.ts` | `worker.test.ts` |
| Build and deploy layouts | `scripts/build.mjs`, `scripts/build-embedded.mjs`, `src/worker/embedded.ts`, `wrangler.jsonc` | `worker.test.ts` |
