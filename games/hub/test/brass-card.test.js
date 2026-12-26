import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGames } from './lib.mjs';

test('Brass Wallet card: visible, links to brasswallet.hatethespurs.com, and the visible order is the shelf order', () => {
  const games = loadGames();
  const b = games.find((g) => g.id === 'brass');
  assert.ok(b && b.visible, 'brass card is visible');
  assert.equal(b.href, 'https://brasswallet.hatethespurs.com');
  assert.equal(b.name, 'Brass Wallet');
  assert.equal(b.players, '2-4 players');
  assert.equal(b.kind, 'helper', 'Brass Wallet is a helper tool, not a game');
  assert.equal(b.kicker, 'Helper tool for Brass: Birmingham');
  const games2 = games.filter((g) => g.visible && g.kind === 'game').map((g) => g.id);
  assert.deepEqual(games2, ['mafia', 'odd', 'clue', 'breaker', 'bluff', 'lastletter', 'imposter', 'propertydeal', 'eightswild', 'whodunit', 'wordladder', 'numberpath', 'fourgroups', 'hearts', 'spades', 'gin-rummy', 'cribbage', 'linesdown', 'beeswax', 'onthehour', 'wards', 'earlyround', 'rightofway'], 'the visible games (Quest, Gilded, Two Truths and Table Questions hidden 2026-12-21); Brass is not one');
  assert.deepEqual(games.filter((g) => g.visible && g.kind === 'helper').map((g) => g.id), ['brass'], 'the helper shelf');
});

test('Brass Wallet card is static: its mark has no animation and the styles do not animate it', async () => {
  const fs = await import('node:fs');
  const b = loadGames().find((g) => g.id === 'brass');
  assert.doesNotMatch(b.mark, /<animate|@keyframes|animation/);
  const css = fs.readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /brass/i, 'no per-game rule for Brass: its colour arrives from games.js');
});
