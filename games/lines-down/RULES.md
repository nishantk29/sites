# Lines Down rules

One player. Ines is a lineworker. Each level runs from left to right, from a first pole to a switch. Throwing the switch finishes it.

## Moving
- She runs left and right. A tap of Jump is a short hop, a hold is a full jump. A jump pressed up to 6 steps after leaving an edge, or up to 8 steps before landing, still counts (60 steps to a second).
- Jump at a wire and the pole hooks on by itself. She slides downhill and gains speed; leaning with the arrows adds a little. Jump lets go and keeps the speed. Pole or Down lets go and drops.
- Where two wires meet at a pole top she slides from one to the next. At the last end of a wire she hops off.
- Washing throws her up, higher if Jump is held.
- Shelves can be jumped up through, and dropped through with Down. Cradles and wheel paddles carry her.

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

## Saving
- The place is saved on the device at every pole and at every finish: bulbs, insulators, falls, best time, the last pole, and the sound and music switches.
- Each level opens when the one before it is finished.
