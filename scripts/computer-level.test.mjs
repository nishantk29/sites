// "Computer level" is shown only when a computer plays: people passing one phone have nothing to set there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const ROOT = new URL('../games/', import.meta.url);
const app = (game) => new URL(`${game}/public/js/app.js`, ROOT);
const games = fs.readdirSync(ROOT).filter((g) => fs.existsSync(app(g)) && /const levelBox = /.test(fs.readFileSync(app(g), 'utf8')));

test('the games with a computer level are found', () => assert.ok(games.length >= 6, games.join(', ')));

for (const game of games) {
  test(`${game}: the setup screen hides the computer level when only people play`, () => {
    assert.match(fs.readFileSync(app(game), 'utf8'), /levels\.hidden = /);
  });
}
