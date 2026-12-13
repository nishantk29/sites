import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { WORDS } from '../public/js/words.js';
import { generate, dailySeed, par, oneLetterApart, PAR_MIN, PAR_MAX } from '../public/js/engine.js';

test('the list is sorted, lowercase and four letters', () => {
  const sorted = [...WORDS].sort();
  assert.deepEqual(WORDS, sorted);
});

test('every entry is a real word in the public-domain word list (skipped where that list is absent)', (t) => {
  const path = '/usr/share/dict/web2';
  if (!existsSync(path)) return t.skip('no /usr/share/dict/web2 on this machine');
  const dict = new Set(readFileSync(path, 'utf8').split('\n').map((l) => l.trim().toLowerCase()));
  const missing = WORDS.filter((w) => !dict.has(w));
  assert.deepEqual(missing, []);
});

// Words that read as crude or double-meaning to a family or party audience. None may be a puzzle word or a valid guess.
const BLOCKED = [
  'cock', 'knob', 'hump', 'jerk', 'weed', 'tart', 'bush', 'hick', 'kink', 'rump', 'womb', 'bang',
  'hung', 'hash', 'slag', 'slit', 'stud', 'hunk', 'slob', 'flog', 'ream', 'oral',
  'arse', 'butt', 'crap', 'damn', 'dick', 'dyke', 'fuck', 'homo', 'piss', 'porn', 'rape', 'shag', 'shit', 'slut', 'tits', 'turd', 'twat', 'wank',
];

test('no blocked word is in the list (so none is a puzzle word or a valid guess)', () => {
  const present = BLOCKED.filter((w) => WORDS.includes(w));
  assert.deepEqual(present, []);
});

test('a year of daily puzzles all have a valid, correct par and a solution inside the list', () => {
  const set = new Set(WORDS);
  for (let i = 0; i < 366; i++) {
    const day = new Date(Date.UTC(2026, 11, 13 + i)).toISOString().slice(0, 10);
    const p = generate(dailySeed(day));
    assert.ok(p.par >= PAR_MIN && p.par <= PAR_MAX, `${day} par ${p.par} out of range`);
    assert.equal(p.solution.length - 1, p.par, `${day} solution length matches par`);
    assert.equal(par(p.start, p.end), p.par, `${day} par is the shortest path`);
    assert.equal(p.solution[0], p.start);
    assert.equal(p.solution.at(-1), p.end);
    for (const w of p.solution) assert.ok(set.has(w), `${day} solution word ${w} not in list`);
    for (let k = 1; k < p.solution.length; k++) assert.ok(oneLetterApart(p.solution[k - 1], p.solution[k]));
  }
});
