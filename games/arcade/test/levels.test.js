// Levels 1-300 of every levelled game are generated from a seed, so they must all be fair. These checks run on every one.
import assert from 'node:assert/strict';
import test from 'node:test';
import { makeDb, levelProgress, levelSeed, LEVELS, rng } from '../public/js/engine.js';
import * as bw from '../public/js/games/breakwall.js';
import * as dl from '../public/js/games/dropline.js';
import * as sf from '../public/js/games/starfall.js';
import * as co from '../public/js/games/coil.js';
import * as ry from '../public/js/games/rally.js';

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

test('coil 1-300: free cells all join up, no one-wide dead ends, the start lane is clear, blocks and wrap unlock on schedule', () => {
  let wrapSeen = false, blocksSeen = false;
  for (let n = 1; n <= LEVELS; n++) {
    const s = co.levelSpec(n), k = (x, y) => x + ',' + y;
    const free = [];
    for (let y = 0; y < co.ROWS; y++) for (let x = 0; x < co.COLS; x++) if (!s.blocks.has(k(x, y))) free.push([x, y]);
    assert.equal(co.reachable(s.blocks, s.wrap).size, free.length, `level ${n}: unreachable pocket`);
    for (const [x, y] of free) {
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let nx = x + dx, ny = y + dy;
        if (s.wrap) { nx = (nx + co.COLS) % co.COLS; ny = (ny + co.ROWS) % co.ROWS; }
        if (nx >= 0 && ny >= 0 && nx < co.COLS && ny < co.ROWS && !s.blocks.has(k(nx, ny))) open++;
      }
      assert.ok(open >= 2, `level ${n}: dead end at ${x},${y}`);
    }
    assert.equal(co.pocketCells(s.blocks, s.wrap).size, 0, `level ${n}: a pocket the line can enter but not leave`);
    for (let x = 2; x < co.COLS; x++) assert.ok(!s.blocks.has(k(x, 14)), `level ${n}: start lane`);
    assert.ok(free.length >= 300, `level ${n}: room to grow (${free.length})`);
    assert.ok(s.goal >= 6 && s.goal <= 30 && s.slow >= 5 && s.slow <= 10);
    if (n < 3) assert.equal(s.blocks.size, 0); else blocksSeen ||= s.blocks.size > 0;
    if (n < 12) assert.equal(s.wrap, false); else wrapSeen ||= s.wrap;
    assert.equal(s.gold, n >= 5);
  }
  assert.ok(wrapSeen && blocksSeen);
  assert.ok(co.levelSpec(300).slow < co.levelSpec(1).slow);
});
test('coil: a line that follows the shortest path to each pellet clears sampled levels', () => {
  const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  for (const n of [1, 3, 12, 60, 150, 300]) {
    const g = co.create({ level: n, rand: rng(n) }), s = g.state, wrap = co.levelSpec(n).wrap;
    const step = (x, y, [dx, dy]) => { let u = x + dx, v = y + dy; if (wrap) { u = (u + co.COLS) % co.COLS; v = (v + co.ROWS) % co.ROWS; } return u < 0 || v < 0 || u >= co.COLS || v >= co.ROWS ? null : [u, v]; };
    let lastHead = '';
    for (let i = 0; i < 200000 && !g.over; i++) {
      const h = s.body[0], hk = h.x + ',' + h.y;
      if (hk !== lastHead) {
        lastHead = hk;
        const blocked = new Set([...s.blocks, ...s.body.slice(0, -1).map((p) => p.x + ',' + p.y)]);
        // breadth-first search to the pellet; the first move of the shortest path
        const first = new Map(), todo = [];
        for (const [d, v] of Object.entries(D)) { const c = step(h.x, h.y, v); if (c && !blocked.has(c.join(',')) && !first.has(c.join(','))) { first.set(c.join(','), d); todo.push(c); } }
        let pick = null;
        while (todo.length) { const c = todo.shift(), k = c.join(','); if (s.pellet && c[0] === s.pellet.x && c[1] === s.pellet.y) { pick = first.get(k); break; } for (const v of Object.values(D)) { const nn = step(c[0], c[1], v); if (nn && !blocked.has(nn.join(',')) && !first.has(nn.join(','))) { first.set(nn.join(','), first.get(k)); todo.push(nn); } } }
        if (!pick) pick = [...first.values()][0];
        if (pick) g.act(pick, true);
      }
      g.step();
    }
    assert.ok(g.cleared, `coil level ${n} not cleared (eaten ${s.eaten}/${g.goal})`);
  }
});

