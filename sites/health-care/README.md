# Health Care

How the US medical system works: who pays, where care happens, how a drug arrives, who makes the rules, how people train, and what the words mean. Served at https://health.hatethespurs.com as static files on Cloudflare, with no Worker code, so visits don't count toward the daily request limit (`docs/deploying.md`).

- `pages/*.mjs` hold the words and figures, one file per page. `node build.mjs` writes `public/`, then `npm run sync-ds` at the repo root fills in the shared header and footer. Don't edit the HTML in `public/`.
- The front page tells one story, Maya's broken wrist, and each part of it leads to a page. The site covers the United States only and every page says so.
- Charts: two on the whole site, each with a sentence on how to read it. Say a figure in a sentence first; add a chart only when words can't show it.
- `pages/money.mjs` holds the 2024 spending split behind the picture on `/cost/`. `pages/visit.mjs` holds the worked example: the patient and the prices are invented, and the page says so. The front page reads its sums from there.
- `public/js/app.js`: the pickers, sliders and word search. Every page reads without it.
- `public/art/`: the X-ray on the front page (a still shows under reduced motion or without WebGL), and the things seen through beside the text. `tools/objects.py` models and draws those (Python with numpy and Pillow): `python3 tools/objects.py wallet`.
- `public/glass.js`, `public/glass.css`: the header and footer in laboratory glass (`docs/design-standard.md`, "Glass"). `python3 tools/glassware.py` draws the shelf's picture and prints the `SHELF` list that `glass.js` needs, so change both together. No red stain: red is only ever money here.
- `public/_headers`: security headers. `public/_redirects`: old addresses.
- Figures carry their year and link their source. Prices, limits and enrollment dates change every January 1, so recheck Who pays ("What changes"), Cost, Drugs and Training then, and update the date on `/help/`.
- `npm test` checks the sums, the links, the X-ray, the headers and the redirects. A merge to `main` that changes this folder deploys it.

## Other languages

The site is English only (owner, 2026-12-25: US-focused sites are). `i18n/site.json` says so with `englishOnly`; a deploy builds `dist/` from `public/` alone, and `public/_redirects` sends old `/es/`, `/de/`, `/zh-Hans/`, `/ar/` and `/hi/` addresses to the English page. The draft translations stay in `i18n/`, unused; remove `englishOnly` and those redirects to bring them back.

- `i18n/site.json`: which pages are translated, and the lines scripts and drawings write (`svg:` marks a drawing's own). `i18n/<code>.json`: one file per language, keyed by the English text. When the English changes, that line shows in English and `test/i18n.test.mjs` reports the count.
- Have any changed figure, deadline or emergency line read against the English before it ships.
