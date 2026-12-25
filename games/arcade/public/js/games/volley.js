// Volley: aim, release, and a volley of balls rebounds through numbered bricks. Each turn the wall comes down a row.
// 300 seeded levels: a fixed set of rows to clear, harder bricks with the level, and three power cells (extra ball,
// line burst, swerve) that unlock as you go. Original code and art.
import { W, H, PAL, clamp, rng, label, levelSeed } from '../engine.js';
import { scene, shade, rr, dot, block, ball as drawBall, ease, clock, effects } from '../look.js';

export const meta = {
  id: 'volley', name: 'Volley', accent: '#7FC6C0', field: '#0F4450',
  peek: { at: 0.1, play: (g) => { for (const y of [180, 260]) { g.pointer(y, 200, 'down'); g.pointer(y, 200, 'up'); g.act('fire', true); for (let i = 0; i < 900 && g.debug().vol; i++) g.step(); } } },
  how: ['Drag anywhere to aim; the dotted line shows the path. Let go to fire the whole volley. The buttons turn and fire too.', 'Each hit takes one off a brick. After every volley the wall comes down a row; clear the level before a brick reaches the floor.', 'Ring cells add a ball, bar cells hit their whole row, and arrow cells swerve the ball. Tap during a volley to speed it up.'],
  keyHelp: 'Keys: left and right aim, Space fires.',
  levels: true,
  keys: { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'], fire: [' ', 'ArrowUp', 'Enter'] },
  buttons: [{ act: 'left', label: 'Aim left', hold: true }, { act: 'fire', label: 'Fire' }, { act: 'right', label: 'Aim right', hold: true }],
};

export const COLS = 7, CW = W / COLS, CH = 38, TOP = 34, FLOOR = 470, LAST = 10, SPEED = 7, R = 5;
export const BALL = 'ball', LINE = 'line', SWERVE = 'swerve';

// Level n: `rows` rows (top row first), two on the board at the start, one more each turn.
export function levelSpec(n) {
  const r = rng(levelSeed('volley', n));
  const balls = Math.min(24, 3 + Math.floor(n / 10));
  const count = Math.min(18, 5 + Math.floor(n / 12));
  const rows = [];
  for (let i = 0; i < count; i++) {
    const row = Array(COLS).fill(null);
    const bricks = 2 + Math.floor(r() * Math.min(4, 2 + n / 40));
    const cap = Math.max(2, Math.min(balls * 1.6, 2 + n / 4 + i * 0.6));
    // bricks start anywhere from one hit up; later levels lift the weakest ones, so there are fewer easy gaps
    const low = Math.min(0.6, n / 100);
    for (let k = 0; k < bricks; k++) row[Math.floor(r() * COLS)] = { hp: Math.min(Math.floor(cap), 1 + Math.floor((low + (1 - low) * r()) * cap)) };
    const free = row.map((c, x) => (c ? -1 : x)).filter((x) => x >= 0);
    const kinds = [BALL, ...(n >= 4 ? [LINE] : []), ...(n >= 10 ? [SWERVE] : [])];
    if (free.length && (i % 2 === 0 || r() < 0.3)) row[free[Math.floor(r() * free.length)]] = { power: i % 2 === 0 ? BALL : kinds[Math.floor(r() * kinds.length)] };
    if (!row.some((c) => c && c.hp)) row[free.length ? free[0] : 0] = { hp: 1 };
    rows.push(row);
  }
  return { balls, rows, par: count + 3, seed: levelSeed('volley', n) };
}
export const starsFor = (turns, par) => (turns <= par ? 3 : turns <= par + 4 ? 2 : 1);

// Aim: angle in radians from straight up, kept away from flat shots.
// No flatter than this: near-level shots zigzag down the whole wall, and at 80 degrees holding one won every level.
export const MAX_AIM = (65 * Math.PI) / 180;
export const aimVec = (a) => ({ vx: Math.sin(a) * SPEED, vy: -Math.cos(a) * SPEED });

// The playfield model, separate from drawing so tests and the aim guide can run it.
export function newField(spec) {
  const grid = Array.from({ length: LAST + 1 }, () => Array(COLS).fill(null));
  const f = { grid, deck: spec.rows.slice().reverse().map((row) => row.map((c) => (c ? { ...c } : null))), balls: spec.balls, x: W / 2, turns: 0 };
  push(f); push(f);
  return f;
}
// Brings the next deck row in at the top and moves everything down; true if a brick passes the last row.
export function push(f) {
  f.grid.pop();
  f.grid.unshift(Array(COLS).fill(null));
  const row = f.deck.length ? f.deck.pop() : null;
  if (row) f.grid[0] = row;
  // power cells that reach the floor row are simply lost
  f.grid[LAST] = f.grid[LAST].map((c) => (c && c.hp ? c : null));
  return f.grid[LAST].some((c) => c && c.hp);
}
export const bricksLeft = (f) => f.deck.length + f.grid.reduce((n, row) => n + row.filter((c) => c && c.hp).length, 0);
const cellAt = (f, x, y) => {
  const cx = Math.floor(x / CW), cy = Math.floor((y - TOP) / CH);
  return cx >= 0 && cx < COLS && cy >= 0 && cy <= LAST ? { cx, cy, c: f.grid[cy][cx] } : null;
};
// Damage a brick; returns points.
function hit(f, cx, cy) {
  const b = f.grid[cy][cx];
  if (!b || !b.hp) return 0;
  b.hp--;
  if (b.hp <= 0) f.grid[cy][cx] = null;
  return 1;
}
// One frame for one ball. Returns events; the ball is done when it lands on the floor.
export function stepBall(f, b, ev) {
  for (let s = 0; s < 2; s++) {
    // axis-by-axis so a ball that enters a brick from the side bounces sideways, from below bounces down
    b.x += b.vx / 2;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); }
    if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
    let k = cellAt(f, b.x, b.y);
    if (k && k.c && k.c.hp) { ev.score += hit(f, k.cx, k.cy); b.x -= b.vx / 2; b.vx = -b.vx; }
    b.y += b.vy / 2;
    if (b.y < TOP + R) { b.y = TOP + R; b.vy = Math.abs(b.vy); }
    k = cellAt(f, b.x, b.y);
    if (k && k.c && k.c.hp) { ev.score += hit(f, k.cx, k.cy); b.y -= b.vy / 2; b.vy = -b.vy; }
    k = cellAt(f, b.x, b.y);
    if (k && k.c && k.c.power && !b.seen.has(k.cx + ',' + k.cy)) {
      b.seen.add(k.cx + ',' + k.cy);
      const p = k.c.power;
      if (p === BALL) { f.grid[k.cy][k.cx] = null; ev.gained++; }
      else if (p === LINE) { k.c.used = true; for (let x = 0; x < COLS; x++) ev.score += hit(f, x, k.cy); }
      else if (p === SWERVE) { k.c.used = true; b.vx = -b.vx; }
    }
    // never a near-flat endless rally
    if (Math.abs(b.vy) < 1.4) b.vy = b.vy < 0 ? -1.4 : 1.4;
    if (++b.age > 4000 && b.vy < 0) b.vy = Math.abs(b.vy);
    if (b.y >= FLOOR) { b.done = true; return; }
  }
}
// Fires a whole volley at angle a and runs it to the end with no drawing (the test bot and fast-forward use it).
export function runVolley(f, a) {
  const st = startVolley(f, a);
  while (!st.done) tickVolley(f, st);
  return endVolley(f, st);
}
export function startVolley(f, a) {
  return { a, left: f.balls, live: [], t: 0, firstX: null, ev: { score: 0, gained: 0 }, done: false };
}
export function tickVolley(f, st) {
  if (st.left > 0 && st.t++ % 4 === 0) { st.live.push({ x: f.x, y: FLOOR - 1, ...aimVec(st.a), seen: new Set(), age: 0 }); st.left--; }
  for (const b of st.live) {
    if (b.done) continue;
    stepBall(f, b, st.ev);
    if (b.done && st.firstX === null) st.firstX = clamp(b.x, R + 2, W - R - 2);
  }
  if (st.left === 0 && st.live.every((b) => b.done)) st.done = true;
}
// After a volley: used line and swerve cells go, gained balls join, the launcher moves, and the wall comes down.
export function endVolley(f, st) {
  for (const row of f.grid) for (let x = 0; x < COLS; x++) if (row[x] && row[x].used) row[x] = null;
  f.balls += st.ev.gained;
  if (st.firstX !== null) f.x = st.firstX;
  f.turns++;
  const clear = bricksLeft(f) === 0;
  const lost = clear ? false : push(f);
  return { score: st.ev.score, clear, lost };
}

