# Battles: working notes (first handoff 2026-12-21; carried on in the cloud from 2026-12-22)

Named "Battles" and served at battles.hatethespurs.com (owner, 2026-12-22). All ten battles are built. A merge to main that changes this folder deploys it.

## What the owner asked for
- Famous battles brought to life with simulations; educational, fun, beautiful. Art leads the design.
- Ten battles, all agreed: Cannae 216 BC, Red Cliffs 208, Agincourt 1415, First Panipat 1526, Siege of Malta 1565,
  Austerlitz 1805, Ayacucho 1824, Gettysburg 1863, Adwa 1896, Midway 1942. Also short "how it worked" pieces (trebuchet, legion).
- Art of each place: Cannae as a Roman mosaic, Red Cliffs as the river at night in the colours of Han lacquer, Panipat as a Mughal miniature; others open.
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
     `nameHeight(unit, x, z)` on the scene, if given, says how high a unit's name hangs (3 above sea level otherwise).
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
   `highest` (1.5); pass smaller ones if your own shots go nearer or lower. A battle seen
   from among the men gives its camera as a path and lets `engine/glide.js` work out every frame, with `keen: 60` so the player
   keeps to it (Adwa, Austerlitz, Gettysburg, Ayacucho and Malta do this). It also passes `wide`, the view over the whole field
   that the visitor's Farther button draws back and up to, or they would end up looking along the ground from far off. It returns `{ seek(t), setPlaying(on), t, cam, army }`;
   Cannae puts that on `window.battle` so browser tests can jump to a moment.
4. **Page and headline font**: `pages/<slug>.mjs` calls `page({ file: '<slug>/index.html', title, description, script,
   css: '/css/<slug>.css', preload: '/fonts/<file>.woff2', main })`. The markup must keep the ids the player wires:
   `stage`, `field` (the canvas), `labels`, `play`, `prev`, `next`, `scrub`, `speed`, `names`, `follow`, `closer`,
   `farther`, `phase`, `title`, `text`, `scale`. Copy the block from `pages/cannae.mjs` and change the words.
   Keep its shape: `<main class="battle">` holds `<div class="theatre">` (in order: `.title`, `.stage`, `.chapter`,
   `.controls`) and then `<div class="prose">`. `css/theatre.css` lays the theatre out (`site.css` keeps only what every page shares): on
   a phone the title band, the picture pinned to the top of the screen, the panel (telling, slider, pace row) and the Back/Play/Next bar pinned to the foot (`.controls` is `display: contents` there); from 900px wide
   the picture takes the left and the title, telling and buttons stack on the right; a phone on its side does the same.
   Words never lie on the picture: a clock or date goes in the `.title` element (`<p class="hour" id="hour">`, Malta's
   `.siege`). The speed select starts on `read` ("Read along"); `mountLessons` and Red Cliffs call `readAlong`.
   The canvas is `touch-action: pan-y`, so a swipe up or down the picture scrolls the page and a swipe across turns it;
   a renderer of your own on the same canvas gets this for free, so do not set `touch-action: none`.
   Inside `.prose`, write the key to the picture and the numbers (`.prose__side`) before the rest (`.prose__main`):
   on a phone the key then sits right under the controls. `site.css` also puts it first there if a page writes them the other way round.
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

## A battle told as a story (2026-12-31; Cannae first)

The older page was a fact sheet round a moving picture: it gave the ending away in its first step and named the strategy four times.
A told battle works like this. `TOLD` in `battles.mjs` lists them; the others keep the shape above until their turn.

1. It opens inside the moment, in the second person: no date, no legend, no figures, no summary. Nothing before the choice (the title
   and description included) may hint at who won or what the winner did.
2. "What do you do?" comes within three lines, with two or three real options, each with a small plan. Each reply takes the option
   seriously and says what the commander did. Nobody is marked right or wrong.
3. One short line at a time in the band under the picture (never on it), about 150 words for the whole battle, one human detail among them.
   Say what is seen. No "strategy" label: a reader should be able to say the idea because they watched it work.
4. The place and the year come at the end, then what came of it.
5. Everything else goes under one Dig deeper: numbers, who is who, the battle step by step, the reader's choices, why it worked, the ancient
   writers, what historians disagree about, the art, the sources. Nothing researched is dropped.
6. Respect for the dead: no scores, and no joke touches them.

How it is built: `pages/<slug>.mjs` holds the words, one `[data-beat]` a line, in order. `js/<slug>/story.js` (`BEATS`) says what the picture
does during each: a stretch of the battle clock, its pace, `above` for the second picture, `eye` to stand somewhere else in the same place.
`engine/story.js` runs it and `css/story.css` lays it out. The page's buttons are `on`, `back`, `end`, `again`, `dig`; the older page's
controls are missing, and the player gives itself spare ones. A line that needs more room raises the band and the picture moves up with it.
`test/story.test.mjs` holds every told battle to the list above. Have someone who has not seen the page play it before it is shown.

