// Volley: levels 1-300 come from a seed; these checks run on every one, and a bot that tries a fan of angles each turn
// must clear sampled levels.
import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from '../public/js/engine.js';
import * as v from '../public/js/games/volley.js';

test('volley 1-300: every row has a brick, health is bounded by the volley size, powers unlock on schedule', () => {
  const seen = new Set();
  for (let n = 1; n <= LEVELS; n++) {
    const s = v.levelSpec(n);
    assert.ok(s.balls >= 3 && s.balls <= 24 && s.rows.length >= 5 && s.rows.length <= 18, `level ${n}`);
    for (const row of s.rows) {
      assert.equal(row.length, v.COLS);
      assert.ok(row.some((c) => c && c.hp), `level ${n}: empty row`);
      for (const c of row) if (c && c.hp) assert.ok(c.hp >= 1 && c.hp <= Math.max(2, s.balls * 1.6), `level ${n}: hp ${c.hp}`);
      for (const c of row) if (c && c.power) { seen.add(c.power); if (n < 4) assert.equal(c.power, v.BALL); if (n < 10) assert.notEqual(c.power, v.SWERVE); }
    }
  }
  assert.deepEqual([...seen].sort(), [v.BALL, v.LINE, v.SWERVE].sort());
});

test('volley: balls bounce, land on the floor, and the wall comes down a row each turn', () => {
  let f, res;
  for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) { f = v.newField(v.levelSpec(1)); res = v.runVolley(f, a); if (res.score > 0) break; }
  assert.ok(res.score > 0, 'some angle hits a brick');
  assert.equal(f.turns, 1);
  assert.ok(f.x >= v.R && f.x <= 360 - v.R);
});

const clone = (f) => ({ ...f, grid: f.grid.map((r) => r.map((c) => (c ? { ...c } : null))), deck: f.deck.map((r) => r.map((c) => (c ? { ...c } : null))) });
test('volley: a bot that tries 31 angles a turn clears sampled levels', () => {
  for (const n of [1, 4, 10, 60, 150, 300]) {
    const f = v.newField(v.levelSpec(n));
    let out = null;
    for (let t = 0; t < 60 && !out; t++) {
      let bestA = 0, bestS = -1;
      for (let i = 0; i <= 30; i++) {
        const a = -v.MAX_AIM + (2 * v.MAX_AIM * i) / 30, c = clone(f), r = v.runVolley(c, a);
        const s = r.score + (r.clear ? 1e6 : 0) - (r.lost ? 1e6 : 0);
        if (s > bestS) { bestS = s; bestA = a; }
      }
      const r = v.runVolley(f, bestA);
      if (r.clear) out = 'clear'; else if (r.lost) out = 'lost';
    }
    assert.equal(out, 'clear', `volley level ${n}: ${out} after ${f.turns} turns, ${v.bricksLeft(f)} bricks left, balls ${f.balls}`);
  }
});

test('volley: create plays a turn from aim to landing', () => {
  const g = v.create({ level: 1 });
  g.pointer(250, 200, 'down'); g.pointer(250, 200, 'up');
  for (let i = 0; i < 4000 && g.debug().vol; i++) g.step();
  assert.ok(!g.debug().vol && g.score > 0);
});

test('volley: holding the flattest angle every turn is no way through the late levels', () => {
  let won = 0, tried = 0;
  for (let n = 200; n <= 300; n += 5) for (const a of [v.MAX_AIM, -v.MAX_AIM]) {
    const f = v.newField(v.levelSpec(n));
    let r;
    do r = v.runVolley(f, a); while (!r.clear && !r.lost);
    tried++; if (r.clear) won++;
  }
  assert.ok(won / tried < 0.6, `the flattest shot cleared ${won} of ${tried} late levels`);
});
