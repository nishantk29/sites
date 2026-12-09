# NYC Trains: feature map

Read this before a change, then open only the files listed for the feature.

## Test commands

| Command | What it runs | When |
|---|---|---|
| `npm run test:quick` | Vitest unit tests (decode, arrivals, PATH fallback, staleness, headers; under a second) | every change |
| `npm run check` | `scripts/guard.mjs`: repeat-mistake checks on what users see (`public/`, `src/`) | every change |
| `npm run test:e2e` | Playwright at 390 and 1280 px, light and dark (needs `npm run dev` on :8787) | UI changes |
| `npm run fuzz` | the Vitest suites three times in random order (seeded) | releases (CI on `v*` tags) |

## Features → files

| Feature (user's view) | Files | Tests |
|---|---|---|
| Station picker and saved stops | `public/app.js`, `public/index.html`, `public/data/stations.json` | `e2e/app.spec.js` |
| Board endpoint `GET /api/board?ids=` (max 8), `/api/health` | `src/worker.js`, `src/lib/board.js` | `unit/logic.test.js`, `unit/headers.test.js` |
| Subway and LIRR live arrivals (GTFS-realtime) | `src/lib/feeds.js`, `src/lib/decode.js`, `src/lib/arrivals.js`, `src/lib/gtfs-realtime.gen.js` (generated) | `unit/logic.test.js` |
| PATH live times with timetable fallback | `src/lib/path.js`, `public/data/path-schedule/*.json` | `unit/logic.test.js` |
| Freshness: "Updated 12 sec ago", "May not be real time" | `src/lib/staleness.js`, `public/app.js` | `unit/logic.test.js` |
| Route colours, stop names | `public/data/routes.json`, `src/data/stop-names.json`, `scripts/build-data.mjs` | `unit/logic.test.js` |
| Settings: solid bars (theme follows the system) | `public/index.html`, `public/app.js`, `public/styles.css` | `e2e/app.spec.js` |
| Tooltips on icon buttons | `public/tip.js` | `e2e/app.spec.js` |
| Security headers, caching | `src/worker.js` | `unit/headers.test.js` |
