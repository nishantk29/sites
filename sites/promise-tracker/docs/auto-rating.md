# Auto-rating

A daily check reads official data for the items that say how they can be measured, and suggests a status. A person approves almost every change. The check never edits a data file.

## What it does

1. Every day at 11:30 UTC the Worker's `scheduled` handler runs `runAutoRate` (`src/autorate.js`). The weekly job on Mondays at 13:00 UTC is unchanged.
2. For each item that has a `criteria` block, it reads the named source through an adapter in `src/adapters/metric-*.js`.
3. The scorer (`src/autorate-score.js`) turns what the source returned into a suggested status with a confidence, or leaves the item unrated with a reason.
4. Suggestions go to the review queue as KV keys `autorate:<politician id>:<item id>`. A run log goes to `run:autorate:last`.

## Criteria

An item opts in with a `criteria` block. The schema (`schema/politician.schema.json`) checks its shape, and `criteriaErrors` in the scorer checks the rest. An item with no `criteria` is never touched.

```json
"criteria": {
  "metric": "order-exists",
  "source": "nycgov-page",
  "kind": "exists",
  "params": { "phrase": "Executive Order 03" },
  "evidenceUrl": "https://www.nyc.gov/mayors-office/news/2026/01/executive-order-03",
  "cadence": "yearly"
}
```

- `kind` is `exists` (an order, law or rule is on the official record) or `threshold` (a number reaches a target).
- A `threshold` entry also needs `threshold` and `comparator` (`gte` or `lte`), and can have `baseline` and `direction`.
- `deadline` is optional. Without one, an item is never suggested as broken.
- `cadence` sets how old the data may be before it counts as stale: daily 7 days, weekly 21, monthly 75, yearly 400. `maxAgeDays` overrides it.
- `evidenceUrl` must be on an official host and may use `{param}` placeholders. The tests also require it to be one of the item's own cited sources.

Eight Mamdani executive order items have criteria today. Each one cites an nyc.gov page that is in `data/sources-log.json` with HTTP 200 (fetched 2026-11-22). All eight are already Done, so a live run should change nothing on the public pages.

Sixteen New York members of Congress items have `congress-gov-bill` criteria (metric `bill-became-law`). Each is a campaign promise that names a bill, or describes one exactly, which the member sponsored in the 119th Congress; the item is Working on it and its evidence link is that bill's Congress.gov page. When Congress.gov lists the bill as a law, the check publishes Done. A bill that dies is never marked Broken on its own. Every other campaign promise for these members stays manual.

Each criteria entry costs one call to its source on every daily run, so `test/autorate.test.js` gives each source a budget: 25 for Congress.gov and 10 for any other source. Set the `CONGRESS_GOV_API_KEY` secret (`npx wrangler secret put CONGRESS_GOV_API_KEY`; a free key from api.data.gov): the shared `DEMO_KEY` allows about 30 calls an hour and 50 a day per address, and a Worker shares its address with others, so without a key many of these checks may come back unrated.

## Sources

| source | kind | what it reads | key | state |
|---|---|---|---|---|
| `nycgov-page` | exists | the order's own nyc.gov page; the title must appear in the visible text | none | on |
| `nyc-open-data` | threshold | a Socrata SODA query on data.cityofnewyork.us, plus the dataset's `rowsUpdatedAt` | optional `SOCRATA_APP_TOKEN` | on, no item uses it yet |
| `ny-open-data` | threshold | the same, on data.ny.gov | optional `SOCRATA_APP_TOKEN` | on, no item uses it yet |
| `checkbook-nyc` | threshold | a Checkbook NYC XML API query, summed | none | on, no item uses it yet |
| `congress-gov-bill` | exists | a Congress.gov v3 bill; law only when it lists laws | `CONGRESS_GOV_API_KEY` (falls back to `DEMO_KEY`) | on, 16 items |
| `legistar-matter` | exists | NYC Council matters | `LEGISTAR_TOKEN` | off |
| `gdelt` | threshold | news volume | none | off: throttled, and coverage is not delivery |
| `google-factcheck` | exists | fact checks | API key | off: rates claims, not delivery |
| `govtrack` | exists | bills | none | off: blocks automated calls |

