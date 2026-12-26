# nyc-trains

Live arrivals for NYC subway, LIRR and PATH stations, phone first. Served by one Cloudflare Worker at https://nyctrains.hatethespurs.com.

## How it works
- The live site serves files from `dist/`, which `scripts/build-dist.mjs` builds from `public/` plus a page for every station; `public/_headers` holds the security headers. Only `/api` and the `path:` and `lirr:` station links run `src/worker.js`, so page views don't count toward the daily request limit (`docs/deploying.md`).
- `src/worker.js` answers the live data, such as `GET /api/board?ids=<station ids>` (max 8).
- For each request it fetches and decodes only the GTFS-realtime feeds those stations need (`src/lib/feeds.js`). Decoded feeds are cached in the edge Cache API for 20 s and whole responses for 10 s, so most requests do no protobuf work.
- PATH has no official real-time feed. The Worker reads the unofficial `ridepath.json` behind panynj.gov; when that fails or is more than 10 minutes old it falls back to the static PATH GTFS timetable (`public/data/path-schedule/<CODE>.json`). Each card says whether it is **Live** or **Scheduled**.
- Freshness: every live card shows "Updated 12 sec ago" (or "2 min ago"). MTA cards show a "May not be real time" banner after 60 s (MTA data terms); PATH after 120 s because its feed only refreshes each station about once a minute.
- If one feed fails, only the cards that depend on it say "Couldn’t get times for this stop. Trying again."
- Route colours come from MTA's published `routes.txt` (subway and LIRR) and from the PATH feed.

