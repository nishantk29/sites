import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  TIERS, normalise, checkBasics, matchAnswer, resolveSuggestion, scoreRound, challengeOutcome,
  dailyPrompts, randomPrompts, mulberry32, utcDate, UNLISTED_TIER,
} from '../public/js/engine.js';

const bank = JSON.parse(readFileSync('data/prompts.json', 'utf8')).prompts;
const prompt = {
  id: 'test',
  text: 'Name a test.',
  answers: [
    { a: 'Tiger', alias: ['Tigers'], tier: 1 },
    { a: 'Snow leopard', alias: ['Ounce'], tier: 5 },
    { a: 'Okapi', tier: 6 },
    { a: 'Hyena', tier: 2 },
    { a: 'Lion', tier: 3 },
    { a: 'Zebra', tier: 4 },
  ],
};

test('normalise ignores case, accents, punctuation and a leading article', () => {
  assert.equal(normalise('  Café!  '), 'cafe');
  assert.equal(normalise('The Tiger'), 'tiger');
  assert.equal(normalise('a Tiger'), 'tiger');
  assert.equal(normalise('An Okapi'), 'okapi');
  assert.equal(normalise("Buddha's hand"), 'buddha hand');
  assert.equal(normalise('Guinea-Bissau'), 'guinea bissau');
  assert.equal(normalise('Mac & Cheese'), 'mac and cheese');
  assert.equal(normalise('the'), 'the', 'a lone article is kept');
});

test('normalise handles simple plurals and leaves ss, us and is endings alone', () => {
  assert.equal(normalise('Tigers'), 'tiger');
  assert.equal(normalise('Peaches'), 'peach');
  assert.equal(normalise('Boxes'), 'box');
  assert.equal(normalise('Berries'), 'berry');
  assert.equal(normalise('Houses'), 'house');
  assert.equal(normalise('Dress'), 'dress');
  assert.equal(normalise('Octopus'), 'octopus');
  assert.equal(normalise('Axis'), 'axis');
  assert.equal(normalise('Tiger'), normalise('tigers'));
});

test('basic rules: 2 to 40 characters, not empty, has a letter or number', () => {
  assert.equal(checkBasics('').reason, 'empty');
  assert.equal(checkBasics('   ').reason, 'empty');
  assert.equal(checkBasics('a').reason, 'too_short');
  assert.equal(checkBasics('x'.repeat(41)).reason, 'too_long');
  assert.equal(checkBasics('...').reason, 'no_letters');
  assert.equal(checkBasics('ok').ok, true);
  assert.equal(checkBasics('x'.repeat(40)).ok, true);
});

test('canonical and alias answers match with their tier points', () => {
  const canonical = matchAnswer(prompt, 'tiger');
  assert.equal(canonical.status, 'match');
  assert.equal(canonical.answer, 'Tiger');
  assert.equal(canonical.points, TIERS[1].points);
  assert.equal(canonical.unverified, false);
  const alias = matchAnswer(prompt, 'Ounce');
  assert.equal(alias.status, 'match');
  assert.equal(alias.answer, 'Snow leopard', 'an alias reports its canonical answer');
  assert.equal(alias.tier, 5);
  assert.equal(alias.points, 85);
});

test('tier names are plain, distinct and run from most common to rarest', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((t) => TIERS[t].name), ['Very common', 'Common', 'Uncommon', 'Rare', 'Very rare', 'Extremely rare']);
  assert.equal(TIERS[UNLISTED_TIER].name, 'Uncommon');
  assert.equal(TIERS[UNLISTED_TIER].points, 30);
});

test('tier points are 10, 15, 30, 60, 85 and 100', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((t) => TIERS[t].points), [10, 15, 30, 60, 85, 100]);
  assert.equal(matchAnswer(prompt, 'Okapi').points, 100);
  assert.equal(matchAnswer(prompt, 'Hyena').points, 15);
  assert.equal(matchAnswer(prompt, 'Lion').points, 30);
  assert.equal(matchAnswer(prompt, 'Zebra').points, 60);
});

test('an answer with one letter missing or changed is a suggestion, never silent, for 6+ letters', () => {
  const near = matchAnswer(prompt, 'Snow leopart');
  assert.equal(near.status, 'suggest');
  assert.equal(near.suggestion, 'Snow leopard');
  assert.equal(near.points, 0, 'nothing scores until the player confirms');
  assert.equal(resolveSuggestion(near).answer, 'Snow leopard');
  assert.equal(resolveSuggestion(near).points, 85);
  assert.equal(matchAnswer(prompt, 'Snow leopad').status, 'suggest', 'one letter deleted');
  assert.equal(matchAnswer(prompt, 'Snow leopardd').status, 'suggest', 'one letter added');
});

test('short answers do not get a typo suggestion', () => {
  // 'Lyon' is one letter from 'Lion' but Lion has only 4 letters
  assert.equal(matchAnswer(prompt, 'Lyon').status, 'unlisted');
  assert.equal(matchAnswer(prompt, 'Tigr').status, 'unlisted', 'four letters, below the 6-letter rule');
});

test('two letters off is not a suggestion', () => {
  assert.equal(matchAnswer(prompt, 'Snow lepord').status, 'unlisted', 'two changes from leopard');
  assert.equal(matchAnswer(prompt, 'Snwo leopart').status, 'unlisted', 'two changes');
});

