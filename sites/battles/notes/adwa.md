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
- Near the eye. A man thins out between 9.2 and 8 units away and a hut or tree between 15 and 13, so that nothing fills the
  picture; nobody may be in that band at a frame where Next stops. `OPEN` in `extras.js` keeps trees off the lines of sight.
- The sky. Flat scalloped bands with a line, by the hour, and two rows of far mountains. The mountains are made up; only their
  shapes (sharp peaks and flat-topped ambas) are the country's. The page says so.
- Smoke is solid painted puffs from down here and a thin wash from above.
- Names sit on cream strips just over their men's heads (`nameHeight`), two or three to a step (`focus` in `battle.js`).

- Figures. Every soldier is painted three times (standing, mid-step, using his weapon). `moves.js` says which one a man
  wears, how far he leans and how high he is in his step, from the unit's speed over the ground, its `wild` and the
  moment he falls. Steps are counted from ground covered (`pathTable` from Ayacucho's drill), so a unit that stands does
  not walk. Horses alternate a stretched and a gathered picture and rock. A hit man tips over in the picture plane and
  stays lying where he fell, facing the way he faced then. Each man has his own height and shade.
- Faces. A standing unit looks at the nearest enemy; a moving one looks where it goes.
- Ground. Fields on the valley floors, mountains in patterned bands with painted peaks standing on the high ones, mule
  roads, and marks left wherever a unit has gone (`extras.js`: `trails`). Camps, huts, churches, trees that sway, mule
  trains behind the batteries, vultures after the brigades break. None of it is in `UNITS`.
- The hour (`ground.js`: `hour`). Moonlight until about 4.5 on the clock with the camp fires glowing round the town,
  dawn over the first fight, a red evening after 86. A moon and a sun with faces sit in the corners of the picture.
- Reduced motion: the page's clock stands still, and everything that sways or flickers reads that clock.
- Cost: every cut-out is one four-cornered instance, and those out of sight are skipped; about 6 ms of script a frame on a
  processor slowed four times (`tools/motion-check.mjs cost`).
