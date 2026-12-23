// Dash Hollow: levels 1-300 come from a seed; these checks run on every one, and a bot that jumps before each pit and
// thorn must reach the flag on sampled levels.
import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from '../public/js/engine.js';
import * as d from '../public/js/games/dashhollow.js';

test('dash hollow 1-300: ground joins up except at pits; pits are jumpable; every loop has a downhill run-up; features unlock on schedule', () => {
  const seen = { pit: false, thorn: false, loop: false, spring: false };
  for (let n = 1; n <= LEVELS; n++) {
    const s = d.levelSpec(n);
    for (let i = 1; i < s.ground.length; i++) {
      const a = s.ground[i - 1], b = s.ground[i];
      if (b.x0 > a.x1) { seen.pit = true; assert.ok(n >= 1 && b.x0 - a.x1 <= 110 && a.y1 === b.y0 && a.y1 === a.y0 && a.x1 - a.x0 >= 140, `level ${n}: pit at ${a.x1}`); }
      else assert.equal(b.y0, a.y1, `level ${n}: step in the ground at ${b.x0}`);
    }
    for (const g of s.ground) assert.ok(g.y0 >= 260 && g.y0 <= 470 && Math.abs(g.y1 - g.y0) / (g.x1 - g.x0) <= 0.7, `level ${n}: slope`);
    for (const l of s.loops) { seen.loop = true; assert.ok(n >= 12); const before = d.groundAt(s, l.x - 80), top = d.groundAt(s, l.x - 330); assert.ok(top != null && before - top >= 100, `level ${n}: loop run-up`); }
    if (s.thorns.length) { seen.thorn = true; assert.ok(n >= 8); }
    if (s.springs.length) { seen.spring = true; assert.ok(n >= 20); }
    assert.ok(s.end > 2000 && s.end <= 10600 && s.par > 0, `level ${n}: length ${s.end}`);
  }
  assert.deepEqual(seen, { pit: true, thorn: true, loop: true, spring: true });
});

test('dash hollow: a bot that jumps just before pits and thorns reaches the flag on sampled levels', () => {
  for (const n of [1, 3, 8, 12, 20, 75, 150, 300]) {
    const g = d.create({ level: n });
    const { spec } = g.debug();
    let holding = 0;
    for (let i = 0; i < 20000 && !g.over; i++) {
      const { p } = g.debug();
      const ahead = (x) => spec.thorns.some((t) => t.x - x > 0 && t.x - x < 18 + p.vx * 3) || (d.groundAt(spec, x + 14 + p.vx * 3) == null && d.groundAt(spec, x) != null);
      if (p.ground && !p.loop && p.vx > 0 && ahead(p.x) && !holding) { g.act('jump', true); holding = 22; }
      if (holding && --holding === 0) g.act('jump', false);
      g.step();
    }
    assert.ok(g.cleared, `dash hollow level ${n}: x ${Math.round(g.debug().p.x)} of ${spec.end}, over ${g.over}`);
  }
});
