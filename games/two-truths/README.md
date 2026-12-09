# Two Truths

Two truths and a lie, run by the phone. One phone on the table, 3 to 10 people, no score sheet and no prompts to think of.

Play at [twotruths.hatethespurs.com](https://twotruths.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Files

- `public/index.html`, `public/styles.css`: the page and its look. `family.css` and the Geist font come from `packages/game-kit`; do not edit them here.
- `public/js/engine.js`: the rules, with no DOM. Shuffles take a seeded generator so tests can replay them.
- `public/js/prompts.js`: the prompt deck. Ids must not change once a game has been logged.
- `public/js/app.js`: the screens, the round steps and the timer.
- `public/js/room.js`: the room's part of the rules (the secret lie, the server's clock, votes on each phone, scoring, join and leave). Plain data, so the room server can store it.
- `public/js/online.js`: the room screens: join, lobby, the storyteller's and guessers' screens, the vote and the standings.
- `public/rooms/` and `src/rooms/`: copied from `packages/rooms`. Edit them there and run `npm run sync-kit`.
- `src/worker.js`: the Worker. It serves the game and runs one Durable Object per room (binding `ROOM`).
- `public/sw.js`: the offline cache. Its `FILES` list must name every file a player needs.

## Rules

See [RULES.md](RULES.md).

## Offline and updates

The service worker caches the game on first visit, so it works with no signal. After any change in `public/`, bump `VERSION` in `public/sw.js` (for example `two-truths-v4` to `two-truths-v5`). Add any new file to `FILES`. The offline test fails if a listed file is missing or a module in `public/js` is not cached.

## Tests

```bash
npm test
```

This runs `node --test test/*.test.js`. The unit suite needs no network and no browser. `test/room.test.js` covers rooms: the secret lie, votes, scoring, early answers, late joins and leaving.

`test/e2e/room.e2e.mjs` plays a room with four phones over real WebSockets. It is not part of `npm test`, because it needs the dev server:

```bash
npx wrangler dev --local --port 8787
node test/e2e/room.e2e.mjs
```
 `npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
