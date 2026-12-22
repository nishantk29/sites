# Agincourt: how it is built

Seven chapters, 120 seconds, 40 men per figure, drawn as a page of a book painted in Paris around 1410.

## Files
- `public/js/agincourt/battle.js`: chapters, units and `ESTIMATES`. Each unit's `counts` give three army sizes
  (12,000 v 9,000; 15,000 v 8,000; 24,000 v 6,000). The totals come from the historians named on the page; the split between units is ours.
- `figures.js`: people and horses as jointed puppets, painted from five directions and mirrored.
- `page.js`: vellum, ivy border, field, the sky panel that stands up at the back, trees, castle, banners.
- `illumination.js`: WebGL2 renderer. No depth buffer: everything is sorted far to near. Gold has its own mask and light.
- `main.js`: camera shots, the estimate buttons, `window.battle` for the tests.
- `pages/agincourt.mjs` (text and sources), `public/css/agincourt.css`, Grenze Gotisch (credited in `app.json`).

## Traps
- French units end near z = -61 and fade out by design. Units not on the page yet start far off it, or their name tags show.
- Don't turn a wide block by 180 degrees (`a: 360`): it wheels round its centre and leaves the field. Figures turn one by one instead.

## Checks
- `node --test test/*.test.mjs`; `PW_DIR=<folder> node test/e2e/agincourt.mjs [out] [light|dark]` plays it at laptop and phone size.
- Frame script cost at 4x CPU slowdown with the largest army: median 5.4 ms, without the graphics card's share. Not tried on a real phone or in Safari.

## Sources
- The Gesta translation and Monstrelet's battle chapters were read in full. The rest were read as search excerpts; links are on the page.
- "Monstrelet: about 1,600" English dead is from the Johnes translation; the British Heritage page gives him 600.
- Arms checked: Boucicaut, Albret, Camoys, Alencon. Simplified on the banners.