## Data and terms
- Subway and LIRR: MTA GTFS and GTFS-realtime (https://api.mta.info). No API key is needed. Data is redistributed as obtained; the app does not claim MTA endorsement and says so in its footer.
- PATH: Port Authority of NY & NJ. Live times from the unofficial `ridepath.json`; schedules from the PATH GTFS published via the Mobility Database (feed mdb-517). The bundled PATH timetable is valid 2025-05-22 to 2026-06-01 (still the latest Mobility Database mdb-517 feed as of 2026-11-20) and is labelled as an older timetable when shown.

## Line pages
`/line/<key>` lists every station on one line in order (`public/line.html`, `public/line.js`). Keys: the subway route id (`F`, `6X`, `SI`), `lirr-<branch>` (`lirr-babylon`) and `path-hob-33`, `path-hob-wtc`, `path-jsq-33`, `path-nwk-wtc`. The Worker serves the page only for keys in `public/data/lines.json` and the shared 404 page otherwise.
`public/data/lines.json` (about 21 KB, 5 KB gzipped, loaded only on a line page and when the Add stop sheet opens) is built by `scripts/build-lines.mjs` with the pure logic in `scripts/lines-lib.mjs`: each trip's stop sequence is merged into one order, branches are runs served by different end stations, "some trains" marks stops under 90% of trips make, and "skips" lists stops a parallel route makes between two of this line's stops. LIRR branches show each way in from the city (Penn Station, Grand Central, Atlantic Terminal ...) before Jamaica and one run beyond it. Sources: MTA subway and LIRR GTFS (rrgtfsfeeds.s3.amazonaws.com), PATH GTFS from the Port Authority's feed on RAPID/NationalRTAP (https://rapid.nationalrtap.org/GTFSFileManagement/UserUploadFiles/14843/PATHGTFS.zip, also mirrored as Mobility Database mdb-3696; the older mdb-517 is deprecated). Station order does not depend on the timetable dates, so an expired calendar does not matter.

## Nearby map (Add stop sheet)
The "Use my location" button (never automatic: the browser's own permission prompt appears only when it is pressed) sorts the stations already on the device by distance (`nearbyStations` in `public/map.js`: 5 subway within 3 km, 2 LIRR and 2 PATH within 8 km) and draws them on a self-drawn SVG map: line drawings from `public/data/shapes.json`, no tiles, no third party. **The coordinates are used in the page only: never stored, never put in a URL, never sent to the Worker or anyone else** (`e2e/near.spec.js` checks that no request carries them). `shapes.json` (25 KB, 8.5 KB gzipped, loaded when a map is first shown) is built by `scripts/build-shapes.mjs` from the same GTFS `shapes.txt` files: Douglas-Peucker simplified (12 m subway and PATH, 30 m LIRR), shared track kept once (`scripts/shapes-lib.mjs`), packed as integer deltas. A search that matches 2 to 8 stations also offers "Show these on a map", which is how two same-named stations (DeKalb Av) show at their real places. Tapping a marker picks its row in the list; the row's button adds the stop. When location is denied or unavailable, or you are more than 10 km from every station (`isAway` in `public/order.js`), the stations around Times Square stand in and a line says so; the same goes for **Near me**, **Sort by nearest** and directions from where you are. The search stays as it was.

## Three tabs: Your stops, Stations, Map
- Three tabs, real tabs with arrow, Home and End keys: **Your stops** (cards, each showing its next three arrivals and a **Show all (n)** button, and **Clear all**, which asks first), **Stations** and **Map**. The hash names the tab (`#stops`, `#stations`, `#map`) and the last tab is remembered on the phone. From 1000px wide, Stations and Map sit side by side.
- **Stations**: **By station** lists every subway, LIRR and PATH station in its place (saved stations keep their place and only get a small **Saved** marker; 40 at a time; searchable; the search and **Sort by nearest** stay at the top). Each row shows its lines (six badges, then `+N`; LIRR branches as a count), its next three trains, **Show all (n)**, and one **Add** / **Remove** button. Arrivals load only for rows on screen, eight stations per request. **By line** lists lines nearest first once you tap **Sort by nearest** (north to south by where each line runs until then; the same note says which), and opens a line's stations in running order from `lines.json`, marking the one nearest you.
- Order: stations start from Times Square until someone taps **Sort by nearest**, then nearest first. Your stops keep the order you added them. The note above the list says which order is active, and says so when Times Square stands in for where you are. Location lives in the page only (`state.here` in `app.js`) and is never sent.
- **Map** (`/#map`, `public/map-view.js` with the pure logic in `public/mapgeo.js`) is MapLibre GL JS (BSD-3, shipped from `public/vendor/maplibre-gl/`, copied from `node_modules` by `npm run vendor`) on OpenFreeMap's free Positron (light) and Dark styles, which need a connection. Stations are circle (subway), square (LIRR) and diamond (PATH) symbols coloured by route; lines come from `public/data/shapes.json`; saved stops are ringed; the selected station is ringed in ink. Tapping a station opens the panel with its next three trains and Add stop or Remove stop. Labels use MapLibre's own collision handling, with `RANKS` in `mapgeo.js` so saved stops and big interchanges label first. Drag, pinch, wheel, the 52px zoom buttons, or the keys (arrows, plus, minus, 0, Enter on the station nearest the middle). It opens fitted to your saved stops (never tighter than 6 km across), or the whole city when you have none; the fit button shows the whole city. The map follows the site's light and dark theme. If the tiles cannot load, the stations and lines still draw on a plain background and a line says "Map tiles could not load". The map's attribution (OpenFreeMap, OpenMapTiles, OpenStreetMap) stays visible.
- There is no service worker (see FEATURES.md), so the map needs a connection for its tiles.

## Develop
```
npm ci
npm run data     # rebuild public/data from the static GTFS zips (cached in .gtfs-cache/): stations, routes, PATH timetable, then lines.json
npm run vendor   # copies MapLibre GL JS into public/vendor/maplibre-gl/ after a maplibre-gl version change
npm run data:lines  # only lines.json and shapes.json (reads stations.json); delete .gtfs-cache/ first for fresh feeds
npm test         # vitest unit tests (decode, arrivals, PATH fallback, staleness, partial failure)
npm run dev      # wrangler dev on :8787
BASE_URL=http://127.0.0.1:8787 npm run e2e   # Playwright: 390 and 1280 px, light and dark
node scripts/bench-cpu.mjs                   # local CPU estimate per feed
```
Playwright uses the system Chrome at `/usr/bin/google-chrome` (override with `CHROME_PATH`).

## Limits
Designed for the Workers Free plan (10 ms CPU per request, 100k requests/day). See NOTES.md for measurements and deploy history.
