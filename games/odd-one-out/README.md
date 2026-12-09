# Odd One Out

A fast party quiz for 2 to 12 players. Each round shows four items and one doesn't belong. Race to tap the odd one, then argue about why. Points for speed, and for the reason the table likes best. Ten rounds.

**Play it: [oddoneout.hatethespurs.com](https://oddoneout.hatethespurs.com)**

## Ways to play

- **Pass the phone.** One phone goes around the table and hides each tap. Works offline.
- **Host a game.** Everyone on their own phone, joined by a 6-letter room code or a link. The room runs in a Durable Object. Players type short reasons and like each other's; the most-liked reason scores.

The rules are in [RULES.md](RULES.md) and the look is in [DESIGN.md](DESIGN.md). The 160-plus puzzles are in `public/js/puzzles.js`; each has four items, the odd one's index and a plain reason, and `test/puzzles.test.js` checks the bank.

## Stack

- Vanilla HTML, CSS and ES modules, no build step, no runtime dependencies.
- The Game Night family kit (`packages/game-kit`) for tokens, buttons and Geist.
- `public/js/engine.js` holds the rules and is shared by the one-phone game and the room. `public/js/room.js` is the room reducer and the per-player views. `src/worker.js` is the Worker and the SQLite-backed Durable Object (WebSocket Hibernation).
- A service worker precaches the app so passing the phone works with no signal. Room traffic (`/api`, `/ws`) is never cached.

## Run and test

```sh
npm install        # from the repo root
npm test           # node --test test/*.test.js
npm run dev        # wrangler dev --local
npm run stamp      # after any change in public/: rewrites VERSION in public/sw.js
```

`npm test` fails if `public/sw.js` is stale. Deploys go through the repo's Deploy game workflow; see `docs/deploying.md` at the repo root.

## Adding puzzles

Add an object to `PUZZLES` with four short items, `odd` (0 to 3, the index of the one that doesn't belong) and `why` (one plain sentence). Keep it family-friendly and give it one clear right answer. Run `npm test`, then `npm run stamp`.
