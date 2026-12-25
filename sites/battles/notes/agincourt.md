# Agincourt: how it is built

Seven chapters, 120 seconds, 40 men per figure, drawn as a page of a book painted in Paris around 1410.

## Files
- `public/js/agincourt/battle.js`: chapters, units and `ESTIMATES`. Each unit's `counts` give three army sizes
  (12,000 v 9,000; 15,000 v 8,000; 24,000 v 6,000). The totals come from the historians named on the page; the split between units is ours.
- `figures.js`: colours, what each kind wears (one row of a dye table per look) and the list of painted parts hung on a body's joints.
- `moves.js`: pure. Drawn poses, stride tied to the ground covered, the archers' beat, the charge breaking, how a man falls. No art in it.
- `rig.js`: draws the puppets on the graphics card. The vertex shader works out the bones; each part is one stroke with its own shading and ink line.
- `shafts.js`: stakes, and every arrow worked out once (who, when, where it lands); the card draws them from the clock alone.
- `ground.js`: the field shader. A small map holds when each patch was first trodden and how heavily, so mud spreads with the clock and draws back with the slider.
- `extras.js`: people outside the armies (priests, the boy with the pack-horse, heralds, crows). They never go into `UNITS`.
- `page.js`: vellum, ivy border, field, the sky panel that stands up at the back, trees, castle, banners, scrolls with the village names.
- `illumination.js`: puts it together. Everything that stands uses the depth buffer with alpha to coverage, so nothing is sorted by hand. Gold has its own mask and light.
- `main.js`: camera shots, the estimate buttons, `window.battle` for the tests.
- `pages/agincourt.mjs` (text and sources), `public/css/agincourt.css`, Grenze Gotisch (credited in `app.json`).

## Traps
- French units end near z = -61 and fade out by design. Units not on the page yet start far off it, or their name tags show.
- Don't turn a wide block by 180 degrees (`a: 360`): it wheels round its centre and leaves the field. Figures turn one by one instead.

- Figures are seen at the painter's fixed tilt (`TILT` in `rig.js`), not the camera's, and always face the reader's plane: that is the manuscript look. Don't "correct" it.
- `figureMove` reuses one object for every man. Copy what you need before the next call.
- The close-up covers 43 to 86, so arrows loosed after 44 are thinned to what they leave in the ground.
- The dead keep a pale wash (`mood.y` in `rig.js`). Bare vellum was tried: up close they ran together and did not read as men.

## Movement pass, 25 December 2026
- Cameras stand at 44 to 88 (they were 76 to 172), mostly looking west across the field with the English on the left, which joins up with the close-up.
- Corners a frame: 70,000 to 290,000 (the flat stamps before were 5,000; no shadow pass in either). Script cost is the same as before within the noise of the machine.

## Checks
- `node --test test/*.test.mjs`; `PW_DIR=<folder> node test/e2e/agincourt.mjs [out] [light|dark]` plays it at laptop and phone size.
- `test/agincourt-moves.test.mjs`: standing units do not walk, the dead stay put, stakes before arrows, mud only where men have been.
- Not tried on a real phone or in Safari.

## Sources
- The Gesta translation and Monstrelet's battle chapters were read in full. The rest were read as search excerpts; links are on the page.
- "Monstrelet: about 1,600" English dead is from the Johnes translation; the British Heritage page gives him 600.
- Arms checked: Boucicaut, Albret, Camoys, Alencon. Simplified on the banners.
