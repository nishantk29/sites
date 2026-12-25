// How the two falling-block games draw their well: the piece glides between cells, cleared rows break up and the rows
// above them fall into place. The rules stay in the games; this only looks at the board.
import { PAL, label } from './engine.js';
import { block, scene, shade, rr, ease, clock } from './look.js';

export function makeWell({ name, field, line, cols, rows, cell, ox, oy, colorOf, cellsOf, fx, calm }) {
  const tick = clock();
  let seen = -1, at = { x: 0, y: 0 }, fall = null, streak = null;
  const X = (x) => ox + x * cell, Y = (y) => oy + y * cell;
  const mini = (c, id, cx, cy, a) => {
    const cells = cellsOf(id, 0), s = 15, xs = cells.map((p) => p[0]), ys = cells.map((p) => p[1]);
    const mx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, my = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
    c.globalAlpha = a;
    for (const [x, y] of cells) block(c, cx + (x - mx) * s, cy + (y - my) * s, s - 1, s - 1, colorOf(id + 1));
    c.globalAlpha = 1;
  };
  return {
    // `full` are the row numbers just cleared; `before` is the board with those rows still in it.
    cleared(full, before) {
      for (const y of full) before[y].forEach((v, x) => { if (v) fx.burst(X(x) + cell / 2, Y(y) + cell / 2, colorOf(v), full.length > 2 ? 3 : 4, 3.4); });
      if (calm) return;
      const down = Array(rows).fill(0);
      let to = rows - 1;
      for (let y = rows - 1; y >= 0; y--) if (!full.includes(y)) { down[to] = to - y; to--; }
      fall = { down, t: 0 };
      if (full.length > 3) fx.jolt(8);
    },
    dropped(p, from) { if (!calm && p.y - from > 1) streak = { cells: cellsOf(p.id, p.rot), x: p.x, from, to: p.y, color: colorOf(p.id + 1), t: 0 }; fx.jolt(2.5); },
    draw(c, { board, cur, serial, ghost, over, queue, holdId, canHold, extra }) {
      const n = tick();
      scene(c, name, (k) => {
        k.fillStyle = field; k.fillRect(0, 0, 360, 540);
        k.fillStyle = shade(field, -0.38); rr(k, ox - 6, oy - 6, cols * cell + 12, rows * cell + 12, 10);
        k.fillStyle = shade(field, -0.27);
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if ((x + y) % 2) k.fillRect(X(x), Y(y), cell, cell);
        k.fillStyle = shade(field, -0.24); rr(k, 268, oy - 6, 80, 190, 10); rr(k, 268, 224, 80, 92, 10);
        if (extra) rr(k, 268, 400, 80, 76, 10);
      });
      if (fall) { fall.t += n / 13; if (fall.t >= 1) fall = null; }
      for (let y = 0; y < rows; y++) {
        const lift = fall ? fall.down[y] * (1 - ease(fall.t)) * cell : 0;
        for (let x = 0; x < cols; x++) if (board[y][x]) block(c, X(x) + 0.5, Y(y) + 0.5 - lift, cell - 1, cell - 1, colorOf(board[y][x]));
      }
      if (streak) {
        streak.t += n / 9;
        if (streak.t >= 1) streak = null;
        else {
          c.globalAlpha = 0.22 * (1 - streak.t); c.fillStyle = streak.color;
          for (const x of new Set(streak.cells.map((p) => p[0]))) c.fillRect(X(streak.x + x) + 2, Math.max(oy, Y(streak.from)), cell - 4, Math.max(0, Y(streak.to) - Math.max(oy, Y(streak.from))));
          c.globalAlpha = 1;
        }
      }
      if (!over && cur) {
        const cells = cellsOf(cur.id, cur.rot), color = colorOf(cur.id + 1);
        if (serial !== seen || calm) { seen = serial; at = { x: cur.x, y: cur.y }; }
        at.x += (cur.x - at.x) * (1 - 0.42 ** n); at.y += (cur.y - at.y) * (1 - 0.6 ** n);
        c.fillStyle = color; c.globalAlpha = 0.2;
        for (const [x, y] of cells) if (ghost + y >= 0) rr(c, X(cur.x + x) + 1, Y(ghost + y) + 1, cell - 2, cell - 2, 5);
        c.globalAlpha = 0.75; c.strokeStyle = color; c.lineWidth = 1.5;
        for (const [x, y] of cells) if (ghost + y >= 0) { c.beginPath(); c.roundRect(X(cur.x + x) + 2, Y(ghost + y) + 2, cell - 4, cell - 4, 4); c.stroke(); }
        c.globalAlpha = 1;
        c.save(); c.beginPath(); c.rect(ox, oy, cols * cell, rows * cell); c.clip();
        for (const [x, y] of cells) block(c, X(at.x + x) + 0.5, Y(at.y + y) + 0.5, cell - 1, cell - 1, color);
        c.restore();
      }
      label(c, 'Next', 308, oy + 12, { size: 15, color: line, align: 'center' });
      queue.slice(0, 3).forEach((id, i) => mini(c, id, 308, oy + 52 + i * 50, i ? 0.8 : 1));
      label(c, 'Hold', 308, 242, { size: 15, color: line, align: 'center' });
      if (holdId >= 0) mini(c, holdId, 308, 282, canHold ? 1 : 0.4);
      if (extra) { label(c, extra[0], 308, 420, { size: 15, color: line, align: 'center' }); label(c, extra[1], 308, 450, { size: 28, color: PAL.paper, align: 'center' }); }
    },
  };
}
