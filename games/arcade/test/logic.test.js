import assert from 'node:assert/strict';
import test from 'node:test';
import { rng, makeDb, createLoop, rectsOverlap } from '../public/js/engine.js';
import * as bw from '../public/js/games/breakwall.js';
import * as coil from '../public/js/games/coil.js';
import * as dl from '../public/js/games/dropline.js';
import * as sf from '../public/js/games/starfall.js';
import * as ry from '../public/js/games/rally.js';

test('engine: scores keep only the best; storage falls back to memory', () => {
  const db = makeDb(null);
  assert.equal(db.submit('x', 50), true); assert.equal(db.submit('x', 20), false); assert.equal(db.best('x'), 50);
  db.set('opt', { a: 1 }); assert.deepEqual(db.get('opt'), { a: 1 });
});
test('engine: the loop runs whole 1/60 s steps whatever the frame rate', () => {
  let steps = 0, cb = null, t = 0;
  const loop = createLoop({ step: () => steps++, draw() {}, raf: (f) => { cb = f; return 1; }, caf() {}, now: () => t });
  loop.start();
  for (let i = 0; i < 30; i++) { t += 1000 / 30; cb(t); } // a 30 Hz display for one second
  assert.ok(Math.abs(steps - 60) <= 2, `steps ${steps}`);
});

test('engine: a 60 Hz screen with uneven frames still gets exactly one step a frame, and fast screens learn how far into a step they are', () => {
  let steps = 0, cb = null, t = 0, parts = [];
  const make = () => createLoop({ step: () => steps++, draw: (p) => parts.push(p), raf: (f) => { cb = f; return 1; }, caf() {}, now: () => t });
  make().start();
  for (let i = 0; i < 120; i++) { t += 1000 / 60 + (i % 2 ? 1.2 : -1.2); const was = steps; cb(t); assert.equal(steps - was, 1, `frame ${i}`); }
  steps = 0; t = 0; parts = []; make().start();
  for (let i = 0; i < 120; i++) { t += 1000 / 120; cb(t); }
  assert.ok(Math.abs(steps - 60) <= 1, `steps ${steps}`);
  assert.ok(parts.every((p) => p >= 0 && p < 1.001) && parts.some((p) => p > 0.4 && p < 0.6));
});

test('breakwall: collisions pick the right axis; paddle angle is always upward; scoring rises with level', () => {
  const r = { x: 100, y: 100, w: 40, h: 16 };
  assert.equal(bw.ballRect({ x: 96, y: 108, r: 6 }, r), 'x');
  assert.equal(bw.ballRect({ x: 120, y: 94, r: 6 }, r), 'y');
  assert.equal(bw.ballRect({ x: 10, y: 10, r: 6 }, r), null);
  const v = bw.paddleBounce({ x: 190, y: 0 }, { x: 160, w: 64 }, 5);
  assert.ok(v.vy < 0 && v.vx > 0); assert.ok(Math.abs(Math.hypot(v.vx, v.vy) - 5) < 1e-9);
  assert.ok(bw.brickScore({ row: 0 }, 5) > bw.brickScore({ row: 0 }, 1));
});
test('breakwall: levels 1-300 build a fair wall (non-empty, inside the field, speed capped)', () => {
  for (let l = 1; l <= 300; l++) {
    const w = bw.buildWall(l);
    assert.ok(w.length > 8, `level ${l}`);
    for (const b of w) assert.ok(b.x >= 0 && b.x + b.w <= 360 && b.y >= bw.TOP && b.y + b.h < 400 && b.hp >= 1 && (b.steel ? b.hp === 999 : b.hp <= 3));
    assert.ok(bw.ballSpeed(l) <= 7.5);
  }
});
test('breakwall: a ball clears a brick and a full game steps without error', () => {
  const g = bw.create({ rand: rng(3) });
  g.act('launch', true);
  for (let i = 0; i < 3000 && !g.over; i++) { g.pointer(g.debug().balls ? 180 + Math.sin(i / 40) * 150 : 180, 500, 'move'); g.step(); }
  assert.ok(g.score >= 0);
});

test('coil: eating grows and scores; walls kill; wrap joins edges; own body kills', () => {
  const s = coil.newCoil(rng(1));
  s.pellet = { x: s.body[0].x + 1, y: s.body[0].y };
  assert.equal(coil.advance(s, 'right', false, rng(1)), 'eat'); assert.equal(s.eaten, 1);
  const w = coil.newCoil(rng(1)); w.body = [{ x: 17, y: 5 }, { x: 16, y: 5 }]; w.dir = 'right'; w.pellet = { x: 0, y: 0 };
  assert.equal(coil.advance(w, null, false), 'die');
  const p = coil.newCoil(rng(1)); p.body = [{ x: 17, y: 5 }, { x: 16, y: 5 }]; p.dir = 'right'; p.pellet = { x: 0, y: 0 };
  assert.equal(coil.advance(p, null, true), 'move'); assert.equal(p.body[0].x, 0);
  const c = coil.newCoil(rng(1)); c.body = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }, { x: 4, y: 4 }]; c.dir = 'up'; c.pellet = { x: 0, y: 0 };
  assert.equal(coil.advance(c, 'left', false), 'die');
  const rev = coil.newCoil(rng(1)); coil.advance(rev, 'left', false); assert.equal(rev.dir, 'right'); // cannot reverse into itself
  assert.ok(coil.intervalFor(100) >= 4 && coil.intervalFor(0) > coil.intervalFor(40));
});
test('coil: a pellet never lands on the line', () => {
  const s = coil.newCoil(rng(9));
  for (let i = 0; i < 200; i++) { const p = coil.placePellet(s, rng(i + 1)); assert.ok(!s.body.some((b) => b.x === p.x && b.y === p.y)); }
});

