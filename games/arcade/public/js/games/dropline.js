// Dropline: falling blocks, a ghost piece, hold and levels. Original code and art.
import { PAL, rng, levelSeed } from '../engine.js';
import { effects } from '../look.js';
import { makeWell } from '../well.js';

export const meta = {
  id: 'dropline', name: 'Dropline', accent: PAL.sky, field: '#1B3A78',
  peek: { at: 1, play: (g) => { [-4, 3, 0, -2, 4, -4, 2, 1, 4].forEach((n, i) => { if (i % 3 === 1) g.act('rotate', true); for (let k = 0; k < Math.abs(n); k++) { g.act(n < 0 ? 'left' : 'right', true); g.act(n < 0 ? 'left' : 'right', false); } if (i < 8) g.act('drop', true); }); for (let k = 0; k < 9; k++) { g.act('down', true); g.act('down', false); } } },
  how: ['Drag sideways to move, tap to turn, flick down to drop. The buttons do the same.', 'Fill a row with no gaps to clear it. Clear more rows at once for more points.', 'Hold saves a piece for later. The faint outline shows where it will land.'],
  keyHelp: 'Keys: arrows move and turn, Space drops, C holds.',
  levels: true,
  keys: { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'], down: ['ArrowDown', 's'], rotate: ['ArrowUp', 'w', 'x'], drop: [' '], hold: ['c', 'Shift'] },
  buttons: [{ act: 'left', label: 'Left', hold: true }, { act: 'right', label: 'Right', hold: true }, { act: 'rotate', label: 'Turn' }, { act: 'down', label: 'Down', hold: true }, { act: 'drop', label: 'Drop' }, { act: 'hold', label: 'Hold' }],
};

export const COLS = 10, ROWS = 20, CELL = 24, OX = 16, OY = 30;
const COLORS = [PAL.sky, PAL.barley, PAL.lilac, PAL.pine, PAL.clay, PAL.iron, '#E8B4C4'];
// Each piece as cells in a size x size box (rotation turns the box).
const SHAPES = [
  { n: 4, c: [[0, 1], [1, 1], [2, 1], [3, 1]] }, { n: 2, c: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { n: 3, c: [[1, 0], [0, 1], [1, 1], [2, 1]] }, { n: 3, c: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  { n: 3, c: [[0, 0], [1, 0], [1, 1], [2, 1]] }, { n: 3, c: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  { n: 3, c: [[2, 0], [0, 1], [1, 1], [2, 1]] },
];
export const cellsOf = (id, rot) => {
  const { n, c } = SHAPES[id];
  let cells = c;
  for (let i = 0; i < (rot & 3); i++) cells = cells.map(([x, y]) => [n - 1 - y, x]);
  return cells;
};
export const emptyBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));
export function collides(board, p) {
  return cellsOf(p.id, p.rot).some(([dx, dy]) => {
    const x = p.x + dx, y = p.y + dy;
    return x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x]);
  });
}
export function lockPiece(board, p) {
  for (const [dx, dy] of cellsOf(p.id, p.rot)) if (p.y + dy >= 0) board[p.y + dy][p.x + dx] = p.id + 1;
}
// Removes full rows (in place) and returns how many.
export function clearLines(board) {
  let n = 0;
  for (let y = ROWS - 1; y >= 0; y--) if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(COLS).fill(0)); n++; y++; }
  return n;
}
export const lineScore = (n, level) => [0, 100, 300, 500, 800][n] * level;
export const levelFor = (lines) => Math.floor(lines / 10) + 1;
export const gravityFrames = (level) => Math.max(3, 50 - (level - 1) * 5);
export function ghostY(board, p) { let q = { ...p }; while (!collides(board, { ...q, y: q.y + 1 })) q.y++; return q.y; }
// Seven-piece bag: every piece once before any repeats.
export function makeBag(rand) {
  let bag = [];
  return () => {
    if (!bag.length) { bag = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
    return bag.pop();
  };
}
// Turning with small kicks sideways so a piece beside a wall can still turn.
export function tryRotate(board, p) {
  const r = { ...p, rot: (p.rot + 1) & 3 };
  for (const k of [0, -1, 1, -2, 2]) { if (!collides(board, { ...r, x: r.x + k })) return { ...r, x: r.x + k }; }
  return p;
}

// Level n: clear `goal` rows. Speed rises every 4 levels (capped), and from level 7 the board starts with garbage rows
// (seeded, each with 1 to 3 holes, never full), up to 8 rows by level 43.
export function levelSpec(n) {
  const r = rng(levelSeed('dropline', n));
  const garbage = n < 7 ? 0 : Math.min(8, 1 + Math.floor((n - 7) / 6));
  const rows = [];
  for (let i = 0; i < garbage; i++) {
    const row = Array(COLS).fill(0).map(() => 1 + Math.floor(r() * 7));
    const holes = 1 + Math.floor(r() * 3);
    for (let h = 0; h < holes; h++) row[Math.floor(r() * COLS)] = 0;
    if (row.every(Boolean)) row[Math.floor(r() * COLS)] = 0;
    rows.push(row);
  }
  return { goal: Math.min(8 + Math.floor(n / 4), 30), gravity: gravityFrames(1 + Math.floor(n / 4)), garbage: rows, seed: levelSeed('dropline', n) };
}
export const starsFor = (score, goal) => (score >= goal * 140 ? 3 : score >= goal * 90 ? 2 : 1);

export function create({ level = 1, rand = rng(Date.now()), sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const spec = levelSpec(level);
  const g = { score: 0, over: false, best, lines: 0, level, cleared: false, stars: 0, goal: spec.goal };
  rand = rng(spec.seed);
  const board = emptyBoard(), next = makeBag(rand);
  spec.garbage.forEach((row, i) => { board[ROWS - 1 - i] = row.slice(); });
  let queue = [next(), next(), next()], cur = null, holdId = -1, canHold = true, grav = 0, lock = 0, serial = 0, held = {}, das = {}, drag = null;
  const fx = g.fx = effects(calm);
  const well = makeWell({ name: 'dropline', field: meta.field, line: '#C9D8F2', cols: COLS, rows: ROWS, cell: CELL, ox: OX, oy: OY, colorOf: (v) => COLORS[v - 1], cellsOf, fx, calm });
  const spawn = (id = queue.shift()) => {
    serial++;
    if (id === undefined) id = next();
    while (queue.length < 3) queue.push(next());
    cur = { id, rot: 0, x: Math.floor((COLS - SHAPES[id].n) / 2), y: -1 };
    canHold = true; grav = 0; lock = 0;
    if (collides(board, cur)) { cur.y = -2; if (collides(board, cur)) g.over = true; }
  };
  spawn();
  g.info = () => `Level ${level}  Lines ${g.lines}/${g.goal}`;
  const move = (dx) => { const q = { ...cur, x: cur.x + dx }; if (!collides(board, q)) { cur = q; lock = 0; sfx.blip(200, 0.02); return true; } return false; };
  const settle = () => {
    // a piece that locks partly above the well ends the run (its hidden cells would otherwise just vanish)
    if (cellsOf(cur.id, cur.rot).some(([, dy]) => cur.y + dy < 0)) { lockPiece(board, cur); g.over = true; sfx.blip(120, 0.3, 'sawtooth'); return; }
    lockPiece(board, cur);
    const full = board.map((r, i) => (r.every(Boolean) ? i : -1)).filter((i) => i >= 0);
    const before = full.length ? board.map((r) => r.slice()) : null, n = clearLines(board);
    if (n) { well.cleared(full, before); g.lines += n; g.score += lineScore(n, 1 + Math.floor(level / 4)); if (g.lines >= g.goal) { g.cleared = true; g.over = true; g.stars = starsFor(g.score, g.goal); }
    sfx.blip(500 + n * 120, 0.12, 'triangle'); }
    else sfx.blip(150, 0.04);
    spawn();
  };
  const hardDrop = () => { const y = ghostY(board, cur); well.dropped({ ...cur, y }, cur.y); g.score += 2 * (y - cur.y); cur.y = y; settle(); };
  g.act = (name, down) => {
    if (name === 'left' || name === 'right' || name === 'down') { held[name] = down; das[name] = 0; if (!down) return; }
    if (!down || g.over) return;
    if (name === 'left') move(-1);
    else if (name === 'right') move(1);
    else if (name === 'down') { if (!collides(board, { ...cur, y: cur.y + 1 })) { cur.y++; g.score += 1; } }
    else if (name === 'rotate') { const q = tryRotate(board, cur); if (q !== cur) { cur = q; lock = 0; sfx.blip(320, 0.03); } }
    else if (name === 'drop') hardDrop();
    else if (name === 'hold' && canHold) { const prev = holdId; holdId = cur.id; spawn(prev >= 0 ? prev : undefined); canHold = false; sfx.blip(400, 0.04); }
  };
  // Touch: drag sideways to slide, a quick tap turns, a downward flick drops.
  g.pointer = (x, y, phase) => {
    if (phase === 'down') drag = { x, y, t: performance.now(), moved: false, ax: x };
    else if (phase === 'move' && drag) {
      const dx = x - drag.ax;
      if (Math.abs(dx) >= CELL) { for (let i = 0; i < Math.floor(Math.abs(dx) / CELL); i++) move(dx > 0 ? 1 : -1); drag.ax = x; drag.moved = true; }
    } else if (phase === 'up' && drag) {
      const dy = y - drag.y, dt = performance.now() - drag.t;
      if (dy > 70 && dt < 350 && Math.abs(x - drag.x) < 40) g.act('drop', true);
      else if (!drag.moved && Math.hypot(x - drag.x, dy) < 12) g.act('rotate', true);
      drag = null;
    }
  };
  g.step = () => {
    if (g.over) return;
    for (const k of ['left', 'right']) if (held[k]) { das[k]++; if (das[k] > 10 && das[k] % 3 === 0) move(k === 'left' ? -1 : 1); }
    if (held.down && ++das.down % 2 === 0 && !collides(board, { ...cur, y: cur.y + 1 })) { cur.y++; g.score += 1; }
    const onFloor = collides(board, { ...cur, y: cur.y + 1 });
    if (onFloor) { if (++lock >= 30) settle(); }
    else { lock = 0; if (++grav >= spec.gravity) { grav = 0; cur.y++; } }
  };
  g.draw = (c) => {
    c.save(); fx.shift(c);
    well.draw(c, { board, cur, serial, ghost: g.over ? 0 : ghostY(board, cur), over: g.over, queue, holdId, canHold });
    fx.draw(c);
    c.restore();
  };
  g.board = board;
  g.debug = () => ({ cur, board, queue });
  return g;
}
