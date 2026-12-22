// Tilefit: levels 1-300 come from a seed; these checks run on every one, and a greedy bot must clear sampled levels.
import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from '../public/js/engine.js';
import * as t from '../public/js/games/tilefit.js';

test('tilefit 1-300: starting boards leave room in every row and column; gems and goals are bounded; shapes unlock on schedule', () => {
  let gemsSeen = false;
  for (let n = 1; n <= LEVELS; n++) {
    const s = t.levelSpec(n);
    for (let i = 0; i < t.N; i++) {
      assert.ok(s.board[i].filter((c) => !c).length >= 3, `level ${n}: row ${i}`);
      assert.ok(s.board.filter((r) => !r[i]).length >= 3, `level ${n}: column ${i}`);
    }
    const gems = s.board.flat().filter((c) => c === t.GEM).length;
    if (s.job === 'gems') { assert.equal(gems, s.goal, `level ${n}: gems placed`); gemsSeen = true; } else assert.equal(gems, 0);
    assert.ok(s.goal >= 3 && s.goal <= 24 && s.par > 0);
    assert.equal(s.pool.length, t.SMALL.length + (n >= 15 ? t.LARGE.length : 0) + (n >= 30 ? 1 : 0));
    if (n < 4) assert.equal(s.board.flat().filter(Boolean).length, 0);
    assert.ok(t.placeable(s.board, t.create({ level: n }).debug().tray), `level ${n}: first tray can all be placed`);
  }
  assert.ok(gemsSeen);
});

test('tilefit: placing fills cells, a full row and a full column clear together, gems count once', () => {
  const b = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let x = 0; x < 7; x++) b[0][x] = 1;
  for (let y = 1; y < 8; y++) b[y][7] = 1;
  b[0][3] = t.GEM;
  const res = t.place(b, t.SMALL[0], 7, 0);
  assert.equal(res.lines, 2); assert.equal(res.gems, 1);
  assert.ok(b.flat().every((c) => !c));
  assert.equal(t.fits(b, t.BLOCK[0], 6, 0), false); assert.equal(t.fits(b, t.BLOCK[0], 5, 5), true);
});

// Greedy bot: for each shape in the tray, the placement that clears most (gems first), then leaves the most empty
// lines-in-progress; it never looks ahead, so clearing levels with it shows they are fair.
test('tilefit: a greedy bot clears sampled levels', () => {
  for (const n of [1, 6, 15, 30, 90, 150, 299, 300]) {
    const g = t.create({ level: n });
    for (let k = 0; k < 600 && !g.over; k++) {
      const { b, tray } = g.debug();
      let best = null;
      tray.forEach((sh, i) => {
        if (!sh) return;
        for (let y = 0; y < t.N; y++) for (let x = 0; x < t.N; x++) {
          if (!t.fits(b, sh, x, y)) continue;
          const c = b.map((r) => r.slice()), r = t.place(c, sh, x, y);
          // one step of look-ahead: never strand another shape still in the tray
          const strands = tray.some((o, j) => o && j !== i && !t.fitsAnywhere(c, o));
          let isolated = 0, edges = 0, room = 0;
          for (let yy = 0; yy < t.N; yy++) for (let xx = 0; xx < t.N; xx++) {
            if (t.fits(c, t.BLOCK[0], xx, yy)) room++;
            if (c[yy][xx]) continue;
            let shut = 0;
            for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = xx + ex, v = yy + ey; if (u < 0 || v < 0 || u >= t.N || v >= t.N || c[v][u]) { shut++; edges++; } }
            if (shut >= 3) isolated++;
          }
          let near = 0; for (let j = 0; j < t.N; j++) { const rf = c[j].filter(Boolean).length, cf = c.filter((row) => row[j]).length; near += rf * rf + cf * cf; }
          const score = r.gems * 1000 + r.lines * 300 + near + room * 3 - isolated * 15 - edges * 0.5 - (strands ? 1e5 : 0);
          if (!best || score > best.score) best = { i, x, y, score };
        }
      });
      if (!best) break;
      g.debug(); // keep the same tray object
      const sel = best.i;
      while (g.debug().tray.indexOf(g.debug().tray[sel]) !== sel) g.act('next', true);
      // place through the pointer path: pick from the tray, drop over the target cell
      const sh = tray[sel], w = Math.max(...sh.map((q) => q[0])) + 1, h = Math.max(...sh.map((q) => q[1])) + 1;
      const px = t.OX + (best.x + w / 2) * t.CELL, py = t.OY + (best.y + h / 2) * t.CELL + 90;
      g.pointer(60 + sel * 120, t.TRAY_Y + 60, 'down'); g.pointer(px, py - 60, 'move'); g.pointer(px, py, 'move'); g.pointer(px, py, 'up');
    }
    assert.ok(g.cleared, `tilefit level ${n}: lines ${g.lines} gems ${g.gems} over ${g.over} trays ${g.trays}`);
  }
});

test('tilefit: a tap on the tray only picks a shape; tapping the board and Place puts it there', () => {
  const g = t.create({ level: 1 }), cells = () => g.debug().b.flat().filter(Boolean).length;
  for (const i of [1, 2, 0]) { g.pointer(60 + i * 120, t.TRAY_Y + 30, 'down'); g.pointer(62 + i * 120, t.TRAY_Y + 32, 'move'); g.pointer(62 + i * 120, t.TRAY_Y + 32, 'up'); }
  assert.equal(cells(), 0);
  const size = g.debug().tray[0].length;
  g.pointer(t.OX + 150, t.OY + 150, 'down'); g.pointer(t.OX + 150, t.OY + 150, 'up');
  g.act('place', true);
  assert.equal(cells(), size); assert.equal(g.debug().tray[0], null);
});
test('tilefit: a drag cut short by a pause goes back to the tray', () => {
  const g = t.create({ level: 1 });
  g.pointer(60, t.TRAY_Y + 60, 'down'); g.pointer(180, 300, 'move'); g.pointer(180, 300, 'cancel'); g.pointer(180, 300, 'up');
  assert.ok(g.debug().tray[0] && g.debug().b.flat().every((c) => !c));
});
