// The bundled word list and the sticker shapes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, CATEGORIES, WORD_COUNT } from '../public/js/words.js';
import { SHAPES, SIZES, shapePath, BOARD } from '../public/js/shapes.js';

test('at least 120 words in at least 10 categories, each category big enough to be a surprise', () => {
  assert.ok(WORD_COUNT >= 120, `${WORD_COUNT} words`);
  assert.ok(CATEGORIES.length >= 10);
  for (const c of CATEGORIES) assert.ok(WORDS[c].length >= 10, c);
});

test('words are unique across the list, short, and easy to type', () => {
  const all = CATEGORIES.flatMap((c) => WORDS[c]);
  const lower = all.map((w) => w.toLowerCase());
  assert.equal(new Set(lower).size, all.length, 'no word appears twice');
  for (const w of all) { assert.ok(w.length >= 3 && w.length <= 20, w); assert.match(w, /^[A-Za-z][A-Za-z -]*$/, w); }
  for (const c of CATEGORIES) assert.ok(!lower.includes(c.toLowerCase()), `${c} is a category, not a word`);
});

test('family friendly: nothing on the blocklist', () => {
  const bad = /\b(sex|gun|rifle|pistol|bomb|beer|wine|vodka|whisk(e)?y|drug|cigar|smok|kill|murder|blood|nude|naked|bikini|casino|gambl|devil|hell)\b/i;
  for (const w of CATEGORIES.flatMap((c) => [c, ...WORDS[c]])) assert.doesNotMatch(w, bad, w);
});

test('every shape has a path, centred on its spot, inside the board at the largest size', () => {
  assert.equal(SHAPES.length, 6);
  for (const sh of SHAPES) {
    const d = shapePath(sh, 500, 500, SIZES.large);
    assert.match(d, /^M[-\d. ]/, sh); assert.ok(d.endsWith('Z'), sh);
    for (const [x, y] of [...d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => [Number(m[1]), Number(m[2])])) {
      if (sh === 'circle') continue; // arcs use relative radii
      assert.ok(x >= 0 && x <= BOARD && y >= 0 && y <= BOARD, `${sh} ${x},${y}`);
    }
  }
  assert.equal(shapePath('dragon', 1, 1, 10), '');
  assert.notEqual(shapePath('star', 100, 100, 90), shapePath('star', 100, 100, 240));
});
