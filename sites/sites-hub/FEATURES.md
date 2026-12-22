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
| Site list (short intro, then one card per site: banner, name, purpose, one fact line; stacked on phones, one row per site from 740px) | `data/sites.json` (order, purpose, fallback fact), `scripts/build.mjs` → `public/index.html`, `public/site.css` | `test/build.test.js`, `test/e2e/layout.spec.js` |
| Card banners (a small redrawn piece of each site's real screen, inline SVG built from that site's data, its own colours, light and dark) | `scripts/banners.mjs` (one function per site) → `public/index.html`; colours in `public/site.css` (`.card__banner`) | `test/build.test.js`, `test/e2e/layout.spec.js` |
| Fact line (read at build time from each site's data in this repo; falls back to `fact` in `data/sites.json`) | `FACTS` in `scripts/build.mjs` | `test/build.test.js` |
| Pick one for me | `public/pick.js` | `test/e2e/layout.spec.js` |
| 404 (same hero and cards, so every site is one tap away) | `scripts/build.mjs` → `public/404.html` | `test/build.test.js` |
| Look and fonts (the hub sets its own neutral ground, ink and typefaces in `site.css`: Young Serif headings, Familjen Grotesk text; the type scale and controls come from the design system) | `public/site.css`, `public/fonts/`, `public/ds/` (pinned design-system copy, don't edit) | `test/build.test.js` |
| robots, favicon | `public/robots.txt`, `public/favicon.svg` | n/a |
| Security headers (strict CSP) | `src/worker.js` | n/a |
