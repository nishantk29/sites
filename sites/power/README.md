# Power

Live at https://power.hatethespurs.com (custom domain on the Worker; workers.dev is off).

What it costs to build a new power plant in PJM and ERCOT, and the price its power has to sell for to pay that back.

The site has no price data, so it cannot say what power goes for today. The empty Prices page that used to promise it was removed on 2026-12-21. If price data is added later, change `public/scope.txt` and the places the test names.

## Pages

- `/` is the overview: one chart of the breakeven price for seven plant types in PJM and ERCOT, built up one cost at a time (`public/js/home.js`, `public/js/chart.js`).
- `/cost/` is the calculator: inputs, the answer with its four parts, a summary table, one sources table switched between the two markets, and folds for net CONE, reported deals and the method (`public/js/app.js`).
- `/how/` lists the plant types. Each one lives in `public/how/<slug>/` with its own `index.html`, `anim.js` and `anim.css`. The drawings are static SVG made with the anatomy isometric kit (MIT, https://github.com/wheresryan22/anatomy); the scripts only move parts of them, once, and not at all under Reduce Motion.
- `/settings/` holds the light or dark choice (`public/js/settings.js`). This site has no theme button in its header; `scripts/site-identity.json` at the repo root records that, and the shared theme test checks the settings page instead.
- `/help/` and `404.html`.

Every page opens with the same row of section links (`.pw-sections`) and ends with Settings, Help and the data file.

## Look

Power has its own look (owner direction, 2026-12-21): Source Serif 4 for headings and prose, IBM Plex Sans for tables, labels and inputs, thin rules instead of boxes, tabular numerals, four fixed colours for the four parts of a price. All of it is in `public/site.css`. Sizes stay on the shared type scale and spacing on the shared tokens, so the repo's foundation checks still apply. The two typefaces are self-hosted in `public/fonts/` with their licence texts. The shared header and footer blocks are filled by `npm run sync-ds` at the repo root.

## Data

`public/data/inputs.json` holds every number with its unit, source name, link, date and kind (`published`, `my calculation`, `estimate`, or `not found` with a null value). Nothing is filled from memory. Its `sources` key lists each source, its terms, whether it is refreshed by the yearly job or read by hand, and the date it was last checked; the pages print that list.

| Source | Figures | Kept current | Terms |
|---|---|---|---|
| NLR (formerly NREL) Annual Technology Baseline, summary CSV on the OEDI bucket | Fixed O&M and capacity factor for onshore wind, offshore wind and nuclear | Yearly job | Reference use under the ATB disclaimer, https://atb.nlr.gov/electricity/2025/disclaimer |
| EIA Short-Term Energy Outlook, keyless bulk file | Henry Hub gas price for next year | Yearly job | Public domain, https://www.eia.gov/about/copyrights_reuse.php |
| EIA Annual Energy Outlook assumptions (PDF tables) | Regional build costs, running costs, heat rates, lead times | By hand | Public domain |
| EIA Electric Power Monthly | Fleet capacity factors | By hand | Public domain |
| PJM documents, the PJM and ERCOT cost studies, press reports | CONE, capacity prices, study build costs, deals | By hand | Figures quoted with a link; nothing else is copied |

The yearly job is `.github/workflows/power-data-refresh.yml`. On 15 August, or when started by hand, it runs `scripts/refresh-data.mjs`, which downloads the two machine-readable files, picks fixed rows (ATB: Moderate scenario, no tax credits, 30-year recovery, the technology ATB marks as its default, first projection year at or after the edition), checks units and bounds, refuses a change of more than half, rewrites the same figure ids and their dates, and then opens a pull request. No model is involved. If a download or a check fails the run fails and nothing changes. The figures read by hand come from PDFs and web pages with no stable machine-readable form, so the job leaves them alone and their last-checked date stays as it is until a person rereads them.

`node scripts/refresh-data.mjs --check` reports what would change without writing. `--atb-file` and `--steo-file` use files already on disk.

The hand-copied Lazard figures and the six markets other than PJM and ERCOT were removed on 2026-12-21.

## Tests

`npm test` runs `test/*.test.mjs`: the formulas against hand-worked examples, the data file (every value has a source and date), the recorded source values, the refresh script against small fixtures, each plant page against the data file, the section links, the scope statement, the settings page, and the calculator layout in WebKit (`test/spacing.test.mjs`, which needs Playwright).
