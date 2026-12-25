// The rules, and nothing else: no drawing, no sound, no clock. One call to step() is a sixtieth of a second, and the same
// presses always give the same run, so a level can be played to its end by a test.
import { T, wireY, wireSlope } from './build.js';

export const HERO = { half: 10, tall: 46, reach: 58, run: 3.9, jump: 10.2 };
const UP = 0.41, DOWN = 0.62, FALL = 11.5;
const COYOTE = 6, BUFFER = 8, HURT = 90, SWING = 16;
export const FULL = 3; // the most the lamp can hold
const DEEP = 9 * T;    // this far under the lowest ground is a fall

export const press = (o = {}) => ({ left: false, right: false, down: false, jump: false, swing: false, ...o });

export function begin(L, from = {}) {
  const s = {
    t: 0, lit: new Uint8Array(L.bulbs.length), glass: from.glass ? [...from.glass] : L.glass.map(() => 0),
    cells: L.cells.map(() => 0), bootsGot: L.boots.map(() => 0),
    post: from.post || 0, falls: from.falls || 0, time: from.time || 0, far: 0, done: 0, hero: null, mobs: null, boss: null, was: press(), events: [],
  };
  for (const i of from.lit || []) s.lit[i] = 1;
  s.floor = Math.max(...L.land.map((g) => Math.max(g.y0, g.y1))) + DEEP;
  place(L, s);
  s.far = s.hero.x;
  return s;
}

// What has to be kept to come back to this run after the page is closed.
export const keep = (s) => ({ post: s.post, falls: s.falls, time: s.time, glass: [...s.glass], lit: [...s.lit.keys()].filter((i) => s.lit[i]) });

function place(L, s) {
  const p = L.posts[s.post];
  s.hero = { x: p.x, y: p.y, vx: 0, vy: 0, face: 1, ground: true, on: -1, wire: -1, wv: 0, cool: 0, coyote: 0, buffer: 0, swing: 0, hp: 2, safe: 60, sore: false, boots: 0, stun: 0, run: 0, land: 0, held: false };
  s.mobs = L.mobs.map((m) => ({ alive: 1, x: m.x, y: m.y, dir: -1, mode: 0, n: 0, fx: 0, fy: 0, tx: 0, ty: 0 }));
  s.boss = L.arena ? { hp: 3, x: L.arena.x1 - 5 * T, y: L.arena.y - 9 * T, mode: 'wait', n: 0, aim: 0, post: -1, dir: -1, fx: 0, fy: 0 } : null;
  s.cells.fill(0); s.bootsGot.fill(0);
}

export function clone(s) {
  return { ...s, lit: s.lit.slice(), glass: [...s.glass], cells: [...s.cells], bootsGot: [...s.bootsGot], hero: { ...s.hero }, mobs: s.mobs.map((m) => ({ ...m })), boss: s.boss && { ...s.boss }, was: s.was, events: [] };
}

// ---- the ground ------------------------------------------------------------------------------------------------------

const seg = (L, x) => { for (const g of L.land) if (x >= g.x0 && x < g.x1) return g; return null; };
const at = (g, x) => g.y0 + (g.y1 - g.y0) * (x - g.x0) / (g.x1 - g.x0);
export const top = (L, x) => { const g = seg(L, x); return g ? at(g, x) : Infinity; };

// Where the feet rest: a slope is read under the middle of the body, flat ground under either foot.
function support(L, x) {
  const g = seg(L, x);
  if (g && g.y0 !== g.y1) return at(g, x);
  let y = g ? g.y0 : Infinity;
  for (const side of [-HERO.half + 1, HERO.half - 1]) { const e = seg(L, x + side); if (e && e.y0 === e.y1) y = Math.min(y, e.y0); }
  return y;
}

