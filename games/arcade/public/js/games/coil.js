// Coil: a growing line eats pellets. 300 seeded levels: a pellet goal, rising speed, walls of blocks from level 3,
// gold pellets from level 5 and wrapped edges on every third level from 12. Original code and art.
import { W, H, PAL, rng, label, levelSeed } from '../engine.js';
import { scene, shade, dot, block, ball as drawBall, effects } from '../look.js';

export const meta = {
  id: 'coil', name: 'Coil', accent: PAL.pine, field: '#143A30',
  peek: { focus: (g) => g.state.body[1].y * CELL, play: (g) => {
    const s = g.state;
    for (let i = 0; i < 1400 && !g.over && s.eaten < 5; i++) {
      const h = s.body[0], p = s.pellet, dx = p.x - h.x, dy = p.y - h.y;
      if (dx && (s.dir === 'up' || s.dir === 'down')) { if (!dy || (dy > 0) !== (s.dir === 'down')) g.act(dx > 0 ? 'right' : 'left', true); } else if (dy && (!dx || (dx > 0) !== (s.dir === 'right'))) g.act(dy > 0 ? 'down' : 'up', true);
      g.step();
    }
  } },
  how: ['Swipe, or use the buttons, to turn.', 'Eat the number of pellets the level asks for. Gold pellets are worth more and fade fast.', 'Do not touch your own line or a block. A solid border ends the run at the edge; on wrap levels (no border) the edge joins the far side.'],
  keyHelp: 'Keys: the arrow keys turn.',
  levels: true,
  keys: { up: ['ArrowUp', 'w'], down: ['ArrowDown', 's'], left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'] },
  buttons: [{ act: 'left', label: 'Left' }, { act: 'up', label: 'Up' }, { act: 'down', label: 'Down' }, { act: 'right', label: 'Right' }],
};

export const COLS = 18, ROWS = 27, CELL = 20;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const opposite = (a, b) => DIRS[a][0] + DIRS[b][0] === 0 && DIRS[a][1] + DIRS[b][1] === 0;
export const intervalFor = (eaten) => Math.max(4, 9 - Math.floor(eaten / 4));

// The start lane: the line spawns at (6-8, 14) heading right; these cells never hold a block.
export const SPAWN_SAFE = (x, y) => (Math.abs(y - 14) <= 1 && x >= 2) || (Math.abs(y - 14) <= 2 && x >= 2 && x <= 12);
const key = (x, y) => x + ',' + y;
// Neighbours of a cell; off-board counts as blocked unless the edges wrap.
function around(x, y, wrap) {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => {
    let nx = x + dx, ny = y + dy;
    if (wrap) { nx = (nx + COLS) % COLS; ny = (ny + ROWS) % ROWS; }
    return nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS ? null : [nx, ny];
  });
}
// Free cells reachable from the spawn head.
export function reachable(blocks, wrap) {
  const seen = new Set([key(8, 14)]), todo = [[8, 14]];
  while (todo.length) {
    const [x, y] = todo.pop();
    for (const n of around(x, y, wrap)) if (n && !blocks.has(key(n[0], n[1])) && !seen.has(key(n[0], n[1]))) { seen.add(key(n[0], n[1])); todo.push(n); }
  }
  return seen;
}
// Free cells the line could enter but not leave: every way back to the spawn head passes one same cell.
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
export function pocketCells(blocks, wrap) {
  const all = reachable(blocks, wrap), shut = new Set();
  // a cell can only be a neck if the free cells around it fall into two or more separate runs
  const neckLike = (at) => {
    const [x, y] = at.split(',').map(Number);
    const free = RING.map(([dx, dy]) => all.has(wrap ? key((x + dx + COLS) % COLS, (y + dy + ROWS) % ROWS) : key(x + dx, y + dy)));
    return free.filter((f, i) => f && !free[(i + 7) % 8]).length > 1;
  };
  for (const neck of all) {
    if (neck === key(8, 14) || shut.has(neck) || !neckLike(neck)) continue;
    const live = reachable(new Set([...blocks, neck]), wrap);
    if (live.size < all.size - 1) for (const c of all) if (c !== neck && !live.has(c)) shut.add(c);
  }
  return shut;
}
// Level n. Blocks come as short seeded bars; then every dead end (a free cell with one way out) and every pocket the
// line cannot reach is filled in, so all free cells join up and no pellet can sit at the end of a one-wide corridor. So is
// every pocket behind a one-wide neck: a long line that goes in fills the neck behind it and cannot get out.
export function levelSpec(n) {
  const r = rng(levelSeed('coil', n));
  const wrap = n >= 12 && n % 3 === 0;
  const blocks = new Set();
  const bars = n < 3 ? 0 : Math.min(26, 2 + Math.floor((n - 3) / 5));
  for (let i = 0; i < bars; i++) {
    const len = 2 + Math.floor(r() * 4), across = r() < 0.5;
    const x0 = Math.floor(r() * COLS), y0 = Math.floor(r() * ROWS);
    for (let k = 0; k < len; k++) { const x = across ? x0 + k : x0, y = across ? y0 : y0 + k; if (x < COLS && y < ROWS && !SPAWN_SAFE(x, y)) blocks.add(key(x, y)); }
  }
  for (let changed = true; changed;) {
    changed = false;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (blocks.has(key(x, y)) || SPAWN_SAFE(x, y)) continue;
      const open = around(x, y, wrap).filter((c) => c && !blocks.has(key(c[0], c[1]))).length;
      if (open <= 1) { blocks.add(key(x, y)); changed = true; }
    }
    if (changed) continue;
    const live = reachable(blocks, wrap);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!live.has(key(x, y))) blocks.add(key(x, y));
    // filling a pocket can leave its neck a dead end, so go round again
    for (const c of pocketCells(blocks, wrap)) { blocks.add(c); changed = true; }
  }
  return { wrap, blocks, goal: Math.min(30, 6 + Math.floor(n / 6)), slow: Math.max(5, 10 - Math.floor(n / 30)), gold: n >= 5, seed: levelSeed('coil', n) };
}
// Moves per pellet for three stars; slower is two, any clear is one.
export const starsFor = (moves, goal) => (moves <= goal * 16 ? 3 : moves <= goal * 26 ? 2 : 1);

