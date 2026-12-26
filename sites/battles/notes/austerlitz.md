# Austerlitz: how it is made, and the sources

## Decided
- Style: a French army surveyor's battle watercolour (Dépôt de la Guerre), not Gérard's oil. Napoleon had Bagetti paint such views for his
  topographic cabinet (1801 to 1807), and each view was given its hour. So the battle is told by the clock. Siméon Fort painted Austerlitz this way
  in the 1830s; say that on the page. Avoid glossy 3D, cartoon soldiers, and copying one picture.
- Real ground from elevation data, hills about five times their true height (say so on the page). The mist fills the real valleys and drops with
  the hour: top about 245 m at 7:00, 240 at 9:00, 228 at 9:15, 212 at 10:00, gone by 11:00, with a thick patch at Telnitz around 9:00.
  Soult's men start under it at Puntowitz and climb out of it.
- The art leads: the reader stands among the men, a little above their heads, and looks into the low sun wherever the ground allows (`views.js`).
  One wide view stays, from the summit at two in the afternoon, where the plan has to be seen whole. The sun is painted lower and bolder than it
  stood, and figures are many times life size.
- The picture runs to its own edges. It had a torn paper margin until December 2026; it read as a sheet on a desk and was taken out on purpose.
- Headline font: Prata (OFL, in `public/fonts`), one weight. Literata for reading.

## How it fits together
- `tools/austerlitz-ground.py` makes `public/austerlitz/ground.webp` (heights, ponds) and `js/austerlitz/land.js` (dyke, streams). The Pratzeberg comes
  out at 322 m (published: 324 m). Pond shores and stream lines are reconstructions.
- `js/austerlitz/battle.js`: chapters, units by the hour, firing, ice holes, places.
- `shaders.js`: the paint (washes, mist, frost, ice, smoke, paper). `watercolour.js`: sets it up and draws a frame. Light, mist and frost by the hour are
  the tables at the top.
- `ranks.js` (no drawing, tested in `test/austerlitz-motion.test.mjs`): where each man stands, looks and how far he has walked. `figures.js`: the
  jointed models. `troops.js`: what each man is doing, and the drawing. `strokes.js`: the shader that swings the joints.
- `country.js`: roads, villages, vineyards, trees, country people. `trees.js`: the painted sheet of cut-outs. `air.js`: smoke, chimneys, mist shreds, crows, fires.

## Movement and art pass
- The flat painted soldiers became small jointed models, washed like the ground: thin colour and bare paper on the sunny side, violet in the shade, darker at
  the drying edge. The last pass (`PAPER_FS`) settles the whole picture into flat dabs, which is what keeps the models from looking like models.
- A stride is the ground covered (`track`, `walked`), so a unit that waits stands. Men look where they go, face the enemy when they step back slowly, and turn
  round when driven off. Volleys go by companies inside the `FIRE` windows; part of a unit that is `wild` uses the bayonet instead.
- `slots` draws a unit up in companies with gaps, inside the ground `UNITS` gives it, and `drillBook` sends each man to the nearest place when that ground changes
  shape. Each group of about 36 figures has colours, a drummer and an officer; they are among the unit's own figures, not extra ones.
- Coats far away are the colours of the page's key. French horse are all in blue for that reason, though the dragoons wore green.
- Three units are drawn beside their written place for a while (`ASIDE` in `ranks.js`): the Russian guns 360 m from the column they march with, and both
  Guards' horse 420 m south of it from about 12:20 to 2 pm. At the size figures are drawn they would otherwise ride through the infantry.
- Frost lies on the fields until men tread it: `trodden` works out once when each patch was first walked on. It thins as the sun gets up. Fires on the French
  side at dusk, country people with carts, vineyards, stacks and crows are scenery, not sources.
- `views.js` is the camera's whole path: rows of a time, the eye, the point it looks toward and the tip. A repeated time is a cut, and `engine/glide.js`
  flies over the heads there. Heights count from 0, not from the ground, and the ground runs from -2 to 8, so the player is given a point six units
  ahead of the eye (`ahead` in `glide.js`) and not a spot on the plane at 0.
- `test/austerlitz-views.test.mjs` keeps the eye off the ground, out of everybody's way and on the right unit where Next stops. It reads a coarse
  copy of the ground (`test/fixtures`), because the ground is a picture that only a browser can open. Take the copy again if `ground.webp` changes.
- Close to, a man is carved round (`near.js`, with the same `engine/shaper.js` as Gettysburg): face, hat with its cockade or plate, lapels or crossbelts, pack,
  hanger, musket and bayonet, 7 to 9 thousand corners a man and 12 to 14 thousand mounted. Each kind is made the first time one comes close, in a few
  milliseconds. `CLOSE` in `troops.js` is how many corners they may take together, nearest first, and only men inside the picture count.
