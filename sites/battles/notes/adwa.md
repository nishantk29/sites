# Adwa: the usual picture

## Movement and art pass
The picture is a painted cloth: a relief ground (`ground.js`) and flat cut-outs from one sheet (`sprites.js`, `props.js`).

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
- Cameras (`main.js`). The night march is seen from behind the brigades, looking west; the last two chapters close in
  on Dabormida's valley and then pull back over the pursuit.
- Reduced motion: the page's clock stands still, and everything that sways or flickers reads that clock.
- Cost: every cut-out is one four-cornered instance; about 6,000 corners a frame.
