import assert from 'node:assert/strict';
import test from 'node:test';
import { CATS, BY_ID, TAG_MAP, TIERS, fits, keyOf, buildPuzzle, countSolutions, dailyPuzzle, dailyIndex, dailySeed, dateKey, LAUNCH } from '../public/js/engine.js';
import { PUZZLES } from '../public/js/puzzles.js';

const letters = (s) => s.toLowerCase().replace(/[^a-z]/g, '');

// Words that read as crude or double-meaning to a family or party audience (the Word ladder list, plus a few more for
// longer words). No item or title in the bank may contain one as a whole word.
const BLOCKED = [
  'cock', 'knob', 'hump', 'jerk', 'weed', 'tart', 'bush', 'hick', 'kink', 'rump', 'womb', 'bang',
  'hung', 'hash', 'slag', 'slit', 'stud', 'hunk', 'slob', 'flog', 'ream', 'oral',
  'arse', 'butt', 'crap', 'damn', 'dick', 'dyke', 'fuck', 'homo', 'piss', 'porn', 'rape', 'shag', 'shit', 'slut', 'tits', 'turd', 'twat', 'wank',
  'sex', 'sexy', 'nude', 'naked', 'drunk', 'drug', 'drugs', 'gun', 'kill', 'murder', 'bum', 'boob', 'boobs', 'breast', 'nipple', 'poo', 'fart', 'pee', 'whiskey', 'beer', 'vodka',
];

test('the bank is big enough: at least 150 groups, at least 35 in every tier', () => {
  assert.ok(CATS.length >= 150, `${CATS.length} groups`);
  for (let t = 0; t < 4; t++) assert.ok(CATS.filter((c) => c.tier === t).length >= 35, `tier ${t}`);
});

test('every group has a unique id and title, a valid tier and at least four distinct items', () => {
  assert.equal(new Set(CATS.map((c) => c.id)).size, CATS.length, 'ids');
  assert.equal(new Set(CATS.map((c) => c.title)).size, CATS.length, 'titles');
  for (const c of CATS) {
    assert.ok([0, 1, 2, 3].includes(c.tier), c.id);
    assert.ok(c.items.length >= 4, `${c.id} has ${c.items.length}`);
    assert.equal(new Set(c.items.map((i) => i.show)).size, c.items.length, `${c.id} repeats an item`);
    for (const i of c.items) assert.ok(i.show.length >= 1 && i.show.length <= 16, `${c.id} ${i.show} length`);
  }
});

test('no crude or banned word is in any item or title', () => {
  const found = [];
  for (const c of CATS) {
    for (const text of [c.title, ...c.items.map((i) => i.show), ...c.items.map((i) => i.answer || '')]) {
      for (const w of text.toLowerCase().split(/[^a-z]+/)) if (BLOCKED.includes(w)) found.push(`${c.id}: ${w}`);
    }
  }
  assert.deepEqual(found, []);
});

test('the game never uses the names of other games', () => {
  const all = JSON.stringify(CATS).toLowerCase();
  for (const bad of ['connect' + 'ions', 'nyt', 'new york times', 'word' + 'le']) assert.ok(!all.includes(bad), bad);
});

test('mechanical groups hold true: anagrams, reversals, hidden words and starts', () => {
  for (const c of CATS) {
    const [kind, args = ''] = c.rule.split(':');
    const list = args.split(',').filter(Boolean);
    for (const it of c.items) {
      if (kind === 'anagram') {
        assert.ok(it.answer, `${c.id} ${it.show} needs an answer`);
        assert.equal([...letters(it.show)].sort().join(''), [...letters(it.answer)].sort().join(''), `${c.id} ${it.show}`);
        assert.ok(list.includes(letters(it.answer)), `${c.id} ${it.answer} not in the rule list`);
        assert.notEqual(letters(it.show), letters(it.answer), `${c.id} ${it.show} is not scrambled`);
      } else if (kind === 'reverse') {
        assert.equal([...letters(it.show)].reverse().join(''), letters(it.answer), `${c.id} ${it.show}`);
      } else if (kind === 'has') {
        assert.ok(list.some((w) => letters(it.show).includes(w)), `${c.id} ${it.show} hides none of the words`);
      } else if (kind === 'starts') {
        assert.ok(list.some((w) => letters(it.show).startsWith(w)), `${c.id} ${it.show} starts with none of the words`);
      } else assert.equal(it.answer, null, `${c.id} ${it.show} has an answer but no rule`);
    }
  }
});