test('an answer the bank does not list is unlisted: median tier 3 (30 points), not Rare, flagged unverified', () => {
  const r = matchAnswer(prompt, 'Giraffe');
  assert.equal(r.status, 'unlisted');
  assert.equal(r.tier, 3);
  assert.equal(r.points, 30);
  assert.ok(r.points < TIERS[4].points, 'nonsense never beats a Rare listed answer');
  assert.equal(r.unverified, true);
});

test('invalid answers score nothing', () => {
  const r = matchAnswer(prompt, 'x');
  assert.equal(r.status, 'invalid');
  assert.equal(r.points, 0);
});

test('room scoring: a duplicate among players scores 0, a unique answer scores its tier', () => {
  const round = scoreRound([
    { player: 'ann', result: matchAnswer(prompt, 'Tiger') },
    { player: 'ben', result: matchAnswer(prompt, 'tigers') },
    { player: 'cal', result: matchAnswer(prompt, 'Okapi') },
    { player: 'dee', result: matchAnswer(prompt, '') },
  ]);
  const byPlayer = Object.fromEntries(round.map((r) => [r.player, r]));
  assert.equal(byPlayer.ann.points, 0);
  assert.equal(byPlayer.ann.duplicate, true);
  assert.equal(byPlayer.ben.points, 0);
  assert.equal(byPlayer.cal.points, 100);
  assert.equal(byPlayer.dee.points, 0, 'a blank scores 0');
});

test('room scoring groups aliases with the canonical answer, and unlisted answers by their text', () => {
  const round = scoreRound([
    { player: 'a', result: matchAnswer(prompt, 'Ounce') },
    { player: 'b', result: matchAnswer(prompt, 'snow leopard') },
    { player: 'c', result: matchAnswer(prompt, 'Giraffe') },
    { player: 'd', result: matchAnswer(prompt, 'the giraffes') },
    { player: 'e', result: matchAnswer(prompt, 'Gnu') },
  ]);
  const points = Object.fromEntries(round.map((r) => [r.player, r.points]));
  assert.deepEqual(points, { a: 0, b: 0, c: 0, d: 0, e: 30 });
});

test('room scoring: an unconfirmed suggestion scores 0 until resolved', () => {
  const round = scoreRound([{ player: 'a', result: matchAnswer(prompt, 'Snow leopart') }]);
  assert.equal(round[0].points, 0);
  const confirmed = scoreRound([{ player: 'a', result: resolveSuggestion(matchAnswer(prompt, 'Snow leopart')) }]);
  assert.equal(confirmed[0].points, 85);
});

test('challenge vote: majority of the others; a tie is valid', () => {
  assert.equal(challengeOutcome([true, true, false]), 'valid');
  assert.equal(challengeOutcome([false, false, true]), 'invalid');
  assert.equal(challengeOutcome([true, false]), 'valid', 'tie is valid');
  assert.equal(challengeOutcome([false, false, true, true]), 'valid', 'tie of 2 to 2 is valid');
  assert.equal(challengeOutcome([]), 'valid', 'nobody else to vote');
});

test('the daily pick is the same seven prompts for a UTC date, every time', () => {
  const a = dailyPrompts(bank, '2026-12-12').map((p) => p.id);
  const b = dailyPrompts([...bank].reverse(), '2026-12-12').map((p) => p.id);
  assert.deepEqual(a, b, 'stable for a date, whatever order the bank was written in');
  assert.equal(a.length, 7);
  assert.equal(new Set(a).size, 7, 'no repeats within a day');
});

test('different dates give different picks, and a cycle of days never repeats a prompt', () => {
  const day1 = dailyPrompts(bank, '2026-12-12').map((p) => p.id).join();
  const day2 = dailyPrompts(bank, '2026-12-13').map((p) => p.id).join();
  assert.notEqual(day1, day2);
  // A bank of 21 gives three days per cycle. Start on a cycle boundary so the three days share one shuffle.
  const small = Array.from({ length: 21 }, (_, i) => ({ id: `p${String(i).padStart(2, '0')}` }));
  const epochDay = Math.floor(Date.parse('2026-12-10T00:00:00Z') / 86400000);
  const aligned = epochDay + ((3 - (epochDay % 3)) % 3);
  const cycle = [0, 1, 2].flatMap((d) => dailyPrompts(small, new Date((aligned + d) * 86400000).toISOString().slice(0, 10)).map((p) => p.id));
  assert.equal(new Set(cycle).size, 21, 'three days cover the whole bank with no repeat');
});

test('a bank smaller than seven prompts is rejected', () => {
  assert.throws(() => dailyPrompts(bank.slice(0, 6), '2026-12-12'));
  assert.throws(() => randomPrompts(bank.slice(0, 6)));
});

test('room picks are seven different prompts, and a seeded picker is repeatable', () => {
  const one = randomPrompts(bank, mulberry32(7)).map((p) => p.id);
  const two = randomPrompts(bank, mulberry32(7)).map((p) => p.id);
  assert.deepEqual(one, two);
  assert.equal(new Set(one).size, 7);
  assert.equal(randomPrompts(bank).length, 7, 'Math.random default');
});

test('utcDate reads the UTC day, not local time', () => {
  assert.equal(utcDate(Date.UTC(2026, 11, 12, 23, 59)), '2026-12-12');
  assert.equal(utcDate(Date.UTC(2026, 11, 13, 0, 1)), '2026-12-13');
});

test('dailyPrompts rejects a malformed date', () => {
  assert.throws(() => dailyPrompts(bank, '12/12/2026'));
});
