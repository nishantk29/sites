// Coil: a growing line eats pellets. Choose walls (hit the edge and it is over) or wrap (the edges join). Original code and art.
import { W, H, PAL, rng, label } from '../engine.js';

export const meta = {
  id: 'coil', name: 'Coil', accent: PAL.pine,
  how: ['Swipe, press the arrow keys or use the buttons to turn.', 'Eat pellets to grow and speed up. Gold pellets are worth more and fade fast.', 'Do not touch your own line. In Walls mode the edge ends the run too; in Wrap mode it joins to the far side.'],
  keys: { up: ['ArrowUp', 'w'], down: ['ArrowDown', 's'], left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'] },
  buttons: [{ act: 'left', label: 'Left' }, { act: 'up', label: 'Up' }, { act: 'down', label: 'Down' }, { act: 'right', label: 'Right' }],
  options: [{ key: 'edge', label: 'Edges', def: 'walls', choices: [{ v: 'walls', label: 'Walls' }, { v: 'wrap', label: 'Wrap' }] }],
  scoreKey: (o) => `coil-${o.edge || 'walls'}`,
};

export const COLS = 18, ROWS = 27, CELL = 20;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const opposite = (a, b) => DIRS[a][0] + DIRS[b][0] === 0 && DIRS[a][1] + DIRS[b][1] === 0;
export const intervalFor = (eaten) => Math.max(4, 9 - Math.floor(eaten / 4));

export function newCoil(rand = rng(1)) {
  const body = [{ x: 8, y: 14 }, { x: 7, y: 14 }, { x: 6, y: 14 }];
  const s = { body, dir: 'right', grow: 0, pellet: null, bonus: null, eaten: 0, dead: false };
  s.pellet = placePellet(s, rand);
  return s;
}
export function placePellet(s, rand) {
  const taken = new Set(s.body.map((p) => p.x + ',' + p.y));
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
  if (s.body.slice(0, s.body.length - tailLeaves).some((p) => p.x === nx && p.y === ny)) { s.dead = true; return 'die'; }
  s.body.unshift({ x: nx, y: ny });
  let ev = 'move';
  if (s.grow > 0) s.grow--; else s.body.pop();
  if (s.pellet && s.pellet.x === nx && s.pellet.y === ny) {
    s.grow += 1; s.eaten++; ev = 'eat';
    s.pellet = placePellet(s, rand);
    if (s.eaten % 5 === 0) { const b = placePellet(s, rand); if (b) s.bonus = { ...b, t: 80 }; }
  } else if (s.bonus && s.bonus.x === nx && s.bonus.y === ny) { s.grow += 2; s.bonus = null; ev = 'bonus'; }
  if (s.bonus && --s.bonus.t <= 0) s.bonus = null;
  return ev;
}

export function create({ opts = {}, rand = rng(Date.now()), sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const wrap = opts.edge === 'wrap';
  const g = { score: 0, over: false, best };
  const s = newCoil(rand);
  let queue = [], tick = 0, flash = 0, deathFlash = 0, swipe = null;
  g.info = () => `Length ${s.body.length}`;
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
    if (g.over) { if (deathFlash > 0) deathFlash--; return; }
    if (flash > 0) flash--;
    if (++tick < intervalFor(s.eaten)) return;
    tick = 0;
    const ev = advance(s, queue.shift(), wrap, rand);
    if (ev === 'eat') { g.score += 10; flash = 5; sfx.blip(660, 0.05); }
    else if (ev === 'bonus') { g.score += 50; flash = 5; sfx.blip(990, 0.1, 'triangle'); }
    else if (ev === 'die') { g.over = true; deathFlash = calm ? 0 : 20; sfx.blip(120, 0.3, 'sawtooth'); }
  };
  g.draw = (c) => {
    c.fillStyle = PAL.ink; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(244,239,230,.06)'; c.lineWidth = 1;
    for (let x = 1; x < COLS; x++) { c.beginPath(); c.moveTo(x * CELL + 0.5, 0); c.lineTo(x * CELL + 0.5, H); c.stroke(); }
    for (let y = 1; y < ROWS; y++) { c.beginPath(); c.moveTo(0, y * CELL + 0.5); c.lineTo(W, y * CELL + 0.5); c.stroke(); }
    if (!wrap) { c.strokeStyle = PAL.iron; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, H - 2); }
    if (s.pellet) { c.fillStyle = PAL.clay; c.beginPath(); c.arc(s.pellet.x * CELL + 10, s.pellet.y * CELL + 10, 6, 0, 7); c.fill(); }
    if (s.bonus) { c.fillStyle = PAL.barley; c.globalAlpha = s.bonus.t < 25 && s.bonus.t % 6 < 3 ? 0.4 : 1; c.beginPath(); c.arc(s.bonus.x * CELL + 10, s.bonus.y * CELL + 10, 8, 0, 7); c.fill(); c.globalAlpha = 1; }
    s.body.forEach((p, i) => {
      c.fillStyle = i === 0 ? (flash > 0 ? PAL.paper : PAL.pine) : PAL.pine;
      c.globalAlpha = i === 0 ? 1 : Math.max(0.45, 1 - i / (s.body.length + 6));
      c.fillRect(p.x * CELL + 2, p.y * CELL + 2, CELL - 4, CELL - 4);
    });
    c.globalAlpha = 1;
    if (deathFlash > 0) { c.fillStyle = `rgba(244,239,230,${deathFlash / 40})`; c.fillRect(0, 0, W, H); }
  };
  g.state = s;
  return g;
}
