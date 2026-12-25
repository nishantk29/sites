# Lines Down

An original platform game. Ride the wires and light the towns back up. Hidden on Game Night until approved.

Play at [linesdown.hatethespurs.com](https://linesdown.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

The rules are in [RULES.md](RULES.md), the look in [DESIGN.md](DESIGN.md).

## Where things are

- `public/js/core/step.js`: the rules, one sixtieth of a second at a time. No drawing, sound or clock.
- `public/js/core/build.js`: the words a level is written in. `public/js/levels/`: the levels.
- `public/js/draw/`: the pictures. `public/js/sound.js`: music and sounds, made by the page.
- `public/js/playing.js`: one level on the screen. `public/js/app.js`: the front page and the list of levels.

## Adding a level

Write it in `public/js/levels/`, then run `npm test`. A search plays it and names any bulb or insulator nobody could reach.
Add its picture to `tools/art.mjs` and its line of story to `app.js`.

## Tests

```bash
npm test                                        # rules, saving, and a search that finishes every level
CHROMIUM_PATH=/path/to/chromium npm run e2e     # every level in a browser, with touches and with keys. WORLD=2 plays only that world
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Merging to `main` deploys the game.
