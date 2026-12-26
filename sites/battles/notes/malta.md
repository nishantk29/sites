# Malta: the usual picture

(The baked shoreline has its own notes in `notes/malta/`; the close-up of St Elmo is in `notes/moments.md`.)

## Movement and art pass
The picture is a wall painting drawn as solids and then turned into paint on old plaster (`fresco.js`, `shaders.js`). It used to be
seen as a map from high up. Now the reader stands among the men (`views.js`), and Farther rises to the old map view.

- Figures. `folk.js` builds each man once with every limb marked; `limbs.js` bends them in the vertex shader: standing, marching,
  charging, cutting, aiming, loading, climbing, hauling, rowing, digging, throwing, thrusting a pike, cheering, lying dead. Two drawings
  of each, with the same limbs: a fine one near, a plain one far off and for every shadow. Whoever is taller than about 74 points
  on the screen is drawn round instead, with a face (`near.js`, `beasts.js`, cut with `chisel.js`): the finest over 165 points, and
  one with fewer faces below that. Each is carved when it is first wanted, one a frame, and the rest in idle moments.
- Steps are the ground a unit has covered (`stepTable`), held to what legs can do, so a unit that stands does not walk.
- `crowd.js` places the armies. What a man does comes from his unit's speed, `wild`, `alive` and `falls`. The garrisons stand along the
  tops of their own walls (`TOPS`), and sink with them when they break. The dead lie where they fell for 16 seconds of the battle
  (some days), then are taken away.
- Nobody changes his job in one frame. `crowd.js` and `scenes.js` say what a man does at a moment, and give him a number of his own (`id`);
  `steady.js` remembers how he was drawn last and brings him over in about a third of a second. The drawing program mixes the two
  poses (`holds` and `iWas` in `limbs.js`). A place that jumps is walked to. Give an `id` to any new figure whose job can change.
- Units march through the points of their way (`through` in `battle.js`). Their roads go round the head of the Marsa creek and the bay west of
  Senglea; a straight line there makes `keepTo` throw men from one shore to the other. In front of the reader nobody goes much faster
  than a run: start a march early rather than hurry it.
- One in five of the men who storm a wall goes to the nearest ladders. Most are struck at the top, fall, lie a moment and get up;
  the others trade blows there and climb back down.
- Walls. `works.js` holds the rule for how a wall comes down (worst where the guns beat on it, `HITS`), and `SOLID_V` holds the same rule:
  keep the two alike. Stones fall at the moment the ruin of `battle.js` reaches them, and stay.
- Guns, fire hoops, wildfire, pitch and ladders are in `smoke.js`. Batteries keep time by the page's clock inside the spans `battle.js`
  gives, so they go on firing while the reader is held at a step. `ASSAULTS` in `crowd.js` says which wall is stormed when; it
  follows the units' own keys.
- `scenes.js` is everything that is in nobody's count: gun teams with oxen, camps, camels and horses, farm families, people
  carrying stone and water, boats, gulls, De Valette's party at the breach, the siege tower, the ferry to the ships, the last sails.
  When the tower is hit, those who push it run and the three on top go over with it; its dust stays low, so the breach is in view.
- Every other rider from Mdina is a `bearer`: a rider whose right arm holds up a torch. `BRAND` in `beasts.js` is where its flame goes.
- `views.js` is the camera path: rows of where the eye is and what it looks at. A line that repeats a time is a break, and the eye
  flies over the heads there (`engine/glide.js`). Next lands a second before the following step, so look at those frames first.
  The names painted on the ground show only from high up; a unit's own name stands over its heads (`nameHeight` in `fresco.js`).
- The sky is painted by line of sight (`SKY` in `shaders.js`), so it turns with the reader. Birds, cannonballs and smoke are not drawn
  right in front of the eye.
- `PACE` slows the long marches and the assaults, so men walk and climb instead of flying.
- Light comes from the south-west, so the sides the reader sees are lit. The air shakes far off in the hot weeks.

## Left out on purpose
- The relief army lands and fights in the north of the island, outside this picture. The small map by the date shows it.
- The army lands in the south-east, also outside.

## Cost
Corners a frame in the instanced draws (`motion-check.mjs verts`), at 390 by 844: 0.2 to 0.9 million, the most at 97 s. The first
version had 990 thousand at 95 s. Script time on a processor slowed four times: about 6 to 9 ms a frame, with single frames of 25 to 40 ms
while a figure is being carved for the first time. Anything that cannot reach the picture is not sent.

## Checks
`test/malta-motion.test.mjs`: steps, that nobody near the reader jumps or sprints, the dead, still time, walls, gun spans. `test/malta-views.test.mjs`: where the eye goes, that what
each step speaks of is in front of it, and the carved figures. `test/glide.test.mjs`: the way from one stop to the next, and Farther.
