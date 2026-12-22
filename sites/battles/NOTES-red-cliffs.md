# Red Cliffs: where this stands (paused 2026-12-21, about 11 PM ET)

Paused on the coordinator's request to spread usage. Nothing here has been run yet: not the tests, not the page build, not a browser.

## Written so far
- `public/js/red-cliffs/battle.js`: units, seven chapters, river shape. View looks north-west: Cao Cao (Wulin) at the top, allies and the cliffs at the bottom, wind blows up the screen.
- `public/js/red-cliffs/atlas.js`: every brush mark, painted once on a 2D canvas (ships, soldiers, cliffs, hills, trees, flames, smoke) plus the place names and seal.
- `public/js/red-cliffs/ink.js`: WebGL2 renderer. Paper, river and washes in a ground shader; upright brush-mark sprites sorted back to front; fire spreads out from where the fire ships strike.
- `public/js/red-cliffs/main.js`, `public/css/red-cliffs.css`, `pages/red-cliffs.mjs` (page words, numbers, history versus novel, uncertainty, art note, sources).
- Font: Ma Shan Zheng (OFL), subset to Latin plus 赤壁乌林长江华容道曹周, in `public/fonts/`.

## Next steps, in order
1. `node pages.mjs`, then `npm run sync-ds` at the repo root. Serve `public/` and open `/red-cliffs/`.
2. Look at it and fix the art. Expect shader or atlas mistakes on first run; check the atlas fits in 2048 px (`window.battle` scene has `sheet`).
3. Write `test/red-cliffs.test.mjs` (units on the field every second; moored fleets on their own banks; fire ships reach the fleet by t=64; Cao's fleet mostly lost, allies mostly intact; retreat ends in the north-west; same seed, same picture).
4. Set `ready: true` on the red-cliffs line of `battles.mjs`; add the Ma Shan Zheng credit to `app.json`.
5. Play it through in Chromium with every control; screenshots of opening, fire and end at phone and laptop size, light and dark; reduced motion; no-WebGL fallback.
6. Verify each source link on the page opens (the Wikisource and ANU links were not opened directly).

## Research used (checked 2026-12-21)
- Rafe de Crespigny, Generals of the South, ch. 4 (ANU open research): sickness, first clash, Wulin, Huang Gai's ten ships with reeds, oil and red cloths, skiffs astern, Huarong retreat, "probably about the end of Western 208", site "now close to Jiayu".
- Sanguozhi 54 (Zhou Yu) with Pei Songzhi's notes; Jiangbiao zhuan for the south-east wind, the two li and Zhou Yu's 220,000 to 240,000 estimate. Quoted from memory, not re-read: Sun Quan's biography "more than half died of hunger and sickness"; Liu Bei holding back with 2,000.
- chiculture.org.hk/en/node/4284 on what the novel added; usni.org Naval History Feb 2023.
- Art: Britannica (Han painting), Asian Art Museum (landscape to the Tang), NPM Taipei (Wu Yuanzhi's Red Cliff), Smithsonian (clerical script).
