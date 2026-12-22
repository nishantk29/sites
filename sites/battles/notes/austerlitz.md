# Austerlitz: how it is made, and the sources

## Decided
- Style: a French army surveyor's battle watercolour (Dépôt de la Guerre), not Gérard's oil. Napoleon had Bagetti paint such views for his
  topographic cabinet (1801 to 1807), and each view was given its hour. So the battle is told by the clock. Siméon Fort painted Austerlitz this way
  in the 1830s; say that on the page. Avoid glossy 3D, cartoon soldiers, and copying one picture.
- Real ground from elevation data, hills about five times their true height (say so on the page). The mist fills the real valleys and drops with
  the hour: top about 245 m at 7:00, 240 at 9:00, 228 at 9:15, 212 at 10:00, gone by 11:00, with a thick patch at Telnitz around 9:00.
  Soult's men start under it at Puntowitz and climb out of it.
- The art leads: at each chapter the camera is low and close, and looks into the low sun wherever the ground allows (the shots are in `main.js`).
  The sun is painted lower and bolder than it stood, and figures are many times life size, so the ranks read as troops and not as map marks.
- Headline font: Prata (OFL, in `public/fonts`), one weight. Literata for reading.

## How it fits together
- `tools/austerlitz-ground.py` makes `public/austerlitz/ground.webp` (heights, ponds) and `js/austerlitz/land.js` (dyke, streams). The Pratzeberg comes
  out at 322 m (published: 324 m). Pond shores and stream lines are reconstructions.
- `js/austerlitz/battle.js`: chapters, units by the hour, firing, ice holes, places. `figures.js`: the sheet of painted figures.
- `shaders.js`: all the paint (washes, mist, ice, smoke, paper). `watercolour.js`: sets it up and draws a frame. Light and mist by the hour are the two
  tables at the top. Everything but the drifting mist and the marching step depends only on `t`.
- On slow devices the hidden sheet shrinks to half size (`pace`); the paper stays sharp.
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
