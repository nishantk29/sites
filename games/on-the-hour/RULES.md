# On the Hour rules

The code in `public/js/core/step.js` follows this file, and the tests in `test/` hold it to that. Change them together.

## The run
- Bas always runs forward. The player has two buttons, Jump and Tuck.
- A level is finished when he reaches the clock at the far end. Finishing opens the next level.
- The rules move in steps of a sixtieth of a second, so a run with the same presses always goes the same way.

## The watch
- The watch counts down one second every second. If it stops, he goes back to the last street clock.
- Every street clock winds the watch by what a steady run to the next one takes, and some to spare.
- Each small light adds one second.
- At noon the street clocks add nothing. One watch has to last the level.

## Moving
- On the flat he settles at 9.5 metres a second. Downhill he gathers speed, much more of it tucked. The most is 27.
- Tucked on the flat he slows down. Tucked he is half as tall, and he stays on the ground over a crest.
- Holding Jump goes higher. Tucking in the air drops faster.
- He grabs an edge he just misses and climbs up, which costs time but isn't a fall.

## What is in the way
- Carts and people: jump over them. Landing on a cart vaults him off it, higher if Jump is held.
- Wooden crates: jump them, or tuck and go straight through.
- Beams: tuck.
- A knock spills up to nine seconds, and never the last ones. They hang ahead of him for a moment and can be caught.
- A fall sends him back to the last street clock with enough on the watch to reach the next.

## Machines
- Vents lift him unless he tucks. Cranes catch him, and Jump lets go. Rails carry him with no friction to speak of.
- A gear wheel takes him round. Its notch lets him out along the ground or, better, up high.
- Water comes down the aqueduct behind him. If it catches him it costs seconds and pushes him on.
- Jump leaves a lift at a floor. Jump as a revolving door opens and it flings him out.
- A pane of glass holds for about a second. A belt carries him along, or back.

## Doors
- Each level has doors with a clock over them. Touching one gives the people there the right time.
- A door once reached stays reached, after a fall and after the level is over.

## Saving
- Doors, the best time for each level and the last street clock passed are kept on the device.
