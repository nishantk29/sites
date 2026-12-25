# Malta: the usual picture

(The baked shoreline has its own notes in `notes/malta/`; the close-up of St Elmo is in `notes/moments.md`.)

## Movement and art pass
The picture is a wall painting drawn as solids and then turned into paint on old plaster (`fresco.js`, `shaders.js`). It used to be
seen as a map from high up. Now one camera goes from place to place among the men, two to six times nearer.

- Figures. `folk.js` builds each man once with every limb marked; `limbs.js` bends them in the vertex shader: standing, marching,
  charging, cutting, aiming, loading, climbing, hauling, rowing, digging, throwing, thrusting a pike, cheering, lying dead. Two drawings
  of each, with the same limbs: a fine one near, a plain one far off and for every shadow.
- Steps are the ground a unit has covered (`stepTable`), held to what legs can do, so a unit that stands does not walk.
- `crowd.js` places the armies. What a man does comes from his unit's speed, `wild`, `alive` and `falls`. The garrisons stand along the
  tops of their own walls (`TOPS`), and sink with them when they break. The dead lie where they fell for 16 seconds of the battle
  (some days), then are taken away.
- Walls. `works.js` holds the rule for how a wall comes down (worst where the guns beat on it, `HITS`), and `SOLID_V` holds the same rule:
  keep the two alike. Stones fall at the moment the ruin of `battle.js` reaches them, and stay.
- Guns, fire hoops, wildfire, pitch and ladders are in `smoke.js`. Batteries keep time by the page's clock inside the spans `battle.js`
  gives, so they go on firing while the reader is held at a step. `ASSAULTS` in `crowd.js` says which wall is stormed when; it
  follows the units' own keys.
- `scenes.js` is everything that is in nobody's count: gun teams with oxen, camps, camels and horses, farm families, people
  carrying stone and water, boats, gulls, De Valette's party at the breach, the siege tower, the ferry to the ships, the last sails.
- `views.js` is the camera path. The player aims at sea level, so on a hill the aim is carried on past the men. A move to another part
  of the harbour rises first. The names painted on the ground show only from high up.
- `PACE` slows the long marches and the assaults, so men walk and climb instead of flying.
- Light comes from the south-west, so the sides the reader sees are lit. The air shakes far off in the hot weeks.

## Left out on purpose
- The relief army lands and fights in the north of the island, outside this picture. The small map by the date shows it.
- The army lands in the south-east, also outside.

## Cost
Corners a frame in the instanced draws (`motion-check.mjs verts`): 385 to 990 thousand before, 385 to 1,043 thousand now (the most at 93 s; the old picture had 990 at 95 s). Anything that cannot reach
the picture is not sent.

## Checks
`test/malta-motion.test.mjs`: steps, the dead, still time, walls, gun spans, and that what each step speaks of is in the picture on
a phone and on a small one.