export function create({ level = 1, sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const spec = levelSpec(level), f = newField(spec);
  const g = { score: 0, over: false, best, level, cleared: false, stars: 0 };
  let aim = 0, aiming = false, held = {}, vol = null, fast = false, lastHits = 0, launchX = f.x;
  const fx = g.fx = effects(calm), tick = clock();
  let seen = null, turn = f.turns, slide = 1;
  g.info = () => `Level ${level}  Balls ${f.balls}  Rows left ${f.deck.length}`;
  const fire = () => { if (vol || g.over) return; vol = startVolley(f, aim); fast = false; lastHits = 0; sfx.blip(520, 0.05); };
  g.act = (name, down) => {
    if (name === 'left' || name === 'right') { held[name] = down; return; }
    if (name === 'fire' && down) { if (vol) fast = true; else fire(); }
  };
  g.pointer = (x, y, phase) => {
    if (phase === 'down' && vol) { fast = true; return; }
    if (phase === 'cancel') { aiming = false; return; }
    if (vol) return;
    if (phase === 'down') aiming = true;
    if (!aiming) return;
    const dx = x - f.x, dy = Math.min(y, FLOOR - 8) - FLOOR;
    if (phase !== 'up') aim = clamp(Math.atan2(dx, -dy), -MAX_AIM, MAX_AIM);
    if (phase === 'up') { aiming = false; if (y < FLOOR) fire(); }
  };
  g.step = () => {
    if (g.over) return;
    if (!vol) { if (held.left) aim = clamp(aim - 0.02, -MAX_AIM, MAX_AIM); if (held.right) aim = clamp(aim + 0.02, -MAX_AIM, MAX_AIM); return; }
    for (let i = 0; i < (fast ? 3 : 1); i++) if (!vol.done) tickVolley(f, vol);
    if (vol.ev.score > lastHits) { if (lastHits % 4 === 0) sfx.blip(300 + (vol.ev.score % 12) * 30, 0.02); lastHits = vol.ev.score; }
    if (vol.done) {
      const res = endVolley(f, vol);
      g.score += res.score * 10; vol = null;
      if (res.clear) { g.cleared = true; g.over = true; g.stars = starsFor(f.turns, spec.par); g.score += g.stars * 300; sfx.blip(880, 0.2, 'triangle'); }
      else if (res.lost) { g.over = true; fx.jolt(12); sfx.blip(120, 0.3, 'sawtooth'); }
    }
  };
  // The guide: the aim line to its first bounce, drawn as dots.
  const guide = (c) => {
    let x = f.x, y = FLOOR - 1;
    const { vx, vy } = aimVec(aim);
    c.fillStyle = PAL.paper;
    for (let i = 0; i < 46; i++) {
      c.globalAlpha = 0.9 - i * 0.012;
      x += vx * 1.4; y += vy * 1.4;
      if (x < R || x > W - R || y < TOP + R) break;
      const k = cellAt(f, x, y); if (k && k.c && k.c.hp) break;
      dot(c, x, y, i % 2 ? 1.8 : 2.8);
    }
    c.globalAlpha = 1;
  };
  // A brick's colour is its strength, from sea green for one hit to coral for the toughest, so each hit shows.
  const HEAT = ['#7FC6C0', PAL.pine, PAL.barley, '#D9A3C7', PAL.clay];
  const heat = (hp) => HEAT[Math.min(HEAT.length - 1, hp <= 1 ? 0 : 1 + Math.floor((hp / (f.balls * 1.5)) * 3.99))];
  // What changed since the last frame: a brick that is gone breaks up, one that was hit gives a little.
  const watch = () => {
    if (f.turns !== turn) { turn = f.turns; slide = calm ? 1 : 0; seen = null; }
    const now = f.grid.map((row) => row.map((k) => (k && k.hp ? k.hp : k && k.power ? -1 : 0)));
    if (seen) now.forEach((row, y) => row.forEach((hp, x) => {
      const was = seen[y][x], cx = (x + 0.5) * CW, cy = TOP + (y + 0.5) * CH;
      if (was > 0 && !hp) fx.burst(cx, cy, heat(1), 10, 3.4);
      else if (hp > 0 && hp < was) f.grid[y][x].give = 1;
      else if (was === -1 && !hp) fx.ring(cx, cy, PAL.barley, 34);
    }));
    seen = now;
  };
  g.draw = (c, part = 1) => {
    const n = tick();
    scene(c, 'volley', (k) => {
      k.fillStyle = meta.field; k.fillRect(0, 0, W, H);
      for (let x = 0; x < COLS; x += 2) { k.fillStyle = shade(meta.field, 0.05); k.fillRect(x * CW, TOP, CW, FLOOR - TOP); }
      k.fillStyle = shade(meta.field, -0.35); k.fillRect(0, 0, W, TOP); k.fillRect(0, FLOOR + 6, W, H);
      k.fillStyle = shade(PAL.clay, -0.35); for (let x = 0; x < W; x += 24) rr(k, x + 3, TOP + LAST * CH + 1, 14, 4, 2);
      k.fillStyle = PAL.paper; k.globalAlpha = 0.5; k.fillRect(0, FLOOR + 5, W, 2);
    });
    watch();
    if (slide < 1) slide = Math.min(1, slide + n / 16);
    const lift = (1 - ease(slide)) * CH;
    c.save(); fx.shift(c);
    c.save(); c.beginPath(); c.rect(0, TOP, W, H); c.clip();
    for (let y = 0; y <= LAST; y++) for (let x = 0; x < COLS; x++) {
      const cell = f.grid[y][x]; if (!cell) continue;
      const px = x * CW, py = TOP + y * CH - lift, cx = px + CW / 2, cy = py + CH / 2;
      if (cell.hp) {
        const give = cell.give && !calm ? cell.give * 2.5 : 0;
        if (cell.give) cell.give = Math.max(0, cell.give - n / 8);
        block(c, px + 2, py + 2 - give, CW - 4, CH - 4, heat(cell.hp), { r: 7 });
        label(c, String(cell.hp), cx, cy - 1 - give, { size: 17, color: PAL.ink, align: 'center' });
      } else if (cell.power) {
        const color = cell.power === BALL ? PAL.barley : cell.power === LINE ? PAL.clay : PAL.lilac;
        c.globalAlpha = cell.used ? 0.4 : 1;
        drawBall(c, cx, cy, 13, color);
        c.strokeStyle = PAL.ink; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath();
        if (cell.power === BALL) { c.moveTo(cx - 5, cy - 1); c.lineTo(cx + 5, cy - 1); c.moveTo(cx, cy - 6); c.lineTo(cx, cy + 4); }
        else if (cell.power === LINE) { c.moveTo(cx - 8, cy - 1); c.lineTo(cx + 8, cy - 1); c.moveTo(cx - 5, cy - 4); c.lineTo(cx - 8, cy - 1); c.lineTo(cx - 5, cy + 2); c.moveTo(cx + 5, cy - 4); c.lineTo(cx + 8, cy - 1); c.lineTo(cx + 5, cy + 2); }
        else { c.moveTo(cx - 6, cy + 2); c.lineTo(cx, cy - 4); c.lineTo(cx + 6, cy + 2); }
        c.stroke(); c.globalAlpha = 1;
      }
    }
    c.restore();
    const back = fast ? 0 : 1 - part;
    if (vol) for (const b of vol.live) { if (!b.done) drawBall(c, b.x - b.vx * back, b.y - b.vy * back, R + 0.5); }
    else if (!g.over) guide(c);
    launchX += (f.x - launchX) * (calm ? 1 : 1 - 0.7 ** n);
    if (Math.abs(launchX - f.x) < 0.3) launchX = f.x;
    drawBall(c, launchX, FLOOR - 3, R + 4, vol ? shade(PAL.paper, -0.3) : PAL.paper);
    label(c, `${vol ? vol.left : f.balls} ball${(vol ? vol.left : f.balls) === 1 ? '' : 's'}`, clamp(launchX, 34, W - 34), FLOOR + 26, { size: 15, align: 'center' });
    if (fast && vol) label(c, 'Fast', launchX > W - 100 ? 12 : W - 12, FLOOR + 26, { size: 15, color: PAL.barley, align: launchX > W - 100 ? 'left' : 'right' });
    fx.draw(c);
    c.restore();
  };
  g.field = f;
  g.debug = () => ({ f, vol, aim });
  return g;
}
