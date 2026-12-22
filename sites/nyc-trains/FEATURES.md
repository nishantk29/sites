# NYC Trains: feature map

Read this before a change, then open only the files listed for the feature.

## Test commands

| Command | What it runs | When |
|---|---|---|
| `npm run test:quick` | Vitest unit tests (decode, arrivals, live train placement, `/api/trains`, PATH fallback, staleness, headers; under a second) | every change |
| `npm run check` | `scripts/guard.mjs`: repeat-mistake checks on what users see (`public/`, `src/`) | every change |
| `npm run test:e2e` | Playwright at 390 and 1280 px, light and dark (needs `npm run dev` on :8787) | UI changes |
| `npm run fuzz` | the Vitest suites three times in random order (seeded) | releases (CI on `v*` tags) |

## Features → files

| Feature (user's view) | Files | Tests |
|---|---|---|
| Station picker and saved stops | `public/app.js`, `public/index.html`, `public/data/stations.json` | `e2e/app.spec.js` |
| Board endpoint `GET /api/board?ids=` (max 8), `/api/health`; an id no longer in stations.json gets an "unknown" card, the rest still load | `src/worker.js`, `src/lib/board.js` | `unit/logic.test.js`, `unit/headers.test.js`, `unit/audit.test.js` |
| Subway and LIRR live arrivals (GTFS-realtime); Uptown/Downtown, own direction names for the 7, L, G and shuttles, LIRR split Westbound/Eastbound | `src/lib/feeds.js`, `src/lib/decode.js`, `src/lib/arrivals.js`, `src/lib/gtfs-realtime.gen.js` (generated) | `unit/logic.test.js`, `unit/audit.test.js` |
| PATH live times with timetable fallback (also when a live row is empty or untimed) | `src/lib/path.js`, `src/lib/board.js`, `public/data/path-schedule/*.json` | `unit/logic.test.js`, `unit/audit.test.js` |
| Freshness: "Updated 12 sec ago", "May not be real time" | `src/lib/staleness.js`, `public/app.js` | `unit/logic.test.js` |
| Route colours, stop names | `public/data/routes.json`, `src/data/stop-names.json`, `scripts/build-data.mjs` | `unit/logic.test.js` |
| Line bullets with readable text (4.5:1) on every line colour | `public/contrast.js`, `public/app.js` | `unit/audit.test.js` |
| Line pages `/line/<key>`: every station on a subway, LIRR or PATH line in order, branches, "some trains", skips; tap a station to save it; bullets on cards and in the picker link here | `public/line.html`, `public/line.js`, `public/shared.js`, `public/data/lines.json`, `scripts/build-lines.mjs`, `scripts/lines-lib.mjs`, `src/worker.js` | `unit/lines.test.js`, `e2e/lines.spec.js` |
| Nearby map on Add stop: "Use my location" (opt-in), nearest subway, LIRR and PATH on a self-drawn SVG map with a numbered list; "Show these on a map" for a search | `public/near.js`, `public/map.js`, `public/data/shapes.json`, `scripts/build-shapes.mjs`, `scripts/shapes-lib.mjs`, `public/index.html` | `unit/map.test.js`, `e2e/near.spec.js` |
| Map of every station (`/#map`, the Map tab): MapLibre GL JS on OpenFreeMap tiles (light and dark styles), station symbols by route, line shapes, saved stops ringed, tile-failure fallback, Near me (opt-in), find a station, tap for the next three trains with Add stop / Remove stop | `public/map-view.js` (MapLibre layers, input), `public/mapgeo.js` (pure: styles, features, bounds, label ranks, find, hit test), `public/vendor/maplibre-gl/` (copied by `scripts/vendor-maplibre.mjs`), `public/data/shapes.json`, `src/worker.js` (CSP), `public/app.js` (panel, view switch), `public/index.html` | `unit/mapgeo.test.js`, `unit/headers.test.js`, `e2e/browse.spec.js` |
| Live trains on the Map tab: every subway train drawn on the map and moving along the real track between stops (positions estimated from GTFS-realtime arrival times; each train is driven towards its estimated place, so a refresh changes its speed and never its place, and a held train or a quiet feed eases to a stop; step updates under reduced motion; redrawn less often over the whole city and paused when the tab is hidden); tap a train for its line, destination and next stops; status line ("412 trains on 24 lines, live."); line picker (remembered, fetches only the feeds it needs); 3D view (remembered): tilt and rotate, buildings from zoom 14 under our lines, raised train markers, pixel ratio capped; offline or failing: the last trains stay on the map with "Offline. Trains as of 9:41 AM." | `public/train-layer.js` (fetch, keep last answer, canvas drawing, hit test), `public/motion.js` (pure: each train's plan, target and drive), `public/trains.js` (pure: track between stops, status text), `public/map-view.js` (3D, picker, train card), `public/data/segments.json` + `scripts/build-segments.mjs` + `scripts/segments-lib.mjs` (track between consecutive stops, running times, previous stop per line), `src/lib/trips.js` (trip decoder), `src/worker.js` (`GET /api/trains?feeds=`, 15 s edge cache per feed and per answer) | `unit/motion.test.js` (10 minutes of answers from `test/feed-sim.mjs`), `unit/trains.test.js`, `e2e/live-map.spec.js` (WebKit, recorded NQRW feed) |
| Bike share on the map: **Bikes** (remembered) shows every dock with bikes (blue) or none (paper), counts from zoom 15; tap a dock for bikes, e-bikes and free docks ("as of" when stale or failing), Save dock (up to 4, shown on Your stops with live counts); with Bikes on, Near me opens the nearest dock that has a bike and Find a station also finds docks. `GET /api/bikes/docks` (names and places, cached an hour, versioned by content) and `GET /api/bikes` (4 numbers per dock, cached 30 s) | `public/bike-layer.js`, `public/docks.js`, `src/lib/bikes.js`, `src/worker.js`, `public/map-view.js`, `public/app.js` | `unit/bikes.test.js`, `e2e/bikes.spec.js` |
| Open in… (station card and dock card): directions in Citymapper, Transit, Google Maps, Apple Maps and Moovit from your location, or from a start you pick ("Start trips here", kept for this visit only); app-scheme links fall back to the app's web page when it is not installed; no tracking parameters | `public/handoff.js`, `public/app.js`, `public/map-view.js` | `unit/bikes.test.js`, `e2e/bikes.spec.js` |
| Typefaces: Barlow Semi Condensed for headings and direction labels, Barlow for everything else, train bullets on the map included (station names on the map use the basemap's own font). Latin subsets served from the site, SIL OFL 1.1 | `public/fonts/`, top of `public/styles.css`, `public/train-layer.js` | `unit/fonts.test.js` |
| Three tabs (Your stops, Stations, Map) with hash routing (`#stops`, `#stations`, `#map`), remembered; Stations and Map side by side from 1000px. In the Map tab the map takes the room (up to 110rem wide, full height) beside a 20rem side column from 1000px, with Lines, Bikes and the key on the map's bottom edge (17rem from 768px, with them under the map). A picked stop, dock or train shows in one details panel: under the map on a phone, in the side column in place of the list from 768px, never over the map | `public/index.html`, `public/app.js` (`showView`, `go`), `public/styles.css` | `e2e/browse.spec.js` |
| Stations: By station (every subway, LIRR and PATH station in its place, saved ones marked, 40 at a time, sticky search, Sort by nearest) and By line (lines ordered by location, a line's stations in running order with the nearest marked); each row has its next three trains inline (loaded for rows on screen), Show all, and one Add/Remove button | `public/browse.js`, `public/order.js`, `public/shared.js`, `public/data/lines.json` | `unit/order.test.js`, `e2e/browse.spec.js` |
| Clear all (confirm sheet) | `public/app.js`, `public/index.html` | `e2e/browse.spec.js` |
| Next three arrivals with Show all / Show fewer (state kept across refreshes; cards, station rows, map panel) | `public/app.js` (`groupsHtml`) | `e2e/browse.spec.js` |
| Back to the tab: refetch at once, 10 s request timeout, error message | `public/app.js` | `e2e/wake.spec.js` (Chrome and WebKit) |
| Help and FAQ page | `public/help.html` | `e2e/app.spec.js` |
| Tooltips on icon buttons | `public/tip.js` | `e2e/app.spec.js` |
| Security headers, caching | `src/worker.js` | `unit/headers.test.js` |

Not built (on purpose, for now): a settings screen (the theme follows the system), a service worker or offline mode, and reordering stops (they show in the order they were added).
