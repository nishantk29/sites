import assert from 'node:assert/strict';
import test from 'node:test';
import { points, total, undo, standings, fields } from '../public/js/score.js';
import { addPlayer, startingPlayers, COLOURS, MAX_PLAYERS } from '../public/js/players.js';

const players = [{ id: 0 }, { id: 1 }, { id: 2 }];

test('totals add single scores and rounds, and undo takes back exactly the last one', () => {
  const events = [{ p: 0, v: 10 }, { p: 1, v: 4 }, { round: { 0: 5, 1: -3, 2: 12 } }, { p: 0, v: -2 }];
  assert.deepEqual(players.map((p) => total(events, p.id)), [13, 1, 12]);
  assert.deepEqual(players.map((p) => total(undo(events), p.id)), [15, 1, 12]);
  assert.deepEqual(players.map((p) => total(undo(undo(events)), p.id)), [10, 4, 0]);
  assert.deepEqual(undo([]), []);
});

test('only whole numbers count as points', () => {
  assert.deepEqual(['12', ' -3 ', '−4', '0'].map(points), [12, -3, -4, 0]);
  for (const bad of ['', '1.5', 'ten', '--2', '1e3', '999999999']) assert.equal(points(bad), null, bad);
});

test('standings share a place on a tie, and lowest can win', () => {
  const events = [{ round: { 0: 7, 1: 9, 2: 9 } }];
  assert.deepEqual(standings(players, events).map((r) => [r.id, r.place]), [[1, 1], [2, 1], [0, 3]]);
  assert.deepEqual(standings(players, events, { lowWins: true }).map((r) => [r.id, r.place]), [[0, 1], [1, 2], [2, 2]]);
});

test('the latest value of a sheet field counts', () => {
  const events = [{ p: 0, k: 'nobles', v: 1 }, { p: 0, k: 'nobles', v: 3 }];
  assert.deepEqual(fields(events, 0), { nobles: 3 });
  assert.equal(total(events, 0, 'splendor'), 9);
  assert.equal(total(undo(events), 0, 'splendor'), 3);
});

test('a sheet nobody has filled in shows 0', () => {
  assert.deepEqual(['ark-nova', 'agricola'].map((g) => total([], 0, g)), [0, 0]);
});

test('one to ten players, each with a different colour that its ink reads on', () => {
  let list = startingPlayers();
  for (let i = 0; i < 20; i++) list = addPlayer(list);
  assert.equal(list.length, MAX_PLAYERS);
  assert.equal(new Set(COLOURS.map(([bg]) => bg)).size, MAX_PLAYERS);
  assert.equal(addPlayer(list.filter((p) => p.id !== 3)).at(-1).id, 3, 'a freed seat is filled first');
  const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  for (const [bg, ink] of COLOURS) {
    const [a, b] = [lum(bg), lum(ink)].sort((x, y) => y - x);
    assert.ok((a + 0.05) / (b + 0.05) >= 4.5, `${ink} on ${bg}`);
  }
});
