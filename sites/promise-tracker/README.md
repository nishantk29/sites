# City Hall Explained (was Upstream, and before that Policy Receipts)

The public site is City Hall Explained, a guide to who decides what in New York City and what the mayor's plans would take. The promise tracker described further down is kept, with its data and tests, but `src/worker.js` passes the guide to `createApp`, so its pages only forward to the guide.

- Words and sources: `data/guide/` (`outline.json`, `parts/`, `policies/`). `npm run build` bundles them; `test/guide.test.js` fails on a statement with no source.
- Pages: `src/guide/render.js` writes the words and marks where the gates (`data-gate`), the land (`data-zone`) and a divided cost (`data-share`) are.
- The river: `public/river.js` draws it (one WebGL shader), `public/guide.js` reads those marks. Without WebGL or JavaScript a flat blue channel stands in and every page still reads in full.
- The glass: `public/glass.js` and `glass.css` draw the bar, the name and menu as worn bottle glass, and the riverbed at the end of the page. They use the river's colours and move only with the page. Without WebGL the bar is plain deep blue. Kinds of glass and rules: `docs/design-standard.md`, "Glass".
- Look: `public/upstream.css` (colours, type) and `public/guide.css` (layout). The land is coloured by how far upstream a place is: Washington, Albany, State authorities, City Hall, your street. The water rests after 25 seconds without input and does not move under reduced motion.

## The promise tracker (kept, not shown)

A public record of what New York City's mayor has done in office, checked against the City's own published record. It is live at https://cityhall.hatethespurs.com.

The site shows an item only when it has a written rule. There are two kinds.

1. **Checked by program.** The item has `criteria` in its data file, and `data/checks.json` has a check that read the official source and agreed with the status on file. These pages say "Last checked" with the date from `data/checks.json`.
2. **Set by AI** (`hand` in the code). The item has a `rule` block: what counts as Done, Working on it, Stuck, Broken and Not started, the public record that decides it, and `setOn`, the day an AI read that record and set the status. These pages say "Set by AI on" with that date. No program rechecks them.

Today that is 91 items by Mayor Zohran Mamdani: all 83 of his promises (59 platform pledges, 24 made in office) and 8 executive orders. 14 are checked by program and 77 are set by hand. His other 74 items, all smaller actions, have no written rule yet. They stay in `data/politicians/zohran-mamdani.json` and are not shown.

The score (`ruleScore` in `src/score.js`, explained on `/methodology/#score`) counts promises only: Done 1, Working on it 0.5, Stuck, Broken and Not started 0; the sum over the number of promises with a rule, times 10. It is shown only when at least 40 promises have a rule (`MIN_RULED`).

Past mayors are not on the site. Their files are still in `data/politicians/`. `CLOSED_RECORDS` in `src/visible.js` is empty; adding an id there would show that file again as a closed record.

## Updating the record

No AI and no paid service is needed for any of this.

**Recheck what is shown (run by hand whenever you like).**

```sh
npm run check:records      # reads each rule's official source and rewrites data/checks.json
npm run test:quick
```

Commit `data/checks.json` and open a pull request. Merging it deploys the site with the new date. The script reads public pages only (today: executive order and release pages on nyc.gov, one Rent Guidelines Board order, one NYC Rules page and one City Council bill page). It does not fetch the sources of hand-set items. If any source cannot be read it writes nothing and exits with an error, so an outage never moves a date. If a source no longer supports a status, that item's check is saved as not agreeing and the item comes off the site until a person looks at it.

Nothing runs it on a schedule: run it, then open a pull request with the change.

**Change a hand-set status.** Read the record named in the item's `rule.source`. In `data/politicians/<id>.json` change `status`, `rationale`, add the source you read to `sources`, add a line to `history`, and set both `dates.lastUpdated` and `rule.setOn` to the day you read it (the two must match; `test/pages.test.js` checks). Never move `setOn` without reading the record. A new source must also be in `data/sources-log.json`: put `{ "<url>": { "title", "fetched_at", "http_status": 200 } }` in `.research/fetch-log.json` and run `npm run build`.

**Write a rule for a promise.** Add a `rule` block (see `schema/politician.schema.json`). Each of the five statuses needs its own sentence that a reader could settle from the named record. If the City cannot do it alone, say so in `needsState`. If the record is a page that either says a thing or does not, also add `criteria` so the program checks it.

**Bring a held-back item onto the site with a program check.** Add a `criteria` block to the item in `data/politicians/<id>.json` ([docs/auto-rating.md](docs/auto-rating.md) lists the sources and the fields). Run `npm run check:records`. If the source agrees with the item's status, the item appears. The public sources the rules can read: nyc.gov pages, NYC Open Data and NY Open Data (Socrata), Checkbook NYC, NYC Council Legistar, Congress.gov, MTA and NYCHA figures.

**Change a status.** Edit `status`, `rationale` and `sources` on the item, then run the check. An item whose source disagrees with the new status is not shown.

**Add a mayor.** Add `data/politicians/<id>.json` (format below). The person appears once one item has a rule and an agreeing check.


## Stack

