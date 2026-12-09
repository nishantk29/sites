# Contributing
- All numbers and defaults live in `public/js/rules.js`. Never hard-code them elsewhere.
- Game logic is the pure reducer `public/js/table.js`; the same code runs offline (localStorage) and in the `Room` Durable Object. Keep it free of DOM and network.
- Do not change the `Room` class name or the migration (`v1`, `new_sqlite_classes: ["Room"]`). Rule changes must be pinned per table (`RULES_VERSION`).
- Copy: sentence case, plain, no em dashes; `npm test` runs copy-lint. One font: Geist, from the shared game kit. No other faces.
- Targets 44px, body 16px, nothing under 13px; motion transform/opacity only, 400ms or less.
- Before opening a PR: `npm test`, then the e2e (`npm run e2e`), then `node scripts/stamp-sw.mjs` if anything in `public/` changed.
- Never commit secrets.
