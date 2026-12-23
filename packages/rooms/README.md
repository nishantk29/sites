# rooms

Shared rooms for Game Night: everyone plays from their own phone. A game brings its rules; this package brings the room code, the join link and QR code, the lobby, rejoining after a phone sleeps, host takeover, late joiners, and the per-phone settings.

## How a game opts in

From the repo root:

```sh
node scripts/sync-kit.mjs --rooms games/<folder>
```

That creates `games/<folder>/public/rooms/` and copies these files into the game. After that, `npm run sync-kit` keeps them in step and `npm test` fails if a copy drifts. Edit them here, never inside a game.

| File | Where it runs | What it does |
| --- | --- | --- |
| `public/rooms/core.js` | phone and server | `makeRoom(spec)`: the pure room rules (join, kick, leave, hand over, take over, start, back to lobby) and what each phone may see |
| `src/rooms/worker.js` | server | `roomWorker()` for the Worker's fetch, `roomClass(DurableObject, room)` for the one Durable Object per room |
| `public/rooms/net.js` | phone | the WebSocket, with reconnect and a heartbeat |
| `public/rooms/client.js` | phone | `roomClient({ key, onChange })`: make, join, resume and leave a room, and the remembered name |
| `public/rooms/lobby.js` | phone | the shared screens: make or join, the code card with QR, the player list, the room bar, Play again |
| `public/rooms/device.js` | phone | per-phone settings: animations, vibration, sound, keep the screen on |
| `public/rooms/qr.js` | phone | QR codes |
| `public/rooms/rooms.css` | phone | the family look for those screens |

## The game's part

`public/js/room.js` describes the game to `makeRoom`:

```js
import { makeRoom } from '../rooms/core.js';
export const room = makeRoom({
  min: 2, max: 8,
  defaults: {},                                // host settings
  start({ players, settings, rng, now }) {},   // returns the game state
  act(state, action, { now, rng }) {},         // returns { state, points } or { error }
  view(state, playerId, { now }) {},           // what one phone may see (playerId is null for a watcher)
  isOver(state) {},
  lateJoin: 'next',                            // or a function that seats a player mid-round
  leave(state, id, { now, rng }) {},           // optional: let a player leave mid-round; may return points like act
});
```

`src/worker.js` is three lines:

```js
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass } from './rooms/worker.js';
import { room } from '../public/js/room.js';
export default roomWorker();
export const Room = roomClass(DurableObject, room);
```

and `wrangler.jsonc` gets `"main": "src/worker.js"`, a `ROOM` Durable Object binding to class `Room`, and a `new_sqlite_classes` migration.

## Seats: turn-based games with computers

A card table has a fixed number of seats and cannot stop when a phone does. `public/rooms/seats.js` wraps `makeRoom` for that
kind of game: computers play empty seats, someone who drops out keeps their seat, and moves are checked by the game's own engine
on the server. Hearts uses it. To opt in, from the repo root:

```sh
node scripts/sync-kit.mjs --seats games/<folder>
```

| File | Where it runs | What it does |
| --- | --- | --- |
| `public/rooms/seats.js` | server | `seatsRoom(spec)`: seats, moves, choices everyone makes at once, computers, who is away |
| `src/rooms/seats-worker.js` | server | `seatsClass(DurableObject, room)`: the room class plus a clock |
| `public/rooms/seats-ui.js` | phone | `seatTable({...})`: the host, join and lobby screens, sending moves, "Your turn" |
| `public/rooms/seats.css` | phone | styles for those |

The game writes `public/js/room.js` (its spec; the header of `seats.js` lists every field) and `src/worker.js` (as above, with
`seatsClass` in place of `roomClass`). `games/hearts` is the example. Then:

- **Add the game to `APP_EXCLUDE`** in `scripts/sync-sw.mjs`, so the offline install does not grow.
- **`view` must never send the seed or another hand.** Copy the privacy test in `games/hearts/test/room.test.js`.
- A phone that is closed, hidden or silent is away. After 20 seconds a computer plays for it until it is back.
- The next hand is dealt when everyone has tapped, or 20 seconds after the first tap.
- If the Host is away for 15 seconds, someone who is here becomes Host. The person who made the room gets it back.
- With nobody here the game waits. Someone who joins mid-game takes a computer's seat, cards and score.

## Rules every room follows

- Codes are six letters, without I or O. The link is `https://<game>/?room=CODE`.
- Each phone sees only what its player may see. The server sends a separate view to each socket.
- A phone that sleeps or drops gets its seat back with its saved token.
- If the Host's phone is away for 15 seconds, anyone can take over as Host. The person who made the room gets their seat back if they return.
- Someone who joins mid-round plays from the next round, unless the game seats them at once.
- Once a round is over (the result screen), anyone may leave or be removed. Mid-round only if the game has a `leave` hook; otherwise the phone says to leave between rounds instead of offering Leave game.
- Rooms delete themselves 12 hours after the last move.

## Tests

```sh
cd packages/rooms && npm test
```
