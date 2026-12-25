# Sites directory: feature map

Read this before a change, then open only the files listed for the feature.

## Test commands

| Command | What it runs | When |
|---|---|---|
| `npm test` / `npm run test:quick` | build `public/index.html` and `public/404.html`, then `node --test` smoke checks (under a second) | every change |
| `npm run check` | `scripts/guard.mjs`: repeat-mistake checks on what users see (`public/`, `src/`) | every change |
| `npm run fuzz` | the smoke checks three times in random order (seeded) | releases (CI on `v*` tags) |

## Features → files

| Feature (user's view) | Files | Tests |
|---|---|---|
| Site list (short intro, then one screen per site: object, name, purpose, one fact line, link; no cards) | `data/sites.json`, `scripts/build.mjs` → `public/index.html`, `public/site.css` | `test/build.test.js`, `test/e2e/layout.spec.js` |
| 3D objects, one per site, drawn from its subject; still pictures where the scene is not loaded | `tools/stage/`, `public/stage.js`, `public/stage-3d.js`, `public/art/` | `test/build.test.js`, `test/e2e/layout.spec.js` |
| Each site's own words, colours, lettering and art | `card.json` in the site's folder, `scripts/cards.mjs` → `public/cards.css`, `public/art/cards/`; `tools/names.mjs` → `public/fonts/names/`; `tools/stage/src/panel.js` | `test/build.test.js`, root `scripts/site-cards.test.mjs` |
| Fact line (read at build time from each site's data in this repo; falls back to `fact` in `data/sites.json`) | `FACTS` in `scripts/build.mjs` | `test/build.test.js` |
| Pick one for me | `public/pick.js` | `test/e2e/layout.spec.js` |
| 404 (the shared page: a button home and every site) | `scripts/build.mjs` → `public/404.html` | `test/build.test.js` |
| Look and fonts (the hub sets its own neutral ground, ink and typefaces in `site.css`: Young Serif headings, Familjen Grotesk text; the type scale and controls come from the design system) | `public/site.css`, `public/fonts/`, `public/ds/` (pinned design-system copy, don't edit) | `test/build.test.js` |
| robots, favicon | `public/robots.txt`, `public/favicon.svg` | n/a |
| Security headers (strict CSP) | `src/worker.js` | n/a |
