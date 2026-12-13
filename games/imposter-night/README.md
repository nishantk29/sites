# Imposter Night

Draw together on one canvas. One player is faking it. Vote on who.

Play at [imposternight.hatethespurs.com](https://imposternight.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

4 to 10 players. Everyone gets the same secret word except one imposter, who only sees the category. Players take turns adding one mark (one continuous line, or one sticker shape) to a shared canvas, then vote on who the imposter is. A caught imposter can still win by guessing the word.

## Ways to play

- **Play on one phone.** One phone, no network, works offline.
- **Rooms.** Everyone on their own phone with a 6-letter code, a QR code or a link. The shared Game Night rooms (packages/rooms): a Cloudflare Worker with one SQLite Durable Object per room (WebSocket Hibernation), take over as Host, late joiners and per-phone settings. The word is only ever sent to crew phones.

## Rules and design

See [RULES.md](RULES.md) (including how it differs from The Odd Card and Mafia Night) and [DESIGN.md](DESIGN.md).

## Layout

- `public/js/engine.js` the pure rules (roles, turn order, strokes, votes, guess, scores, per-viewer views).
- `public/js/room.js` hands the game to the shared room rules (`public/rooms/core.js`), and `src/worker.js` hands those to the shared room server (`src/rooms/worker.js`). Both `rooms` folders are copies of packages/rooms: edit them there and run `npm run sync-kit`.
- `test/e2e/room.e2e.mjs` plays a room with six phones against `npm run dev` (not part of `npm test`).
- `public/js/words.js` 144 words in 12 categories. `public/js/shapes.js` sticker shapes. `public/js/board.js` the canvas and drawing pad. `public/js/app.js` the screens.

## Run locally

```bash
npm install     # from the repo root
npm run dev     # wrangler dev --local, for rooms; pass the phone only needs a static server
```

## Tests

```bash
npm test
```

`VERSION` stays `'dev'` in `public/sw.js`; the deploy build (`scripts/stamp-assets.mjs`, run by wrangler) stamps a content hash into `dist/public/sw.js`. Nothing to restamp by hand.

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
