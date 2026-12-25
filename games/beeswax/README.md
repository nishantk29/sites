# Beeswax

An original maze chase for one to four. Polish the museum before it opens. Hidden on Game Night until approved.

Play at [beeswax.hatethespurs.com](https://beeswax.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

The rules are in [RULES.md](RULES.md), the look in [DESIGN.md](DESIGN.md).

## Where things are

- `public/js/core/step.js`: the rules, one sixtieth of a second at a time. No drawing, sound or clock.
- `public/js/core/floor.js`: the marks a floor is drawn with. `public/js/floors/`: the fifteen floors.
- `public/js/draw/`: the pictures. `public/js/sound.js`: music and sounds, made by the page.
- `public/js/playing.js`: one night on the screen. `public/js/app.js`: every other screen.
- `public/js/room.js`, `public/js/party.js`, `src/`: rooms. Shared code comes from `packages/rooms`; `src/relay.js` adds the
  passing of the night between phones.

## Adding a floor

Draw it in `public/js/floors/index.js`, then run `npm test`. It names dead ends and cut-off tiles, and a computer player has to
finish it. Add its picture to `tools/art.mjs`.

## Tests

```bash
npm test                                        # rules, floors, rooms, and a computer player that finishes every floor
CHROMIUM_PATH=/path/to/chromium npm run e2e     # every floor in a browser, with swipes and with keys
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Merging to `main` deploys the game.
