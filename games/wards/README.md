# Wards

An original top-down adventure. Solve twelve great locks from the inside. Hidden on Game Night until approved.

Play at [wards.hatethespurs.com](https://wards.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

The rules are in [RULES.md](RULES.md), the look in [DESIGN.md](DESIGN.md).

## Where things are

- `public/js/core/logic.js`: the puzzle with no time in it, and the search that solves it. The hint button uses the same search.
- `public/js/core/step.js`: walking, striking and machines, one sixtieth of a second at a time. `core/wardens.js`: the twelve bosses.
- `public/js/locks/`: the locks, drawn as rows of letters. `public/js/words.js`: tools, tips, hints and labels.
- `public/js/draw/`: the pictures. `public/js/sound.js`: music and sounds, made by the page.
- `public/js/playing.js`: one lock on the screen. `public/js/app.js`: the front page and the list of locks.

## Adding a lock

Write it in `public/js/locks/`, then run `node test/show.mjs 13` to see the shortest way through it, and `npm test`. The tests
fail if the warden or a labelled key can't be reached. Add its labels to `words.js` and its picture to `tools/art.mjs`.

## Tests

```bash
npm test                                        # rules, saving, every puzzle solved, every lock beaten by a test player
CHROMIUM_PATH=/path/to/chromium npm run e2e     # locks in a browser, with touches and with keys. LOCKS=1-3 plays only those
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Merging to `main` deploys the game.
