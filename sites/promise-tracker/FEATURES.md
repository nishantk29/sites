# Policy Receipts: feature map

Read this before a change, then open only the files listed for the feature.

## Test commands

| Command | What it runs | When |
|---|---|---|
| `npm run test:quick` | `npm run build` then Vitest (about 5 s) | every change |
| `npm run check` | `scripts/guard.mjs`: repeat-mistake checks on what users see (`public/`, `src/`), secrets everywhere, `.extract-work/` ignored | every change, after a build |
| `npm run check:records` | `scripts/check-records.mjs`: reads each rule's official source and rewrites `data/checks.json` (network) | weekly, or after editing a rule or status |
| `npm run test:e2e` | `e2e/run.mjs` browser checks (needs `npm run dev`) | UI changes |
| `npm run fuzz` | the Vitest suites three times in random order (seeded) | releases (CI on `v*` tags) |

## Features → routes → files

| Feature (user's view) | Route | Files | Tests |
|---|---|---|---|
| What is shown: items with a written rule, either checked by program (agreeing check) or set by hand (dated) | every public route | `src/visible.js`, `data/checks.json` | `pages.test.js`, `second-politician.test.js` |
| The recheck that writes the check dates | n/a (script, weekly Action) | `scripts/check-records.mjs`, `src/metrics/`, `src/autorate-score.js`, `.github/workflows/receipts-check.yml` (repo root) | `check-records.test.js`, `autorate.test.js` |
| Home: the biggest campaign promises, promises by status, the score, what is held back | `/` | `src/render.js` (`renderIndex`), `src/app.js` | `pages.test.js` |
| Person page | `/:id/`, `/:id/data.json` | `src/render.js` (`renderPerson`) | `pages.test.js` |
| Item page: the rule for all five statuses, the deciding record, last check or hand-set date, sources | `/:id/:item/` | `src/render.js` (`renderItemPage`) | `pages.test.js` |
| How items are checked, credits | `/methodology/`, `/credits/` | `src/render.js` | `pages.test.js` |
| Settings: Automatic, Light, Dark | `/settings/` | `src/render.js` (`renderSettings`), `public/app.js` | `pages.test.js`, repo `scripts/theme-toggle.test.mjs` |
| Score: plain formula over promises with a rule, withheld under 40 | home, person page, `/methodology/#score` | `src/score.js` (`ruleScore`) | `pages.test.js`, `score.test.js` |
| Share cards (OG images), shown people only | `/og/*` | `scripts/build-og.mjs` | `seats-og.test.js` |
| Private review queue | `/review`, `/review.json` | `src/review.js`, `src/access-jwt.js` | `review.test.js` |
| Politician photos (Commons candidates, approved copies in KV) | `/photo/:id`, `POST /review/photo`, `POST /review/photo/skip` | `src/photos.js`, `src/overlays.js`, `src/review.js` | `photos.test.js` |
| Approved changes (KV overlays); public pages still show only checked items | `POST /review/approve` | `src/overlays.js`, `src/review.js`, `src/app.js` | `overlays.test.js` |
| Daily rule check that suggests on `/review` | cron, `POST /review/autorate/approve`, `POST /review/autorate/dismiss` | `src/autorate.js`, `src/autorate-score.js`, `src/metrics/` | `autorate.test.js` |
| Weekly job for `/review`: adapters, matcher, link check | cron | `src/job.js`, `src/adapters/*.js`, `src/matcher.js`, `src/linkcheck.js` | `job.test.js`, `adapters.test.js`, `matcher.test.js`, `linkcheck.test.js` |
| Data and schema (one JSON per person) | n/a | `data/politicians/*.json`, `schema/*.json`, `scripts/validate.mjs`, `scripts/build-registry.mjs` | `data.test.js`, `second-politician.test.js` |
| Design: own palette and type over the family chrome | n/a | `public/tokens.css`, `public/styles.css`, `public/fonts/`, `public/ds/` (synced, don't edit) | `design.test.js` |
