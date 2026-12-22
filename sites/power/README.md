# Power

Live at https://power.hatethespurs.com once merged (custom domain on the Worker; workers.dev is off).

Three sections: Cost to build (a dashboard of what new gas, solar and battery plants cost in PJM and ERCOT, with live breakeven inputs), How it works (animated explainers, one per technology) and Prices (a placeholder; the price tracker is not built). Every page opens with the same row of section links (`.pw-sections`); the shared top bar holds no site links by design (docs/design-standard.md).

- `public/how/index.html` is the How it works landing page: a card per technology (gas simple cycle, gas combined cycle, solar, wind, battery, nuclear, hydro) with a small looping isometric miniature, and a Key sources note. Each technology lives in its own folder, `public/how/<slug>/` (its own `index.html`, `anim.js`, `anim.css`). The miniatures are static SVG drawn with the anatomy skill's isometric kit; they move only through CSS in `site.css` (`.how-th`), inside `prefers-reduced-motion: no-preference`.

- `public/data/inputs.json` holds every number with its unit, source name, link, date and kind (`published`, `my calculation`, `estimate`, or `not found` with a null value). Nothing is filled from memory. The page shows the source name as a link; date and basis sit in the Details line.
- `public/js/calc.js` has the formulas (capital recovery factor, revenue needed, breakeven, gross CONE). `public/js/app.js` draws the page from the data.
- `npm test` runs `test/formulas.test.mjs` (hand-worked examples), `test/data.test.mjs` (every value has a source and date; no em dashes or company names) and `test/how-index.test.mjs` (the landing page links each slug to `/how/<slug>/` in its group, and every page has the section links).
- Static pages carry the shared header and footer blocks; `npm run sync-ds` at the repo root fills them.

Not done: the site is not yet listed on sites.hatethespurs.com. The shared 404 list (`packages/foundation/components.mjs`) feeds every site's 404 page, so adding it there redeploys every site; do that as its own change.
