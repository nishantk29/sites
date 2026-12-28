import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEngine } from '../public/js/ask.js';
import { byChance } from '../public/js/tools.js';
import { SETTLED, LIVE, UNKNOWN, CHECKED_THROUGH } from './claims.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), 'utf8'));
const E = createEngine({ league: load('league'), people: load('people'), forecast: load('forecast'), pitch: load('pitch') });
const every = [...SETTLED, ...LIVE].map((c) => c[0]).concat(UNKNOWN);
const words = (a) => [a.say, a.read, ...a.facts.map((f) => f[1]), ...a.charts.map((c) => c.title), ...a.tries].join('\n');

test('claims about finished seasons get the answer worked out by hand', () => {
  for (const [q, v, has] of SETTLED) { const a = E.ask(q); assert.equal(a.verdict, v, `${q}: ${a.say}`); assert.ok(a.say.includes(has), `${q}: "${has}" not in "${a.say}"`); }
});
test('claims about this season match the hand count on the day they were checked, and always get a real answer', () => {
  const same = E.L.through === CHECKED_THROUGH;
  for (const [q, v, has] of LIVE) { const a = E.ask(q); assert.notEqual(a.verdict, 'unsure', q); if (same) { assert.equal(a.verdict, v, `${q}: ${a.say}`); assert.ok(a.say.includes(has), `${q}: "${has}" not in "${a.say}"`); } }
});
test('claims outside the data say so and offer something else', () => {
  for (const q of UNKNOWN) { const a = E.ask(q); assert.equal(a.verdict, 'unsure', `${q}: ${a.say}`); assert.ok(a.tries.length, q); }
});
test('"not" turns the answer round', () => {
  for (const [a, b] of [['Arsenal will win the league', "Arsenal won't win the league"], ['Everton have been relegated', 'Everton have never been relegated'], ['Haaland will win the Golden Boot', "Haaland won't win the Golden Boot"]]) {
    const [x, y] = [E.ask(a), E.ask(b)];
    // a chance in the middle is "it depends" whichever way round it is said, and new results can put a claim there
    assert.equal(y.verdict, { yes: 'no', no: 'yes', depends: 'depends' }[x.verdict], a);
    assert.ok(Math.abs(x.x + y.x - 1) < 0.02, a);
  }
  assert.equal(E.ask('Everton have been relegated').verdict, 'no'); // history, so this one must always flip
});
test('the verdict goes by the number on the page', () => {
  assert.deepEqual([0.746, 0.744, 0.254, 0.256].map(byChance), ['yes', 'depends', 'no', 'depends']);
});
test('every sentence is clean, and every suggestion can be answered', () => {
  const seen = new Set();
  for (const q of every) {
    const a = E.ask(q);
    assert.doesNotMatch(words(a), /undefined|NaN|null|Infinity|[—–]|\[object| {2}|\.\.|'s's/, `${q}: ${words(a)}`);
    assert.ok(a.x >= 0 && a.x <= 1); assert.ok(a.verdict !== 'yes' || a.x > 0.6); assert.ok(a.verdict !== 'no' || a.x < 0.4);
    a.tries.forEach((t) => seen.add(t));
  }
  for (const t of seen) { const a = E.ask(t); assert.notEqual(a.verdict, 'unsure', `suggested claim has no answer: ${t} (${a.say})`); assert.doesNotMatch(words(a), /undefined|NaN|null|[—–]/, t); }
});
test('misspellings and nicknames', () => {
  for (const [q, club] of [['arsenel will win the leauge', 'Arsenal'], ['the gunners will win the league', 'Arsenal'], ['man utd will win the prem', 'Man United'], ['spurs will win the league', 'Spurs'], ['Chelsae will win the league', 'Chelsea']]) assert.ok(E.ask(q).say.includes(club), q);
  assert.ok(E.ask('haland will win the golden boot').say.includes('Erling Haaland'));
});
test('every club can be asked about', () => {
  for (const t of E.L.teams) for (const q of [`${t} will win the league`, `${t} have never won the league`, `${t} have been relegated`, `${t} are the best team in the league`, `${t} have the worst attack ever`]) {
    const a = E.ask(q); assert.doesNotMatch(words(a), /undefined|NaN|null|[—–]/, `${q}: ${words(a)}`); assert.equal(a.claim.clubs.length, 1, q);
  }
});
