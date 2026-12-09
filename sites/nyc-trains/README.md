# nyc-trains

Live arrivals for NYC subway, LIRR and PATH stations, phone first. Served by one Cloudflare Worker at https://nyctrains.hatethespurs.com.

## How it works
- `src/worker.js` serves the static app from `public/` and one endpoint, `GET /api/board?ids=<station ids>` (max 8).
- For each request it fetches and decodes only the GTFS-realtime feeds those stations need (`src/lib/feeds.js`). Decoded feeds are cached in the edge Cache API for 20 s and whole responses for 10 s, so most requests do no protobuf work.
- PATH has no official real-time feed. The Worker reads the unofficial `ridepath.json` behind panynj.gov; when that fails or is more than 10 minutes old it falls back to the static PATH GTFS timetable (`public/data/path-schedule/<CODE>.json`). Each card says whether it is **Live** or **Scheduled**.
- Freshness: every live card shows "Updated 12 sec ago" (or "2 min ago"). MTA cards show a "May not be real time" banner after 60 s (MTA data terms); PATH after 120 s because its feed only refreshes each station about once a minute.
- If one feed fails, only the cards that depend on it say "Couldn’t get times for this stop. Trying again."
- Route colours come from MTA's published `routes.txt` (subway and LIRR) and from the PATH feed.

## Data and terms
- Subway and LIRR: MTA GTFS and GTFS-realtime (https://api.mta.info). No API key is needed. Data is redistributed as obtained; the app does not claim MTA endorsement and says so in its footer.
- PATH: Port Authority of NY & NJ. Live times from the unofficial `ridepath.json`; schedules from the PATH GTFS published via the Mobility Database (feed mdb-517). The bundled PATH timetable is valid 2025-05-22 to 2026-06-01 (still the latest Mobility Database mdb-517 feed as of 2026-11-20) and is labelled as an older timetable when shown.

## Develop
```
npm ci
npm run data     # rebuild public/data from the static GTFS zips (cached in .gtfs-cache/)
npm test         # vitest unit tests (decode, arrivals, PATH fallback, staleness, partial failure)
npm run dev      # wrangler dev on :8787
BASE_URL=http://127.0.0.1:8787 npm run e2e   # Playwright: 390 and 1280 px, light and dark
node scripts/bench-cpu.mjs                   # local CPU estimate per feed
```
Playwright uses the system Chrome at `/usr/bin/google-chrome` (override with `CHROME_PATH`).

## Limits
Designed for the Workers Free plan (10 ms CPU per request, 100k requests/day). See NOTES.md for measurements and deploy history.