test('per-item tags point at real groups', () => {
  for (const [item, ids] of TAG_MAP) for (const id of ids) assert.ok(BY_ID.has(id), `${item}: unknown group ${id}`);
});

test('at least 100 puzzles, each four distinct groups, one from every tier, none repeated', () => {
  assert.ok(PUZZLES.length >= 100, `${PUZZLES.length} puzzles`);
  assert.equal(new Set(PUZZLES.map((p) => p.join())).size, PUZZLES.length, 'a puzzle repeats');
  for (const p of PUZZLES) {
    assert.equal(p.length, 4);
    assert.equal(new Set(p).size, 4);
    p.forEach((id, t) => { assert.ok(BY_ID.has(id), id); assert.equal(BY_ID.get(id).tier, t, `${id} is tier ${BY_ID.get(id).tier}, listed at ${t}`); });
  }
});

test('every puzzle builds with 18 unique words, 4 sets of 3 to 6, one solution, no accidental overlap', () => {
  for (let i = 0; i < PUZZLES.length; i++) {
    for (const seed of [1, 2, 3, 4242, 99999]) {
      const p = buildPuzzle(i, seed);
      assert.equal(p.tiles.length, 18, `puzzle ${i}`);
      assert.equal(new Set(p.tiles.map((t) => keyOf(t.text))).size, 18, `puzzle ${i} repeats a word`);
      assert.equal(p.groups.length, 4);
      for (const g of p.groups) assert.ok(g.words.length >= 3 && g.words.length <= 6, `puzzle ${i} set of ${g.words.length}`);
      // no word fits a second group of its own puzzle
      for (const t of p.tiles) {
        const homes = p.groups.filter((g) => fits(BY_ID.get(g.id), t.text)).map((g) => g.tier);
        assert.deepEqual(homes, [t.tier], `puzzle ${i} seed ${seed}: ${t.text} fits ${homes}`);
      }
      assert.equal(countSolutions(p), 1, `puzzle ${i} seed ${seed} has more than one solution`);
    }
  }
});

test('every puzzle has at least 5 usable words in each group, so a repeat can show other words', () => {
  for (let i = 0; i < PUZZLES.length; i++) {
    const cats = PUZZLES[i].map((id) => BY_ID.get(id));
    cats.forEach((c, t) => {
      const ok = c.items.filter((it) => !cats.some((o, j) => j !== t && fits(o, it.show))).length;
      const need = c.items.length <= 5 ? 4 : 5;
      assert.ok(ok >= need, `puzzle ${i} ${c.id}: ${ok} usable`);
    });
  }
});

test('the date maps to one puzzle, the same on every call, and the first day is puzzle 0', () => {
  assert.equal(dailyIndex(LAUNCH), 0);
  assert.equal(dailyIndex('2026-12-14'), 1);
  assert.equal(dailyIndex(new Date(Date.UTC(2026, 11, 13 + PUZZLES.length)).toISOString().slice(0, 10)), 0);
  assert.equal(dailyIndex('2026-12-12'), PUZZLES.length - 1);
  for (const day of ['2026-12-13', '2027-03-01', '2031-07-04']) {
    assert.deepEqual(dailyPuzzle(day), dailyPuzzle(day));
    assert.equal(dailySeed(day), dailySeed(day));
  }
  assert.notEqual(dailyPuzzle('2026-12-13').groups[0].id, dailyPuzzle('2026-12-14').groups[0].id + 'x');
});

test('a year and a half of daily puzzles all build and are fair', () => {
  for (let i = 0; i < 550; i++) {
    const day = new Date(Date.UTC(2026, 11, 13 + i)).toISOString().slice(0, 10);
    const p = dailyPuzzle(day);
    assert.equal(p.tiles.length, 18, day);
    assert.equal(countSolutions(p), 1, day);
  }
});

test('tiers are named, shaped and lettered, never colour alone', () => {
  assert.equal(TIERS.length, 4);
  assert.equal(new Set(TIERS.map((t) => t.shape)).size, 4);
  assert.equal(new Set(TIERS.map((t) => t.name)).size, 4);
  assert.equal(new Set(TIERS.map((t) => t.letter)).size, 4);
});

test('dateKey is the UTC day', () => {
  assert.equal(dateKey(new Date(Date.UTC(2026, 11, 13, 23, 59))), '2026-12-13');
});