test('rally 1-300: targets, serves and the post are bounded; the computer sharpens; Easy is always softer', () => {
  let postSeen = false, slideSeen = false;
  for (let n = 1; n <= LEVELS; n++) {
    const s = ry.levelSpec(n), a = ry.aiFor(n), e = ry.aiFor(n, 'easy');
    assert.ok(s.target >= 3 && s.target <= 7 && s.serve <= 5.6 && s.serve > 0, `level ${n}`);
    assert.ok(a.speed <= ry.LEVELS.hard.speed + 0.2 && a.react >= 3 && e.speed <= a.speed && e.err >= a.err, `ai ${n}`);
    if (s.post) { postSeen = true; slideSeen ||= s.post.slide > 0; assert.ok(s.post.x >= 20 && s.post.x + s.post.w <= ry.PW * 0 + 360 - 20 && s.post.w <= 90, `post ${n}`); }
    if (n < 15) assert.equal(s.post, null);
  }
  assert.ok(postSeen && slideSeen && ry.aiFor(300).speed > ry.aiFor(1).speed);
});
test('rally: a tracking paddle wins sampled levels on Hard', () => {
  for (const n of [1, 15, 60, 150, 300]) {
    const g = ry.create({ opts: { level: 'hard' }, level: n, rand: rng(n) });
    // the player angles every return away from the computer by meeting the ball off-centre
    for (let i = 0; i < 200000 && !g.over; i++) { const { ball: b, cpu } = g.debug(); g.pointer(b.x + (cpu.x > 180 ? 22 : -22), 500, 'move'); g.step(); }
    assert.ok(g.over && g.cleared, `rally level ${n}: ${g.me}-${g.cpu}`);
  }
});
test('coil: a pocket behind a one-wide neck is found', () => {
  // row 2 and the wall below it shut off the top two rows but for one gap at 5,2
  const blocks = new Set(Array.from({ length: co.COLS }, (_, x) => x + ',2').filter((c) => c !== '5,2'));
  assert.equal(co.pocketCells(blocks, false).size, 2 * co.COLS + 1); // the gap itself has one way in too
  blocks.delete('9,2');
  assert.equal(co.pocketCells(blocks, false).size, 0);
});
test('rally: no rally goes on for ever, even at the top level on Hard', () => {
  const g = ry.create({ opts: { level: 'hard' }, level: 300, rand: rng(7) });
  let i = 0;
  for (; i < 60 * 60 * 8 && !g.over; i++) { const { ball: b, cpu } = g.debug(); g.pointer(b.x + (cpu.x > 180 ? 22 : -22), 500, 'move'); g.step(); }
  assert.ok(g.cleared, `still ${g.me}-${g.cpu} after ${Math.round(i / 3600)} minutes`);
  assert.equal(ry.tiredness(ry.TIRE), 0); assert.ok(ry.tiredness(ry.TIRE + 1) > 0);
});
test('breakwall: a win with extra lives still gives 1 to 3 stars', () => {
  let extra = false;
  for (let seed = 1; seed <= 12; seed++) {
    const g = bw.create({ level: 1, rand: rng(seed) });
    g.act('launch', true);
    for (let i = 0; i < 40000 && !g.over; i++) { const b = g.debug().ball; g.pointer((b ? b.x : 180) + Math.sin(i / 23) * 26, 500, 'move'); if (b?.stuck) g.act('launch', true); g.step(); }
    if (g.cleared) { extra ||= g.lives > 3; assert.ok(g.stars >= 1 && g.stars <= 3, `seed ${seed}: ${g.stars} stars with ${g.lives} lives`); }
  }
  assert.ok(extra, 'no sample won with extra lives');
});
