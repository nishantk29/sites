// Every level can be finished, and every bulb and insulator in it can be reached, by a search that only presses buttons.
import assert from 'node:assert/strict';
import test from 'node:test';
import { T } from '../public/js/core/build.js';
import { begin } from '../public/js/core/step.js';
import { GLASS } from '../public/js/draw/things.js';
import { TERRACES } from '../public/js/levels/terraces.js';
import { playThrough, replay, solve } from './solve.js';

for (const L of TERRACES) {
  test(`${L.name} can be played from the first pole to the switch`, () => {
    const r = playThrough(L); assert.ok(r, 'no way through');
    const end = replay(L, r.moves); assert.ok(end.done); assert.equal(end.falls, 0);
  });
  test(`${L.name}: every bulb and insulator can be reached`, { timeout: 120000 }, () => {
    const got = { bulbs: new Set(), glass: new Set() }, missed = [];
    for (const kind of ['glass', 'bulbs']) L[kind].forEach((q, i) => {
      if (got[kind].has(i)) return;
      let post = 0; L.posts.forEach((p, j) => { if (p.x <= q.x - 2 * T) post = j; });
      const found = [post, Math.max(0, post - 1)].some((from) => {
        const r = solve(L, { from: begin(L, { post: from }), limit: 150000, want: (s) => (kind === 'glass' ? s.glass[i] : s.lit[i]), rate: (s) => -Math.hypot(s.hero.x - q.x, (s.hero.y - 23 - q.y) * 1.2) });
        for (const k of ['bulbs', 'glass']) for (const n of r.seen[k]) got[k].add(n);
        return r.moves;
      });
      if (!found) missed.push(`${kind} ${i} at ${(q.x / T).toFixed(1)}, ${(-q.y / T).toFixed(1)}`);
    });
    assert.deepEqual(missed, []);
  });
  test(`${L.name} is laid out properly`, () => {
    assert.equal(L.glass.length, 3); assert.ok(L.glass.every((g) => GLASS[g.colour])); assert.ok(L.end && L.posts.length > 1);
    for (const s of L.signs) assert.ok(s.touch.length < 70 && s.keys.length < 70, s.touch);
  });
}
