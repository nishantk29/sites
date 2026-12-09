# Last Letter

A word game for the car. Each word starts with the last letter of the one before.

Two to eight players. Players say words out loud, one at a time; the driver can play by ear, and one passenger's phone is the referee. Each player has three lives. The last player with lives wins.

Play at [lastletter.hatethespurs.com](https://lastletter.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Files

- `public/js/engine.js`: the pure game logic (turns, lives, letters, timer maths). No DOM.
- `public/js/app.js`: the screens. It draws the engine's state and sends the referee's taps to it.
- `public/styles.css`: the game's colours and layout, built from the family kit tokens.
- `public/family.css` and the Geist font: copies from `packages/game-kit`. Do not edit them here.
- `public/sw.js`: offline cache. Its `FILES` list must name every file the game needs. After any change under `public/`, run `node scripts/stamp-sw.mjs` to restamp `VERSION`.

## Rules

See [RULES.md](RULES.md). The look is in [DESIGN.md](DESIGN.md).

## Tests

```bash
npm test
```

The engine tests cover turn order, lives, elimination, the winner, letter handling and the timer settings. The shape tests check the 404 page, the colour scheme, the kit, and the offline files.

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