export function newCoil(rand = rng(1), blocks = new Set()) {
  const body = [{ x: 8, y: 14 }, { x: 7, y: 14 }, { x: 6, y: 14 }];
  const s = { body, dir: 'right', grow: 0, pellet: null, bonus: null, eaten: 0, dead: false, blocks };
  s.pellet = placePellet(s, rand);
  return s;
}
export function placePellet(s, rand) {
  const taken = new Set([...s.body.map((p) => p.x + ',' + p.y), ...(s.blocks || [])]);
  if (s.bonus) taken.add(s.bonus.x + ',' + s.bonus.y);
  const free = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!taken.has(x + ',' + y)) free.push({ x, y });
  return free.length ? free[Math.floor(rand() * free.length)] : null;
}
// One move. Returns the event: 'move', 'eat', 'bonus' or 'die'. Mutates s.
export function advance(s, dir, wrap, rand = rng(2)) {
  if (dir && !opposite(dir, s.dir)) s.dir = dir;
  const [dx, dy] = DIRS[s.dir];
  let nx = s.body[0].x + dx, ny = s.body[0].y + dy;
  if (wrap) { nx = (nx + COLS) % COLS; ny = (ny + ROWS) % ROWS; }
  else if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) { s.dead = true; return 'die'; }
  const tailLeaves = s.grow === 0 ? 1 : 0; // the tail cell is free if it moves away this tick
  if (s.blocks?.has(key(nx, ny)) || s.body.slice(0, s.body.length - tailLeaves).some((p) => p.x === nx && p.y === ny)) { s.dead = true; return 'die'; }
  s.body.unshift({ x: nx, y: ny });
  let ev = 'move';
  if (s.grow > 0) s.grow--; else s.body.pop();
  if (s.pellet && s.pellet.x === nx && s.pellet.y === ny) {
    s.grow += 1; s.eaten++; ev = 'eat';
    s.pellet = placePellet(s, rand);
    if (s.eaten % 5 === 0 && s.gold !== false) { const b = placePellet(s, rand); if (b) s.bonus = { ...b, t: 80 }; }
  } else if (s.bonus && s.bonus.x === nx && s.bonus.y === ny) { s.grow += 2; s.bonus = null; ev = 'bonus'; }
  if (s.bonus && --s.bonus.t <= 0) s.bonus = null;
  return ev;
}

