// Stackfall: dig down through rock. Falling blocks on Dropline's rules (its board, pieces and turning are reused from
// dropline.js), but every level is a job: clear a number of rows, dig out every rock row, or hold on while rock rises
// from the floor. Original code and art.
import { W, H, PAL, rng, label, levelSeed } from '../engine.js';
import { COLS, ROWS, cellsOf, collides, lockPiece, clearLines, ghostY, makeBag, tryRotate, emptyBoard } from './dropline.js';

export const meta = {
  id: 'stackfall', name: 'Stackfall', accent: '#C9A27E',
  how: ['Drag sideways to move, tap to turn, flick down to drop. Or use the buttons or arrow keys.', 'Each level is a job: clear rows, dig out every rock row, or keep going while rock rises from the floor.', 'Rock rows have one gap. Fill it to break the row. Hold (C or the Hold button) saves a piece for later.'],
  levels: true,
  keys: { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'], down: ['ArrowDown', 's'], rotate: ['ArrowUp', 'w', 'x'], drop: [' '], hold: ['c', 'Shift'] },
  buttons: [{ act: 'left', label: 'Left', hold: true }, { act: 'right', label: 'Right', hold: true }, { act: 'rotate', label: 'Turn' }, { act: 'hold', label: 'Hold' }, { act: 'drop', label: 'Drop' }],
};

export const ROCK = 9;
const CELL = 24, OX = 16, OY = 30;
const COLORS = [PAL.sky, PAL.barley, PAL.lilac, PAL.pine, PAL.clay, PAL.iron, '#E8B4C4'];
// A rock row: solid except one gap. The gap often lines up with the row below, so digging rewards a straight shaft.
export function rockRow(r, prevGap) {
  const gap = prevGap != null && r() < 0.55 ? prevGap : Math.floor(r() * COLS);
  const row = Array(COLS).fill(ROCK); row[gap] = 0;
  return { row, gap };
}
// Level n. Jobs cycle: rows (n % 3 == 1), dig (n % 3 == 2), rise (n % 3 == 0). Speed climbs every 6 levels; dig depth and
// rise rate grow with n. Every level starts with at least 10 empty rows at the top.
export function levelSpec(n) {
  const r = rng(levelSeed('stackfall', n));
  const job = ['rise', 'rows', 'dig'][n % 3];
  const depth = job === 'dig' ? Math.min(10, 3 + Math.floor(n / 15)) : job === 'rise' ? Math.min(4, Math.floor(n / 40)) : Math.min(5, Math.floor(n / 40));
  const rows = [];
  let gap = null;
  for (let i = 0; i < depth; i++) { const k = rockRow(r, gap); gap = k.gap; rows.push(k.row); }
  return {
    job, rows, seed: levelSeed('stackfall', n),
    goal: job === 'dig' ? depth : job === 'rise' ? Math.min(20, 6 + Math.floor(n / 12)) : Math.min(30, 6 + Math.floor(n / 5)),
    every: job === 'rise' ? Math.max(6, 12 - Math.floor(n / 40)) : 0,
    gravity: Math.max(4, 48 - Math.floor(n / 6) * 3),
    par: job === 'dig' ? depth * 4 + 6 : (job === 'rise' ? Math.min(20, 6 + Math.floor(n / 12)) : Math.min(30, 6 + Math.floor(n / 5))) * 3,
  };
}
export const starsFor = (pieces, par) => (pieces <= par ? 3 : pieces <= par * 1.5 ? 2 : 1);
export const rockLeft = (board) => board.reduce((n, row) => n + row.filter((c) => c === ROCK).length, 0);

export function create({ level = 1, sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const spec = levelSpec(level), rand = rng(spec.seed), next = makeBag(rand);
  const board = emptyBoard();
  spec.rows.forEach((row, i) => { board[ROWS - spec.rows.length + i] = row.slice(); });
  const g = { score: 0, over: false, best, level, cleared: false, stars: 0, lines: 0, pieces: 0, job: spec.job, goal: spec.goal };
  let queue = [next(), next(), next()], cur = null, holdId = -1, canHold = true, grav = 0, lock = 0, flashT = 0, held = {}, das = {}, drag = null, riseGap = null, shake = 0;
  const startRock = rockLeft(board);
  const progress = () => (spec.job === 'dig' ? Math.round(((startRock - rockLeft(board)) / Math.max(1, startRock)) * spec.goal) : g.lines);
  const spawn = (id) => {
    if (id === undefined) id = queue.shift();
    while (queue.length < 3) queue.push(next());
    const n = Math.max(...cellsOf(id, 0).map(([x, y]) => Math.max(x, y))) + 1;
    cur = { id, rot: 0, x: Math.floor((COLS - n) / 2), y: -1 };
    canHold = true; grav = 0; lock = 0;
    if (collides(board, cur)) { cur.y = -2; if (collides(board, cur)) g.over = true; }
  };
  spawn();
  g.info = () => `Level ${level}  ${spec.job === 'dig' ? `Rock ${rockLeft(board)} left` : `Rows ${g.lines}/${spec.goal}`}${spec.every ? '  Rising' : ''}`;
  const win = () => { g.cleared = true; g.over = true; g.stars = starsFor(g.pieces, spec.par); g.score += g.stars * 200; sfx.blip(880, 0.2, 'triangle'); };
  const rise = () => {
    if (board[0].some(Boolean)) { g.over = true; return; }
    const k = rockRow(rand, riseGap); riseGap = k.gap;
    board.shift(); board.push(k.row);
    if (cur && collides(board, cur)) cur.y--;
    shake = calm ? 0 : 6; sfx.blip(110, 0.08, 'sawtooth');
  };
  const move = (dx) => { const q = { ...cur, x: cur.x + dx }; if (!collides(board, q)) { cur = q; lock = 0; sfx.blip(200, 0.02); } };
  const settle = () => {
    // a piece that locks partly above the well ends the run (otherwise its hidden cells would just vanish)
    if (cellsOf(cur.id, cur.rot).some(([, dy]) => cur.y + dy < 0)) { lockPiece(board, cur); g.over = true; sfx.blip(120, 0.3, 'sawtooth'); return; }
    lockPiece(board, cur); g.pieces++;
    const n = clearLines(board);
    if (n) { g.lines += n; g.score += [0, 100, 300, 500, 800][n] * (1 + Math.floor(level / 6)); flashT = calm ? 0 : 5; sfx.blip(500 + n * 120, 0.12, 'triangle'); }
    else sfx.blip(150, 0.04);
    if (spec.job === 'dig' ? rockLeft(board) === 0 : g.lines >= spec.goal) return win();
    if (spec.every && g.pieces % spec.every === 0) rise();
    if (!g.over) spawn();
  };
  g.act = (name, down) => {
    if (name === 'left' || name === 'right' || name === 'down') { held[name] = down; das[name] = 0; if (!down) return; }
    if (!down || g.over) return;
    if (name === 'left') move(-1);
    else if (name === 'right') move(1);
    else if (name === 'down') { if (!collides(board, { ...cur, y: cur.y + 1 })) { cur.y++; g.score += 1; } }
    else if (name === 'rotate') { const q = tryRotate(board, cur); if (q !== cur) { cur = q; lock = 0; sfx.blip(320, 0.03); } }
    else if (name === 'drop') { const y = ghostY(board, cur); g.score += 2 * (y - cur.y); cur.y = y; settle(); }
    else if (name === 'hold' && canHold) { const prev = holdId; holdId = cur.id; spawn(prev >= 0 ? prev : undefined); canHold = false; sfx.blip(400, 0.04); }
  };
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
    if (flashT > 0) flashT--;
    if (shake > 0) shake--;
    if (g.over) return;
    for (const k of ['left', 'right']) if (held[k]) { das[k]++; if (das[k] > 10 && das[k] % 3 === 0) move(k === 'left' ? -1 : 1); }
    if (held.down && ++das.down % 2 === 0 && !collides(board, { ...cur, y: cur.y + 1 })) cur.y++;
    if (collides(board, { ...cur, y: cur.y + 1 })) { if (++lock >= 30) settle(); }
    else { lock = 0; if (++grav >= spec.gravity) { grav = 0; cur.y++; } }
  };
  const box = (c, x, y, v) => {
    if (v === ROCK) { c.fillStyle = '#5b5349'; c.fillRect(x + 1, y + 1, CELL - 2, CELL - 2); c.fillStyle = '#6e655a'; c.fillRect(x + 4, y + 5, 7, 3); c.fillRect(x + 12, y + 14, 8, 3); return; }
    c.fillStyle = COLORS[v - 1]; c.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
  };
  const mini = (c, id, cx, cy) => { const cells = cellsOf(id, 0), n = Math.max(...cells.flat()) + 1; c.fillStyle = COLORS[id]; for (const [dx, dy] of cells) c.fillRect(cx + (dx - n / 2) * 14, cy + (dy - n / 2) * 14, 12, 12); };
  g.draw = (c) => {
    c.fillStyle = PAL.ink; c.fillRect(0, 0, W, H);
    c.save(); if (shake) c.translate(0, (shake % 2 ? -1 : 1) * 2);
    c.strokeStyle = 'rgba(244,239,230,.07)'; c.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) { c.beginPath(); c.moveTo(OX + x * CELL + 0.5, OY); c.lineTo(OX + x * CELL + 0.5, OY + ROWS * CELL); c.stroke(); }
    c.strokeStyle = '#C9A27E'; c.lineWidth = 2; c.strokeRect(OX - 1, OY - 1, COLS * CELL + 2, ROWS * CELL + 2);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (board[y][x]) box(c, OX + x * CELL, OY + y * CELL, board[y][x]);
    if (!g.over && cur) {
      const gy = ghostY(board, cur);
      c.strokeStyle = COLORS[cur.id]; c.lineWidth = 2; c.globalAlpha = 0.55;
      for (const [dx, dy] of cellsOf(cur.id, cur.rot)) c.strokeRect(OX + (cur.x + dx) * CELL + 2, OY + (gy + dy) * CELL + 2, CELL - 4, CELL - 4);
      c.globalAlpha = 1;
      for (const [dx, dy] of cellsOf(cur.id, cur.rot)) if (cur.y + dy >= 0) box(c, OX + (cur.x + dx) * CELL, OY + (cur.y + dy) * CELL, cur.id + 1);
    }
    if (flashT > 0) { c.fillStyle = 'rgba(244,239,230,.25)'; c.fillRect(OX, OY, COLS * CELL, ROWS * CELL); }
    c.restore();
    const px = 272;
    label(c, 'Next', px, 40, { size: 15, color: PAL.iron });
    queue.slice(0, 3).forEach((id, i) => mini(c, id, px + 36, 80 + i * 52));
    label(c, 'Hold', px, 250, { size: 15, color: canHold ? PAL.iron : '#6b675e' });
    if (holdId >= 0) mini(c, holdId, px + 36, 292);
    label(c, spec.job === 'dig' ? 'Dig' : spec.job === 'rise' ? 'Rising' : 'Rows', px, 360, { size: 15, color: PAL.iron });
    label(c, spec.job === 'dig' ? `${progress()}/${spec.goal}` : `${g.lines}/${spec.goal}`, px, 386, { size: 24 });
    if (spec.every) { label(c, 'Rock in', px, 430, { size: 15, color: PAL.iron }); label(c, String(spec.every - (g.pieces % spec.every)), px, 454, { size: 22 }); }
  };
  g.board = board;
  g.debug = () => ({ cur, board, queue });
  return g;
}
// for tests
export { collides as _collides, ghostY as _ghostY, lockPiece as _lock };
