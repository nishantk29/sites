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
| Site list (hero card, then one card per site; one column on phones, two-by-two from 740px) | `data/sites.json` (order), `scripts/build.mjs` → `public/index.html` | `test/build.test.js` |
| 404 (same hero and cards, so every site is one tap away) | `scripts/build.mjs` → `public/404.html` | `test/build.test.js` |
| Look and fonts | `public/site.css`, `public/ds/` (pinned design-system copy, don't edit) | n/a |
| robots, favicon | `public/robots.txt`, `public/favicon.svg` | n/a |
| Security headers (strict CSP) | `src/worker.js` | n/a |
