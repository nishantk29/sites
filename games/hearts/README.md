# Hearts

Four-player Hearts: dodge the hearts and the Queen of Spades, lowest score wins.

Play at [hearts.hatethespurs.com](https://hearts.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Ways to play

- On one phone: against three computers, or passing the phone. Works offline.
- In a room, everyone on their own phone: `public/js/room.js` describes Hearts to the shared seats layer (`packages/rooms`,
  "Seats"), `src/worker.js` runs it, and `public/js/online.js` turns what the room sends into the state the table draws. That
  code is fetched only when someone hosts or joins, and is left out of the offline install (`APP_EXCLUDE` in `scripts/sync-sw.mjs`).

## Rules

See [RULES.md](RULES.md).

## Tests

```bash
npm test
```

The room tests need a browser and a running game:

```bash
npx wrangler dev --port 8787        # another terminal
node test/e2e/lobby.e2e.mjs         # the standard host, join and lobby
node test/e2e/together.e2e.mjs      # four pages, drop-outs and a whole game; GAMES=3 plays more, SHOTS=<folder> saves pictures
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