- The guide's pages are files: `scripts/build-dist.mjs` writes them to `dist/` with the code the Worker uses, and `public/_headers` holds the security headers. Page views don't count toward the daily request limit (`docs/deploying.md`). A page opened on an old address goes on to the new one from `public/app.js`.
- One Cloudflare Worker (`src/worker.js`, ES modules, no framework) that renders HTML from bundled JSON. Live, it answers only the review page, photos and the promise tracker's old addresses.
- `src/visible.js` is the one place that decides what the public sees. Every public route, `data.json` and the share cards go through it.
- Static assets in `public/`: the family's shared chrome in `public/ds/` (top bar, footer, controls; synced, do not edit), this site's own palette and type in `tokens.css` (Newsreader for headings, Public Sans for text, both OFL, files in `public/fonts/`), layout in `styles.css`, one small script `app.js`, photos in `img/`, generated share cards in `og/`.
- Light or dark follows the device. The manual choice is on `/settings/`; there is no button in the header.
- Workers KV (`QUEUE` binding) holds the private review queue. Two Cron Triggers feed it (see below). They never change what the site shows.
- No runtime dependencies.

```
data/politicians/<id>.json   one file per person: every item, shown or held back
data/checks.json             what the last check found, per item; written by scripts/check-records.mjs
scripts/check-records.mjs    the recheck
src/visible.js               what is shown
src/render.js                the pages
src/app.js                   routes
src/autorate*.js, src/metrics/  the rule engine and its sources (used by the recheck and by /review)
src/job.js, src/adapters/    the private review queue's feed
test/                        vitest suites and fixtures
e2e/                         browser checks against wrangler dev
```

## Local development

```sh
npm install
npm run build      # validates data, regenerates src/generated/registry.js and data/sources-log.json, renders public/og/<id>.png
npm run dev        # wrangler dev on http://localhost:8787
```

Routes: `/`, `/<id>/`, `/<id>/<item>/`, `/<id>/data.json`, `/methodology/`, `/settings/`, `/credits/`, `/photo/<id>`, and the private `/review` (Cloudflare Access). `/about-the-score/` and `/help` redirect to `/methodology/`.

## Tests

```sh
npm run test:quick   # build + vitest
npm run check        # scripts/guard.mjs
npm run e2e          # browser checks against a running `wrangler dev --port 8787`
```

`test/pages.test.js` holds the rules above: what is shown, that nothing held back appears on a page, in `data.json` or on a share card, and that the date comes from `data/checks.json`.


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
| `status` | `kept` \| `in_progress` \| `stalled` \| `broken` \| `not_started` \| `unknown` |
| `dates` | `lastUpdated` (required), `promised`, `taken` (ISO dates) |
| `rationale` | one line tied to the evidence |
| `sources` | at least 1 `{ url (https), title, publisher, date? }` |
| `advances` | actions only (required, may be empty): ids of platform/promise items they move forward |
| `relatedTo` | promises only, optional: ids of platform items |
| `match` | optional `{ keywords[] }` for the weekly matcher |
| `plainTitle` | optional plain-English headline (bill and order numbers stay in `title`, shown under "See the details") |
| `forYou` | optional one sentence, "What this means for you", written only from the item's own sources |
| `history` | optional `[{ date, status, source? }]` in date order; the last status must equal `status`. Used for the score and progress chart as of a date |

`data/sources-log.json` is generated by `scripts/build-sources-log.mjs` from the research fetch log (`.research/fetch-log.json` or `$FETCH_LOG`, never committed). It keeps only cited URLs: `{ url: { title, fetched_at, http_status } }`. If a cited URL is missing from it, the build and the tests fail. That serves as proof that every source was actually fetched. In a clean checkout without the fetch log, the script only checks the committed file.

## Statuses and methodology (summary)

| stored status | label shown everywhere | meaning |
|---|---|---|
| `kept` | Done | evidence the promise is **fully** delivered |
| `in_progress` | Working on it | real but partial progress |
| `stalled` | Stuck | a record names something blocking it |
| `broken` | Broken | only with an explicit reversal or abandonment on record |
| `not_started` | Not started | a record shows it has not begun |
| `unknown` | Unknown | no record settles it; left out of the score |

When the evidence is partial, use the lower status. The full text is on `/methodology/`. `data.json` keeps the stored values.

The older weighted formulas in `src/score.js` (`promiseScore`, `stagedScore`) are kept for closed records and the review queue. The site shows `ruleScore` only.

## Weekly job and review queue

This feeds the private `/review` queue only. It does not change what the public site shows; `data/checks.json` does that.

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

When a key is missing, the adapter returns no documents and the run log records `skipped: no token` or `skipped: no key`. The job keeps going.

Secrets are set on the Worker and never committed. Set them with:

```sh
wrangler secret put LEGISTAR_TOKEN
wrangler secret put CONGRESS_GOV_API_KEY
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


## Sourcing rules

- **Never add an item without a fetched source.** Every cited URL must be in the fetch log and therefore in `data/sources-log.json`. Never invent items, dates, quotes or URLs.
- **Primary sources first.** Use official sites, press releases, executive orders and legislative records (Legistar, Congress.gov). Cite campaign platforms from archived copies. Use major news outlets only when no primary source exists, or to add context.
- **Be conservative on status.** Use `kept` only with evidence of full delivery. Partial delivery is `in_progress`. No evidence is `unknown`. `stalled` and `not_started` each need a record that says so. Use `broken` only with an explicit reversal or abandonment on record.
- Write summaries and rationales in your own words. The rationale is one line that points at the evidence.

## Corrections

Each item links to its source. To report an error, open an issue on the repository.

## Translations (not served)

The site is English only (owner, 2026-12-25: US-focused sites are). `i18n/<code>.json` holds Spanish, German, Chinese, Arabic and Hindi, keyed by the exact English, unused. The code that served them is in pull request 592's first commit.