- Near the eye the ground's wash breaks into strokes, and stubble, frosted grass, clods and dead weeds stand on it (`grow` in `watercolour.js`). A patch
  always grows the same thing, and little where men have marched. No tree stands between the eye and what it looks at (`low` in `TREE_VS`).
- Flags: the French 1804 pattern (white lozenge, red and blue corners, gold letters and wreaths), the Russian 1797 cross with the eagle in the middle, the
  Austrian eagle in a flamed border. The letters are strokes, not words.
- The chapel above Augezd, where the accounts put Napoleon at the end, stands behind him in the last picture and beside the road in the first one, a
  little south of its true place.
- Nobody jumps from one job to the next: `manner` in `ranks.js` eases how each unit walks and turns, `fireAt` in `troops.js` lets the muskets come up and go
  down, a man who falls starts from the stance he was hit in (`f.was`), and a gun with its team swings round instead of flipping. Units march through the
  points of their way (`through` in `battle.js`) and halt only where two points stand in one place. A test holds hands, legs and headings to believable speeds.
- Houses are drawn to the soldiers' own size (they were half as high), so six or eight stand for a village, with windows, doors and laid roofs near to
  (`built` in `shaders.js`). `country.js` lays them clear of the marching men: `LAID` for villages set by hand, `OPEN` for ground kept empty. A test fails when a
  house blocks the eye or a man near it stands in a wall, so move the house, not the test, after changing a unit's way or a view.
  Walls go 1.5 into the ground, or a house on a steep slope hangs in the air on its low side.
- Telnitz from 20 to 41 s: the French hold the gap between the houses, Kienmayer's Austrians come at it, and Friant's men run in past the reader at about half
  past eight and push them out. The accounts put his counter-attack between eight and nine and let him hold the village only for minutes.
- The two Guards' horse stand about 1.4 units apart. Closer than that the horses ride through each other in front of the reader.
- Cost (instanced corners in one frame at 1280 by 800): 0.3 to 0.85 million on the path, about what it was from the air (0.33 to 0.71).
  `NEAR` in `troops.js` caps how many figures get the full model.
- On slow devices the hidden sheet shrinks to half size and grows back once the device keeps up (`engine/finely.js`); the paper stays sharp.
- Browser check: `PW_DIR=<folder with playwright> node test/e2e/austerlitz.mjs <out> <laptop|phone> <light|dark>`. Without a graphics chip it runs at
  2 to 4 frames a second, so allow about six minutes.

## Not checked yet
A real phone, Safari, Firefox, and the frame rate on a real graphics chip.

## Sources and what they disagree on
- Stutterheim, an Austrian general who fought there (1807, English 1808): https://www.gutenberg.org/cache/epub/66641/pg66641-images.html .
  Says the ice did not prevent "many from perishing", 4,000 taken at Augezd, the dyke two men wide.
- Ponds: J. Holland Rose, "The Ice Incident at the Battle of Austerlitz": https://zenodo.org/records/2107068/files/article.pdf . Drained within days on
  Napoleon's order: 28 or 30 guns, 150 horses, two (some say three) men; nothing in the Menitz pond. Another report: 18 guns, 180 horses.
  The 30th Bulletin claimed 20,000 drowned. Ian Castle estimates about 200: https://www.napoleon-series.org/reviews/military/c_goetz.html
- Hours: https://www.movingpolygons.com/map/chrisjager/the-battle-of-austerlitz-1805.md (from Stutterheim, Goetz, Duffy; good to half an hour) and
  https://warhistory.org/article/battle-of-austerlitz-2-december-1805-part-ii . Soult's start is given as 8:00, 8:30 or 9:00.
- Strengths used: https://www.napoleon-series.org/military-info/virtual/austerlitz/c_oob.html . Older books give the Allies 85,000 or more;
  Castle about 73,000 against 74,500 French.
- Losses: French 1,305 killed, 6,940 wounded, 573 taken. Allies 27,000 (Chandler, Duffy, Goetz) up to 36,000, with about 11,500 prisoners.
- Places today: https://www.austerlitz.org/en/history-trail-of-the-austerlitz-battlefield-list-of-locations/
- The heights were given up partly on purpose; the final attack was fixed only on 1 December. "The sun of Austerlitz" is a later phrase (1812).
- Art: https://collections.louvre.fr/en/ark:/53355/cl020009499 (Bagetti, for Napoleon), https://collections.louvre.fr/en/ark:/53355/cl020212309 (Fort,
  Austerlitz at four in the evening), and the French defence ministry's page on how the views were made:
  https://www.memoiredeshommes.defense.gouv.fr/musees-collections-mecenat-2/collection-du-ministre/technique-de-realisation--regles-et-instructions
- Added for the longer text: Britannica's battle article, J. Holland Rose's Life of Napoleon I (Gutenberg 14290), Weyrother at napoleon.org, and
  Achilles Rose on Borodino (Gutenberg 7973). Links are on the page.
