# Policy Receipts: feature map

Read this before a change, then open only the files listed for the feature.

## Test commands

| Command | What it runs | When |
|---|---|---|
| `npm run test:quick` | `npm run build` then Vitest (about 5 s) | every change |
| `npm run check` | `scripts/guard.mjs`: repeat-mistake checks on what users see (`public/`, `src/`), secrets everywhere, `.extract-work/` ignored | every change, after a build |
| `npm run test:e2e` | `e2e/run.mjs` browser checks (needs `npm run dev`) | UI changes |
| `npm run fuzz` | the Vitest suites three times in random order (seeded) | releases (CI on `v*` tags) |

## Features → routes → files

| Feature (user's view) | Route | Files | Tests |
|---|---|---|---|
| Home: name search, ZIP lookup (mayor, citywide, borough president), featured scorecard, people grouped by position | `/` | `src/home.js`, `src/app.js`, `public/app.js` | `render.test.js` |
| Politician overview: score, filters, charts | `/:id/`, `/:id/data.json` | `src/render.js`, `src/filters.js`, `src/charts.js`, `src/score.js` | `render.test.js`, `charts.test.js`, `score.test.js` |
| Promise item page with sources | `/:id/:item/` | `src/render.js` | `render.test.js` |
| NYC official pages (Council, borough presidents, citywide). Members of Congress are not on the site | `/:id/` | `src/member-page.js`, `scripts/roster/` | `member-pages.test.js`, `roster.test.js`, `legislation.test.js` |
| About the score, methodology, credits | `/about-the-score/`, `/methodology/`, `/credits/` | `src/render.js` | `render.test.js` |
| Share cards (OG images) | `/og/*` | `scripts/build-og.mjs` | `seats-og.test.js` |
| Private review queue | `/review`, `/review.json` | `src/review.js`, `src/access-jwt.js` | `review.test.js` |
| Politician photos (Commons candidates, approved copies in KV) | `/photo/:id`, `POST /review/photo`, `POST /review/photo/skip` | `src/photos.js`, `src/overlays.js`, `src/review.js` | `photos.test.js` |
| Optional web search (Firecrawl, off without its key) | cron | `src/adapters/firecrawl-search.js` | `firecrawl.test.js` |
| Optional web search (Parallel, off without its key) | cron | `src/adapters/parallel-search.js` | `parallel.test.js` |
| Approved changes go live (KV overlays, all politicians) | `POST /review/approve`; every politician page | `src/overlays.js`, `src/review.js`, `src/app.js` | `overlays.test.js` |
| Authenticated ingest (weekly Action) | `POST /ingest` | `src/ingest.js` | `ingest.test.js` |
| Daily auto-rating (criteria, official data sources, suggestions on `/review`) | cron, `POST /review/autorate/approve`, `POST /review/autorate/dismiss` | `src/autorate.js`, `src/autorate-score.js`, `src/adapters/metric-*.js`, `src/adapters/http.js`, `src/review.js` | `autorate.test.js` |
| Weekly job: adapters, matcher, link check | cron | `src/job.js`, `src/adapters/*.js`, `src/matcher.js`, `src/linkcheck.js` | `job.test.js`, `adapters.test.js`, `matcher.test.js`, `linkcheck.test.js` |
| Data and schema (one JSON per politician) | n/a | `data/politicians/*.json`, `schema/*.json`, `scripts/validate.mjs`, `scripts/build-registry.mjs` | `data.test.js`, `second-politician.test.js` |
| Design system copy and tokens | n/a | `public/ds/` (synced, don't edit), `public/styles.css` | `design.test.js` |