export function moverAt(m, t) {
  const k = (1 - Math.cos(((t + m.at) / m.period) * 2 * Math.PI)) / 2;
  return { x: m.x + m.dx * k, y: m.y + m.dy * k };
}
export function paddleAt(w, i, t) {
  const a = (t / w.period + i / w.n) * 2 * Math.PI;
  return { x: w.x + Math.cos(a) * w.r - w.len / 2, y: w.y + Math.sin(a) * w.r };
}
// Everything that carries you, numbered: movers first, then each wheel's paddles.
function carriers(L, t) {
  const out = [];
  for (const m of L.movers) { const p = moverAt(m, t); out.push({ x0: p.x, x1: p.x + m.len, y: p.y }); }
  for (const w of L.wheels) for (let i = 0; i < w.n; i++) { const p = paddleAt(w, i, t); out.push({ x0: p.x, x1: p.x + w.len, y: p.y }); }
  return out;
}

const over = (x, r) => x + HERO.half > r.x0 && x - HERO.half < r.x1;

// ---- one step --------------------------------------------------------------------------------------------------------

export function step(L, s, input) {
  s.t++;
  s.events.length = 0;
  if (s.done) { s.done++; coast(L, s); return s; }
  s.time++;
  const h = s.hero;
  const jumped = input.jump && !s.was.jump, swung = input.swing && !s.was.swing;
  s.was = { ...input };
  if (h.safe) h.safe--;
  if (h.boots) h.boots--;
  if (h.cool) h.cool--;
  if (h.land) h.land--;
  if (h.stun) h.stun--;
  h.buffer = jumped ? BUFFER : Math.max(0, h.buffer - 1);
  if (h.swing) h.swing--;
  if (swung && !h.swing && h.wire < 0) { h.swing = SWING; s.events.push({ k: 'swing' }); }
  const dir = h.stun ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir) h.face = dir;

  if (h.wire >= 0) slide(L, s, dir, input, swung);
  else walk(L, s, dir, input);

  s.far = Math.max(s.far, h.x);
  touch(L, s);
  creatures(L, s);
  if (s.boss) bailiff(L, s);
  if (h.y > s.floor) comeBack(L, s, 'fall');
  else if (h.hp <= 0) comeBack(L, s, 'out');
  return s;
}

