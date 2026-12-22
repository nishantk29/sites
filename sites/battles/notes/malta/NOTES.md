# Siege of Malta: working notes (paused 2026-12-22, at the coordinator's request to spread out usage)

Work in progress. Nothing has been drawn on screen yet: the shaders have never been compiled or looked at.

## Decided
- Art: the siege frescoes Matteo Perez d'Aleccio painted in the Grand Master's palace, Valletta, 1576 to 1581 (about 12
  years after; say so on the page). Original work in that manner: brown outlines, ochre, green earth and smalt, cracked
  plaster, and bare plaster with red chalk underdrawing past the edge. Not a copy of any scene.
- Headline font: Della Respira (OFL, files in public/fonts). Its letterforms follow Florentine Renaissance lettering.
- Real terrain: AWS Terrain Tiles (Mapzen), 28 m a unit, hills about 2.5 times too tall. Credit it in app.json.
- 166 seconds, 10 stages; `dayAt`/`dateAt` in battle.js give the date. The page should show date and day of 119.
- Beside the picture: a small map of the whole island (path in island.path, viewBox 0 0 320 303) for what happens off the
  picture: fleet route, Marsaxlokk landing, Mdina, 7 September landing in the north, last fight near Naxxar.
  Points on it: Marsaxlokk 264,230; Mdina 110,163; Mellieha 64,46; Cirkewwa 32,30; St Paul's Bay 107,76; Naxxar 149,121;
  harbour 229,154; Marsa 208,173; Gnejna 46,117.

## Done (public/js/malta)
harbour.js (terrain and shore helpers), battle.js (units, batteries, camps, ruins, nights), shapes.js (all meshes),
paint.js (ground and place-name canvases), shaders.js (land and sea, solids, puffs, plaster wall pass).

## Next step
1. Write fresco.js: `create(canvas, army)`. WebGL2 or return null. Draw into a framebuffer with two colour targets and a
   depth texture (scale up when the pixel ratio is 1), then the WALL pass. uGround is R16F from `GROUND`; land mesh is a
   1-unit grid. Units: honour `show` (fade at the ends; park x/z far off outside it so the engine hides the name tag),
   `keepTo` land or water, `ferry` men in skiffs, face the way they move. Batteries, smoke, shot, tents, burning, trenches,
   tower, mine, stakes, flags and night all come from battle.js and must depend only on t and clock.
2. main.js (wait for the font, then mountPlayer; one shot per stage), island.js, pages/malta.mjs, css/malta.css,
   a still picture for browsers without WebGL2, test/malta.test.mjs, app.json credits, `ready: true` in battles.mjs.
3. Look at it early and tune. Then play it through with every control, phone and laptop, light and dark, reduced motion.
4. Draft PR against the `battles` branch with pictures of the opening, the turning point and the end.

Scripts here made the terrain (paths point at /tmp; dem.py needs zoom 15 tiles x 17701-17708, y 12876-12882).

## Facts and sources (checked 2026-12-22)
- Grima, Times of Malta, loss of St Elmo: https://timesofmalta.com/article/the-loss-of-fort-st-elmo-1565.799878
  24 May start, Dragut 30 May, ravelin 3 June, assault 16 June, Dragut hit 18 June (stone splinter, or a burst Ottoman
  gun), fell 23 June; up to 1,500 defenders dead, 6,000 to 8,000 attackers by some sources; nine knights taken alive.
- Grima, first days: https://timesofmalta.com/article/the-first-days-of-the-great-siege-of-malta.954706 (about 190 ships,
  about 30,000 fighting men, chain across the creek)
- Grima, lifting: https://timesofmalta.com/article/lifting-1565-siege-malta-joseph-f-grima.978083 (Julian calendar;
  8,000 to 8,500 landed 7 Sept at Cirkewwa, Marfa and Armier; fleet left night of 11 to 12 Sept)
- Stages and disputes: https://battlefieldatlas.app/battles/malta1565 and https://en.wikipedia.org/wiki/Great_Siege_of_Malta
- Ottoman side: https://islamansiklopedisi.org.tr/piyale-pasa and
  https://timesofmalta.com/article/the-great-siege-as-seen-from-the-turkish-perspective.665815 (Cassola's register work)
- Frescoes: https://www.um.edu.mt/library/oar/bitstream/123456789/146849/1/Change_and_continuity.pdf (1576 to 1581; heavily
  overpainted later); prints of 1582: https://www.rct.uk/collection/721033/ ; news maps printed during the siege:
  https://www.journals.uchicago.edu/doi/full/10.1017/rqx.2022.105
- Disputed, to say on the page: Ottoman numbers (22,000 to 48,000), Ottoman dead (10,000 to over 30,000), small relief on
  3 or 5 July, landing place on 7 September, last fight 11 or 13 September, whether a mine opened Castile (Balbi and
  Bosio do not agree with later accounts), how Dragut died, which Mustafa Pasha (Kizilahmedli, often confused with Lala).
- The picture shows about 23,000 attackers (about 10,900 fall) and 8,700 defenders (about 3,800 fall), one figure for 50.
