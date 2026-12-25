# Lines Down rules

One player. Ines is a lineworker. Each level runs from left to right, from a first pole to a switch. Throwing the switch finishes it.

## Moving
- She runs left and right. A tap of Jump is a short hop, a hold is a full jump. A jump pressed up to 6 steps after leaving an edge, or up to 8 steps before landing, still counts (60 steps to a second).
- Jump at a wire and the pole hooks on by itself. She slides downhill and gains speed; leaning with the arrows adds a little. Jump lets go and keeps the speed. Pole or Down lets go and drops.
- Where two wires meet at a pole top she slides from one to the next. At the last end of a wire she hops off.
- Washing throws her up, higher if Jump is held.
- Shelves can be jumped up through, and dropped through with Down. Cradles and wheel paddles carry her.

## In the gorge
- A ferry hook travels to and fro on its cable. The pole catches it in the air, as it does a wire. Jump lets go upwards, Pole or Down lets go and drops.
- A hanging rope is caught by its end. Holding an arrow works up a swing, and Jump lets go with the speed of the swing.
- A cable car carries her on its roof, sinks while she stands on it and climbs back when she leaves.
- The kite is kept until she next goes back to a pole. Holding Jump on the way down opens it: she falls slowly, and rises where the air rises.
- Wind pushes her sideways in the air, less on the ground, and mostly comes in gusts. Falling in the river counts as a fall.

## On the pass
- Ice gives little grip, and pulls her downhill where it slopes. Rubber boots grip it.
- Deep snow slows her to less than half speed. The pole clears it, a stride at a time. It is back after a fall.
- On the coldest level the cold runs down a warmth bar, and takes one bar of the lamp when it empties. A stove or a pole she has not passed before warms her fully.
- An icicle creaks for a moment before it falls, breaks on the ground and grows back.
- In a whiteout only the ground near her can be seen. Bulbs and lamps still shine through.

## In the old works
- A chamber starts to fill once she is inside. Water over her knees sends her back to the last pole. The pole turns the red valve, which empties the chamber and opens its gate.
- Belts carry her along, or back.
- Turbine blades hurt, their hubs do not.
- A wire or a gap with current in it goes on and off in a steady rhythm, and spits for two thirds of a second before it comes on. A live wire hurts her if she is on it.

## Lamp
- The lamp has three bars and starts with two. Brambles, birds, snarls and lightning each take one. She can't be hurt again for a second and a half.
- A spare battery gives one bar back, up to three. Passing a pole brings the lamp back up to two.
- With no bars left, or after a fall off the hillside, she starts again from the last pole she passed. There are no lives to lose. Falls are counted.
- Rubber boots make brambles harmless for twelve seconds.

## Bulbs and insulators
- Touching a bulb lights it for good, through falls, restarts and later visits. Each level counts how many of its bulbs are lit.
- Three glass insulators are hidden in each level. They are kept once found.
- Every bulb and insulator can be reached. `test/levels.test.js` proves it by search.

## Birds and weather
- A snarl is a knot of wire that rolls to and fro. The pole or a landing undoes it.
- A magpie waits, then swoops at her. The pole or a landing beats it.
- A sulk is a small storm cloud that strikes straight down in a steady rhythm. Nothing beats it.
- The Bailiff, a rook, ends the first world. He hovers, calls, and drops where she stood. If that is on a post his beak sticks, and the pole hurts him while he is stuck. Three hits beat him, and he gets quicker with each.
- A swift flies the same figure of eight all night. The pole or a landing beats it.
- The Toll, a heron, ends the second world. It lays its neck down and runs its beak along the bridge from end to end. If she hangs on a rope it may stab at her there instead. Then it has to swallow, and only then a swing from a rope into its head, or the pole, hurts it. It crosses to the other end after each knock. Three knocks beat it.
- A stoat hides in the snow with its tail up. The snow stirs, then it leaps. The pole or a landing beats it.
- The Auditor, an owl, ends the third world. It counts aloud with its back turned, one lamp on its beam for each number, then looks round. Anything that moves while it looks, it goes for. Three lamps stand on the floor. Each one lit with the pole dazzles it, and the third sends it off. It counts faster each time.
- The Collector, the first magpie, ends the last world. It calls, then sweeps the floor from one side to the other. A knock on a breaker charges the coil beside it. If the bird flies through a live coil it drops, and only then can the pole hurt it. It makes one more sweep in a row after each hit. Three hits beat it. A live coil hurts her too.

## Saving
- The place is saved on the device at every pole and at every finish: bulbs, insulators, falls, best time, the last pole, and the sound and music switches.
- Each level opens when the one before it is finished.
