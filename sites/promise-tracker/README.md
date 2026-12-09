# Policy Receipts

A public, non-partisan site that tracks a politician's **campaign platform**, **promises made in office** and **actions taken**. Every item has a status and links to the real sources behind it. Statuses are set by a person and reviewed weekly. An automated weekly job only *suggests* new evidence for review. It never changes a status. For each politician, a person approves a candidate on `/review`, which stores an overlay in KV, and the page shows it on the next load (about five minutes at most, from the page cache). No redeploy.

The code is generic. Adding a politician means adding one JSON file (see [How to add a politician](#how-to-add-a-politician)). There are no per-politician code paths. It launches with New York City Mayor Zohran Mamdani.

## Stack

- One Cloudflare Worker (`src/worker.js`, ES modules, no framework) that renders HTML on the server from bundled JSON.
- Static assets in `public/`: the shared design system copy in `public/ds/` (tokens, base and component CSS plus the Inter font; do not edit, it is synced from the shared package, see `public/ds/ds.lock`), the site stylesheet `styles.css` (tokens only), two small scripts, photos in `img/`, generated share cards in `og/` and a favicon, served through the `ASSETS` binding with `run_worker_first: true`. Because the Worker only calls `env.ASSETS.fetch(request)`, a thin entry wrapper can replace that binding later (for example with assets embedded as strings).
- Workers KV (`QUEUE` binding) holds the review queue and the weekly job's state.
- A Cron Trigger (`0 13 * * 1`, Mondays 13:00 UTC) runs the weekly job.
- No runtime dependencies. Dev dependencies: wrangler, vitest, ajv, playwright-core, `@resvg/resvg-js` and `wawoff2` (share cards).

```
data/politicians/<id>.json   one file per politician (the only thing you edit to add one)
data/sources-log.json        generated: every cited URL with its fetch time and HTTP status
data/seats/<seat>.json        who held each office, newest first (for the comparison)
data/geo/                    NYC borough outlines and ZIP codes (NYC Open Data)
data/roster/                  generated snapshot of sitting officials and seat history
data/congress/                generated votes and bills (see coverage.json)
schema/politician.schema.json, schema/seat.schema.json
scripts/                     build-registry, build-sources-log, build-og, validate, helpers
scripts/roster/               build the official roster, seat history, channels and indexes
scripts/congress/             build House/Senate roll calls and Congress.gov bills
src/worker.js                Worker entry (fetch + scheduled)
src/app.js                   routing
src/render.js                HTML pages
src/score.js                 promise score and status-as-of-date
src/charts.js                inline SVG charts (server-side, no client JS)
src/linkcheck.js             weekly dead-link check (adds review entries only)
src/filters.js               search/filter logic (mirrored by public/app.js)
src/job.js                   weekly job
src/matcher.js               deterministic keyword matcher
src/review.js                private review queue
src/overlays.js              approved changes as KV overlays (all politicians), quote check
src/photos.js                politician photos: Wikimedia Commons candidates, copied into KV on approval
src/adapters/firecrawl-search.js  optional web search (Firecrawl), off without its key
src/adapters/parallel-search.js  optional web search (Parallel), off without its key
src/ingest.js                authenticated POST /ingest (roster + legislation into KV)
src/roster-data.js           data interface for the roster and legislation layer
src/adapters/*.js            source adapters
src/generated/registry.js    generated: imports every data file
public/                      ds/ (design system), styles.css, app.js, img/, og/, favicon.svg
test/                        vitest suites + fixtures
e2e/                         Playwright checks against wrangler dev
```

## Local development

```sh
npm install
npm run build      # validates data and seats, regenerates src/generated/registry.js and data/sources-log.json, renders public/og/<id>.png
npm run dev        # wrangler dev on http://localhost:8787 (local KV is simulated)
```

Routes: `/` (home: name search `?q=`, ZIP lookup `?zip=`, borough map), `/<id>/` (tracker, including roster members), `/<id>/data.json`, `/photo/<id>` (approved photos), `/methodology/`, `/about-the-score/`, `/review` and `/review.json` (private), `POST /review/approve` (private), `POST /ingest` (authenticated data ingest), and a 404 page.

To trigger the cron locally against the real nyc.gov API:

```sh
npx wrangler dev --port 8787 --test-scheduled
node e2e/cron-local.mjs   # hits /__scheduled, then saves the run log to CRON-LOCAL-RUN.json (untracked)
```

The live review queue is behind Cloudflare Access. Local `wrangler dev` uses the same `ACCESS_*` vars from `wrangler.jsonc`, so `/review` returns 401 without a valid Access JWT. Unit tests cover authenticated queue behavior with a generated RSA key.

## Tests

```sh
npm test       # build + vitest: data/schema, matcher, adapters, weekly job, review auth, rendering, second politician, design guards, roster, ingest, legislation
npm run e2e    # Playwright (playwright-core + Chrome at /usr/bin/google-chrome) against a running `wrangler dev --port 8787`
```

The e2e suite covers 390x844 and 1280x800, in light and dark themes. It checks that pages return 200 with no console errors and no horizontal overflow at 390. It checks that search, topic, status and section filters change the visible rows, the announced count and the URL. It also checks deep links, visible keyboard focus with 44px targets, that the theme follows the system setting with no toggle, and the 404 page. Set `CHROME_PATH` or `BASE_URL` to override the defaults.

## Data model

Each file in `data/politicians/` is validated against `schema/politician.schema.json`, plus referential checks in `scripts/validate.mjs`. Validation runs at build and in the tests.

Politician fields:

- `id`: a slug. It must match the file name and is used as the URL route.
- `name`, `office`, `jurisdiction`.
- `termStart`: an ISO date. `termStartSource`: an https URL.
- `party`: optional.
- Optional: `chamber`, `state`, `district`, `termEnd`, `seat` (id of a `data/seats/` file), `photo` `{ src, alt, caption?, credit, license, sourceUrl, width?, height?, thumb? }`, `channels` `[{ kind, label, url, group?, archived?, verifiedBy }]`, `featured` (item ids shown under "The big promises").
- `reviewedThrough`: the date of the last human review.
- `topics`: a list of `{ id, label, keywords[] }`.
- `sourceAdapters`: a list of `{ type, ...config }`.
- `items`: the tracked items, described below.

Item fields:

| field | notes |
|---|---|
| `id` | slug, unique in the file; also the row's anchor (`/<politician>/#<id>`) |
| `section` | `platform` \| `promise` \| `action` |
| `title`, `summary` | summary is 1 to 2 sentences in our own words |
| `topics` | at least 1, ids from `topics` |
| `status` | `kept` \| `in_progress` \| `stalled` \| `broken` \| `not_started` |
| `dates` | `lastUpdated` (required), `promised`, `taken` (ISO dates) |
| `rationale` | one line tied to the evidence |
| `sources` | at least 1 `{ url (https), title, publisher, date? }` |
| `advances` | actions only (required, may be empty): ids of platform/promise items they move forward |
| `relatedTo` | promises only, optional: ids of platform items |
| `match` | optional `{ keywords[] }` for the weekly matcher |
| `plainTitle` | optional plain-English headline (bill and order numbers stay in `title`, shown under "See the details") |
| `forYou` | optional one sentence, "What this means for you", written only from the item's own sources |
| `history` | optional `[{ date, status, source? }]` in date order; the last status must equal `status`. Used for the score and progress chart as of a date |

`data/sources-log.json` is generated by `scripts/build-sources-log.mjs` from the research fetch log (`.research/fetch-log.json` or `$FETCH_LOG`, never committed). It keeps only cited URLs: `{ url: { title, fetched_at, http_status } }`. A page read through the Parallel extract API has no HTTP code to report, so its entry has `http_status: null`, `fetched_via: "parallel-extract"` and the `extract_id` Parallel returned; never write 200 for a code nobody saw. If a cited URL is missing from it, or its entry is neither a 200 nor a Parallel extract with an id, the build and the tests fail. That serves as proof that every source was actually fetched. In a clean checkout without the fetch log, the script only checks the committed file.

## Statuses and methodology (summary)

| stored status | label shown everywhere | meaning |
|---|---|---|
| `kept` | Done | evidence the promise is **fully** delivered |
| `in_progress` | Working on it | real but partial progress |
| `stalled` | Stuck | started, then stopped |
| `broken` | Broken | only with an explicit reversal or abandonment on record |
| `not_started` | Not started | no evidence yet (the default) |

When the evidence is partial, use the lower status. The full text is on `/methodology/`. `data.json` keeps the stored values.

Promise score (`src/score.js`, explained on `/about-the-score/`): platform + promise items only, as of `reviewedThrough`. Done 1, Working on it 0.5, Stuck and Broken 0; Not started weighted by w = min(1, day of term / term length). score = 10 x (D + 0.5W) / (D + W + S + B + w x NS), one decimal. No score when fewer than 5 promises have a status other than Not started.

## Weekly job and review queue

The weekly job runs every Monday at 13:00 UTC, through the `scheduled` handler. After the steps below it also runs a link check (`src/linkcheck.js`): 12 channel and source links per run, rotating through all of them (cursor in KV at `state:linkcheck:cursor`), HEAD then GET with a timeout. A 404, 410 or DNS failure adds a `dead-link` entry to the review queue (once per URL). It never edits or removes a link.

For each politician it does the following:

1. It runs each entry in `sourceAdapters` and fetches documents published since the last run. That date is stored in KV as `state:<id>:<adapterKey>`. The first run looks back `initialLookbackDays` (default 14).
2. It matches each document against the politician's items with `src/matcher.js`. The matcher is deterministic: case-insensitive, whole-word, light plural stemming, item keywords weighted above topic keywords, a score threshold of 3, and at most 3 matches per document.
3. It writes **candidates** to KV as `cand:<id>:<sha256(url)[:16]>`. A document that matches no item is kept as `unmatched` only if it hits a topic keyword, so a reviewer can add a new item. Other documents are dropped. Candidates are deduplicated by URL.
4. It writes a run log to `run:<id>:last` with per-adapter counts, skips and errors.

The job never edits items, statuses or data files. KV writes stay small: at most one write per new candidate (capped at 200 per run), one state write per adapter and one run log per politician.

**Viewing the queue.** `/review` (HTML) and `/review.json` are protected by Cloudflare Access (one-time PIN to an allowlisted email) and a Worker check of the `Cf-Access-Jwt-Assertion` header. The Worker verifies the RS256 signature against the team's JWKS, and checks `aud`, `iss`, `exp`/`nbf` and that the email claim is in `ACCESS_EMAILS`. `ACCESS_TEAM`, `ACCESS_AUD` and `ACCESS_EMAILS` are plain Worker vars (the AUD tag is not a secret). If any is missing, the queue answers 503 rather than opening up. Responses are `noindex` and `no-store`. Candidates are grouped by politician, newest first. Each one shows its matched items, the suggested section (action or promise, a heuristic) and a copy-ready JSON source entry.

**Approving.** Each candidate has an Approve form: the item, the new status and stage, the date of the official action and a one-line rationale. `POST /review/approve` refuses the approval unless the headline appears word for word on the cited nyc.gov page, the status and stage are allowed values, and the date is real, not in the future, and inside the politician's term. Allowed source hosts are nyc.gov and legistar.council.nyc.gov. An approval is kept in the KV key `overlay:<politician id>` and an audit record is written to `audit:<time>:<candidate>`. Set the KV key `flag:overlays-off` to `1` to stop approvals from being shown (the approvals are kept). Reverting one is not built yet: delete its entry from the overlay array by hand.

**Photos.** A weekly step looks for a photo on Wikimedia Commons for each politician who has none (the three current politicians all have one). It keeps only CC0, public-domain, CC BY and CC BY-SA files, JPEG or PNG, at least 400 pixels wide, and stores one candidate under `photocand:<id>`. On `/review`, **Use this photo** copies the image into KV (at most 2 MB) and serves it from `/photo/<id>` with its credit and licence. **Skip this photo** ends searching for that politician until the candidate key is deleted by hand.

**Optional web search (Firecrawl).** Mamdani's data has a `firecrawl-search` source. It runs only when the Worker secret `FIRECRAWL_API_KEY` is set. Each result is only a candidate, and the approval headline check still applies. Setup, once, from `sites/promise-tracker` (paste the key when asked; never paste it in chat or commit it): `npx wrangler secret put FIRECRAWL_API_KEY`. Cost: one search a week at 10 results is 2 credits, about 9 credits a month, inside the free plan's 1,000 credits a month. Commons photos cost nothing.

**Optional web search (Parallel).** Mamdani's data also has a `parallel-search` source. It runs only when the Worker secret `PARALLEL_API_KEY` is set. It keeps only results from nyc.gov and legistar.council.nyc.gov, and each one is a candidate that still needs the headline check. Setup, once, from `sites/promise-tracker`: `npx wrangler secret put PARALLEL_API_KEY`. Free tier (Parallel's pricing page): a $5 monthly allowance with a card on file, and up to $80 of credit at signup on the Launch tier. Launch rate limits are variable, described as enough for personal use. Search costs $5 per 1,000 requests in the default mode, or $1 per 1,000 in `fast` mode. This job makes about three calls a month, so the cost is a few cents at most. Use is subject to Parallel's customer terms.

**Dismissing.** Each candidate has a Dismiss button, which sends `POST /review/dismiss` with form field `key` or JSON `{ "key": ... }`. Dismissing only marks the candidate. Use `/review?show=all` to see dismissed ones.

**Running now.** `POST /review/run` runs the same job as the cron and returns the run log, so you can check the live cron on demand after signing in through Access:
`curl --location-trusted -X POST https://<host>/review/run`

**Applying a change.** The site changes only through a pull request that edits the data file:

1. Open the candidate's source and read it.
2. Add the source entry (copy the JSON snippet) to the right item, or add a new item.
3. Update `status`, `rationale` and `dates.lastUpdated`, and bump `reviewedThrough`.
4. Make sure the URL is in the fetch log, then run `npm run build` and `npm test`.
5. Open a PR. After it is merged, deploy.

## Auto-rating

A daily check (11:30 UTC) reads official data for the items that have a `criteria` block and suggests a status on `/review`. Today that is eight Mamdani executive orders, checked against their own nyc.gov pages. Sources wired: nyc.gov pages, NYC and NY Open Data, Checkbook NYC and Congress.gov bills. Legistar, GDELT, Google Fact Check and GovTrack are switched off.

Only one case publishes without a person: an order found on the official record, at high confidence, for an item that is Not started or Working on it and that no person has rated. Broken, Stuck and every number-based result wait for approval. The check never overwrites a person's approval or edits a data file. Set the KV key `flag:autorate-off` to `1` to stop it; `flag:overlays-off` still stops anything from showing.

Criteria format, the status rules, sources, limits and what is not verified yet: [docs/auto-rating.md](docs/auto-rating.md).

## Source adapters

Each adapter is a pure function `(config, fetch, since, ctx) => [{ url, title, date, kind, adapter }]`, registered in `src/adapters/index.js`. Its config is data in the politician file.

| type | source | key needed |
|---|---|---|
| `nycgov-news` | NYC Mayor's Office article search JSON (`types`: press-releases, executive-orders, statements). Pages until older than `since`, up to `maxPagesPerType`. `skipTitlePatterns` (regex) drops Spanish versions, transcripts and routine Emergency Executive Order renewals. | none |
| `legistar` | Legistar Web API `/v1/{client}/matters`, filtered on intro/last-modified date | **yes for NYC**: a token, free on request from the NYC Council. Secret name from `tokenSecret` (e.g. `LEGISTAR_TOKEN`). |
| `rss` | any RSS 2.0 / Atom feed (`url`) | none |
| `congress-gov` | Congress.gov API v3 sponsored legislation (`bioguideId`) | **yes**: an api.data.gov key, `apiKeySecret` (default `CONGRESS_GOV_API_KEY`) |
| `openstates` | Open States API v3 bills (`jurisdiction`, `sponsor`) | **yes**: an Open States key, `apiKeySecret` (default `OPENSTATES_API_KEY`) |

When a key is missing, the adapter returns no documents and the run log records `skipped: no token` or `skipped: no key`. The job keeps going.

Secrets are set on the Worker and never committed. Set them with:

```sh
wrangler secret put LEGISTAR_TOKEN
wrangler secret put CONGRESS_GOV_API_KEY
wrangler secret put OPENSTATES_API_KEY
```

The review queue namespace id is set in `wrangler.jsonc`; local dev uses a simulated namespace.

## How to add a politician

Adding a politician needs no code changes. The steps:

1. **Add a file** `data/politicians/<id>.json`, where `<id>` is a slug that becomes the URL (`/<id>/`).
2. Cite only sources you have fetched and read. Each cited URL must be in the fetch log, so that it lands in `data/sources-log.json`.
3. Run **`npm run build`**. This validates the file, regenerates `src/generated/registry.js` and rebuilds `data/sources-log.json`.
4. Run **`npm test`**.
5. **Deploy** (`wrangler deploy`) after review.

Worked example. **This is fictional.** The person, the city and the URLs below do not exist and are for illustration only:

```json
{
  "id": "jane-example",
  "name": "Jane Example",
  "office": "Mayor of Exampleton",
  "jurisdiction": "Exampleton",
  "termStart": "2027-01-01",
  "termStartSource": "https://www.exampleton.gov/news/oath-of-office",
  "reviewedThrough": "2027-02-01",
  "topics": [
    { "id": "transit", "label": "Transit", "keywords": ["bus", "transit", "fare"] },
    { "id": "parks", "label": "Parks", "keywords": ["park", "playground"] }
  ],
  "sourceAdapters": [
    { "type": "rss", "id": "city-news", "url": "https://www.exampleton.gov/news/feed.xml", "publisher": "City of Exampleton" }
  ],
  "items": [
    {
      "id": "free-buses",
      "section": "platform",
      "title": "Make city buses free",
      "summary": "The campaign pledged to remove fares on all city bus routes.",
      "topics": ["transit"],
      "status": "not_started",
      "dates": { "lastUpdated": "2027-02-01" },
      "rationale": "No fare change has been announced or enacted.",
      "sources": [
        { "url": "https://web.archive.org/web/20261001000000/https://janeexample.example/platform", "title": "Platform (archived)", "publisher": "Jane Example campaign, via Internet Archive", "date": "2026-10-01" }
      ],
      "match": { "keywords": ["free buses", "fare-free", "bus fares"] }
    },
    {
      "id": "fare-free-pilot",
      "section": "action",
      "title": "Fare-free pilot launched on two routes",
      "summary": "The city stopped collecting fares on routes 1 and 2 for six months.",
      "topics": ["transit"],
      "status": "in_progress",
      "dates": { "taken": "2027-01-20", "lastUpdated": "2027-01-20" },
      "rationale": "The pilot is live on two routes; the citywide pledge is not yet met.",
      "sources": [
        { "url": "https://www.exampleton.gov/news/fare-free-pilot", "title": "Fare-free pilot begins", "publisher": "City of Exampleton", "date": "2027-01-20" }
      ],
      "advances": ["free-buses"]
    }
  ]
}
```

`test/fixtures/politicians/dummy-official.json` is a second fake file used only by the tests. The test builds a registry that includes it and checks that `/dummy-official/` renders and that the index lists both politicians. That proves no code change is needed. The fixture is not shipped.


## Roster and legislation data

A separate data layer lists every current U.S. senator, House member and delegate, plus NYC citywide officials, borough presidents and Council members, with verified official channels, seat history, search indexes, and a Census ZCTA-to-congressional-district lookup. Votes and bills are built from House Clerk and Senate roll-call XML and, when `CONGRESS_GOV_API_KEY` is set, the Congress.gov API. Pages should read this data through `src/roster-data.js`. This layer does not add politician promise files; members without sourced promises are flagged. A member of Congress gets promises from a file in `data/politicians/` named with their bioguide id in lowercase (for example `o000172.json`); it joins their roster page, which keeps the uppercase id.

Build with `npm run build:roster` and `npm run build:legislation`. A weekly GitHub Action (see `ci/weekly-ingest.yml`) is meant to rebuild the data and `POST` it to `/ingest`. Details, sources, coverage counts and known gaps are in [docs/data-layer.md](docs/data-layer.md).

## Sourcing rules

- **Never add an item without a fetched source.** Every cited URL must be in the fetch log and therefore in `data/sources-log.json`. Never invent items, dates, quotes or URLs.
- **Primary sources first.** Use official sites, press releases, executive orders and legislative records (Legistar, Congress.gov, Open States). Cite campaign platforms from archived copies. Use major news outlets only when no primary source exists, or to add context.
- **Be conservative on status.** Use `kept` only with evidence of full delivery. Partial delivery is `in_progress`. No evidence is `not_started`. Use `broken` only with an explicit reversal or abandonment on record.
- Write summaries and rationales in your own words. The rationale is one line that points at the evidence.

## Corrections

Corrections: see the source links. The site is updated weekly.

Independent project. Not affiliated with any government, campaign, or party.
