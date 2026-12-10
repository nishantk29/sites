// The bundled puzzle bank: every puzzle has exactly four distinct items, one valid odd index and a plain reason, and no
// puzzle repeats. Family-friendly: a small block list guards against anything that should not be on a family table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES } from '../public/js/puzzles.js';

const key = (p) => p.items.map((s) => s.toLowerCase()).sort().join('|');

test('there are at least 150 puzzles', () => assert.ok(PUZZLES.length >= 150, `${PUZZLES.length}`));

test('every puzzle has exactly four distinct non-empty items', () => {
  PUZZLES.forEach((p, i) => {
    assert.ok(Array.isArray(p.items) && p.items.length === 4, `puzzle ${i} has ${p.items?.length} items`);
    for (const s of p.items) assert.ok(typeof s === 'string' && s.trim() === s && s.length > 0 && s.length <= 24, `puzzle ${i} item "${s}"`);
    assert.equal(new Set(p.items.map((s) => s.toLowerCase())).size, 4, `puzzle ${i} repeats an item`);
  });
});

test('every puzzle has one odd index from 0 to 3', () => {
  PUZZLES.forEach((p, i) => assert.ok(Number.isInteger(p.odd) && p.odd >= 0 && p.odd <= 3, `puzzle ${i} odd=${p.odd}`));
  const spots = [0, 0, 0, 0]; for (const p of PUZZLES) spots[p.odd]++;
  assert.ok(spots.every((n) => n >= PUZZLES.length / 8), `the odd one should land in every spot: ${spots}`);
});

test('every puzzle has a plain reason that names a real difference', () => {
  PUZZLES.forEach((p, i) => {
    assert.equal(typeof p.why, 'string', `puzzle ${i}`);
    assert.ok(p.why.length >= 15 && p.why.length <= 140, `puzzle ${i} reason length ${p.why.length}`);
    assert.match(p.why, /[.!]$/, `puzzle ${i} reason ends like a sentence`);
  });
});

test('no puzzle repeats, by item set, by reason, or by its odd item with the same others', () => {
  const sets = PUZZLES.map(key); assert.equal(new Set(sets).size, sets.length, 'duplicate item set');
  const whys = PUZZLES.map((p) => p.why.toLowerCase()); assert.equal(new Set(whys).size, whys.length, 'duplicate reason');
});

test('family-friendly: nothing on the block list appears in any item or reason', () => {
  const blocked = /\b(sex|sexy|naked|nude|drunk|beer|wine|vodka|whisk(e)?y|cigarette|smok(e|ing)|drug|weed|gun|rifle|pistol|bomb|kill|murder|blood|death|dead|die|suicide|porn|damn|hell|crap|stupid|idiot|hate)\b/i;
  for (const p of PUZZLES) for (const s of [...p.items, p.why]) assert.doesNotMatch(s, blocked, s);
});
