# Battles: working notes (first handoff 2026-12-21; carried on in the cloud from 2026-12-22)

Working name "Battles". One battle built (Cannae); nothing is deployed and there is no wrangler config, so a merge cannot deploy it.

## What the owner asked for
- Famous battles brought to life with simulations; educational, fun, beautiful. Art leads the design.
- Ten battles, all agreed: Cannae 216 BC, Red Cliffs 208, Agincourt 1415, First Panipat 1526, Siege of Malta 1565,
  Austerlitz 1805, Ayacucho 1824, Gettysburg 1863, Adwa 1896, Midway 1942. Also short "how it worked" pieces (trebuchet, legion).
- Art of each place: Cannae as a Roman mosaic, Red Cliffs as a Chinese ink scroll, Panipat as a Mughal miniature; others open.
  Check the art really belongs to the place and period, and say on the page when a style is later than its battle.
- A headline font per battle that matches its art, plus one reading font shared by all. Body 16 to 18px, line height about 1.5,
  lines under 75 characters, contrast 4.5:1, real italics only. Avoid Inter, Roboto, Open Sans, Lato, Poppins, Montserrat,
  Fraunces, Space Grotesk, Bricolage Grotesque.
- Finish Cannae and show it to him before building any other battle.

## How a new battle plugs in (interface fixed 2026-12-22; keep it steady)

A battle is four things of its own plus one line in the registry. `<slug>` is its row in `battles.mjs` (red-cliffs,
agincourt, panipat, malta, austerlitz, ayacucho, gettysburg, adwa, midway). Copy Cannae's files as the worked example.

1. **History**: `public/js/<slug>/battle.js` exports `UNITS`, `CHAPTERS`, `DURATION` and `MEN_PER_FIGURE`.
   - `CHAPTERS`: `[{ t, title, text, focus? }]`, first at `t: 0`, in order of time. The words beside the picture.
     `focus` is an optional list of unit ids whose name tags show during that chapter (all show when it is left out).
   - `UNITS`: `[{ id, side, kind, figures, label?, who?, tag?, keys }]`. `keys` are keyframes `{ t, x, z, w, d, a, b, alive, wild }`;
     each key states only what changes. x and z are the centre, w and d the width and depth, `a` a turn in degrees,
     `b` a bow of the middle towards the front, `alive` the share still standing (1 to 0), `wild` disorder (0 to 1).
     `side` and `kind` are free strings that only your art reads (the label gets class `tag--<side>`).
     `label` and `who` are the name tag; `tag: [dx, dz]` is where it sits from the unit's centre.
   - North is -z, east is +x. Keep the field within about 75 by 72 units so the camera limits fit.
2. **Art and drawing code**: `public/js/<slug>/<style>.js` exports `create(canvas, army)`.
   - `army` is `buildArmy(UNITS)` from `engine/timeline.js`: each unit with filled `keys` and `figures`
     (`{ u, v, jx, jz, phase, luck, falls }`; `falls` is the moment that figure dies, or Infinity).
   - Return `null` if the browser cannot draw it (the page then shows the words only), or a scene `{ draw(frame) }`.
   - `frame` is `{ t, clock, viewProj, eye, cam, duration }`. `t` is battle time; draw must depend only on `t` and
     `clock`, so the slider can jump anywhere. `clock` is seconds of real time for idle motion and stands still under
     reduced motion. `viewProj` is a column-major 4x4 Float32Array, `eye` the camera position.
   - `engine/gl.js` `draw(batches, { viewProj, eye, time, dusk, sun, reach })` casts shadows from `sun` (a unit vector
     towards the sun); `dusk` (0 to 1) warms and dims the light. Both are optional.
   - The art owns its whole look. Tiles can reuse `engine/gl.js` (instanced bevelled blocks, 11 floats each) as
     `cannae/mosaic.js` does. A style that is not tiles (ink, paint, print) writes its own renderer on the same
     canvas, WebGL2 or 2D, and uses `project()` from `engine/camera.js` if it draws in 2D.
   - Helpers in `engine/timeline.js`: `poseAt(keys, t)`, `place(pose, u, v)`, `smooth`, `rng(seed)`.
3. **Page entry**: `public/js/<slug>/main.js` calls
   `mountPlayer({ battle, art, shots, whole })` from `engine/player.js`. `shots` is one camera
   `{ x, z, dist, yaw, pitch }` per chapter; `whole` is the opening view.
   Optional limits for the visitor's own zooming and tilting: `closest` (45), `farthest` (290), `lowest` (0.4) and
   `highest` (1.5); pass smaller ones if your own shots go nearer or lower. It returns `{ seek(t), setPlaying(on), t, cam, army }`;
   Cannae puts that on `window.battle` so browser tests can jump to a moment.
