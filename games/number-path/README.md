# Threestep

Draw one path over every square: circle, triangle, square, and round again. The game was first called Number path; its folder and address keep that name.

Play at [numberpath.hatethespurs.com](https://numberpath.hatethespurs.com). Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Engine and tests

`public/js/engine.js` is pure logic: a seeded generator, a solver that stops at two solutions, the path check, the streak and the share text. `public/js/app.js` draws the board. Run the tests from this folder with `npm test`.

Deploy is by the Game Night deploy workflow only (`.github/workflows/deploy-game.yml`).
