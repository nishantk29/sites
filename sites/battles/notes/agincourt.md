# Agincourt: how it is built

Seven chapters, 120 seconds, 40 men per figure. The reader stands among the men, inside a picture in the manner of the books painted in
Paris around 1410: clean flat colour, blue hills, scalloped clouds, a gold sun, brown ink outlines. There is no page, border or paper.

## Files
- `public/js/agincourt/battle.js`: chapters, units and `ESTIMATES`. Each unit's `counts` give three army sizes
  (12,000 v 9,000; 15,000 v 8,000; 24,000 v 6,000). The totals come from the historians named on the page; the split between units is ours.
- `figures.js`: colours, and what each kind wears (one row of a dye table per look).
- `moves.js`: pure. Drawn poses, stride tied to the ground covered, the archers' beat, the charge breaking, how a man falls. No art in it.
- `views.js`: the eye's path, one row per place. Next lands a second before the following step, so those frames were chosen first.
- `near.js`: people, horses, armour and weapons carved in the round, part by part (a body, a head, a tool), at four grains.
- `bones.js`: the joints, worked out on the graphics card from the pose numbers in `moves.js`.
- `country.js`: trees, castle, church, houses, wagons, stakes, banners' poles, and where the woods stand. `arms.js` paints the banners.
- `shafts.js`: stakes, and every arrow worked out once (who, when, where it lands); the card draws them from the clock alone.
- `tempera.js`: every shader: sky, field, shoots and clods, things, people, arrows, ink.
- `ground.js`: what is painted once for the field (puddles, hoof-marks, village names). A small map holds when each patch was first trodden and how heavily, so mud spreads with the clock and draws back with the slider.
- `extras.js`: people outside the armies (priests, the boy with the pack-horse, heralds, crows). They never go into `UNITS`.
- `illumination.js`: puts it together. Each man is sent in parts, and each part is drawn at the grain his height on the screen asks for. The fine ones
  are carved in idle moments, those in view first, and a plain one stands in until then.
- `main.js`: camera shots, the estimate buttons, `window.battle` for the tests.
- `pages/agincourt.mjs` (text and sources), `public/css/agincourt.css`, Grenze Gotisch (credited in `app.json`).

## Traps
- French units end near z = -61 and fade out by design. Units not on the page yet start far off it, or their name tags show.
- Don't turn a wide block by 180 degrees (`a: 360`): it wheels round its centre and leaves the field. Figures turn one by one instead.

- `figureMove` reuses one object for every man. Copy what you need before the next call.
- The close-up covers 71 to 86. The crush before it, 64 to 71, is seen in the round, mallets and all.
- Pictures taken with software graphics need a real idle moment before the shot, or the plain carvings are all you see.
- The haze goes for a reader who looks down from high up; without that the view from above is a white-out.

## Cost
- 140,000 to 520,000 triangles a frame at phone size, shadows included, 730,000 in the crush under the close-up. Corners are shared, so the card works out far fewer.
- Script at phone size, processor 4 times slower: middle 8 ms, 95th 10 to 14 ms. Men out of the picture are passed over before their pose is worked out.

## Checks
- `node --test test/*.test.mjs`; `PW_DIR=<folder> node test/e2e/agincourt.mjs [out] [light|dark]` plays it at laptop and phone size.
- `test/agincourt-views.test.mjs`: the eye's height, who is in the picture where Next stops, the carvings, who wears the cross. `test/glide.test.mjs`: the way between stops.
- `test/agincourt-moves.test.mjs`: standing units do not walk, the dead stay put, stakes before arrows, mud only where men have been.
- Not tried on a real phone or in Safari.

## Sources
- The Gesta translation and Monstrelet's battle chapters were read in full. The rest were read as search excerpts; links are on the page.
- "Monstrelet: about 1,600" English dead is from the Johnes translation; the British Heritage page gives him 600.
- Arms checked: Boucicaut, Albret, Camoys, Alencon. Simplified on the banners.
