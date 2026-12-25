# Midway: the movement pass (25 December 2026)

The print look is unchanged (flat inks, carved lines). What changed is that everything in it now flies, sails or falls.

- `models.js` cuts the ships, `craft.js` each aircraft type to its own outline (a full cut and a plain one for far off), `shape.js` is the knife.
- `sail.js`: ships follow one smooth course through the fixes in `battle.js`, weave when attacked, lean out of the turn, and leave their own course
  behind them as a wake. Ships are drawn 1.3 times the cut size and a fleet is opened out so that they have water between them.
- `aloft.js`: a squadron follows one course and its planes hold vees behind the leader **by distance**, so each turns where he turned. On top of that:
  deck run and climb, dive and low exit, a chase (each plane shot down is given the nearest free fighter from `HUNTERS`), a fall, a landing. Nose, climb
  and bank are read off the path; none is a pose. Units that ran out of fuel or deck glide down without smoke.
- `effects.js`: tracer, shell bursts, bombs, torpedoes and their tracks, splashes, bow waves, fires. All timed by `battle.js`.
- `views.js`: the camera, as places to stand and places to look, each on the map or kept from a ship or squadron. A fourth entry of 1 is a cut. `main.js`
  hands it to the shared player, leads the player's lag by the speed the clock is running at, and takes out the player's drift (far too wide for a low eye).

The close-up (`dive.js`, `glass.js`, clock 64 to 98) still uses `flight.js`, which nothing else draws from now, so it looks exactly as before.
Bombs land at the same seconds in both; a test holds them together.

Things to know before changing it:
- Never more aircraft than `battle.js` says are flying; a test counts them.
- A plane that comes closer than 8.5 units to the eye stops growing, and a puff of smoke there shrinks away. Without that one passing Zero fills a phone.
- The strike waiting to land circles 15 units south-east of its map track (`WAIT`), and the raid's four groups fly further apart than on the map (`APART`).
- The atoll is drawn 1.8 times the size of the ring in the shader (`ISLE`).
- Shadows on the water are drawn only for ships and for aircraft below about 3 units; higher ones looked like a second swarm.
