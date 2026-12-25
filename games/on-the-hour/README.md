# On the Hour

An original running game. Run the right time across the city. Hidden on Game Night until approved.

Play at [onthehour.hatethespurs.com](https://onthehour.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

The rules are in [RULES.md](RULES.md), the look in [DESIGN.md](DESIGN.md).

## Where things are

- `public/js/core/step.js`: the rules, one sixtieth of a second at a time. No drawing, sound or clock.
- `public/js/core/track.js`: the words a level is written in. `public/js/levels/`: the levels.
- `public/js/draw/`: the pictures. `public/js/sound.js`: music and sounds, made by the page.
- `public/js/playing.js`: one level on the screen. `public/js/app.js`: the front page and the list of hours.

## Adding a level

Write it in `public/js/levels/`, then run `npm test`. An ordinary player and a search both play it, and any door nobody could
reach is named. Add its picture to `tools/art.mjs` and its line of story to `app.js`.

## Tests

```bash
npm test                                        # rules, saving, and two players that finish every level
CHROMIUM_PATH=/path/to/chromium npm run e2e     # levels in a browser, with touches and with keys. LEVELS=1-3 plays only those
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Merging to `main` deploys the game.
