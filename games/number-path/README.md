# Number path

Draw one path through every grid cell, reading the numbers in order from 1 to 25.

Play at [numberpath.hatethespurs.com](https://numberpath.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Engine and tests

`public/js/engine.js` is pure logic: a seeded generator, a solver that counts solutions up to 2, the path check, the streak and the share text. `public/js/app.js` draws the board. Run the tests from this folder with `npm test`.

Deploy is by the Game Night deploy workflow only (`.github/workflows/deploy-game.yml`).
