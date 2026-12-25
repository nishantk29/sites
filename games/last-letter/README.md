# Last Letter

A word game for the car. Each word starts with the last letter of the one before.

Two to eight players. Players say words out loud, one at a time; the driver can play by ear, and one passenger's phone is the referee. Each player has three lives. The last player with lives wins.

Play at [lastletter.hatethespurs.com](https://lastletter.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Files

- `public/js/engine.js`: the pure game logic (turns, lives, letters, timer maths). No DOM.
- `public/js/app.js`: the screens. It draws the engine's state and sends the referee's taps to it.
- `public/js/room.js`: the rules for a room, where everyone plays on their own phone. The room server runs them, so no phone can cheat.
- `public/js/online.js`: the room screens: the lobby, typed words, challenges and the clock.
- `public/rooms/` and `src/rooms/worker.js`: copies from `packages/rooms` (the shared room server and lobby). Do not edit them here; change the package and run `npm run sync-kit` at the root.
- `src/worker.js`: the Worker. It serves the game and runs the rooms in a Durable Object.
- `public/styles.css`: the game's colours and layout, built from the family kit tokens.
- `public/family.css` and the Rubik font: copies from `packages/game-kit`. Do not edit them here.
- `public/sw.js`: offline cache. Its `FILES` list must name every file the game needs. `VERSION` stays `'dev'`; the deploy build stamps a content hash (`scripts/stamp-assets.mjs`).

## Rules

See [RULES.md](RULES.md). The look is in [DESIGN.md](DESIGN.md).

## Tests

```bash
npm test
```

The engine tests cover turn order, lives, elimination, the winner, letter handling and the timer settings. The room tests play whole rooms: typed words, the letter and already-said checks, the clock, challenges, leaving, late joiners and scores. The shape tests check the 404 page, the colour scheme, the kit, and the offline files.

To try rooms over real connections, run `npx wrangler dev` here and, in another terminal, `node test/e2e/room.e2e.mjs` (it waits out one 10 second turn).

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