export function create({ level = 1, rand = rng(Date.now()), sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const spec = levelSpec(level), wrap = spec.wrap;
  rand = rng(spec.seed);
  const g = { score: 0, over: false, best, level, cleared: false, stars: 0, goal: spec.goal };
  const s = newCoil(rand, spec.blocks);
  s.gold = spec.gold;
  let queue = [], tick = 0, gone = null, swipe = null, moves = 0;
  const fx = g.fx = effects(calm);
  const period = () => Math.max(4, spec.slow - Math.floor(s.eaten / 5));
  g.info = () => `Level ${level}  Pellets ${s.eaten}/${spec.goal}${wrap ? '  Wrap' : ''}`;
  const turn = (d) => { const last = queue.length ? queue[queue.length - 1] : s.dir; if (d !== last && !opposite(d, last) && queue.length < 2) queue.push(d); };
  g.act = (name, down) => { if (down && DIRS[name]) turn(name); };
  g.pointer = (x, y, phase) => {
    if (phase === 'down') swipe = { x, y };
    else if (phase === 'move' && swipe) {
      const dx = x - swipe.x, dy = y - swipe.y;
      if (Math.hypot(dx, dy) > 22) { turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); swipe = { x, y }; }
    } else if (phase === 'up') swipe = null;
  };
  g.step = () => {
    if (g.over) return;
    if (++tick < period()) return;
    tick = 0; moves++;
    const end = s.body[s.body.length - 1], long = s.body.length;
    const ev = advance(s, queue.shift(), wrap, rand);
    gone = s.body.length > long || ev === 'die' ? null : end; // the cell the tail is leaving
    const mx = s.body[0].x * CELL + 10, my = s.body[0].y * CELL + 10;
    if (ev === 'eat') { g.score += 10; fx.burst(mx, my, PAL.clay, 8, 2.6); fx.ring(mx, my, PAL.clay, 24); sfx.blip(660, 0.05); if (s.eaten >= spec.goal) { g.cleared = true; g.over = true; g.stars = starsFor(moves, spec.goal); g.score += g.stars * 50; } }
    else if (ev === 'bonus') { g.score += 50; fx.burst(mx, my, PAL.barley, 14, 3.4); fx.ring(mx, my, PAL.barley, 34); sfx.blip(990, 0.1, 'triangle'); }
    else if (ev === 'die') { g.over = true; fx.burst(mx, my, PAL.paper, 16, 4); fx.jolt(10); sfx.blip(120, 0.3, 'sawtooth'); }
  };
  // The line is one smooth ribbon: its head slides into the newest cell while its tail leaves the last one.
  const LOOK = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 };
  const ribbon = (c, t) => {
    const skin = s.dead ? PAL.iron : PAL.pine; // a line that hit something goes grey
    const at = (p) => [p.x * CELL + 10, p.y * CELL + 10], near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) <= CELL + 1;
    const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const p = s.body.map(at), runs = [];
    const head = near(p[1], p[0]) ? mid(p[1], p[0], t) : p[0];
    const all = [head, ...p.slice(1)];
    if (gone && near(at(gone), p[p.length - 1])) all.push(mid(at(gone), p[p.length - 1], t));
    // the line breaks where it wraps round an edge
    all.forEach((q, i) => { if (i === 0 || !near(all[i - 1], q)) runs.push([]); runs[runs.length - 1].push(q); });
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [dy, width, color] of [[2.5, 16, shade(skin, -0.45)], [0, 15, skin], [-3.5, 3, shade(skin, 0.4)]]) {
      c.strokeStyle = color; c.lineWidth = width; c.beginPath();
      for (const r of runs) { c.moveTo(r[0][0], r[0][1] + dy); if (r.length === 1) c.lineTo(r[0][0] + 0.1, r[0][1] + dy); for (const q of r.slice(1)) c.lineTo(q[0], q[1] + dy); }
      c.stroke();
    }
    c.save(); c.translate(head[0], head[1]); c.rotate(LOOK[s.dir]);
    c.fillStyle = shade(skin, 0.18); dot(c, 1, 0, 9);
    c.fillStyle = '#FFFFFF'; dot(c, 4, -4, 3.2); dot(c, 4, 4, 3.2);
    c.fillStyle = PAL.ink; dot(c, 5.2, -4, 1.7); dot(c, 5.2, 4, 1.7);
    c.restore();
  };
  let beat = 0;
  g.draw = (c, part = 1) => {
    scene(c, wrap ? 'coil-wrap' : 'coil', (k) => {
      k.fillStyle = meta.field; k.fillRect(0, 0, W, H);
      k.fillStyle = shade(meta.field, 0.055);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2) k.fillRect(x * CELL, y * CELL, CELL, CELL);
      if (!wrap) { k.strokeStyle = shade(PAL.pine, -0.25); k.lineWidth = 6; k.strokeRect(0, 0, W, H); }
    });
    c.save(); fx.shift(c);
    for (const b of s.blocks) { const [x, y] = b.split(',').map(Number); block(c, x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1, '#7E8C86'); }
    const swell = calm ? 0 : Math.sin(++beat / 14) * 0.7;
    if (s.pellet) { c.save(); c.translate(s.pellet.x * CELL + 10, s.pellet.y * CELL + 10); c.scale(1 + swell * 0.08, 1 + swell * 0.08); drawBall(c, 0, 0, 7.5, PAL.clay); c.fillStyle = PAL.pine; c.beginPath(); c.ellipse(3, -8, 4, 2, -0.6, 0, 7); c.fill(); c.restore(); }
    if (s.bonus) { c.globalAlpha = s.bonus.t < 25 && s.bonus.t % 6 < 3 ? 0.4 : 1; drawBall(c, s.bonus.x * CELL + 10, s.bonus.y * CELL + 10, 9 + swell * 0.6, PAL.barley); c.globalAlpha = 1; }
    ribbon(c, calm || s.dead ? 1 : Math.min(1, (tick + part) / period()));
    fx.draw(c);
    c.restore();
  };
  g.state = s;
  return g;
}