Still to do when the shape is approved: the other nine, one at a time; the front page's one-line moves, which also give endings away; and the
translations of each told page (`npm test` fails on Cannae's until they are done, on purpose).

## Checks (2026-12-22)
- `npm run precheck` at the repo root passes on this branch (after merging main with #331, which limits the one-font
  rule to games). Font sizes must be on the shared scale (15, 17, 20, 22, 28, 40, 44/64) and spacing must use the
  `--s1` to `--s10` tokens, in a battle's own stylesheet too. A page that links `/favicon.svg` must link the dark one.
- Movement and art pass on a battle (figures that walk in step with the ground, drill poses, a fuller field, draw cost, recording
  before and after): `notes/movement-pass.md`, and `tools/motion-check.mjs` for the recording, vertex count and frame-change checks.
- `test/e2e/play.mjs` plays the whole battle in Chromium with every control and saves screenshots. It needs
  `PW_DIR=<folder with playwright>`; `QUICK=1` skips the full play.

## The home page and the shared tables (2026-12-22)
- `battles.mjs` holds `BATTLES` (one line per battle; a battle's thread flips `ready` and sets `art` on its own line only)
  and the tables the home page owns: `ERAS`, `REGIONS` (a box of west, north, east, south in degrees), `WHERE` (each battle's
  age, place, longitude and latitude, and which side of its dot the name sits) and `PIECES` (the short "how it worked" pieces).
- `pages/site.mjs` builds the home page, the help page and the 404 from those tables. `public/js/home.js` runs the filters,
  moves the map and starts the live picture; `public/css/home.css` styles it.
- Each battle's screen has a picture in one material (`CRAFT` in `battles.mjs`): stones, lacquer, wool, enamel, marble, cut
  glass, cloth, a quilt, baskets, a plotting table. Each is a module in `public/js/plates/` exporting
  `(canvas, { width, height, dpr }) => { frame(t), light(x, y), destroy() }`, drawn in hundredths of its height; over 200
  wide it uses its laptop layout. `public/js/plates.js` loads one when its screen is near, plays it once, then lets the
  pointer move the light. Stills in `public/plates` stand in under reduced motion, without WebGL, and where WebGL is drawn
  in software; `test/e2e/plates.mjs` takes them. The opening is a strip of each. Strategies (`PLANS`, `PLAN`) are in `battles.mjs`.
  Each ready battle's row in the list shows `public/stills/<slug>.webp` when that file exists. `test/e2e/stills.mjs` takes
  them (640 by 400, at the moment `STILL_AT` in `battles.mjs` names, 0.6 of the way through without a line there).
- The map: `scripts/build-map.mjs` turns Natural Earth's 110m land file into one SVG path in `map-data.mjs`
  (cut at 30 degrees west, 72 north to 58 south, 1000 by 361). Rerun it only to change the cut or the detail.
- `test/home.test.mjs` checks the tables against each other and the built page.

## State (2026-12-22)
Done on this branch: the shared player, Cannae's page with its history rechecked against Polybius and Livy, the home
page, README and DESIGN.md, the repo's quick checks, and a play-through script that uses every control.

Still open:
- No service worker (no offline use). The Worker config, security headers and hosts entry came with the owner's
  choice of name and address on 2026-12-22.
- Not checked: Safari, a real phone, frame rate on real hardware (the cloud has no graphics card).
- The two "how it worked" pieces (legion, trebuchet) are listed on the home page as planned; neither is built.
- Livy 22.52 (his count of the dead) was read through secondary sources that quote it, not directly.

## Ideas for polish
- On a phone the opening shows eight name tags over a small field.
- At the encirclement the turned African lines read as separate bars.

## Research (checked 2026-12-21)
- Polybius 3.107-118: https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/3*.html
  80,000 foot, ~6,000 horse against 40,000 and 10,000. Romans face south, Paullus on the right by the river, Varro on the
  left, Atilius and Servilius centre; Hasdrubal left, Hanno right, Hannibal and Mago centre. About 70,000 foot dead,
  10,000 prisoners, 3,000 escaped; Hannibal lost about 5,700.
- Livy 22 (excerpted): https://www.johndclare.net/AncientHistory/Hannibal_Sources6.html  45,500 foot and 2,700 horse dead;
  Hannibal about 8,000. Livy 22.46 (Perseus) puts Maharbal on the right where Polybius has Hanno, and names only
  Servilius in the centre. The wind and dust are in Livy only. Varro got away with 70 horsemen (Polybius) or 50 (Livy).
- Date: 2 August by the Roman calendar of the time, perhaps about 1 July by the sun (Derow, in Fronda 2010).
  Site: the right bank is the majority view; De Sanctis and Delbrück argued for the left bank.
- https://www.britannica.com/event/Battle-of-Cannae and https://warhistory.org/article/cannae-216-bc (site disputed;
  Connolly and Goldsworthy put the fight on the right bank). Also https://qart-hadasht.org/sourcecomparisons/cannae/
- Mosaic dating: https://www.getty.edu/publications/romanmosaics/catalogue/italy/ and
  https://smarthistory.org/alexander-mosaic-from-the-house-of-the-faun-pompeii (Alexander Mosaic about 100 BC).
  The page says laid-stone floors were only beginning to appear in Italy around 216 BC; sources give late 3rd to 2nd century BC.

## Only on the Mac
Nothing. The screenshots used the Mac's Brave; a cloud session can use its own Chromium.
