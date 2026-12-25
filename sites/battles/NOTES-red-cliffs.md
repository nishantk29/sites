# Red Cliffs: working notes

For whoever picks this battle up next. `NOTES.md` has the shared contract; this file is only about Red Cliffs.

## What it is

The battle of the Red Cliffs (winter of 208) as a night on the river in the black, indigo, ochre, vermilion and gold of Han
lacquer, in seven chapters, seen from close to the water. Chapter 5 is drawn a second time as gold cut into lacquer (the
close-up). Files, all in `public/js/red-cliffs/`:

- `battle.js`: the history. Units, keyframes, chapters, the river's line (`RIVER`), the close-up's times (`MOMENT`).
- `night.js`: the renderer. Four passes: sky, water and banks; every solid thing upside down in the water; the things
  themselves; what has no hard edge. Solid things are a few shapes drawn many times.
- `shaders.js`: sky, moon, hills, water, banks, marsh, and the paint of every solid thing. `soft.js`: flame, smoke, sparks,
  burning scraps, lantern light, wakes, mist, rain. `limbs.js`: how men and horses bend, and what they wear.
- `build.js`: the tool shapes are made with (flat faces, turned bodies, bodies drawn out along a line).
  `shapes.js`: the four ships and the tent. `figures.js`: the man and the horse with its rider, each fine and plain.
  `land.js`: the cliff, reeds, the marsh's willows, sedge and cart, a crow, a rope; and `ROAD`, the road's line.
- `scene.js`: what is where each frame (troops, camp, fire, smoke, the marsh). `fleet.js`: the ships, their crews, the
  ships that meet in the first clash, how a ship burns. `march.js`: stride and pose, pure, tested.
- `views.js`: the one camera path. `main.js`: mounts the player, the close-up and the two "what if" switches.
- `qiangjin.js` and `engrave.js`: the close-up. Finished; leave them alone.
- `pages/red-cliffs.mjs`, `public/css/red-cliffs.css`, `test/red-cliffs.test.mjs`, `test/red-cliffs-motion.test.mjs`,
  `test/red-cliffs-moment.test.mjs`, `test/e2e/red-cliffs.mjs`.

## Choices made on purpose

- -z is Cao Cao's bank (Wulin), +z the Red Cliffs, +x downstream. The south-east wind blows towards -z: smoke, sparks and
  every flag go that way, whichever way a ship lies. With the wind turned ("what if") they go the other way.
- Sides follow the page's key: Cao Cao indigo (hulls, decks, sails, coats, with gold trim), the allies ochre and brown.
  Vermilion is only the cloths on Huang Gai's ships, their sails once loaded, and the fire.
- One figure stands for about 1,000 men, following Zhou Yu's own estimate (220,000 to 240,000). The ten fire ships are
  drawn one for one. Nobody recorded the number of ships, and the page says so.
- Only what the histories say is drawn. The novel's scenes (the altar and the east wind, the straw boats, the chained
  ships, Guan Yu at Huarong) are named on the page as fiction and left out. No chains or ropes join the moored ships.
- The picture opens low behind Cao Cao's fleet, looking down the channel at the moon, with Zhou Yu's lanterns far off
  under the cliff. The moon stands downstream on that first night and has gone round to the north by the night of the
  fire (`compose` in `scene.js`); it moves while the camera looks south, so nobody sees it go.
- Moored fleets are re-ranked by the renderer (`moor` in `fleet.js`): three ranks bow to stern for Cao Cao, two for Zhou
  Yu, following the bank. In the first clash three ships that live through it are brought bow to bow (`MET`), the others
  give them room, and any ship under way gives way to the camera. `UNITS` is untouched by all of this.
- Huang Gai's ships are the same open boat from start to finish. The heap of reeds grows on deck from 35 to 40 s
  (`LOADED`), the sails redden with it, and the cloth slides off when they are lit: no change of model.
- Men: one drawing holds every kit (cloth cap over the topknot or iron helmet, spear or ji, shield, crossbow, grass
  bundle); the shader leaves out what a man does not carry, and gives him his own build, lean, beat and cloth from two
  numbers. About half wear a coat of plates. Poses are in `march.js`. A fallen man lies down; he is not tipped over.
- Crews, camp sentries and sleepers, swimmers, grass carriers, men hauling led horses, stragglers, crows, the cart and
  small boats are scenery outside `UNITS`. Men lying on Cao Cao's moored decks stand for "tired and sick"; no more is claimed.
- The marsh: grey light by 88 s, standing water, sedge, bare willows, mist in bands, a road of trodden grass. Horses sink
  to the knee, men wade. Nobody is drawn within four paces of the camera, and the camera stands off the road (tested).
- Fire: one large flame per burning thing and a second low one near the eye, never a row; sails are eaten from the edge;
  masts fall; seams glow. Its light is gathered into 24 lamps (`kindle`) that light hulls, men, water and cliff.
- Soft things that only add light (lanterns, sparks, arrows, rain) are not sorted; flame, smoke, mist and wakes are.
- The camera's eye must stay north of the cliff (tested); the cliff hides anything behind it.
- Headings are ZCOOL XiaoWei. The brush hand, Ma Shan Zheng, is used only for Chinese characters: the title on the
  page and the names on the picture. Its file holds nine characters. It has simplified forms only, and the page says so.
- The side notes are taller than most screens, so on this page they scroll with the reading instead of staying put.
- Liu Bei's place before the fire is a guess (the page says so). He stands on the south shore, downstream of Zhou Yu.
- The order of march on the road to Huarong is not recorded; the column is a picture of the retreat, not a record.

## Checked (25 December, the finish of the second pass)

- `npm test` in `sites/battles`: 319 pass. Red Cliffs' own are in `test/red-cliffs*.test.mjs`: the history, the close-up,
  and how things move (a unit that stands does not walk, the dead stay where they fell, the camera keeps north of the
  cliff and off the marsh road, the opening holds both fleets, figures are jointed and stay small).
- From the repo root: `node scripts/check-impeccable.mjs sites/battles` (0 findings), `node scripts/foundation-check.mjs`,
  `node scripts/design-standard.test.mjs`.
- `tools/motion-check.mjs cost` at 76 to 84 s, 4 times slowdown, two runs: middle 4.9 and 5.5 ms, 95th 9.8 and 9.9 ms.
  `verts`: at most 716,000 in a frame (the first clash); 480,000 in the fire.
- `record` and `change` at phone size over 0 to 8, 36 to 42, 74 to 82 and 86 to 94 s: no jumps. The heap on Huang
  Gai's ships grows; nothing is swapped.
- Looked at, phone and laptop size: sheets across the battle, the first frame of every step, 59.5 and 74.5 s, 375 x 220,
  reduced motion, and both "what if" versions at 66 and 72 s.

## Not checked

- A real phone, Safari or Firefox. The cloud machine has no graphics card, so frame rate on real hardware is unknown;
  `cost` times the script only. The flame and smoke are the heaviest thing the graphics chip is asked for.
- `test/e2e/red-cliffs.mjs` was not run again after this pass.
- The home page's still and plates of this battle (`public/stills`, `public/plates`) show the older picture.
- Sima Guang's "ten ships" (Zizhi Tongjian) is from memory; the Jiangbiao zhuan's ten was read directly.

## Ideas not done

- Rain on the river during the fire; a second, nearer level of detail for faces.
- The grapnel ropes in the first clash are too thin to see on a phone.
- Sound: none, on purpose so far.
