# Right of Way rules

The single source of truth for how the drive works. `public/js/core/rules.js` and the tests follow this file.

## The route

Sheikh Zayed Road, south-west from the Trade Centre to the Downtown turn-off, about 3.6 km. Right-hand traffic, five lanes.

## The car

- It speeds up by itself, to a top speed of 120 km/h. The menu lets the player press the accelerator themselves instead.
- With neither pedal it slows gently. Brake stops it.
- The faster it goes, the smaller the angle the steering will take.
- On a bend it runs wide unless it is steered into the bend.
- It can't leave the road. Touching the barrier or another car costs speed.
- One bump is one touch, however long the two stay touching.

## Traffic

- 26 cars, each with its own lane and speed. They brake for whatever is ahead in their lane, including you, and don't change lanes.
- A car left far behind comes back far ahead as a different one.
- The other side of the road has cars too. They are scenery.
- The same start gives the same traffic every time.

## The end

The drive ends at the amber arch and shows time, bumps and top speed. There is no score, no time limit and no way to fail.

## Saving

The drive is saved every two seconds and when the page is hidden, and kept for 12 hours. **Carry on driving** puts the car back where it was, stopped, with fresh traffic around it.