function walk(L, s, dir, input) {
  const h = s.hero, now = carriers(L, s.t);
  // carried by what you stand on
  if (h.ground && h.on >= 0) { const was = carriers(L, s.t - 1)[h.on]; h.x += now[h.on].x0 - was.x0; h.y = now[h.on].y; }

  const want = dir * HERO.run, grip = h.ground ? (dir ? 0.42 : 0.5) : (dir ? 0.3 : 0.06);
  if (Math.abs(h.vx) > HERO.run && Math.sign(h.vx) === dir) h.vx += Math.sign(want - h.vx) * (h.ground ? 0.12 : 0.02); // speed off a wire fades slowly
  else if (h.vx < want) h.vx = Math.min(want, h.vx + grip);
  else if (h.vx > want) h.vx = Math.max(want, h.vx - grip);

  h.coyote = h.ground ? COYOTE : Math.max(0, h.coyote - 1);
  if (h.buffer && h.coyote && !h.stun) {
    h.vy = -HERO.jump; h.ground = false; h.on = -1; h.coyote = 0; h.buffer = 0; h.held = true;
    s.events.push({ k: 'jump' });
  }
  if (h.held && !input.jump) { h.held = false; if (h.vy < -3) h.vy *= 0.45; } // a tap is a short hop
  if (h.vy >= 0) h.held = false;
  if (!h.ground) h.vy = Math.min(FALL, h.vy + (h.vy < 0 ? UP : DOWN));

  // sideways
  const x0 = h.x, y0 = h.y;
  let x = Math.min(L.w - 20, Math.max(20, h.x + h.vx));
  if (s.boss && s.boss.mode !== 'wait' && s.boss.mode !== 'gone') x = Math.min(L.arena.x1 - 14, Math.max(L.arena.x0 + 14, x));
  const way = Math.sign(x - x0);
  if (way) {
    const g = seg(L, x + way * HERO.half);
    if (g && h.y > at(g, x + way * HERO.half) + 13) { x = (way > 0 ? g.x0 : g.x1) - way * (HERO.half + 0.01); if ((x - x0) * way < 0) x = x0; h.vx = 0; }
    for (const b of L.blocks) if (over(x, b) && h.y > b.y0 + 6 && h.y - HERO.tall < b.y1 - 1 && !(over(x0, b))) { x = way > 0 ? b.x0 - HERO.half : b.x1 + HERO.half; h.vx = 0; }
  }
  h.x = x;

  // up and down
  h.y += h.ground ? 0 : h.vy;
  if (h.vy < 0) for (const b of L.blocks) if (over(h.x, b) && h.y - HERO.tall < b.y1 && y0 - HERO.tall >= b.y1 - 1) { h.y = b.y1 + HERO.tall; h.vy = 0; }
  const was = h.ground;
  let y = Infinity, on = -1, bounce = -1;
  if (h.vy >= 0) {
    const reach = was ? 12 : 0.01; // walking down a slope keeps the feet on it
    const g = support(L, h.x);
    if (g <= h.y + reach && g >= y0 - 14) y = g;
    for (const b of L.blocks) if (over(h.x, b) && b.y0 <= h.y + reach && b.y0 >= y0 - 7 && b.y0 < y) y = b.y0;
    if (!(input.down && s.was.down && !was)) for (const f of L.shelves) if (over(h.x, f) && f.y <= h.y + (was ? 2 : 0.01) && f.y >= y0 - 1 && f.y < y) y = f.y;
    now.forEach((c, i) => { if (over(h.x, c) && c.y <= h.y + (h.on === i ? 6 : 1) && c.y >= y0 - 9 && c.y < y) { y = c.y; on = i; } });
    L.sheets.forEach((c, i) => { if (over(h.x, c) && c.y <= h.y && c.y >= y0 - 1 && c.y < y) { y = c.y; bounce = i; } });
  }
  if (bounce >= 0) {
    h.y = y; h.vy = input.jump ? -14.2 : -12; h.ground = false; h.on = -1; h.coyote = 0; h.held = false;
    s.events.push({ k: 'sheet', i: bounce, x: h.x });
  } else if (y < Infinity) {
    if (!was) { h.land = 10; s.events.push({ k: 'land', v: h.vy }); }
    h.y = y; h.vy = 0; h.ground = true; h.on = on;
  } else { h.ground = false; h.on = -1; }
  if (h.ground) h.run += Math.abs(h.x - x0);

  // the pole finds a wire
  if (!h.ground && !h.cool && !input.down && !h.stun) {
    const a = y0 - HERO.reach, b = h.y - HERO.reach;
    for (let i = 0; i < L.wires.length; i++) {
      const w = L.wires[i];
      if (h.x < w.x0 + 4 || h.x > w.x1 - 4) continue;
      const p = wireY(w, Math.max(w.x0, Math.min(w.x1, x0))), q = wireY(w, h.x);
      if ((a <= p + 1 && b >= q - 1) || (a >= p && b <= q && h.vy > -7.5)) { hook(L, s, i); break; }
    }
  }
}

function hook(L, s, i) {
  const h = s.hero, w = L.wires[i], k = wireSlope(w, h.x), len = Math.hypot(1, k);
  h.wire = i; h.wv = (h.vx + Math.max(0, h.vy) * k * 0.5) / len;
  h.ground = false; h.on = -1; h.y = wireY(w, h.x) + HERO.reach; h.vy = 0; h.buffer = 0;
  s.events.push({ k: 'hook', i });
}

