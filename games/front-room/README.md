# Front Room

Party games for the TV. A TV or laptop shows the game; every phone is a controller. Three games in one room: Line by Line (draw and guess), Show of Hands (guess how many said yes) and Last Word (write the best ending).

Built, not live yet (hidden until approved). It will be at [frontroom.hatethespurs.com](https://frontroom.hatethespurs.com); the TV view is `/?tv`. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## How it is built

- `public/js/room.js` is the room: which game runs, who hosts, and the clock. It uses the shared room code in `packages/rooms` (copied to `public/rooms` and `src/rooms` by `npm run sync-kit`).
- Each game is four files in `public/js/games/`: `<id>.js` (the rules, pure functions), `<id>-bank.js` (its prompts), `<id>-tv.js` and `<id>-phone.js` (its screens), plus `public/<id>.css`. To add a game, write those and add it to `GAMES` in `room.js`, `CATALOG` in `games/catalog.js` and `GAME_SCENES` in `tv.js` and `phone.js`.
- `src/worker.js` adds two things to the shared room server: a TV socket that only watches, and one alarm that moves the game on when its time is up.

## Tests

```bash
npm test                      # rules, room, worker and page shape
npx wrangler dev --port 8801  # then, in another terminal:
node test/e2e/party.mjs http://localhost:8801 /tmp/shots   # a TV and three phones play all three games
```

`test/e2e/party.mjs` takes `GAMES=hands,words,lines`, `TV=1920x1080`, `BROWSER=webkit` and `CHROMIUM_PATH`.

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
