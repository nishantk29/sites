// The counted numbers against the published records (Wikipedia, "Premier League records and statistics", as of 24 May 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLeague } from '../public/js/league.js';

const L = createLeague(JSON.parse(readFileSync(new URL('../public/data/league.json', import.meta.url), 'utf8')));
const rows = L.done.flatMap((s) => L.table(s).map((r) => ({ ...r, s }))), short = rows.filter((r) => r.p === 38);
const top = (list, f) => list.reduce((b, r) => (f(r) > f(b) ? r : b));
const who = (r) => `${L.teams[r.t]} ${r.s}`;

test('season records', () => {
  const most = top(rows, (r) => r.pts);
  assert.deepEqual([who(most), most.pts, most.w, most.gf, most.gd], ['Manchester City 2017', 100, 32, 106, 79]);
  assert.equal(who(top(rows, (r) => -r.pts)), 'Derby County 2007');
  const tight = top(rows, (r) => -r.ga);
  assert.deepEqual([who(tight), tight.ga, tight.cs], ['Chelsea 2004', 15, 25]);
  const second = top(rows.filter((r) => r.pos > 1), (r) => r.pts);
  assert.deepEqual([who(second), second.pts], ['Liverpool 2018', 97]);
  const low = top(rows.filter((r) => r.pos === 1), (r) => -r.pts);
  assert.deepEqual([who(low), low.pts], ['Manchester United 1996', 75]);
  const unlucky = top(short.filter((r) => L.down(r.s).includes(r.t)), (r) => r.pts);
  assert.deepEqual([who(unlucky), unlucky.pts], ['West Ham United 2002', 42]);
  assert.equal(top(short, (r) => r.d).d, 18);
  assert.equal(top(rows, (r) => r.ga).ga, 104);
  assert.deepEqual(rows.filter((r) => r.l === 0).map(who), ['Arsenal 2003']);
});
test('titles and totals', () => {
  assert.equal(L.titles(L.teams.indexOf('Manchester United')).length, 13);
  assert.equal(L.champion(2011), L.teams.indexOf('Manchester City'));
  assert.equal(L.champion(2025), L.teams.indexOf('Arsenal'));
  const total = (t, k) => rows.filter((r) => L.teams[r.t] === t).reduce((n, r) => n + r[k], 0);
  assert.equal(total('Manchester United', 'w'), 775);
  assert.equal(total('West Ham United', 'l'), 478);
  assert.equal(total('Everton', 'd'), 366);
  assert.equal(total('Manchester United', 'gf'), 2413);
});
test('longest runs', () => {
  const run = (kind, opt) => { const r = L.longestOf(kind, { to: 2025, ...opt }); return [r[0].n, ...r.filter((x) => x.n === r[0].n).map((x) => L.teams[x.t])]; };
  assert.deepEqual(run('unbeaten'), [49, 'Arsenal']);
  assert.deepEqual(run('unbeaten', { venue: 'home' }), [86, 'Chelsea']);
  assert.deepEqual(run('unbeaten', { venue: 'away' }), [29, 'Manchester United']);
  assert.deepEqual(run('win'), [18, 'Liverpool', 'Manchester City']);
  assert.deepEqual(run('win', { venue: 'home' }), [24, 'Liverpool']);
  assert.deepEqual(run('winless'), [32, 'Derby County']);
  assert.deepEqual(run('scoring'), [55, 'Arsenal']);
  assert.deepEqual(run('loss'), [20, 'Sunderland']);
  assert.equal(run('draw')[0], 7);
});