function slide(L, s, dir, input, unhook) {
  const h = s.hero; let w = L.wires[h.wire];
  const k = wireSlope(w, h.x), len = Math.hypot(1, k);
  h.wv += 0.34 * k / len + dir * 0.055;
  h.wv = Math.max(-9, Math.min(9, h.wv * 0.997));
  if (Math.abs(h.wv) > 0.6) h.face = Math.sign(h.wv);
  const off = (vy) => { h.vx = h.wv / len; h.vy = vy + h.wv * k / len * 0.6; h.wire = -1; h.cool = 14; h.coyote = 0; h.held = true; };
  if (h.buffer) { h.buffer = 0; off(-9.2); s.events.push({ k: 'jump', wire: true }); return; }
  if (input.down || unhook) { off(0); h.held = false; h.cool = 26; return; } // the pole lets go
  h.x += h.wv / len;
  if (h.x <= w.x0 || h.x >= w.x1) {
    const ex = h.x <= w.x0 ? w.x0 : w.x1, ey = h.x <= w.x0 ? w.y0 : w.y1;
    const next = L.wires.findIndex((v) => v !== w && ((h.wv > 0 && v.x0 === ex && v.y0 === ey) || (h.wv < 0 && v.x1 === ex && v.y1 === ey)));
    if (next < 0) { off(-4.5); h.held = false; return; }
    h.wire = next; w = L.wires[next];
  }
  h.y = wireY(w, h.x) + HERO.reach;
  // the feet meet something
  const g = support(L, h.x);
  let stop = g < h.y ? g : Infinity;
  for (const b of L.blocks) if (over(h.x, b) && h.y > b.y0 && h.y - HERO.tall < b.y1) stop = Math.min(stop, h.y - b.y0 < 24 ? b.y0 : -Infinity);
  if (stop < Infinity) {
    if (stop > h.y - 24) { h.y = stop; h.vx = h.wv / len; h.vy = 0; h.wire = -1; h.cool = 8; h.ground = true; h.land = 8; } else { h.x -= h.wv / len; h.wv = 0; h.wire = -1; h.vx = 0; h.vy = 0; h.cool = 14; }
  }
}

function coast(L, s) { // after the switch is thrown: she stands and looks at the town
  const h = s.hero;
  h.vx = 0; h.wire = -1;
  if (!h.ground) { h.vy = Math.min(FALL, h.vy + DOWN); h.y += h.vy; const g = support(L, h.x); if (h.y >= g) { h.y = g; h.vy = 0; h.ground = true; } }
}

// ---- things to touch --------------------------------------------------------------------------------------------------

const near = (h, p, r) => { const dx = h.x - p.x, dy = h.y - HERO.tall / 2 - p.y; return Math.abs(dx) < r && Math.abs(dy) < r + 12; };

function touch(L, s) {
  const h = s.hero;
  for (let i = 0; i < L.bulbs.length; i++) if (!s.lit[i] && near(h, L.bulbs[i], 19)) { s.lit[i] = 1; s.events.push({ k: 'bulb', i }); }
  L.glass.forEach((g, i) => { if (!s.glass[i] && near(h, g, 21)) { s.glass[i] = 1; s.events.push({ k: 'glass', i }); } });
  L.cells.forEach((g, i) => { if (!s.cells[i] && near(h, g, 21)) { s.cells[i] = 1; h.hp = Math.min(FULL, h.hp + 1); s.events.push({ k: 'cell', i }); } });
  L.boots.forEach((g, i) => { if (!s.bootsGot[i] && near(h, g, 21)) { s.bootsGot[i] = 1; h.boots = 720; s.events.push({ k: 'boots', i }); } });
  for (let i = s.post + 1; i < L.posts.length; i++) if (h.x > L.posts[i].x - 12 && Math.abs(h.y - L.posts[i].y) < 7 * T) { s.post = i; if (h.hp < 2) h.hp = 2; s.events.push({ k: 'post', i }); }
  if (!h.boots) for (const b of L.brambles) if (h.x + 6 > b.x0 && h.x - 6 < b.x1 && h.y > b.y - 13 && h.y < b.y + 20) hurt(s, h.vx > 0 ? -1 : 1);
  if (L.end && !(s.boss && s.boss.hp > 0) && Math.abs(h.x - L.end.x) < 16 && Math.abs(h.y - L.end.y) < 40) { s.done = 1; s.events.push({ k: 'done' }); }
}

