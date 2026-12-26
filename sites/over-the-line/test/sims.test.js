import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setUp, odds, playOut } from '../public/js/model.js';

const json = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const raw = json('league'), F = json('forecast'), R = json('record');

test('what the reader watches is the published forecast: same program, same seed, same chances', () => {
  const won = F.teams.map(() => 0);
  const { left } = playOut({ ...setUp(raw, F), runs: F.runs, seed: 1886, each: (order) => won[order[0]]++ });
  assert.equal(left, 380 - raw.matches[F.season].length / 8);
  won.forEach((n, i) => assert.equal(Math.round((n / F.runs) * 1000), F.pos[i][0], raw.teams[F.teams[i]]));
});

test('the chances of a win, a draw and a defeat add up, and favour the side expected to score more', () => {
  const o = odds(1.9, 1.1);
  assert.ok(Math.abs(o.w + o.d + o.l - 1) < 1e-3 && o.w > o.l);
});

test('the list of past seasons agrees with the count of favourites that won', () => {
  assert.equal(R.titles.length, R.seasons);
  assert.equal(R.titles.filter((t) => t[1] === t[3]).length, R.favourites);
  for (const t of R.titles) for (const name of [t[1], t[3]]) assert.ok(raw.teams.includes(name), name);
});
