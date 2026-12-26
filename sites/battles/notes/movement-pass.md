# A movement and art pass on one battle: the recipe

Worked out on Ayacucho (see `notes/ayacucho.md`, "Movement and art pass"). Each battle has its own renderer and art, so this is
the order of work and the checks, not code to copy.

## Order
1. Watch the battle at phone and laptop size, start to end. Write down the weakest things: how units march, turn, fight and
   break, the pace, the camera, the turning point. One speed for everything and units that slide are the usual ones.
2. Make the figures able to move. Every moving part (legs, shins, arms, weapon, head, tail) is its own limb with the point it
   swings about. A renderer that draws one stamped figure many times can still do this in its vertex shader.
3. Tie the stride to the ground: a unit's steps are the distance its middle has travelled divided by one stride, so a column
   that stands does not walk. `public/js/ayacucho/drill.js` (`pathTable`, `pathAt`, `gait`) is pure and has no art in it.
4. Give each man his own beat (a small lag, lean, height and shade) so lines are ragged, not stamped.
5. Let the pose say what the unit is doing (marching, firing, charging, running, hit and falling), from the unit's speed and
   the battle's own volley windows. Never from a new claim about the history.
6. Fill the field with people and things that are not in the armies (officers, camp, villagers, animals, grass, dust). They go
   outside `UNITS`; a test pins the armies to the sources.
7. Bring the camera closer so the figures are worth looking at on a phone.
8. Make it cheap (below), then record before and after.

## Cost
A phone has a budget, and the software GL used for checks here cannot show it. Count the vertices of the instanced draws (figures and props, not the ground) a frame instead:
`PW_DIR=... node tools/motion-check.mjs verts <base-url> <slug>`. The live Ayacucho drew about 1.3 million (half in the shadow
pass); the first version of the new one drew 2.4 million; the finished one draws 0.56 to 0.84 million. What brought it down:
- A second, cheap mesh of every figure with the same limbs, used for the sun's view and for anything under about 34 canvas
  pixels tall. `near()` in `huamanga.js` pairs them.
- Not sending figures that cannot reach the picture (or throw a shadow into it).
- A smaller shadow map on small screens, and fewer grass tufts when the camera is far away.
Keep each figure under 2,000 corners; small props out of the shadow pass.

## Nobody snaps
A man who changes what he is doing passes through a pose of rest; he does not have one pose in one frame and another in the next.
A still never shows the fault and a film does. `test/snaps.mjs` looks at everybody within 25 metres of the reader thirty times a
second and fails when a hand moves faster than a blow, or somebody starts, stops, turns or moves away at once.
- Pictures told one by one (Cannae, Midway, Red Cliffs): `engine/way.js`. Give a man his jobs as `next: [[second, job], ...]`,
  never as a job chosen by the clock.
- One field (Agincourt, Panipat): every pose is laid over the resting pose `c` by a weight `w`. Let the weight be 0 at the moment
  the pose changes. `holding(f, t)` lets go of everything just before a man falls; `onwards` carries him a little further.
- A yes or no (it moves, it fires, it charges) is not a switch for its men: Gettysburg spreads each answer over a second and a
  quarter in a table (`mannerOf`) and multiplies the pose by it.
- `through: true` on a unit makes it march through the points of its way; without it a unit halts at every point and then sprints to
  the next, which shows as soon as the reader stands beside the road.
- Ask of every second who can be seen. At Gettysburg three views showed an empty field for four seconds, because the men came late
  or stood behind a crest: bring them on earlier, or stand where they can be seen.
- What is chosen once stays chosen: an archer's aim is settled before he draws.
- A rider does not vanish from his saddle. He falls from where the saddle is, and a rearing horse has it behind and above.
- Look at a strip of frames all the same: the test does not see what is drawn, only the numbers.

## Proof
- `tools/motion-check.mjs record ...` films the page one frame at a time. Film today's version and the new one with the same
  times and sizes. Open frames from each and look at them; say which you did not view.
- `tools/motion-check.mjs change <frames>` shows whether any lone frame pops.
- Watch at real speed in a browser that plays MP4, and at phone size. A recording from software GL says nothing about a real
  phone's frame rate; say so.
- Respect reduced motion (the page's clock stands still); no text over the movement; do not change the history or the art style.
- Dark mode, and the page around the picture at small iPhone, large iPhone, iPad and laptop.
