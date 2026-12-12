# Power

Live at https://power.hatethespurs.com once merged (custom domain on the Worker; workers.dev is off).

Two sections: Cost to build (a dashboard of what new gas, solar and battery plants cost in PJM and ERCOT, with live breakeven inputs) and Prices (a placeholder; the price tracker is not built).

- `public/data/inputs.json` holds every number with its unit, source name, link, date and kind (`published`, `my calculation`, `estimate`, or `not found` with a null value). Nothing is filled from memory. The page shows the source name as a link; date and basis sit in the Details line.
- `public/js/calc.js` has the formulas (capital recovery factor, revenue needed, breakeven, gross CONE). `public/js/app.js` draws the page from the data.
- `npm test` runs `test/formulas.test.mjs` (hand-worked examples) and `test/data.test.mjs` (every value has a source and date; no em dashes or company names).
- Static pages carry the shared header and footer blocks; `npm run sync-ds` at the repo root fills them.

Not done: the site is not yet listed on sites.hatethespurs.com. The shared 404 list (`packages/foundation/components.mjs`) feeds every site's 404 page, so adding it there redeploys every site; do that as its own change.