export function hurt(s, dir) {
  const h = s.hero;
  if (h.safe) return;
  h.hp--; h.safe = HURT; h.sore = true; h.stun = 14; h.wire = -1; h.cool = 20; h.ground = false; h.on = -1; h.vx = dir * 3.2; h.vy = -5.5; h.held = false;
  s.events.push({ k: 'hurt' });
}

function comeBack(L, s, why) {
  s.falls++;
  const ev = s.events.slice();
  place(L, s);
  s.events = [...ev, { k: 'back', why }];
}

// ---- the birds and the weather ----------------------------------------------------------------------------------------

const hitBy = (h, x, y, w, tall) => Math.abs(h.x - x) < HERO.half + w && h.y > y - tall && h.y - HERO.tall < y;
const struck = (h, x, y, w, tall) => h.swing > 3 && h.swing < 14 && (x - h.x) * h.face > -14 - w && (x - h.x) * h.face < 52 + w && y > h.y - 62 && y - tall < h.y + 8;

function creatures(L, s) {
  const h = s.hero;
  for (let i = 0; i < s.mobs.length; i++) {
    const m = s.mobs[i], d = L.mobs[i];
    if (!m.alive) continue;
    if (Math.abs(d.x - h.x) > 34 * T) continue; // nothing far away moves, so a level always meets you the same way
    m.n++;
    if (d.kind === 'snarl') {
      m.x += m.dir * 1.15;
      if (m.x < d.a) { m.x = d.a; m.dir = 1; } else if (m.x > d.b) { m.x = d.b; m.dir = -1; }
      if (top(L, d.x) === d.y || seg(L, d.x)?.y0 !== seg(L, d.x)?.y1) m.y = Math.min(top(L, m.x), 1e6);
      beat(s, m, i, 13, 26);
    } else if (d.kind === 'magpie') {
      if (m.mode === 0) { // sitting
        if (m.n > 50 && Math.abs(h.x - m.x) < d.reach && h.y > m.y - 40) { m.mode = 1; m.n = 0; m.dir = Math.sign(h.x - m.x) || -1; s.events.push({ k: 'caw', x: m.x }); }
      } else if (m.mode === 1) { // it leans, so you know
        if (m.n > 26) { m.mode = 2; m.n = 0; m.fx = m.x; m.fy = m.y; m.tx = h.x + h.vx * 14; m.ty = h.y - 16; }
      } else { // the swoop: down through where you were, and up the other side
        const k = m.n / 76, wide = (m.tx - m.fx) * 2 || m.dir * 2 * T;
        m.x = m.fx + wide * k; m.y = m.fy + (m.ty - m.fy) * 4 * k * (1 - k);
        if (k >= 1) { m.mode = 0; m.n = 0; m.y = m.fy; m.dir = -m.dir; if (Math.abs(m.x - d.x) > 9 * T) { m.x = m.fx; } }
      }
      beat(s, m, i, 13, 22);
    } else { // sulk: gathers, then strikes straight down
      const k = (s.t + d.at) % d.period;
      m.x = d.x + (d.span ? Math.sin((s.t + d.at) / d.period * Math.PI) * d.span : 0);
      m.mode = k > d.period - 16 ? 2 : k > d.period - 62 ? 1 : 0;
      m.n = k;
      if (k === d.period - 15) s.events.push({ k: 'strike', x: m.x });
      if (m.mode === 2 && Math.abs(h.x - m.x) < 20 && h.y > m.y) hurt(s, h.x < m.x ? -1 : 1);
    }
  }
}

