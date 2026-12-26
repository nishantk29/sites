# Adwa: the usual picture

## Movement and art pass
The picture is a painting you stand in: a relief ground (`ground.js`), flat cut-outs from one sheet (`sprites.js`, `props.js`)
and, when the eye is low, a painted sky (`sky.js`). From high up it is still a framed cloth with the place names on it; the page
opens on that, and `near` in `painting.js` fades from one to the other as the eye passes 46 to 24 above the ground.

- Where the eye stands (`views.js`). One path, a little over head height, always looking roughly west: Ethiopians are painted
  full face and Italians and askari in profile, as the tradition has it, so from the Italian side both read. Next lands one
  second before the following step, so those frames were composed first. `test/adwa-views.test.mjs` guards them.
- Getting about (`engine/glide.js`). Where the path breaks off, and after Next, Back or the slider, the eye rises over the heads
  and comes down in the new place. A straight line at eye level would run through the crowd.
- Near the eye. A crowd that comes at the reader parts and runs by on both sides. A man who still comes too close turns to glass
  between 9.2 and 8 units away, all his pieces as one, and a hut or tree is gone in a third of a second at 14, so that nothing fills
  the picture; nobody may be in that band at a frame where Next stops. `OPEN` in `extras.js` keeps trees off the lines of sight.
- The sky. Flat scalloped bands with a line, by the hour, and two rows of far mountains. The mountains are made up; only their
  shapes (sharp peaks and flat-topped ambas) are the country's. The page says so.
- Smoke is solid painted puffs from down here and a thin wash from above.
- Names sit on cream strips just over their men's heads (`nameHeight`), two or three to a step (`focus` in `battle.js`).

- Figures. Every soldier, horse and gun is a jointed cut-out, like a puppet of painted card: up to fourteen pieces, each with a
  point it turns about and a piece it hangs from (`rig.js`). `puppets.js` paints the pieces, `moves.js` says what a man is doing
  (from his unit's speed over the ground, its `wild` and the moment he falls), `joints.js` turns that into angles, and one drawing
  program puts all the pieces of a man down from a single instance. A man is posed by where his hands and feet go and how his
  weapon points; elbows and knees are worked out. Poses are lists of the same numbers and are blended, so nobody snaps.
  `test/adwa-joints.test.mjs` holds every hand, foot, head and weapon to a believable speed: run it after any change to a pose.
- To add a figure: a line in `CAST` (`puppets.js`), its paint for each piece, and who wears it in `painting.js`. The sheet is
  nearly full; `layout` throws when something no longer fits.
- Steps are counted from ground covered, so a unit that stands does not walk. Units are asked for four moments a fifth of a second
  apart, and each man answers one of them. A hit man throws up his arms, goes limp, and stays lying where he fell.
- People who are not counted (`FOLK` in `battle.js`): the prisoners led to the camps in the evening, and women bringing water.
  They move like units but are not in `UNITS`, and the page says they are extra. Nobody lying down may stir: the page says that
  a figure on the ground is a man killed, and the numbers of the fallen follow the sources.
- Faces. A man who stands picks one of the enemies near him, for himself, and turns after a moment of his own, so a rank never
  turns over as one. A man who goes looks where he goes.
- Ground. Fields on the valley floors, mountains in patterned bands with painted peaks standing on the high ones, mule
  roads, and marks left wherever a unit has gone (`extras.js`: `trails`). Camps, huts, churches, trees that sway, mule
  trains behind the batteries, vultures after the brigades break. None of it is in `UNITS`.
- The hour (`ground.js`: `hour`). Moonlight until about 4.5 on the clock with the camp fires glowing round the town,
  dawn over the first fight, a red evening after 86. A moon and a sun with faces sit in the corners of the picture, behind the
  peaks and churches.
- Nothing turns see-through before the reader's eyes. A living man the eye comes right up to steps aside, out of the picture
  (`STEP` in `painting.js`), dust is thin close to, and no tree or house is planted where the eye would have to pass it: a test in
  `test/adwa-views.test.mjs` names the one in the way, so move it (`OPEN` and the hamlets in `extras.js`).
- Reduced motion: the page's clock stands still, and everything that sways or flickers reads that clock.
- Cost: every figure is one instance of up to fourteen pieces. Units and men out of sight are skipped, the joints of far men are
  worked out one picture in three or five, and a man who is down is only put where he lies. About 7 to 8 ms of script a frame on
  a processor slowed four times once the page has run a few seconds, 10 to start with (`tools/motion-check.mjs cost`).
  On the graphics side, the solid parts of the near men are laid into the depth buffer first, nearest first (`SOLID` in
  `painting.js`), so what is behind them is never painted; in the densest crowd that is a third of the work it was without.