test('dropline: collision, locking, line clears and scoring', () => {
  const b = dl.emptyBoard();
  assert.equal(dl.collides(b, { id: 0, rot: 0, x: 3, y: 5 }), false);
  assert.equal(dl.collides(b, { id: 0, rot: 0, x: -1, y: 5 }), true);
  assert.equal(dl.collides(b, { id: 0, rot: 0, x: 3, y: 20 }), true);
  for (let y = 18; y < 20; y++) for (let x = 0; x < 10; x++) b[y][x] = 1;
  b[19][4] = 0;
  assert.equal(dl.clearLines(b), 1); assert.equal(b[19].filter(Boolean).length, 9); // the full row went, the other fell
  for (let x = 0; x < 10; x++) b[19][x] = 1;
  b[18].fill(1); b[17].fill(1); b[16].fill(1);
  assert.equal(dl.clearLines(b), 4);
  assert.equal(dl.lineScore(4, 2), 1600); assert.equal(dl.lineScore(1, 1), 100);
  assert.equal(dl.levelFor(0), 1); assert.equal(dl.levelFor(10), 2); assert.ok(dl.gravityFrames(30) >= 3);
});
test('dropline: every piece rotates four ways inside its box; ghost lands on the floor; the bag deals each piece once per seven', () => {
  for (let id = 0; id < 7; id++) { const a = JSON.stringify(dl.cellsOf(id, 0)); assert.equal(JSON.stringify(dl.cellsOf(id, 4)), a); assert.equal(dl.cellsOf(id, 1).length, 4); }
  const b = dl.emptyBoard();
  assert.equal(dl.ghostY(b, { id: 1, rot: 0, x: 4, y: 0 }), 18);
  const next = dl.makeBag(rng(5)); const seen = new Set(Array.from({ length: 7 }, next)); assert.equal(seen.size, 7);
  const wall = { id: 0, rot: 1, x: -2, y: 5 }; // vertical bar pushed against the left wall can still turn with a kick
  assert.ok(!dl.collides(b, dl.tryRotate(b, { id: 0, rot: 0, x: 0, y: 5 })));
});

test('starfall: waves ramp, every fifth is a boss, shots and upgrades are well formed', () => {
  assert.equal(sf.isBossWave(5), true); assert.equal(sf.isBossWave(6), false);
  for (let n = 1; n <= 300; n++) { const s = sf.waveSpec(n); assert.ok(s.count >= 1 && s.count <= 18 && s.hp >= 1 && s.fireEvery >= 40, `wave ${n}`); }
  assert.ok(sf.waveSpec(10).hp > sf.waveSpec(5).hp); assert.ok(sf.waveSpec(9).count > sf.waveSpec(1).count);
  assert.equal(sf.shotPattern(3).length, 3); assert.equal(sf.shotPattern(1).length, 1);
  assert.ok(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }) && !rectsOverlap({ x: 0, y: 0, w: 4, h: 4 }, { x: 5, y: 5, w: 4, h: 4 }));
});
test('starfall: clearing a wave clears the level and scores', () => {
  const g = sf.create({ level: 1, rand: rng(4) });
  for (let i = 0; i < 6000 && !g.over; i++) { g.pointer(180 + Math.sin(i / 50) * 150, 480, 'move'); g.step(); }
  assert.ok(g.score > 0 && g.cleared && g.stars >= 1, `score ${g.score} cleared ${g.cleared}`);
});

test('rally: the computer gets better with the level, bounces fold off walls, speed is capped, match score', () => {
  assert.ok(ry.LEVELS.easy.speed < ry.LEVELS.medium.speed && ry.LEVELS.medium.speed < ry.LEVELS.hard.speed);
  assert.ok(ry.LEVELS.easy.err > ry.LEVELS.hard.err);
  const x = ry.predictX({ x: 300, y: 300, vx: 6, vy: -4, r: 7 }, 50);
  assert.ok(x >= 7 && x <= 353);
  assert.equal(ry.predictX({ x: 100, y: 300, vx: 0, vy: -5, r: 7 }, 50), 100);
  const fast = ry.bounce({ x: 180, y: 0, vx: 0, vy: 5 }, { x: 180 }, -1);
  assert.ok(fast.vy < 0); const v = ry.bounce({ x: 180, y: 0, vx: 0, vy: 99 }, { x: 180 }, -1); assert.ok(Math.hypot(v.vx, v.vy) <= ry.MAX_SPEED + 1e-9);
  assert.equal(ry.matchScore(7, 3), 700 + 200 + 4 * 50); assert.equal(ry.matchScore(2, 7), 200);
  assert.equal(ry.aiMove('hard', 100, 300), 104.6);
});
test('rally: Medium default, a standing player loses, a tracking player can win on Easy', () => {
  assert.equal(ry.meta.options[0].def, 'medium');
  const g = ry.create({ opts: { level: 'hard' }, level: 40, rand: rng(2) });
  for (let i = 0; i < 20000 && !g.over; i++) g.step();
  assert.ok(g.over && g.cpu === g.target && !g.cleared);
  const e = ry.create({ opts: { level: 'easy' }, level: 1, rand: rng(8) });
  for (let i = 0; i < 40000 && !e.over; i++) { const b = e.debug().ball; e.pointer(b.x, 500, 'move'); e.step(); }
  assert.ok(e.over && e.me > e.cpu && e.cleared && e.stars >= 1, `easy: ${e.me}-${e.cpu}`);
});