A source that is off makes no network call and leaves the item unrated. Every call has a 15 second timeout and retries a 503, a 429 or a network error twice with backoff. Calls in one run share a cache. The `User-Agent` names the site and links the methodology page.

Rate limits and terms: anonymous Socrata calls are throttled and sometimes answer 503, which the retry covers. An app token raises the limit; set it with `npx wrangler secret put SOCRATA_APP_TOKEN`. `DEMO_KEY` on Congress.gov allows a few calls an hour, which is not enough for every bill item; set `CONGRESS_GOV_API_KEY`. Checkbook NYC has no published limit. The check makes one or two requests per item per day.

## How a status is suggested

- Exists, found: Done, high confidence (0.95).
- Exists, not found, deadline passed: Broken, low confidence (0.4), needs a person.
- Exists, not found, no deadline or deadline ahead: unrated.
- Threshold met: Done, medium confidence (0.8), needs a person.
- Threshold missed after the deadline: Broken, low confidence (0.4), needs a person.
- Threshold moved from the baseline: Working on it, medium confidence (0.7), needs a person.
- Anything missing, failed, ambiguous (more than one row, no number, a redirect off the official host), stale or dated in the future: unrated, with the reason in the run log.

## What publishes on its own

Only one case, and only when all of these hold:

- the suggestion is Done from an `exists` source, at confidence 0.9 or more;
- the item is Not started or Working on it now;
- no person has approved a status for that item;
- `flag:overlays-off` is not `1`;
- the evidence link is on an official host.

It is stored like a reviewer's approval (an `overlay:` entry and an `audit:` record, with `approvedBy: "auto-rating"`), so the page shows it at once and it can be removed the same way.

Never automatic: Broken, Stuck, any threshold result, any change to an item a person set to Stuck or Broken, and any change that differs from a person's approval. When the data disagrees with a person's approval, the suggestion is flagged as a conflict and the public page stays as it is.

## Reviewing

`/review` shows an "Auto-rating suggestions" list for each politician: current and suggested status, confidence, the figures, the evidence link and the source date. Approve opens a form with the status, the date of the evidence and a rationale, all prefilled. `POST /review/autorate/approve` checks that the status is allowed, the date is real, not in the future and inside the term, and that the evidence link (taken from the stored suggestion, not the form) is on an official host. Dismiss (`POST /review/autorate/dismiss`) closes a suggestion. The same suggestion is not raised again until the source data changes. `/review.json` includes the suggestions and the last run log under `autorate`.

## Switching it off

- `flag:autorate-off` set to `1`: the check stops before reading any source and writes nothing.
- `flag:overlays-off` set to `1`: suggestions keep coming to `/review`, nothing publishes, and no approval shows on the site.
- To stop one item, remove its `criteria` block in a pull request.

## Safety

- The check is idempotent: a second run on the same data writes only the run log. A suggestion is rewritten only when its status, figures, source date or reason change.
- It writes at most 100 keys a run and never starts a publish it cannot finish.
- It never overwrites a human approval and never edits a data file.

## Not verified yet

The build environment could not reach the city data hosts, so no source was checked live for this change.

- The parser tests use hand-written samples in `test/fixtures/autorate/`, in each source's documented format. The Checkbook NYC request and answer were built from its API guide.
- The eight criteria rest on the site's own fetch log, not a live check. The first daily run is the live check: each page must show the order title as written in `params.phrase` (for example "Executive Order No. 16"). If a page words it differently, that item stays unrated and the run log says why. Nothing is ever downgraded by a missing phrase.
- To replace a sample with a real answer, fetch the URL the adapter builds and save the body under the same name in `test/fixtures/autorate/`.
