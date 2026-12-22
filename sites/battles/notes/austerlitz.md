# Austerlitz: work in progress (paused 2026-12-21, about 11 PM ET)

## Decided
- Style: a French army surveyor's battle watercolour (Dépôt de la Guerre), not Gérard's oil. Napoleon had Bagetti paint such views for his
  topographic cabinet (1801 to 1807), and each view was given its hour. So the battle is told by the clock. Siméon Fort painted Austerlitz this way
  in the 1830s; say that on the page. Avoid glossy 3D, cartoon soldiers, and copying one picture.
- Real ground from elevation data, hills about five times their true height (say so on the page). The mist fills the real valleys and drops with
  the hour: top about 245 m at 7:00, 240 at 9:00, 228 at 9:15, 212 at 10:00, gone by 11:00, with a thick patch at Telnitz around 9:00.
  Soult's men start under it at Puntowitz and climb out of it.
- Headline font: Prata (OFL, in `public/fonts`), one weight. Literata for reading.

## Done
- `tools/austerlitz-ground.py` makes `public/austerlitz/ground.webp` (heights, ponds) and `js/austerlitz/land.js` (dyke, streams). Checked: the
  Pratzeberg comes out at 322 m (published: 324 m). Pond shores and stream lines are reconstructions.
- `js/austerlitz/battle.js`: 8 chapters, all units by hour, firing, ice holes, places. A quick check found keys in order and everyone inside the field. Losses at
  the end: French 8,550 of 70,150; Allied 24,900 of 65,650 (artillery crews are not counted in either).
- `js/austerlitz/figures.js`: the sheet of painted figures. It ran without errors, but **nobody has looked at it yet**.

## Next step
1. Look at the figure sheet (`paintSheet()`), fix the drawing.
2. Write `js/austerlitz/watercolour.js` (`create(canvas, army, ground)`), own WebGL2 renderer:
   - bake the ground painting once (field strips, roads, streams, woods, brush strokes down the slope), mesh about 256 x 256;
     y = (metres - 225) * 0.05, squeezed above 330 m, so the engine's label height of 3 roughly fits;
   - low winter sun moving with the hour, terrain shadows in a small pass; mist worked out per point from depth below its top;
   - figures as instanced upright cut-outs with long shadows; smoke puffs that depend only on `t`; small houses, trees;
   - ice that cracks and opens at `HOLES`; guns that fall on water sink; `taken` units leave prisoners, not fallen;
   - last pass: paper grain, pigment edges, ragged unpainted margin, dimmer in dark mode; place names kept a steady size.
3. `js/austerlitz/main.js`: load `ground.webp` first, then `mountPlayer`; under reduced motion redraw once loaded. Show the hour on the picture.
4. `pages/austerlitz.mjs`, `css/austerlitz.css`, registry line, `app.json` credits (Prata; Terrain Tiles by Mapzen, EU-DEM Copernicus, SRTM USGS),
   `test/austerlitz.test.mjs`.
5. Play it all in Chromium at phone and laptop size, light and dark; then a draft pull request against the battles branch.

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
