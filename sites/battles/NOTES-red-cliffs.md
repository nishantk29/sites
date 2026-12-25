# Red Cliffs: working notes

For whoever picks this battle up next. `NOTES.md` has the shared contract; this file is only about Red Cliffs.

## What it is

The battle of the Red Cliffs (winter of 208) as a moving ink painting, in seven chapters. Files:

- `public/js/red-cliffs/battle.js`: the history. Units, keyframes, chapters, and the river's line (`RIVER`).
- `public/js/red-cliffs/atlas.js`: the brush. Paints every mark (ships, people, hills, trees, flames, smoke) into one
  sheet when the page opens, with a seeded hair brush on a 2D canvas. Also writes the place names.
- `public/js/red-cliffs/ink.js`: the renderer. The ground (paper, river, washes, names) is one shader. Everything
  standing on it is a mark from the sheet, set upright and sorted back to front each frame.
- `public/js/red-cliffs/main.js`: one camera shot per chapter.
- `pages/red-cliffs.mjs`, `public/css/red-cliffs.css`, `test/red-cliffs.test.mjs`, `test/e2e/red-cliffs.mjs`.

## Choices made on purpose

- The view looks north-west across the river: Cao Cao's bank (Wulin) at the top, the Red Cliffs at the bottom,
  downstream to the right. The south-east wind therefore blows up the picture, and the smoke goes with it.
- One mark stands for about 1,000 men, following Zhou Yu's own estimate (220,000 to 240,000). The ten fire ships are
  drawn one for one. Nobody recorded the number of ships, and the page says so.
- Only what the histories say is drawn. The novel's scenes (the altar and the east wind, the straw boats, the chained
  ships, Guan Yu at Huarong) are named on the page as fiction and left out of the picture.
- Huang Gai's ships look like any allied ship until chapter three, when their red cloths go on (`LOADED` in `ink.js`).
- Colours are the light-colour landscape palette: ink, a little indigo (Cao Cao) and ochre (the allies), and cinnabar
  for the seal, the cloths on the fire ships and the fire. In the dark theme the sheet is dimmed as if by lamplight,
  and the fire alone keeps its brightness.
- Headings are ZCOOL XiaoWei. The brush hand, Ma Shan Zheng, is used only for Chinese characters: the title on the
  page and the names on the painting. Its file holds nine characters. It has simplified forms only, and the page says so.
- The side notes are taller than most screens, so on this page they scroll with the reading instead of staying put.
- Liu Bei's place before the fire is a guess (the page says so). He stands on the south shore, downstream of Zhou Yu.
- The ending: Cao Cao's men form a long column on the road to Huarong (kept clear of trees), Liu Bei follows by land
  and Zhou Yu's fleet moves upstream along the burnt bank, where a few wrecks still smoulder. A picture about as tall as
  it is wide (a phone, a tablet held upright) gets its own last shot (`tallEnd` in `main.js`): it looks up the road from
  over the river, so fleet, bank, column and far ranges stand one above the other. Wide pictures keep the shot that
  shows the Huarong name. The order of march is not recorded; the column is a picture of the retreat, not a record.

## Checked

- `npm test` in `sites/battles`: 28 pass (17 of them Red Cliffs': 13 on the battle's data, 4 that read the built page and hold it to what it must say: the novel's scenes named as fiction, the art note, the points historians disagree about, eight linked sources).
- `npm run precheck` at the repo root passes.
- `test/e2e/red-cliffs.mjs` passes in light and dark: every control at 1280x800 and 390x844, the battle played from
  start to finish, reduced motion (nothing moves while paused), and a browser without WebGL (the chapters still read).
- Every screenshot from those runs was opened and looked at.
- All eight source links were opened on 2026-12-22 and the page's claims matched against them. The Chinese lines
  quoted on the page (ten ships, several tens, the south-east wind, two li, more than half) are in the Wikisource
  text of Sanguozhi 54 and 47.

## Not checked

- A real phone, Safari or Firefox. The cloud machine has no graphics card, so frame rate on real hardware is unknown.
  In software rendering the phone size keeps up with real time and the laptop size runs at about a third of it.
- Sima Guang's "ten ships" (Zizhi Tongjian) is from memory; the Jiangbiao zhuan's ten was read directly.
- The design detector reports the stage's flush picture on both battle pages; that rule is the shared stage's.

## Ideas not done

- A larger brush sheet on big screens, for when the visitor zooms right in.
- Sound: none, on purpose so far.

## Second pass: the night from close to the water (25 December)

The files named at the top are older than the picture. It is now `public/js/red-cliffs/`: `night.js` (draws), `shaders.js` (paint),
`shapes.js` (tower ship, covered boat, small boat, fire ship, man, horse, tent, the cliff), `scene.js` and `fleet.js` (what is where),
`march.js` (stride and pose, pure, tested), `views.js` (one camera path, a few ship lengths off, ridden with a unit).

- Moored fleets are re-ranked by the renderer (`moor` in `fleet.js`): three ranks bow to stern for Cao Cao, two for Zhou Yu, following
  the bank. `UNITS` is untouched. No chains and no ropes are drawn between ships: the chained fleet is the novel's.
- Crews, camp sentries and sleepers, swimmers, grass carriers, stragglers and small boats are scenery outside `UNITS`.
- Men lying on Cao Cao's moored decks stand for "tired and sick" in step one's words; nothing more is claimed.
- The camera's eye must stay north of the cliff (`test/red-cliffs-motion.test.mjs`); the cliff hides anything behind it.
- Cost at the fire (75 to 83 s, 4 times slowdown) is at the limit; flames, embers and crews are only drawn in full near the eye.
- Not done: films, the wide opening frame is still dull, tents are plain cones, land figures are box men, no rain on the river.
