# Power

Live at https://power.hatethespurs.com (custom domain; workers.dev is off). The site is files only, with no Worker code, so visits don't count toward the daily request limit (`docs/deploying.md`): `public/_headers` holds the security headers and `public/_redirects` the old addresses.

How the US power system works, from the plant to your plug.

The site has no price data, so it cannot say what power goes for today. The empty Prices page that used to promise it was removed on 2026-12-21. If price data is added later, change `public/scope.txt` and the places the test names.

## Pages

The site is planned in five parts, in the order power travels, and every page says which part it is in and links to what comes next: making power (`/how/`, `/tech/`), moving power (`/grid/`), keeping it on (`/keep/`, `/keep/dispatch/`), paying for it (`/cost/compare/`, `/cost/`, `/cost/invest/`), running it (`/run/`, `/run/together/`). `/words/` is the glossary.

- `/` is the start: one small landscape from power plant to house, with one light that runs along the wire once and lights each part in turn (`public/js/town.js`), then a band of colour for each part of the site. The buildings are pictures in `public/img/town/`, drawn from the 3D scene in `tools/web/front/scene.js`. Its gas plant, wind turbines, solar rows and batteries are the machine pages' own models (`tools/web/front/machines.js`), so every drawing on the site is in one style. To redraw: `node tools/web/front/render.mjs <folder>`, then `python3 tools/web/front/finish.py <folder>`; if anything moved, update the name positions in `site.css` (`.town__names`) by eye at phone, tablet and laptop size. `filings.js` and `filings-scene.js` now draw only the homepage's Power card.
- `/cost/compare/` charts the breakeven price for seven plant types in PJM and ERCOT, built up one cost at a time (`public/js/home.js`, `public/js/chart.js`).
- `/cost/` is the calculator: inputs, the answer with its four parts, a summary table, one sources table switched between the eight markets (PJM, ERCOT, MISO, CAISO, NYISO, ISO-NE, SPP and the Southeast), and folds for net CONE, reported deals and the method (`public/js/app.js`).
- `/how/gas-simple-cycle/` is a live 3D gas turbine (see "The 3D gas turbine" below). The other six plant pages have not been rebuilt this way yet.
- `/grid/` follows electricity from plant to socket, and `/grid/wires/` covers moving it (voltage, limits, new lines) and `/grid/connect/` how a new plant joins it. Rules sit beside the part of the grid they belong to, and each section ends with its sources and their dates. Current policy there goes stale: reread the linked sources before changing or trusting it (last read 2026-12-24).
- `/how/` lists the plant types. Each one lives in `public/how/<slug>/` with its own `index.html`, `anim.js` and `anim.css`. The drawings are static SVG made with the anatomy isometric kit (MIT, https://github.com/wheresryan22/anatomy); the scripts only move parts of them, once, and not at all under Reduce Motion.
- `/settings/` holds the light or dark choice (`public/js/settings.js`). This site has no theme button in its header; `scripts/site-identity.json` at the repo root records that, and the shared theme test checks the settings page instead.
- `/help/` and `404.html`.

Every page but the plant pages opens with the same row of section links (`.pw-sections`, plus `.pw-steps` inside moving power and paying for it) and ends with Settings, Help and the data file.

## Other languages

The site is English only (owner, 2026-12-25: US-focused sites are). `i18n/site.json` says so with `englishOnly`; a deploy builds `dist/` from `public/` alone, and `public/_redirects` sends old `/es/`, `/de/`, `/zh-Hans/`, `/ar/` and `/hi/` addresses to the English page. The draft translations stay in `i18n/`, unused; remove `englishOnly` and those redirects to bring them back.

- `i18n/site.json`: which pages are translated. `i18n/<code>.json`: one file per language, keyed by the English text. When the English changes, that line shows in English and `test/i18n.test.mjs` reports the count.
- After changing a translation, `python3 scripts/i18n/fonts.py <download folder>` at the repo root rebuilds the Arabic, Hindi and Chinese fonts.

## Look

Power has its own look (owner direction, 2026-12-21): Archivo (wide, bold) for headings, IBM Plex Sans for text, tables, labels and inputs, thin rules instead of boxes, tabular numerals, four fixed colours for the four parts of a price. All of it is in `public/site.css`. Sizes stay on the shared type scale and spacing on the shared tokens, so the repo's foundation checks still apply. The two typefaces are self-hosted in `public/fonts/` with their licence texts. The shared header and footer blocks are filled by `npm run sync-ds` at the repo root.

`public/js/volts.js` (the path, `/grid/`) and `public/js/keep.js` (the balance, `/keep/`) tell their story one step at a time with Next and Back. The path's six pictures are drawn by `tools/web/front/render.mjs` (`stop-make` to `stop-use`) like the front page's.

## The 3D machine pages

`/how/gas-simple-cycle/`, `/how/gas-combined-cycle/`, `/how/nuclear/`, `/how/hydro/`, `/how/wind/`, `/how/solar/` and `/how/battery/` each show a plant, drawn live with three.js (MIT, built into `public/3d/`, licence beside it). The picture stays on screen while the story scrolls: the camera moves to each part, covers lift, and the machine comes apart. A word with a dotted underline lights its part. Dragging turns the machine, pointing at a part names it, and pressing a part goes to its step.

| File | What it holds |
|---|---|
| `tools/film/src/scene.js`, `geom.js` | the gas turbine, in metres, built from code (no model files), and the shapes every machine is made of |
| `tools/web/src/stage.js` | the shared stage: lamps, materials, camera, labels and input. `run(machine)` takes one machine's description |
| `tools/web/src/main.js`, `shots.js`, `gas.js` | the gas turbine page: its parts, views, lights and flows |
| `tools/web/src/combined.js`, `cc-scene.js`, `cc-shots.js` | the combined cycle plant: boiler, stack, steam turbine, condenser |
| `tools/web/src/nuclear.js`, `nu-scene.js`, `nu-shots.js` | the nuclear plant: containment, reactor, steam generator, cooling tower. It shares the steam turbine set with the combined cycle |
| `tools/web/src/hydro.js`, `hy-scene.js`, `hy-shots.js` | the hydro plant: lake, dam, penstock, turbine and generator; the last view runs the water backwards, as pumped storage does |
| `tools/web/src/wind.js`, `wd-scene.js`, `wd-shots.js` | the wind turbine: blades, nacelle, gearbox, generator, tower and the farm behind (its power curve is `public/how/wind/curve.js`) |
| `tools/web/src/solar.js`, `sl-scene.js`, `sl-shots.js` | the solar plant: rows that follow a moving sun, one panel opened, the inverter and line out (its day curve is `public/how/solar/day.js`) |
| `tools/web/src/battery.js`, `bt-scene.js`, `bt-shots.js` | the battery site through one day: cells light as it charges, the sun moves, the town's windows come on (its price curve is `public/how/battery/price.js`) |
| `tools/web/src/flow.js`, `air.js` | the streaks of gas and water, dust, the plume, the sky |
| `tools/web/src/parts.js` | sorts the gas turbine's triangles into the pieces that move on their own |
| `tools/web/src/arrows.js`, `*-arrows.js` | the moving arrows, one short list per step for each machine. One to three a step, coloured by what flows; labels keep off them |
| `tools/web/build.mjs` | builds one small `public/how/<page>/scene.js` per page, with what they share in `public/3d/` |
| `tools/web/poster.mjs` | makes a page's four still pictures (`poster-*.jpg`) |
| `tools/web/plates.mjs`, `plates.py` | draw each machine alone on a clear background (`public/plates/`), for the home page, plant types, the calculator and the "Next" links |

Build after any change: `(cd tools/film && npm ci)`, then `node tools/web/build.mjs`. If the look changed, serve `public/` and run `node tools/web/poster.mjs <page> http://localhost:<port>` so the still pictures match, then `node tools/web/plates.mjs http://localhost:<port>` and `python3 tools/web/plates.py` for the pictures the other pages use. To add a machine, write its entry, geometry and views, and add it to `PAGES` in `build.mjs`.

How it behaves:

- Each step opens with a "Watch:" line that says in plain words what moves. Back and Next go one step at a time; Pause stops the picture. A test checks that every step has its line and no more than three arrows.
- A wide screen (or a phone on its side) puts the story over the left of a full-window picture; the picture fades into the stage colour under the words. A phone held upright keeps the picture at the top and the story below it.
- Light and dark each have their own stage, lamps and reflections. The glow round hot parts is drawn in dark only.
- Reduce Motion: nothing moves by itself. The camera jumps to each step instead of gliding, and Play is there for anyone who wants to run it.
- It comes to rest after 30 seconds without a scroll, press or key, and Play starts it again.
- If frames come slowly it draws fewer pixels, then drops the glow, then halves the streaks and hides the dust. Adding `?quality=high` to the address turns that off, for screenshots.
- No 3D graphics, or no scripts: a still picture takes the machine's place and the steps still read in order.

`tools/film/` also holds an unfinished offline renderer from an earlier plan to ship a film. Only its `scene.js`, `geom.js` and its three.js install are used.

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

The hand-copied Lazard figures were removed on 2026-12-21. The six markets other than PJM and ERCOT were removed with them and put back on 2026-12-22 with their EIA regional build costs; where the live site used a Lazard fixed running cost for them, they now use the same EIA and ATB national figures as PJM and ERCOT. The home page chart keeps to PJM and ERCOT.

## Tests

`npm test` runs `test/*.test.mjs`: the formulas against hand-worked examples, the data file (every value has a source and date), the recorded source values, the refresh script against small fixtures, each plant page against the data file, the section links, the scope statement, the settings page, and the calculator layout in WebKit (`test/spacing.test.mjs`, which needs Playwright).
