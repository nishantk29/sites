# Sites directory: feature map

Read this before a change, then open only the files listed for the feature.

## Test commands

| Command | What it runs | When |
|---|---|---|
| `npm run test:quick` | build `public/index.html`, then `node --test` smoke checks (under a second) | every change |
| `npm run check` | `scripts/guard.mjs`: repeat-mistake checks on what users see (`public/`, `src/`) | every change |
| `npm run fuzz` | the smoke checks three times in random order (seeded) | releases (CI on `v*` tags) |

## Features → files

| Feature (user's view) | Files | Tests |
|---|---|---|
| Site list, "Newest" featured card | `data/sites.json` (order), `scripts/build.mjs` → `public/index.html` | `test/build.test.js` |
| Screenshots of each site | `public/shots/*.jpg`, `scripts/shoot.mjs` (manual, needs Chromium) | `test/build.test.js` |
| Look and fonts | `public/site.css`, `public/ds/` (pinned design-system copy, don't edit) | n/a |
| 404, robots, favicon | `public/404.html`, `public/robots.txt`, `public/favicon.svg` | n/a |
| Security headers (strict CSP) | `src/worker.js` | n/a |