4. **Page and headline font**: `pages/<slug>.mjs` calls `page({ file: '<slug>/index.html', title, description, script,
   css: '/css/<slug>.css', preload: '/fonts/<file>.woff2', main })`. The markup must keep the ids the player wires:
   `stage`, `field` (the canvas), `labels`, `play`, `prev`, `next`, `scrub`, `speed`, `names`, `follow`, `closer`,
   `farther`, `phase`, `title`, `text`, `scale`. Copy the block from `pages/cannae.mjs` and change the words.
   Keep its shape: `<main class="battle">` holds `<div class="theatre">` (in order: `.title`, `.stage`, `.chapter`,
   `.controls`) and then `<div class="prose">`. `site.css` lays the theatre out: the picture fills the first screen
   edge to edge; from 900px wide the title and the telling sit over its left side on plates and the picture slides
   right from under them (`--picture-shift` on `.stage`, read by the player); on a phone they sit above and below.
   `public/css/<slug>.css` declares the headline `@font-face` and sets `:root { --battle-font: ...; }`; it may also
   restyle `.stage`, `.tag` and `.k` swatches for the battle. Literata stays the reading font everywhere.
   Font files go in `public/fonts/` with their licence text, and a credit in `app.json`.
5. **Registry**: set `ready: true` on your own line of `battles.mjs`. The home page reads it.
6. **Tests**: `test/<slug>.test.mjs`, modelled on `test/battle.test.mjs` (every unit on the field at every second,
   the key turns of the battle, the losses).

Then run `node pages.mjs` in `sites/battles` and `npm run sync-ds` at the repo root.

Who owns what: a battle's thread edits only its own `js/<slug>/`, `css/<slug>.css`, `pages/<slug>.mjs`, `<slug>/`,
`test/<slug>.test.mjs`, its fonts, its line in `battles.mjs` and its font credit in `app.json`. The engine
(`js/engine/`), `build.mjs`, `pages.mjs`, `pages/site.mjs`, `site.css` and the home page belong to the Cannae thread;
ask there for an engine change instead of editing it.

Files: `engine/timeline.js` (style-free, tested), `engine/camera.js`, `engine/gl.js` (tile renderer, optional),
`engine/player.js` (clock, camera, controls, name tags). `build.mjs` copies the theme script from
`sites/power/public/help/index.html`.

## Checks (2026-12-22)
- `npm run precheck` at the repo root passes on this branch (after merging main with #331, which limits the one-font
  rule to games). Font sizes must be on the shared scale (15, 17, 20, 22, 28, 40, 44/64) and spacing must use the
  `--s1` to `--s10` tokens, in a battle's own stylesheet too. A page that links `/favicon.svg` must link the dark one.
- `test/e2e/play.mjs` plays the whole battle in Chromium with every control and saves screenshots. It needs
  `PW_DIR=<folder with playwright>`; `QUICK=1` skips the full play.

## Half done (from the first handoff; being worked through)
- Root `npm test`: 472 tests, 458 passed, 5 failed on the last full run. After that run I added the credits note and
  favicon-dark.svg (not re-run). Still expected to fail:
  - design-standard: own-font and site-spacing in site.css (Cinzel and Literata break the one-font rule; the owner's
    newer "own fonts per site" answer needs that rule and its check updated, with a ledger entry. Don't just list it as known).
  - footer-pin: not diagnosed; probably the same page layout on short pages.
- `npm run precheck`, CI, Impeccable and the site checklist have not been run. No DESIGN.md, README, service worker,
  security headers, hub listing or hosts entry yet. docs/requirements.json not updated.
- Browser: only stepped through with Next in headless Brave on the Mac, no console errors. Not yet done: a full play from
  start to end, the slider, speed, drag, zoom and keyboard, phone widths, dark mode, reduced motion, the home and help pages
  (public/cannae.jpg has not been looked at), frame rate, Safari, a real phone.
- No private preview published yet.

## Ideas for polish
- At the encirclement the rotated African lines read as separate bars; the AUFIDUS lettering sits under the river bank in
  some views; names can cover figures on narrow screens.

## Research (checked 2026-12-21)
- Polybius 3.107-118: https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/3*.html
  80,000 foot, ~6,000 horse against 40,000 and 10,000. Romans face south, Paullus on the right by the river, Varro on the
  left, Atilius and Servilius centre; Hasdrubal left, Hanno right, Hannibal and Mago centre. About 70,000 foot dead,
  10,000 prisoners, 3,000 escaped; Hannibal lost about 5,700.
- Livy 22 (excerpted): https://www.johndclare.net/AncientHistory/Hannibal_Sources6.html  48,200 dead; Hannibal about 8,000.
  "Maharbal on the right" is from memory of Livy 22.46: verify it.
- https://www.britannica.com/event/Battle-of-Cannae and https://warhistory.org/article/cannae-216-bc (site disputed;
  Connolly and Goldsworthy put the fight on the right bank). Also https://qart-hadasht.org/sourcecomparisons/cannae/
- Mosaic dating: https://www.getty.edu/publications/romanmosaics/catalogue/italy/ and
  https://smarthistory.org/alexander-mosaic-from-the-house-of-the-faun-pompeii (Alexander Mosaic about 100 BC).
  The page says laid-stone floors were only beginning to appear in Italy around 216 BC; sources give late 3rd to 2nd century BC.

## Only on the Mac
Nothing. The screenshots used the Mac's Brave; a cloud session can use its own Chromium.
