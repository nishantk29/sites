import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGames } from './lib.mjs';

test('Brass Wallet card: visible, links to brass.hatethespurs.com, sits after the Gilded Chamber', () => {
  const games = loadGames();
  const b = games.find((g) => g.id === 'brass');
  assert.ok(b && b.visible, 'brass card is visible');
  assert.equal(b.href, 'https://brass.hatethespurs.com');
  assert.equal(b.name, 'Brass Wallet');
  assert.equal(b.players, '2 to 4 players');
  const ids = games.filter((g) => g.visible).map((g) => g.id);
  assert.deepEqual(ids, ['mafia', 'quest', 'gilded', 'brass', 'odd']);
});

test('Brass Wallet card is static: no fx layer, no animation in its art, no Limelight', () => {
  const b = loadGames().find((g) => g.id === 'brass');
  assert.equal(b.fx, undefined);
  for (const a of b.art) assert.doesNotMatch(a, /<animate|@keyframes|animation/);
  const css = fs.readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  for (const l of css.split('\n').filter((l) => /brass/.test(l))) assert.doesNotMatch(l, /animation|transition|Limelight/i, l);
});
