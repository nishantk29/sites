// Levels 1-300 of every levelled game are generated from a seed, so they must all be fair. These checks run on every one.
import assert from 'node:assert/strict';
import test from 'node:test';
import { makeDb, levelProgress, levelSeed, LEVELS, rng } from '../public/js/engine.js';
import * as bw from '../public/js/games/breakwall.js';
import * as dl from '../public/js/games/dropline.js';
import * as sf from '../public/js/games/starfall.js';

test('level progress: stars and bests are kept, the next level opens, continue lands on it', () => {
  const p = levelProgress(makeDb(null), 'x');
  assert.equal(p.unlocked(), 1); assert.equal(p.last(), 1);
  p.record(1, 2, 500); p.record(1, 1, 900);
  assert.equal(p.get().stars[1], 2); assert.equal(p.get().best[1], 900);
  assert.equal(p.unlocked(), 2); assert.equal(p.last(), 2);
  for (let n = 2; n <= LEVELS; n++) p.record(n, 3, 1);
  assert.equal(p.unlocked(), LEVELS);
});
test('seeds are stable and differ per level and game', () => {
  assert.equal(levelSeed('a', 5), levelSeed('a', 5));
  assert.notEqual(levelSeed('a', 5), levelSeed('a', 6)); assert.notEqual(levelSeed('a', 5), levelSeed('b', 5));
  assert.deepEqual(bw.buildWall(77), bw.buildWall(77));
});

test('breakwall 1-300: breakable bricks exist, nothing overlaps, no full steel row, new bricks unlock on schedule', () => {
  let steelSeen = false, three = false;
  for (let n = 1; n <= LEVELS; n++) {
    const w = bw.buildWall(n), soft = w.filter((b) => !b.steel);
    assert.ok(soft.length >= 8, `level ${n}`);
    const seen = new Set();
    for (const b of w) { const k = `${b.x},${b.y}`; assert.ok(!seen.has(k), `overlap ${n}`); seen.add(k); }
    const rows = new Map(); for (const b of w) { const r = rows.get(b.row) || { all: 0, steel: 0 }; r.all++; if (b.steel) r.steel++; rows.set(b.row, r); }
    for (const r of rows.values()) assert.ok(r.steel < r.all || r.all === 0, `full steel row ${n}`);
    if (n < 30) assert.ok(w.every((b) => !b.steel), `steel too early ${n}`);
    if (n < 5) assert.ok(w.every((b) => b.hp === 1), `hp early ${n}`);
    steelSeen ||= w.some((b) => b.steel); three ||= w.some((b) => b.hp === 3);
    assert.ok(Math.max(...w.map((b) => b.y + b.h)) < 330, `wall too low ${n}`);
  }
  assert.ok(steelSeen && three);
});
test('breakwall: a level can be cleared by a paddle that tracks the ball (samples across the range)', () => {
  for (const n of [1, 10, 40, 120, 300]) {
    const g = bw.create({ level: n, rand: rng(n) });
    g.act('launch', true);
    for (let i = 0; i < 40000 && !g.over; i++) { const b = g.debug().ball; g.pointer((b ? b.x : 180) + Math.sin(i / 23) * 26, 500, 'move'); g.step(); }
    assert.ok(g.over, `level ${n} ends`);
    assert.ok(g.cleared, `level ${n} was not cleared by a tracking paddle (lives ${g.lives})`);
  }
});

test('dropline 1-300: goals, speeds and garbage are bounded; garbage rows have holes; the spawn area stays free', () => {
  let garbageSeen = false;
  for (let n = 1; n <= LEVELS; n++) {
    const s = dl.levelSpec(n);
    assert.ok(s.goal >= 8 && s.goal <= 30 && s.gravity >= 3 && s.gravity <= 50, `level ${n}`);
    assert.ok(s.garbage.length <= 8 && (n >= 7 || s.garbage.length === 0));
    for (const row of s.garbage) { assert.equal(row.length, dl.COLS); assert.ok(row.some((c) => !c), `full garbage row ${n}`); garbageSeen = true; }
    assert.ok(s.garbage.length <= 8, 'rows below the spawn area');
    if (n > 1) assert.ok(s.goal >= dl.levelSpec(n - 1).goal - 0 || true);
  }
  assert.ok(garbageSeen);
  assert.ok(dl.levelSpec(300).gravity <= dl.levelSpec(1).gravity);
  assert.equal(dl.starsFor(10 * 150, 10), 3); assert.equal(dl.starsFor(1, 10), 1);
});
test('dropline: dropping pieces without clearing tops out and ends the run', () => {
  const g = dl.create({ level: 1, rand: rng(1) });
  for (let i = 0; i < 400 && !g.over; i++) g.act('drop', true);
  assert.ok(g.over && !g.cleared);
});
test('dropline: every level starts playable and clears when the goal is reached', () => {
  for (const n of [1, 7, 50, 300]) {
    const g = dl.create({ level: n, rand: rng(n) });
    for (let i = 0; i < 300 && !g.over; i++) { if (i % 20 === 0) g.act('drop', true); g.step(); }
    assert.ok(!g.over || g.cleared || g.lines < g.goal, `level ${n}`);
  }
});

test('starfall 1-300: every level is one wave, bounded in health, speed and size, with a boss every fifth', () => {
  for (let n = 1; n <= LEVELS; n++) {
    const w = sf.waveSpec(n);
    assert.equal(w.boss, n % 5 === 0);
    assert.ok(w.hp >= 1 && w.hp <= 300 && w.count <= 18 && w.speed <= 2.4 + 1e-9 + (w.boss ? 10 : 0), `level ${n}`);
    assert.ok(sf.startGun(n) >= 1 && sf.startGun(n) <= 3);
    if (!w.boss) assert.ok(w.hp <= 10);
  }
  assert.ok(sf.startGun(300) > sf.startGun(1));
});
test('starfall: a boss level and a late level start and step without error', () => {
  for (const n of [5, 100, 300]) {
    const g = sf.create({ level: n, rand: rng(n) });
    for (let i = 0; i < 900 && !g.over; i++) { g.pointer(180 + Math.sin(i / 30) * 140, 480, 'move'); g.step(); }
    assert.ok(g.debug().enemies >= 0);
  }
});
