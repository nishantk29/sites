# NOTES

## Deploy history (times ET)
| When (2026-11-19) | Version id | Deployment id | What |
|---|---|---|---|
| 2:22 PM | c3c921e5-91fb-4ac4-9ab7-f57b7264c4ec | fe822ea3-d045-41c7-8732-69e43b23ef3f | First deploy |
| 2:22 PM | 188ff004-e34f-41eb-b7ba-a8e36198e229 | ee6111e0-a34a-4cd5-a5ac-8cc4798e8e14 | Two wider columns on desktop |
| 2:25 PM | d4f2ed9d-4485-4415-a399-7cb3dc90b25b | d17ae796-3bb0-48e3-963e-01d01c427f7a | Field-picking decoder, assets as plain strings |

Custom domain: `nyctrains.hatethespurs.com` (Workers custom domain id af76a1adac0d2e7f0f194044a6569d158106b1f0). workers.dev and preview URLs are off.

**Rollback:** redeploy the previous version id, e.g. `wrangler rollback 188ff004-e34f-41eb-b7ba-a8e36198e229` or the dashboard (Worker > Deployments > Rollback). To take the site down entirely, remove the custom domain; nothing else depends on this Worker.

### How it was deployed
The production upload went through the Cloudflare API with an OAuth session that can't send the static-assets upload token, so the deploy wraps the bundled Worker (`wrangler deploy --dry-run --outdir dist`) in a small entry module that embeds the files from `public/` as strings and provides `env.ASSETS`. The Worker code is the same. A normal `wrangler deploy` (with an API token) uses real Workers Static Assets from `wrangler.jsonc` instead; both paths pass the same Playwright suite.

## CPU (Workers Free: 10 ms per request)
Local, Node 22 on the dev box (`node scripts/bench-cpu.mjs`), field-picking decoder:
| Feed | Size | First decode in a fresh process | Warm p50 | Warm p90 | Cached JSON parse p50 |
|---|---|---|---|---|---|
| 1-7 (largest) | 179 KB | 9.4 ms | 1.5 ms | 4.9 ms | 0.6 ms |
| ACE | 112 KB | 1.5 ms | 0.5 ms | 1.2 ms | 0.3 ms |
| BDFM | 177 KB | 1.0 ms | 0.7 ms | 1.1 ms | 0.5 ms |
| NQRW | 131 KB | 0.6 ms | 0.5 ms | 1.0 ms | 0.4 ms |
| LIRR | 74 KB | 0.3 ms | 0.3 ms | 0.3 ms | 0.2 ms |
| G, JZ, L, SI | 7-25 KB | under 0.7 ms | under 0.2 ms | under 1 ms | under 0.1 ms |

Board assembly for 8 stations once feeds are decoded: p50 0.24 ms, p90 0.73 ms.
The full generated decoder was about 2x slower (1-7 feed: 19 ms first, 2.0 ms p50), which is why the Worker uses the field-picking one; a unit test checks both give identical output.

Live, from Workers analytics (`workersInvocationsAdaptive`, 2:20-2:50 PM ET on 2026-11-19, test traffic: Playwright runs plus scripted API calls; all requests, static and API):
| Version | Requests | CPU p50 | p75 | p90 | p99 | max | Errors |
|---|---|---|---|---|---|---|---|
| c3c921e5 (full decoder, base64 assets) | 165 | 1.0 ms | 1.6 ms | 8.7 ms | 22.3 ms | 44.8 ms | 0 |
| 188ff004 (same code, CSS change) | 400 | 0.8 ms | 1.4 ms | 4.3 ms | 26.5 ms | 67.1 ms | 0 |
| d4f2ed9d (field-picking decoder, string assets) | 173 | 0.35 ms | 0.54 ms | 0.91 ms | 36.6 ms | 40.2 ms | 0 |

The p99 tail is the first request in a new isolate doing a cache-miss decode while V8 is still cold. No request has failed with exceededCpu. If that ever shows up in analytics, the next step is a Cron-free fix: lower the 1-7 feed work further by splitting its cache entry per stop group, not a paid plan.

Design for the budget: only the feeds needed by the requested stations are fetched and decoded; decoded feeds are cached 20 s in the edge Cache API and in isolate memory, whole responses 10 s. A cache miss on the 1-7 feed in a brand-new isolate is the one path that can go past 10 ms; Cloudflare allows occasional overruns per isolate, and it happens at most once per feed per 20 s per data centre.

## Data
- `npm run data` rebuilds `public/data/` and `src/data/stop-names.json` from the static GTFS zips. Last run 2026-11-20 (`stations.json` `generated` date). Subway feed_version `20261028-fall-2026-pick-with-long-term-supplements` (calendar 2026-11-01 to 2027-05-15). LIRR feed_version `GO203_26`. PATH mdb-517 feed version "UTC: 22-May-2025", valid 2025-05-22 to 2026-06-01. Re-running on 2026-11-20 left the processed station, route and PATH schedule files unchanged except the generated date.
- The PATH timetable is still expired (Mobility Database latest on 2026-11-20 remains the 2025-06-06 download, valid through 2026-06-01), so scheduled PATH cards say "older PATH timetable". Refresh it when the Port Authority publishes a new GTFS (the producer URL returned HTTP 500 on 2026-11-19; the Mobility Database mirror worked).
- Station complexes: same-name subway stations within 250 m are merged (Times Sq-42 St covers 1/2/3, 7, S and N/Q/R/W). 42 St-Port Authority (A/C/E) has a different name and stays separate.

