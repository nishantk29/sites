# Health Care

How the US medical system works: who pays, where care happens, how a drug arrives, who makes the rules, how people train, and what the words mean. Served at https://health.hatethespurs.com by a Cloudflare Worker with static assets.

- `pages/*.mjs` hold the words and figures, one file per page. `node build.mjs` writes `public/`, then `npm run sync-ds` at the repo root fills in the shared header and footer. Don't edit the HTML in `public/`.
- `pages/money.mjs` holds the 2024 spending split behind the front page picture. `pages/visit.mjs` holds the worked example: the patient and the prices are invented, and the page says so.
- `public/js/app.js`: the pickers, sliders and word search. Every page reads without it.
- `public/art/`: the X-ray on the front page. A still shows under reduced motion or without WebGL.
- `src/worker.js`: security headers.
- Figures carry their year and link their source. Prices, limits and enrollment dates change every January 1, so recheck Home ("What changes"), Bills, Drugs and Training then, and update the date on `/help/`.
- `npm test` checks the sums, the links, the X-ray and the Worker. A merge to `main` that changes this folder deploys it.

## Other languages

Every page has draft translations in Spanish, German, Chinese, Arabic and Hindi. `public/` holds English only; a deploy builds `dist/` with `scripts/i18n/site.mjs` (at the repo root) and serves that. Each translated page says no native speaker has read it, and keeps the "not medical advice" line.

- `i18n/site.json`: which pages are translated, and the lines scripts and drawings write (`svg:` marks a drawing's own). `i18n/<code>.json`: one file per language, keyed by the English text. When the English changes, that line shows in English and `test/i18n.test.mjs` reports the count.
- Have any changed figure, deadline or emergency line read against the English before it ships.
