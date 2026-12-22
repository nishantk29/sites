// Stackfall: dig and rise jobs on Dropline's board. Levels 1-300 are generated from a seed and checked for fairness.
import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from '../public/js/engine.js';
import * as st from '../public/js/games/stackfall.js';
import * as dl from '../public/js/games/dropline.js';
const { COLS, ROWS } = dl;

test('stackfall 1-300: every rock row has exactly one gap, the top 10 rows start empty, jobs cycle, speed and rise are bounded', () => {
  const jobs = new Set();
  for (let n = 1; n <= LEVELS; n++) {
    const s = st.levelSpec(n);
    jobs.add(s.job);
    assert.ok(s.rows.length <= ROWS - 10, `level ${n}: room at the top`);
    for (const row of s.rows) { assert.equal(row.length, COLS); assert.equal(row.filter((c) => c === 0).length, 1, `level ${n}: one gap`); }
    assert.ok(s.gravity >= 4 && s.gravity <= 48 && s.goal >= 1 && s.goal <= 30 && s.par > 0, `level ${n}`);
    if (s.job === 'dig') assert.equal(s.goal, s.rows.length); else assert.ok(s.goal >= 6);
    if (s.job === 'rise') assert.ok(s.every >= 6); else assert.equal(s.every, 0);
    if (n <= 3) assert.equal(s.job, ['rows', 'dig', 'rise'][n - 1]);
  }
  assert.equal(jobs.size, 3);
  assert.ok(st.levelSpec(300).gravity < st.levelSpec(1).gravity);
  assert.equal(st.starsFor(5, 10), 3); assert.equal(st.starsFor(100, 10), 1);
});

// A plain bot: for each piece, try every turn and column, drop, and keep the spot that clears most rows, then leaves the
// lowest stack with the fewest covered holes. It is no expert, so clearing sampled levels shows they are fair.
function play(g, limit = 4000) {
  for (let i = 0; i < limit && !g.over; i++) {
    const { cur, board } = g.debug();
    let bestMove = null;
    for (let rot = 0; rot < 4; rot++) for (let x = -2; x < COLS; x++) {
      const p = { ...cur, rot, x };
      if (st._collides(board, p)) continue;
      const b = board.map((r) => r.slice());
      p.y = st._ghostY(b, p);
      st._lock(b, p);
      const full = b.filter((r) => r.every(Boolean)).length;
      const rockGone = b.filter((r) => r.every(Boolean)).reduce((k, r) => k + r.filter((c) => c === st.ROCK).length, 0);
      const rest = [...Array(full).fill(null).map(() => Array(COLS).fill(0)), ...b.filter((r) => !r.every(Boolean))];
      const hs = [];
      let holes = 0;
      for (let cx = 0; cx < COLS; cx++) { let top = ROWS; for (let y = 0; y < ROWS; y++) if (rest[y][cx]) { top = Math.min(top, y); } else if (top < y) holes++; hs.push(ROWS - top); }
      const agg = hs.reduce((a, v) => a + v, 0), bump = hs.slice(1).reduce((a, v, i) => a + Math.abs(v - hs[i]), 0);
      // weights from a well-known simple line-clearing heuristic (aggregate height, lines, holes, bumpiness)
      const score = -0.51 * agg + 0.76 * full + 0.5 * rockGone - 0.36 * holes - 0.18 * bump;
      if (!bestMove || score > bestMove.score) bestMove = { rot, x, score };
    }
    if (!bestMove) break;
    for (let r = 0; r < bestMove.rot; r++) g.act('rotate', true);
    while (g.debug().cur.x < bestMove.x) { const x0 = g.debug().cur.x; g.act('right', true); g.act('right', false); if (g.debug().cur.x === x0) break; }
    while (g.debug().cur.x > bestMove.x) { const x0 = g.debug().cur.x; g.act('left', true); g.act('left', false); if (g.debug().cur.x === x0) break; }
    g.act('drop', true);
  }
}
test('stackfall: a simple bot clears sampled levels of every job', () => {
  for (const n of [1, 2, 3, 50, 51, 150, 299, 300]) {
    const g = st.create({ level: n });
    play(g);
    assert.ok(g.cleared && g.stars >= 1, `stackfall level ${n} (${g.job}): rows ${g.lines}, rock ${st.rockLeft(g.board)}, over ${g.over}, pieces ${g.pieces}`);
  }
});
// Dropline shares the board and pieces, so the same bot plays it.
test('dropline: a simple bot clears sampled levels', () => {
  for (const n of [1, 8, 43, 75, 150, 300]) {
    const g = dl.create({ level: n });
    play(g);
    assert.ok(g.cleared && g.stars >= 1, `dropline level ${n}: rows ${g.lines}/${g.goal}, over ${g.over}`);
  }
});
