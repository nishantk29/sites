# Red Cliffs: where the work stands

Written 2026-12-22 at a pause. Draft PR 355, base `claude/project-thread-28cn2n`.

## Done
- History (`public/js/red-cliffs/battle.js`), brushwork (`atlas.js`), renderer (`ink.js`), shots (`main.js`),
  page (`pages/red-cliffs.mjs`), stylesheet, two font subsets with their licences and credits in `app.json`.
- On the shared theatre layout, with a `focus` list on every chapter. `ready: true` is set in `battles.mjs`.
- `test/red-cliffs.test.mjs`: 12 tests. `npm test` in `sites/battles` passes (18 of 18).
- Looked at in headless Chromium (software WebGL), light theme, 1280x800: every chapter. 390x844: opening, fire, end.

## Not done yet
1. Root `npm run precheck` (stylesheet on the shared type sizes and `--s` tokens, Impeccable, site checklist).
2. The proving check: play the whole battle with every control at phone and laptop size, light and dark, and
   keep screenshots of the opening, the fire and the end. `test/e2e/play.mjs` is written for Cannae and belongs
   to the Cannae thread, so use a copy of your own outside the repo or ask that thread to take a slug.
3. Dark theme, reduced motion and the page without WebGL have not been looked at.
4. Open every source link on the page. The Wikisource and ANU links were not opened directly.
   "More than half" (Sun Quan's biography) was quoted from memory.
5. Speed on a real phone is unknown. About 1,500 to 2,600 brush marks are sorted and drawn each frame.
6. Update the PR description with the tests run and what was looked at.

## For the Cannae thread (shared files, not edited here)
- `app.json` attribution and note still say "the mosaic art"; they should cover more than one style now.

## How to look at it
`python3 -m http.server 8765` in `sites/battles/public`, then Chromium with
`--use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. `window.battle` takes `seek(t)`.
