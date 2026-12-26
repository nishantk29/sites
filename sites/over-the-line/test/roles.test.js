import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEngine } from '../public/js/ask.js';
import { MEASURES } from '../public/js/roles.js';
import { jobOf } from '../scripts/roles.mjs';
import { fresher } from '../scripts/rounds.mjs';

const load = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), 'utf8'));
const E = createEngine({ league: load('league'), people: load('people'), forecast: load('forecast'), pitch: load('pitch') }), R = E.P.roles;
const by = (name) => E.P.players.findIndex((p) => p.n === name), clean = (a) => assert.doesNotMatch([a.say, a.read, ...a.facts.map((f) => f[1]), ...a.charts.map((c) => c.title + (c.note || ''))].join('\n'), /undefined|NaN|null|[—–]/);

test('the best right winger claim names who was compared, on what, and up to when', () => {
  const a = E.ask('Saka is the best right wing');
  assert.equal(a.kind, 'role'); assert.notEqual(a.verdict, 'unsure'); assert.equal(a.asof, R.form.through);
  assert.match(a.say, /of \d+ right wingers this season/);
  assert.ok(a.facts.some((f) => f[0] === 1 && /goals, expected goals, assists, chances created, dribbles and touches in the box/.test(f[1])));
  assert.deepEqual(a.charts.map((c) => c.type), ['places', 'rank']); clean(a);
});

test('every job has a best, and asking who it is agrees with claiming it', () => {
  for (const [job, [one, , , measures]] of Object.entries(R.JOBS)) {
    const rows = R.table(job), a = E.ask(`Who is the best ${one}?`), b = E.ask(`${E.P.players[rows[0].p].n} is the best ${one}`);
    assert.ok(rows.length > 5, `${job}: ${rows.length}`); assert.equal(a.verdict, 'yes', `${one}: ${a.say}`); assert.equal(b.say, a.say); clean(a);
    for (const r of rows) { assert.equal(r.places.length, measures.length); assert.ok(r.beats >= 0 && r.beats <= 100); }
    assert.equal(E.ask(`${E.P.players[rows.at(-1).p].n} is the best ${one}`).verdict, 'no');
    assert.equal(E.ask(`${E.P.players[rows.at(-1).p].n} is the worst ${one}`).verdict, 'yes', one);
  }
});

test('a place is counted from the measures themselves', () => {
  const keys = Object.keys(MEASURES), rows = R.table('ST'), k = keys.indexOf('goals') + 2, me = rows[3], pool = rows.map((r) => E.P.players[r.p].o[k]);
  assert.equal(me.places[R.JOBS.ST[3].indexOf('goals')], 1 + pool.filter((v) => v > E.P.players[me.p].o[k]).length);
  assert.equal(me.mean, me.places.reduce((a, b) => a + b, 0) / me.places.length);
});

test('two players in the same job are compared on it, in the order they are named', () => {
  const a = E.ask('Haaland is better than Isak'), b = E.ask('Isak is better than Haaland');
  if (R.of(by('Alexander Isak')) !== 'ST') return;
  assert.equal(a.kind, 'role'); assert.ok(Math.abs(a.x + b.x - 1) < 0.02); assert.equal(a.charts[0].a, 'Erling Haaland'); assert.equal(b.charts[0].a, 'Alexander Isak');
  assert.equal(E.ask('Saka is better than Van Dijk').charts[0].a, 'Bukayo Saka');
});

test('someone who has not played enough, or at all, is not ranked', () => {
  const short = E.P.players.findIndex((p, i) => p.p === 'D' && !p.o && R.played(i, E.L.now) > 0);
  const a = E.ask(`${E.P.players[short].n} is the best centre back`); assert.equal(a.verdict, 'unsure'); assert.match(a.say, /minutes this season/);
  assert.equal(E.ask('Ashley Cole is the best left back').verdict, 'unsure');
  assert.equal(E.ask('Henry is the best striker').kind, 'better');
});

test('one skill still gets the answer for that skill, and old seasons keep their maps', () => {
  assert.equal(E.ask('Saka is the best dribbler').kind, 'player');
  assert.equal(E.ask('Salah stays on the right wing').kind, 'pitch');
});

test('jobs are worked out from how a player plays', () => {
  const v = { leftsidePasses: 90, rightsidePasses: 5, aerialDuels: 20, attHdTotal: 30, totalCross: 80, throwInsToOwnPlayer: 70, totalClearances: 20, totalTouchesInOppositionBox: 85 }, left = { ...v, leftsidePasses: 5, rightsidePasses: 90 };
  assert.equal(jobOf('Forward', v), 'RW'); assert.equal(jobOf('Forward', left), 'LW'); assert.equal(jobOf('Defender', v), 'RB'); assert.equal(jobOf('Defender', left), 'LB'); assert.equal(jobOf('Goalkeeper', v), 'GK');
  assert.equal(jobOf('Defender', { ...v, totalClearances: 90, aerialDuels: 85, totalCross: 8, throwInsToOwnPlayer: 5 }), 'CB');
  assert.equal(jobOf('Forward', { ...v, leftsidePasses: 50, rightsidePasses: 45, aerialDuels: 80, attHdTotal: 90, totalCross: 5, throwInsToOwnPlayer: 16 }), 'ST');
});

test('newer player numbers are worth a refresh, but not in the middle of a round', () => {
  assert.equal(fresher({ go: false, why: 'nothing new' }, '2026-12-27', '2026-12-20').go, true);
  assert.equal(fresher({ go: false, why: 'nothing new' }, '2026-12-20', '2026-12-20').go, false);
  assert.equal(fresher({ go: false, why: 'the round is still being played: 3 to come' }, '2026-12-27', '2026-12-20').go, false);
});