## Live trains (`/api/trains`, added 2026-12-21)
- The subway feeds carry no coordinates, only each train's next stops and times. The server sends those (`src/lib/trips.js`, max 6 stops per train, trips without a vehicle are dropped as not yet departed); the browser drives each train along the track between its previous and next stop (`public/motion.js`). When the feed no longer lists the stop a train just left, the previous stop and the hop's running time come from the static timetable (`public/data/segments.json`, `npm run data`).
- What the feeds mean, from 14 minutes of all eight recorded on 2026-12-22 (7:32 AM ET):
  - An answer's `now` is when it was made, so a cached one is up to 15 s old. Setting the clock to each answer's `now` sent every train back and forth on each refresh; the clock follows the newest of the last eight answers.
  - The time at a stop is nearer to when the train leaves: trains were first seen at the platform about 45 s earlier on the numbered lines and the L, and 30 s on the rest.
  - The lettered lines other than the L report only at stops. A train that has left a stop still reads "stopped at" it, and its next arrival is pushed on by the second until it gets there. The numbered lines and the L also report between stops.
  - Held trains: the MTA reference says the vehicle time is the last detected movement, that predictions are not updated while a train stands still, and suggests over 90 s as the sign of a stalled train. That works on the numbered lines and the L. On the other lines a held train and a late report look the same, so the map waits short of, or at, the next stop until the feed says the train got there.
  - One trip id can belong to two trains at once (9 cases on the 7), so ids carry part of the train id too.
- Payload on 2026-12-21 9:35 AM: 692 trains, 93 KB JSON, 16 KB gzipped. `segments.json` is 87 KB (28 KB gzipped) and loads only with the map.
- CPU, local Node (same method as above), trip decoder: 1-7 feed first decode 7.2 ms, warm p50 1.3 ms, p90 5.1 ms; every other feed under 0.8 ms p50. All eight feeds warm: about 3 ms. A brand-new isolate decoding all eight on a miss can pass 10 ms once per 15 s per data centre; each feed's train list and the whole answer are cached 15 s, and `?feeds=` (sent when the line picker narrows the lines) decodes less.
- Not verified live: how the estimated positions line up with real trains on the platform (checked only against the recorded fixture and one live pull).

### Which car runs where (`public/cars.js`, checked 2026-12-22)

The feed never names a train's car model, so the map draws the line's usual one and the train card lists all of them when there is more than one. Assignments change when new cars arrive (R211s are replacing older cars now), so check again before trusting this.

| Lines | Cars drawn | Also on the line | Cars to a train |
|---|---|---|---|
| 1, 6, 42 St shuttle | R62A | some R62 on the 6 | 10 (shuttle 6) |
| 3 | R62 | some R62A | 10 |
| 2, 5 / 4 | R142 / R142A | R142 on the 4 | 10 |
| 7 | R188 | | 11 |
| A / C | R211 / R179 | R179 on the A, R211 on the C | 10 / 8 |
| B, D | R68 | R68A on the B, R211 on both | 8 |
| E, F, R | R160 | | 10 |
| M, J, Z | R160 / R179 | the other of the two | 8 |
| G, Rockaway Park shuttle | R211 | | 5 |
| L | R143 | R160 | 8 |
| N, Q, W | R68 | R68A, R46 | 8 |
| Franklin Av shuttle | R68 | | 2 |
| Staten Island | R211 | | 5 |

Sources: Wikipedia, "New York City Subway rolling stock" (car lengths, train lengths and assignments) and the R211, R160, R46 pages; the fan-kept roster at sites.google.com/view/newyorkcitytransitfanpage (yard assignments, July and August 2026); MTA press releases on R211s for the Rockaway Park shuttle and the D. The 8 or 10 cars of a line that mixes lengths is the usual one, not a promise.

## Bike share (`/api/bikes`, added 2026-12-21)
- Source: the operator's public GBFS 2.3 feed (discovery `https://gbfs.citibikenyc.com/gbfs/2.3/gbfs.json`, linked from its System Data page; files on gbfs.lyft.com). Terms: the NYC Bike Share Data License Agreement (https://citibikenyc.com/data-sharing-policy): use in a product is allowed; no stand-alone redistribution of the data, no use of the service's trademarks, no implied endorsement. So the page says "bike share" and "Bikes", never the brand name, and no feed data is kept in the repo (tests use made-up docks). The Mobility Database lists the feed as CC-BY-4.0; the operator's own agreement is the stricter of the two, so that is what the app follows. Owner to confirm whether naming the brand needs written permission.
- Sizes on 2026-12-21: upstream station_information 0.8 MB and station_status 1.1 MB (2,521 docks); our dock list 145 KB (43 KB gzipped, fetched once and kept on the phone, re-fetched only when its content hash changes); counts 23 KB (6 KB gzipped) per minute while Bikes is on or docks are saved.
- CPU: each answer parses a 1 MB JSON on a cache miss (dock list once an hour, counts once per 30 s per data centre).
