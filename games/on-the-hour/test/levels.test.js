// Every level can be finished, by somebody ordinary and by a search, and every door in it can be reached.
import assert from 'node:assert/strict';
import test from 'node:test';
import { begin } from '../public/js/core/step.js';
import { LEVELS } from '../public/js/levels/index.js';
import { solve, stroll } from './solve.js';

for (const L of LEVELS) {
  test(`${L.name}: an ordinary run gets there, with or without tucking for speed`, () => {
    for (const leans of [false, true]) for (const seed of [7, 99, 1234]) { const { s, falls } = stroll(L, { leans, seed }); assert.ok(s.done, `stuck at ${Math.round(s.x)}`); assert.ok(falls.length <= 3, `fell at ${falls}`); }
  });
  test(`${L.name}: it can be run without a knock or a fall, and every door can be reached`, () => {
    const got = new Set(), mark = (s) => s?.door.forEach((v, i) => v && got.add(i)), clean = solve(L);
    assert.ok(clean.moves || solve(L, { lazy: true }).moves, `stuck at ${clean.best}`); mark(clean.s);
    const missed = L.doors.flatMap((d, i) => {
      if (got.has(i)) return [];
      let c = 0; L.clocks.forEach((k, j) => { if (k.x < d.x - 8) c = j; });
      const ok = [c, c - 1].some((from) => [80, 200].some((width) => { if (from < 0) return false; const r = solve(L, { from: begin(L, { clock: from }), want: (s) => s.door[i], until: d.x + 3, width }); if (r.moves) mark(r.s); return r.moves; }));
      return ok ? [] : [`${i} at ${Math.round(d.x)}, ${Math.round(d.y)}`];
    });
    assert.deepEqual(missed, []);
  });
}
test('each level has its hour, its clocks and its signs', () => {
  assert.deepEqual(LEVELS.map((l) => l.hour), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); assert.equal(new Set(LEVELS.map((l) => l.id)).size, 12);
  for (const L of LEVELS) { assert.ok(L.clocks.length > 2 && L.doors.length > 7 && L.end, L.id); for (const s of L.signs) assert.ok(s.touch.length < 70 && s.keys.length < 70, s.touch); }
});
