# Early Round

An original cart racer for one to four. Race your delivery cart home before the city wakes. Hidden on Game Night until approved.

Play at [earlyround.hatethespurs.com](https://earlyround.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

The rules are in [RULES.md](RULES.md), the look in [DESIGN.md](DESIGN.md).

## Where things are

- `public/js/core/step.js`: the rules, one sixtieth of a second at a time. No drawing, sound or clock.
- `public/js/core/track.js`: turns a list of points into a road. `public/js/tracks/`: the twelve tracks.
- `public/js/core/bot.js`: the computer's drivers. `public/js/core/run.js`: keeping your best run.
- `public/js/draw/`: the pictures. `public/js/sound.js`: music and sounds, made by the page.
- `public/js/playing.js`: one race on the screen. `public/js/app.js`: every other screen.
- `public/js/room.js`, `public/js/party.js`, `public/js/core/pack.js`, `src/`: rooms. Shared code comes from
  `packages/rooms`; `src/relay.js` adds the passing of carts between phones.

## Adding a track

Add it to a file in `public/js/tracks/`, then run `npm test`: six computer drivers have to get home on it. Add its picture to
`tools/art.mjs`.

## Tests

```bash
npm test                                        # rules, tracks, rooms, and computer drivers finishing every track
CHROMIUM_PATH=/path/to/chromium npm run e2e     # every track in a browser, with touches and with keys
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Merging to `main` deploys the game.
