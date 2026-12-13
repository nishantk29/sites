# Bluff Dice

Liar's dice for 2 to 6 players at one table. Pass one phone, let the current player scan a code that shows only their dice, or make a room so everyone plays on their own phone.

Play at [bluffdice.hatethespurs.com](https://bluffdice.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md). Ones are wild. A short bid costs the bidder a die. A true bid costs the caller a die. Last cup wins.

## Rooms

Play on everyone's phones makes a room with a six-letter code, a QR code and a link. Each phone sees only its own cup until someone calls liar. The room server is shared with the other Game Night games (`packages/rooms`); `public/js/room.js` is Bluff Dice's part and `public/js/online.js` draws the table. Someone who joins mid-game is dealt in at the next game. A player who leaves mid-game loses their cup.

The files in `public/rooms/` and `src/rooms/` are copies. Edit them in `packages/rooms` and run `npm run sync-kit` from the repo root.

To play a room end to end over real WebSockets: run `npx wrangler dev`, then `node test/e2e/room.e2e.mjs` (set `BASE` if the port is not 8787).

## Tests

```bash
npm test
```

The service worker's `VERSION` stays `'dev'` in `public/sw.js`; the deploy build (`scripts/stamp-assets.mjs`, run by wrangler) stamps a content hash into `dist/public/sw.js`. Nothing to restamp by hand.

`npm run deploy` runs that suite first and will not call Wrangler if a test fails. Deploy also needs `CLOUDFLARE_API_TOKEN` in the environment. The custom domain is `bluffdice.hatethespurs.com`.
