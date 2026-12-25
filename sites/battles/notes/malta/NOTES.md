# Siege of Malta: working notes

## Decided
- Art: the siege frescoes Matteo Perez d'Aleccio painted in the Grand Master's palace, Valletta, 1576 to 1581 (11 to 16
  years after; the page says so). Original work in that manner: brown outlines, ochre, green earth and smalt, cracked
  plaster, and bare plaster with red chalk underdrawing past the edge. Not a copy of any scene.
- Headline font: Della Respira (OFL, files in public/fonts). Its letterforms follow Florentine Renaissance lettering.
- Real terrain: AWS Terrain Tiles (Mapzen), 28 m a unit, hills about 2.5 times too tall. Credit it in app.json.
- 166 seconds, 10 stages; `dayAt`/`dateAt` in battle.js give the date. The page shows the date and day of 119.
- Beside the picture: a small map of the whole island (path in island.path, viewBox 0 0 320 303) for what happens off the
  picture: fleet route, Marsaxlokk landing, Mdina, 7 September landing in the north, last fight near Naxxar.
  Points on it: Marsaxlokk 264,230; Mdina 110,163; Mellieha 64,46; Cirkewwa 32,30; St Paul's Bay 107,76; Naxxar 149,121;
  harbour 229,154; Marsa 208,173; Gnejna 46,117.

## How it is built (public/js/malta)
- battle.js: units, batteries, camps, ruins, nights and the calendar. A unit with `show` is parked far away outside those
  times, so the shared player hides its name too. The fleet's line must never sweep across Manoel Island; the test checks.
- harbour.js: baked terrain and `keepTo`, which slides men onto land and ships onto water.
- shapes.js, paint.js, shaders.js, fresco.js: meshes, painted ground and lettering, programs, and the drawing itself. The
  scene goes to an off-screen buffer, then the WALL pass adds brush outlines, wavering, plaster grain and cracks.
- island.js: the date plate and the small map of the whole island.
- css/malta.css sets `--picture-shift: 0.15`, because this page also has a plate on the right.
- malta.jpg is a still for browsers without WebGL2: the usual picture at 111.6 s, drawn 1600 by 1000 without names, once every figure has been carved.
- To play it through, copy test/e2e/play.mjs with this page's path, 10 stages and 166 seconds.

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
