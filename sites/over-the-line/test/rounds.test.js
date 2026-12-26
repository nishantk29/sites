import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { latest, due, likely, rounds } from '../scripts/rounds.mjs';
import { tallyUp } from '../public/js/model.js';

const json = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const f = (week, date, h, a, score = null) => ({ week, date, kick: `${date}T15:00:00Z`, tbc: false, h, a, score });

test('the latest round takes in a postponed match played since it began, and not a round that has barely started', () => {
  const list = [f(3, '2026-09-20', 'A', 'B', [1, 0]), f(3, '2026-09-20', 'C', 'D', [0, 0]), f(2, '2026-09-22', 'B', 'C', [2, 2]), f(2, '2026-09-13', 'D', 'A', [0, 1]), f(4, '2026-09-24', 'A', 'C', [1, 1]), f(4, '2026-09-27', 'B', 'D'), f(4, '2026-09-27', 'E', 'F')];
  const r = latest(list);
  assert.equal(r.week, 3);
  assert.deepEqual(r.matches.map((m) => m.h + m.a), ['AB', 'CD', 'BC']);
});

test('a refresh waits for the round to end, goes past a postponed match, and says when results are missing', () => {
  const known = new Set(['A|B']), over = [f(1, '2026-08-10', 'A', 'B', [1, 0]), f(2, '2026-08-17', 'B', 'A', [1, 0])];
  assert.equal(due(over, known, '2026-08-19').go, true);
  assert.equal(due(over.slice(0, 1), known, '2026-08-19').why, 'nothing new');
  assert.match(due([...over, f(2, '2026-08-19', 'C', 'D')], known, '2026-08-19').why, /still being played/);
  assert.equal(due([...over, f(2, '2026-11-03', 'C', 'D')], known, '2026-08-19').go, true);
  const lag = due([over[0], f(2, '2026-08-17', 'B', 'A')], known, '2026-08-20');
  assert.ok(!lag.go && /^behind: .*B v A/.test(lag.why));
});

test('the likely score fits the likeliest result', () => {
  assert.deepEqual(likely(2.4, 0.6), [2, 0]);
  const [h, a] = likely(0.8, 1.9); assert.ok(a > h);
});

test('a prediction is final two hours before kick-off, and one made too late is never counted', () => {
  const clubs = ['A', 'B', 'C', 'D'], ids = new Map(clubs.map((c, i) => [c, i])), games = [];
  for (let k = 0; k < 6; k++) for (const h of clubs) for (const a of clubs) if (h !== a) games.push({ h, a, hg: (k + ids.get(h)) % 3, ag: (k + ids.get(a)) % 2, d: 100 + k });
  const list = [f(1, '2026-08-10', 'A', 'B', [1, 0]), f(2, '2026-08-17', 'B', 'A'), f(2, '2026-08-20', 'C', 'D')];
  const run = (fixtures, now, old) => rounds({ fixtures, games, clubs, docked: new Map(), today: 110, now: Date.parse(now), old, season: 2026, id: (c) => ids.get(c), extra: () => ({}) }).predictions;
  const one = run(list, '2026-08-17T12:59:00Z'), ba = (p) => p.matches.find((m) => m.h === 1 && m.a === 0);
  assert.ok(ba(one).at, 'made in time');
  ba(one).p = [1, 2, 97]; ba(one).s = [0, 9]; // a mark, to see that it is kept
  const two = run(list, '2026-08-17T13:01:00Z', one);
  assert.deepEqual(ba(two), ba(one), 'untouched inside the last two hours');
  assert.notEqual(two.matches.find((m) => m.h === 2).at, one.matches.find((m) => m.h === 2).at, 'a later match is worked out again');
  const three = run([list[0], { ...list[1], score: [0, 2] }, list[2]], '2026-08-18T09:00:00Z', two);
  assert.deepEqual([ba(three).p, ba(three).g], [[1, 2, 97], [0, 2]]);
  assert.deepEqual(tallyUp(three.matches), { n: 1, right: 1, exact: 0 });
  assert.equal(ba(run(list, '2026-08-17T14:00:00Z')).at, null, 'first made too late');
  const moved = run([list[0], { ...list[1], date: '2026-08-15', kick: '2026-08-15T15:00:00Z', score: [0, 2] }, list[2]], '2026-08-18T09:00:00Z', one);
  assert.equal(ba(moved).at, null, 'the match turned out to be earlier');
});

test('the published round and predictions agree with the results', () => {
  const R = json('round'), P = json('predictions'), L = json('league'), m = L.matches[P.season];
  assert.equal(R.through, L.through);
  assert.deepEqual(R.teams, L.teams);
  assert.equal(P.matches.filter((x) => !x.g).length, 380 - m.length / 8);
  for (const x of P.matches) { assert.equal(x.p.reduce((a, b) => a + b), 100); assert.ok(!x.at || x.at < new Date(x.k).toISOString(), 'saved before kick-off'); }
  assert.ok(R.matches.length && R.surprise < R.matches.length);
});