function beat(s, m, i, w, tall) {
  const h = s.hero;
  if (struck(h, m.x, m.y, w, tall)) { m.alive = 0; s.events.push({ k: 'beat', i, x: m.x, y: m.y, dir: h.face }); return; }
  if (!hitBy(h, m.x, m.y, w - 2, tall)) return;
  if (h.vy > 0.5 && h.wire < 0 && h.y < m.y - tall * 0.3) {
    m.alive = 0; h.vy = s.was.jump ? -10.4 : -7.4; h.held = false; h.ground = false;
    s.events.push({ k: 'beat', i, x: m.x, y: m.y, dir: 0 });
  } else hurt(s, h.x < m.x ? -1 : 1);
}

// The Bailiff. He hangs above you, calls, and drops on the spot where you stood when he called. If a post stands there he
// drives his beak into it and is stuck, and that is the only time the pole can hurt him.
export const POST_CATCH = 46;
function bailiff(L, s) {
  const b = s.boss, h = s.hero, A = L.arena;
  if (b.mode === 'gone') { b.n++; return; }
  if (b.mode === 'wait') { if (h.x > A.x0 + 3 * T) { b.mode = 'hover'; b.n = 0; s.events.push({ k: 'boss' }); } return; }
  const hard = 3 - b.hp; // 0, 1, 2
  b.n++;
  const high = A.y - 8.2 * T;
  if (b.mode === 'hover') {
    b.x += Math.max(-3.4 - hard * 0.5, Math.min(3.4 + hard * 0.5, (h.x - b.x) * 0.06));
    b.y += (high + Math.sin(b.n / 14) * 8 - b.y) * 0.08;
    b.dir = h.x < b.x ? -1 : 1;
    if (b.n > 120 - hard * 22) { b.mode = 'call'; b.n = 0; b.aim = h.x; s.events.push({ k: 'call' }); }
  } else if (b.mode === 'call') {
    b.y += (high - 20 - b.y) * 0.1;
    if (b.n > 40 - hard * 6) { b.mode = 'drop'; b.n = 0; b.fx = b.x; b.fy = b.y; b.post = A.posts.findIndex((p) => Math.abs(p - b.aim) < POST_CATCH); if (b.post >= 0) b.aim = A.posts[b.post] - Math.sign(A.posts[b.post] - b.x || 1) * 16; }
  } else if (b.mode === 'drop') {
    const k = Math.min(1, b.n / 20);
    b.x = b.fx + (b.aim - b.fx) * k; b.y = b.fy + (A.y - b.fy) * k * k;
    if (hitBy(h, b.x, b.y, 20, 46)) hurt(s, h.x < b.x ? -1 : 1);
    if (k === 1) { b.mode = b.post >= 0 ? 'stuck' : 'miss'; b.n = 0; s.events.push({ k: b.post >= 0 ? 'stuck' : 'thud', x: b.x }); }
  } else if (b.mode === 'miss') {
    if (b.n < 24 && hitBy(h, b.x, b.y, 18, 40)) hurt(s, h.x < b.x ? -1 : 1);
    if (b.n > 44) { b.mode = 'hover'; b.n = 0; }
  } else if (b.mode === 'stuck') {
    if (struck(h, b.x, b.y, 24, 52)) {
      b.hp--; b.mode = b.hp ? 'reel' : 'gone'; b.n = 0; b.dir = h.face;
      s.events.push({ k: b.hp ? 'hit' : 'beaten', x: b.x, y: b.y });
      if (b.hp && s.cells.length && b.hp === 1) s.cells[s.cells.length - 1] = 0; // one more battery for the last round
    } else if (b.n > 150 - hard * 25) { b.mode = 'hover'; b.n = 0; }
  } else if (b.mode === 'reel') {
    b.x += b.dir * Math.max(0, 5 - b.n / 8); b.x = Math.min(A.x1 - 40, Math.max(A.x0 + 40, b.x));
    b.y += (high - b.y) * Math.min(0.08, b.n / 500);
    if (b.n > 70) { b.mode = 'hover'; b.n = 40; }
  }
}
