# Wards rules

The code in `public/js/core/` follows this file, and the tests in `test/` hold it to that. Change them together.

## The lock
- A lock is a set of rooms with a warden in the last one. Beating the warden opens the lock, and opens the next lock too.
- Parts of the floor move: they slide, turn about a middle, or rise. A dial says where each part stands. Levers, plates, lit
  bowls, lenses and spelled words change the dials.
- Everything standing on a part goes with it. While the floor turns, everybody waits.
- A step down of one level is fine. A step up needs stairs.

## Odo
- He walks any way the stick points, and has two buttons. The first does what is in front of him, or strikes. The second uses a tool.
- He has five pins, or ten with the easier setting. A blow costs one, and he can't be hurt again for a moment after.
- With no pins left he goes back to the last mat he stood on. The moving parts go back to how
  they stood when he reached it. Whatever he found since is kept.
- A mat saves the lock as it stands and gives the pins back.
- Every third machine he breaks leaves a pin.

## Keys
- A small key opens one clasp, once.
- A big key opens every door with its mark. He carries one at a time, and taking another leaves the first on its stand.
- Three keys with labels are hidden in every lock. They open nothing.

## Tools
- The pick strikes. He has it from the start.
- The bar blocks a blow from the front, or wedges one plate down until it is picked up again.
- The lamp lights bowls. The magnet pulls iron blocks towards him. The file cuts bars. The mirror turns a beam.

## Wardens
- A warden takes a blow only while it is open. What opens it is different for each of the twelve, and is written at the top of
  its part of `core/wardens.js`.
- The door to a warden saves as a mat does. Losing to one goes back to that door, and the warden starts afresh.

## Hints
- The hint is the first step of the shortest way on from where he stands, found by the same search that proves each lock can be solved.
- A few locks can be jammed. The hint says so, and the pause card puts the lock back as it was at the last mat.
- A mat never saves a jammed lock. Each save is tried by the same search, and dropped if it leads nowhere.

## Saving
- Labels, the best time for each lock and the last mat are kept on the device.
