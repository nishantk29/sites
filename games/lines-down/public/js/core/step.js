// The rules, and nothing else: no drawing, no sound, no clock. One call to step() is a sixtieth of a second, and the same
// presses always give the same run, so a level can be played to its end by a test.
import { T, wireY, wireSlope } from './build.js';

export const HERO = { half: 10, tall: 46, reach: 58, run: 3.9, jump: 10.2 };
const UP = 0.41, DOWN = 0.62, FALL = 11.5;
const COYOTE = 6, BUFFER = 8, HURT = 90, SWING = 16;
export const FULL = 3; // the most the lamp can hold
const GRAVITY = 0.41, SWAY = 40, WIDE = 1.2; // how a rope swings: her weight, her own length on the end of it, how far out it goes
const DEEP = 9 * T;    // this far under the lowest ground is a fall

export const press = (o = {}) => ({ left: false, right: false, down: false, jump: false, swing: false, ...o });

export function begin(L, from = {}) {
  const s = {
    t: 0, lit: new Uint8Array(L.bulbs.length), glass: from.glass ? [...from.glass] : L.glass.map(() => 0),
    cells: L.cells.map(() => 0), bootsGot: L.boots.map(() => 0), kitesGot: L.kites.map(() => 0),
    sink: L.movers.map(() => 0), sunk: L.movers.map(() => 0), ropes: null, dug: L.drifts.map(() => 0), ice: null, tanks: null,
    post: from.post || 0, falls: from.falls || 0, time: from.time || 0, far: 0, done: 0, hero: null, mobs: null, boss: null, was: press(), events: [],
  };
  for (const i of from.lit || []) s.lit[i] = 1;
  s.floor = Math.max(...L.land.map((g) => Math.max(g.y0, g.y1))) + DEEP;
  if (L.water !== null) s.floor = L.water + 1.6 * T;
  place(L, s);
  s.far = s.hero.x;
  return s;
}

// What has to be kept to come back to this run after the page is closed.
export const keep = (s) => ({ post: s.post, falls: s.falls, time: s.time, glass: [...s.glass], lit: [...s.lit.keys()].filter((i) => s.lit[i]) });

function place(L, s) {
  const p = L.posts[s.post];
  s.hero = { x: p.x, y: p.y, vx: 0, vy: 0, face: 1, ground: true, on: -1, wire: -1, hang: -1, ox: 0, oy: 0, kite: 0, open: false, heat: 1, wv: 0, cool: 0, coyote: 0, buffer: 0, swing: 0, hp: 2, safe: 60, sore: false, boots: 0, stun: 0, run: 0, land: 0, held: false };
  s.mobs = L.mobs.map((m) => ({ alive: 1, x: m.x, y: m.y, dir: -1, mode: 0, n: 0, fx: 0, fy: 0, tx: 0, ty: 0 }));
  s.ropes = L.ropes.map(() => ({ a: 0, v: 0 }));
  s.ice = L.icicles.map((q) => ({ n: 0, y: q.y, v: 0 }));
  s.tanks = L.tanks.map((q) => ({ m: 0, y: q.y0 }));
  s.sink.fill(0); s.sunk.fill(0); s.dug.fill(0);
  s.boss = L.arena?.kind === 'heron' ? perch(L.arena) : L.arena?.kind === 'owl' ? roost(L.arena) : L.arena?.kind === 'collector' ? nest(L.arena) : L.arena ? { hp: 3, x: L.arena.x1 - 5 * T, y: L.arena.y - 9 * T, mode: 'wait', n: 0, aim: 0, post: -1, dir: -1, fx: 0, fy: 0 } : null;
  s.cells.fill(0); s.bootsGot.fill(0); s.kitesGot.fill(0);
}

export function clone(s) {
  return { ...s, lit: s.lit.slice(), glass: [...s.glass], cells: [...s.cells], bootsGot: [...s.bootsGot], kitesGot: [...s.kitesGot], sink: [...s.sink], sunk: [...s.sunk], ropes: s.ropes.map((q) => ({ ...q })), dug: [...s.dug], ice: s.ice.map((q) => ({ ...q })), tanks: s.tanks.map((q) => ({ ...q })), hero: { ...s.hero }, mobs: s.mobs.map((m) => ({ ...m })), boss: s.boss && { ...s.boss }, was: s.was, events: [] };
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
function carriers(L, t, sink) {
  const out = [];
  L.movers.forEach((m, i) => { const p = moverAt(m, t); out.push({ x0: p.x, x1: p.x + m.len, y: p.y + sink[i] }); });
  for (const w of L.wheels) for (let i = 0; i < w.n; i++) { const p = paddleAt(w, i, t); out.push({ x0: p.x, x1: p.x + w.len, y: p.y }); }
  return out;
}

// Where a rope's top and its end are. The pole catches it near the end.
export function ropeAt(r, q, t) {
  const p = moverAt(r, t);
  return { x: p.x, y: p.y, ex: p.x + Math.sin(q.a) * r.len, ey: p.y + Math.cos(q.a) * r.len };
}
// The air at a spot: how hard it pushes sideways and lifts, summed over every wind that is blowing there.
export function windAt(L, x, y, t) {
  let push = 0, lift = 0;
  for (const w of L.winds) if (x > w.x0 && x < w.x1 && y > w.y0 && y < w.y1 && blows(w, t)) { push += w.push; lift = Math.max(lift, w.lift); }
  return { push, lift };
}
export const blows = (w, t) => !w.period || (t + w.at) % w.period < w.on;

const shut = (s, b) => b.gate === undefined || s.tanks[b.gate].m !== 2; // a gate whose valve has been turned is not there
// 0: no current, 1: about to come on, 2: on
export const current = (q, t) => { const k = (t + q.at) % q.period; return k >= q.period - q.on ? 2 : k >= q.period - q.on - 40 ? 1 : 0; };
export const BELT = 1.5;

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
  if (swung && !h.swing && h.wire < 0 && h.hang < 0) { h.swing = SWING; s.events.push({ k: 'swing' }); }
  const dir = h.stun ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir) h.face = dir;

  L.movers.forEach((m, i) => { s.sunk[i] = s.sink[i]; if (m.sink) s.sink[i] = h.ground && h.on === i ? Math.min(m.sink, s.sink[i] + 0.85) : Math.max(0, s.sink[i] - 0.7); });
  sway(L, s, dir);
  h.open = false;

  if (h.hang >= 0) dangle(L, s, dir, input, swung);
  else if (h.wire >= 0) slide(L, s, dir, input, swung);
  else walk(L, s, dir, input);

  s.far = Math.max(s.far, h.x);
  touch(L, s);
  weather(L, s);
  if (works(L, s)) return s;
  creatures(L, s);
  if (s.boss) (L.arena.kind === 'heron' ? heron : L.arena.kind === 'owl' ? owl : L.arena.kind === 'collector' ? collector : bailiff)(L, s);
  if (h.y > s.floor) comeBack(L, s, 'fall');
  else if (h.hp <= 0) comeBack(L, s, 'out');
  return s;
}

function walk(L, s, dir, input) {
  const h = s.hero, now = carriers(L, s.t, s.sink), air = windAt(L, h.x, h.y - 24, s.t);
  // carried by what you stand on
  if (h.ground && h.on >= 0) { const was = carriers(L, s.t - 1, s.sunk)[h.on]; h.x += now[h.on].x0 - was.x0; h.y = now[h.on].y; }

  const floor = h.ground && h.on < 0 ? seg(L, h.x) : null, ice = !!floor && floor.look === 'ice' && !h.boots && Math.abs(at(floor, h.x) - h.y) < 3;
  const deep = h.ground && L.drifts.some((d, i) => !s.dug[i] && h.x > d.x0 && h.x < d.x1 && Math.abs(d.y - h.y) < 12);
  if (ice && floor.y1 !== floor.y0) h.vx += (floor.y1 - floor.y0) / (floor.x1 - floor.x0) * 0.2;
  if (h.ground && h.on < 0 && h.stun < 1) { const b = seg(L, h.x); if (b && (b.look === 'belt' || b.look === 'back') && Math.abs(b.y0 - h.y) < 3) h.x += b.look === 'belt' ? BELT : -BELT; }
  const want = dir * HERO.run * (deep ? 0.4 : 1) + (h.ground ? (dir ? air.push * 0.4 : 0) : air.push), grip = ice ? (dir ? 0.12 : 0.03) : h.ground ? (dir ? 0.42 : 0.5) : (dir ? 0.3 : 0.06);
  if (!deep && Math.abs(h.vx) > HERO.run && Math.sign(h.vx) === dir) h.vx += Math.sign(want - h.vx) * (h.ground && !ice ? 0.12 : 0.02); // speed off a wire fades slowly
  else if (h.vx < want) h.vx = Math.min(want, h.vx + grip);
  else if (h.vx > want) h.vx = Math.max(want, h.vx - grip);

  h.coyote = h.ground ? COYOTE : Math.max(0, h.coyote - 1);
  if (h.buffer && h.coyote && !h.stun) {
    h.vy = -HERO.jump; h.ground = false; h.on = -1; h.coyote = 0; h.buffer = 0; h.held = true;
    s.events.push({ k: 'jump' });
  }
  if (h.held && !input.jump) { h.held = false; if (h.vy < -3) h.vy *= 0.45; } // a tap is a short hop
  if (h.vy >= 0) h.held = false;
  if (!h.ground) {
    h.open = !!h.kite && input.jump && !h.held && !h.stun; // the kite fills as soon as she stops rising
    if (h.open) { const to = 1.5 - air.lift; h.vy += Math.max(-0.55, Math.min(DOWN, to - h.vy)); } else h.vy = Math.min(air.lift ? 6 : FALL, h.vy + (h.vy < 0 ? UP : DOWN));
  }

  // sideways
  const x0 = h.x, y0 = h.y;
  let x = Math.min(L.w - 20, Math.max(20, h.x + h.vx));
  if (s.boss && s.boss.mode !== 'wait' && s.boss.mode !== 'gone') x = Math.min(L.arena.x1 - 14, Math.max(L.arena.x0 + 14, x));
  const way = Math.sign(x - x0);
  if (way) {
    const g = seg(L, x + way * HERO.half);
    if (g && h.y > at(g, x + way * HERO.half) + 13) { x = (way > 0 ? g.x0 : g.x1) - way * (HERO.half + 0.01); if ((x - x0) * way < 0) x = x0; h.vx = 0; }
    for (const b of L.blocks) if (shut(s, b) && over(x, b) && h.y > b.y0 + 6 && h.y - HERO.tall < b.y1 - 1 && !(over(x0, b))) { x = way > 0 ? b.x0 - HERO.half : b.x1 + HERO.half; h.vx = 0; }
  }
  h.x = x;

  // up and down
  h.y += h.ground ? 0 : h.vy;
  if (h.vy < 0) for (const b of L.blocks) if (shut(s, b) && over(h.x, b) && h.y - HERO.tall < b.y1 && y0 - HERO.tall >= b.y1 - 1) { h.y = b.y1 + HERO.tall; h.vy = 0; }
  const was = h.ground;
  let y = Infinity, on = -1, bounce = -1;
  if (h.vy >= 0) {
    const reach = was ? 12 : 0.01; // walking down a slope keeps the feet on it
    const g = support(L, h.x);
    if (g <= h.y + reach && g >= y0 - 14) y = g;
    for (const b of L.blocks) if (shut(s, b) && over(h.x, b) && b.y0 <= h.y + reach && b.y0 >= y0 - 7 && b.y0 < y) y = b.y0;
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
    if (h.wire < 0) for (let i = 0; i < L.ropes.length; i++) {
      const r = ropeAt(L.ropes[i], s.ropes[i], s.t), dx = h.x - r.ex, dy = b - r.ey;
      if (Math.abs(dx) < 20 && dy > -26 && dy < 18) { grab(L, s, i, dx, dy); break; }
    }
  }
}

function hook(L, s, i) {
  const h = s.hero, w = L.wires[i], k = wireSlope(w, h.x), len = Math.hypot(1, k);
  h.wire = i; h.wv = (h.vx + Math.max(0, h.vy) * k * 0.5) / len;
  h.ground = false; h.on = -1; h.y = wireY(w, h.x) + HERO.reach; h.vy = 0; h.buffer = 0;
  s.events.push({ k: 'hook', i });
}

// ---- hanging lines ----------------------------------------------------------------------------------------------------

function sway(L, s, dir) {
  for (let i = 0; i < s.ropes.length; i++) {
    const r = L.ropes[i], q = s.ropes[i], mine = s.hero.hang === i, l = r.len + SWAY;
    // leaning with the swing drives it, leaning against it hardly holds it back, so holding one arrow is enough to get going
    const lean = mine ? dir * (dir * q.v >= 0 ? 0.115 : 0.03) : 0;
    q.v = (q.v + (-GRAVITY * Math.sin(q.a) + lean) / l) * (mine ? 0.999 : 0.985); q.a += q.v;
    if (Math.abs(q.a) > WIDE) { q.a = Math.sign(q.a) * WIDE; q.v *= -0.1; }
  }
}
function grab(L, s, i, dx, dy) {
  const h = s.hero, r = L.ropes[i], q = s.ropes[i], a = moverAt(r, s.t), b = moverAt(r, s.t - 1);
  q.v = Math.max(-0.06, Math.min(0.06, ((h.vx - (a.x - b.x)) * Math.cos(q.a) - h.vy * Math.sin(q.a) * 0.5) / (r.len + SWAY)));
  h.hang = i; h.ox = dx; h.oy = dy; h.ground = false; h.on = -1; h.buffer = 0; h.vx = 0; h.vy = 0;
  s.events.push({ k: 'hook', rope: i });
}
function dangle(L, s, dir, input, unhook) {
  const h = s.hero, r = L.ropes[h.hang], q = s.ropes[h.hang], p = ropeAt(r, q, s.t), was = moverAt(r, s.t - 1);
  const vx = q.v * (r.len + SWAY) * Math.cos(q.a) + p.x - was.x, vy = -q.v * (r.len + SWAY) * Math.sin(q.a) + p.y - was.y;
  h.ox *= 0.8; h.oy *= 0.8;
  h.x = p.ex + h.ox; h.y = p.ey + HERO.reach + h.oy; h.vx = vx; h.vy = 0;
  if (Math.abs(vx) > 1) h.face = Math.sign(vx);
  const off = (up) => { h.hang = -1; h.vx = Math.max(-8.5, Math.min(8.5, vx + (up ? dir * 1.2 : 0))); h.vy = up ? Math.min(0, vy) * 0.6 - 8.8 : Math.min(2, vy); h.cool = up ? 14 : 24; h.coyote = 0; h.held = up; };
  if (h.buffer) { h.buffer = 0; off(true); s.events.push({ k: 'jump', wire: true }); return; }
  if (input.down || unhook) { off(false); return; }
  const g = support(L, h.x);
  if (g < h.y) { if (h.y - g < 24) { h.y = g; h.ground = true; h.land = 8; h.vx = 0; h.hang = -1; h.cool = 14; } else { h.x -= Math.sign(vx) * 4; off(false); h.vx = -Math.sign(vx); } return; }
  for (const b of L.blocks) if (shut(s, b) && over(h.x, b) && h.y > b.y0 && h.y - HERO.tall < b.y1) { if (h.y - b.y0 < 24) { h.y = b.y0; h.ground = true; h.land = 8; h.vx = 0; h.hang = -1; h.cool = 14; } else { off(false); h.x = vx > 0 ? b.x0 - HERO.half : b.x1 + HERO.half; h.vx = 0; } return; }
}

function slide(L, s, dir, input, unhook) {
  const h = s.hero; let w = L.wires[h.wire];
  const k = wireSlope(w, h.x), len = Math.hypot(1, k);
  h.wv += 0.34 * k / len + dir * 0.055 + windAt(L, h.x, h.y - 24, s.t).push * 0.03;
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
  for (const b of L.blocks) if (shut(s, b) && over(h.x, b) && h.y > b.y0 && h.y - HERO.tall < b.y1) stop = Math.min(stop, h.y - b.y0 < 24 ? b.y0 : -Infinity);
  if (stop < Infinity) {
    if (stop > h.y - 24) { h.y = stop; h.vx = h.wv / len; h.vy = 0; h.wire = -1; h.cool = 8; h.ground = true; h.land = 8; } else { h.x -= h.wv / len; h.wv = 0; h.wire = -1; h.vx = 0; h.vy = 0; h.cool = 14; }
  }
}

function coast(L, s) { // after the switch is thrown: she stands and looks at the town
  const h = s.hero;
  h.vx = 0; h.wire = -1; h.hang = -1; h.open = false;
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
  L.kites.forEach((g, i) => { if (!s.kitesGot[i] && near(h, g, 21)) { s.kitesGot[i] = 1; h.kite = 1; s.events.push({ k: 'kite', i }); } });
  for (let i = s.post + 1; i < L.posts.length; i++) if (h.x > L.posts[i].x - 12 && Math.abs(h.y - L.posts[i].y) < 7 * T) { s.post = i; h.heat = 1; if (h.hp < 2) h.hp = 2; s.events.push({ k: 'post', i }); }
  if (!h.boots) for (const b of L.brambles) if (h.x + 6 > b.x0 && h.x - 6 < b.x1 && h.y > b.y - 13 && h.y < b.y + 20) hurt(s, h.vx > 0 ? -1 : 1);
  if (L.end && !(s.boss && s.boss.hp > 0) && Math.abs(h.x - L.end.x) < 16 && Math.abs(h.y - L.end.y) < 40) { s.done = 1; s.events.push({ k: 'done' }); }
}

export function hurt(s, dir) {
  const h = s.hero;
  if (h.safe) return;
  h.hp--; h.safe = HURT; h.sore = true; h.stun = 14; h.wire = -1; h.hang = -1; h.open = false; h.cool = 20; h.ground = false; h.on = -1; h.vx = dir * 3.2; h.vy = -5.5; h.held = false;
  s.events.push({ k: 'hurt' });
}

function comeBack(L, s, why) {
  s.falls++;
  if (why === 'fall' && L.water !== null) s.events.push({ k: 'splash' });
  const ev = s.events.slice();
  place(L, s);
  s.events = [...ev, { k: 'back', why }];
}

// ---- water, blades and current ----------------------------------------------------------------------------------------

function works(L, s) { // true when the water has sent her back to a pole
  const h = s.hero;
  for (let i = 0; i < L.tanks.length; i++) {
    const d = L.tanks[i], q = s.tanks[i];
    if (!q.m && h.x > d.x0 + T && h.x < d.x1) { q.m = 1; s.events.push({ k: 'flood' }); }
    if (q.m === 1) q.y = Math.max(d.y1, q.y - d.rate); else if (q.m === 2) q.y = Math.min(d.y0, q.y + 2.4);
    if (q.m < 2 && struck(h, d.x, d.y, 8, 50)) { q.m = 2; s.events.push({ k: 'valve', i, x: d.x, y: d.y }); }
    if (h.x > d.x0 && h.x < d.x1 && h.y > q.y + 20 && q.y < d.y0) { s.events.push({ k: 'splash' }); comeBack(L, s, 'fall'); return true; }
  }
  for (const d of L.rotors) {
    if (Math.abs(d.x - h.x) > d.r + 20 || h.safe) continue;
    for (let i = 0; i < d.n && !h.safe; i++) for (const up of [8, 24, 40]) {
      const a = bladeAt(d, i, s.t), dx = h.x - d.x, dy = h.y - up - d.y, along = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
      if (along > 14 && along < d.r + 4 && off < 13) { hurt(s, h.x < d.x ? -1 : 1); break; }
    }
  }
  for (const d of L.sparks) if (Math.abs(h.x - d.x) < 16 && h.y > d.y0 && h.y - HERO.tall < d.y1 && current(d, s.t) === 2) hurt(s, h.x < d.x ? -1 : 1);
  const w = L.wires[h.wire]; if (w?.live && !h.safe && current(w.live, s.t) === 2) hurt(s, Math.sign(h.wv) || 1);
  return false;
}
export const bladeAt = (d, i, t) => (t / d.period + i / d.n) * 2 * Math.PI;

// ---- snow, cold and ice -----------------------------------------------------------------------------------------------

function weather(L, s) {
  const h = s.hero;
  // the pole throws the snow in front of her aside
  if (h.swing > 3 && h.swing < 14) L.drifts.forEach((d, i) => { const q = ((d.x0 + d.x1) / 2 - h.x) * h.face; if (!s.dug[i] && q > -18 && q < 56 && Math.abs(d.y - h.y) < 30) { s.dug[i] = 1; s.events.push({ k: 'dig', x: (d.x0 + d.x1) / 2, y: d.y }); } });
  if (L.cold) {
    const warm = L.stoves.some((q) => Math.abs(q.x - h.x) < 3 * T && Math.abs(q.y - h.y) < 3 * T);
    h.heat = Math.min(1, h.heat + (warm ? 0.025 : -1 / (60 * L.cold)));
    if (h.heat <= 0) { h.heat = 0.3; h.hp--; s.events.push({ k: 'chill' }); }
  }
  L.icicles.forEach((d, i) => {
    const q = s.ice[i];
    if (q.n < 0) { q.n++; if (!q.n) q.y = d.y; return; } // growing back
    if (!q.n) { if (Math.abs(h.x + h.vx * 12 - d.x) < 30 && h.y > d.y && h.y < d.y + 13 * T) { q.n = 1; q.v = 0; s.events.push({ k: 'crack', x: d.x }); } return; }
    if (++q.n < 24) return;
    q.v = Math.min(10, q.v + 0.5); q.y += q.v;
    let stop = support(L, d.x); for (const b of L.blocks) if (shut(s, b) && d.x > b.x0 && d.x < b.x1 && b.y0 > d.y) stop = Math.min(stop, b.y0);
    if (hitBy(h, d.x, q.y + 34, 5, 34)) { hurt(s, h.x < d.x ? -1 : 1); q.n = -200; } else if (q.y + 30 > stop || q.y > s.floor) { q.n = -200; s.events.push({ k: 'shatter', x: d.x, y: Math.min(stop, s.floor) }); }
  });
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
    } else if (d.kind === 'stoat') {
      if (m.mode === 0) { if (m.n > 40 && Math.abs(h.x - m.x) < 4.4 * T && Math.abs(h.y - m.y) < 3 * T) { m.mode = 1; m.n = 0; m.dir = h.x > m.x ? 1 : -1; } continue; }
      if (m.mode === 1) { if (m.n > 24) { m.mode = 2; m.n = 0; m.fx = m.x; m.tx = Math.max(d.x - 5 * T, Math.min(d.x + 5 * T, h.x + h.vx * 16 + m.dir * T)); s.events.push({ k: 'leap', x: m.x, y: m.y }); } continue; } // the snow stirs first
      if (m.mode === 2) { const k = m.n / 40; m.x = m.fx + (m.tx - m.fx) * k; m.y = d.y - 76 * 4 * k * (1 - k); if (k >= 1) { m.y = d.y; m.mode = 3; m.n = 0; } } else if (m.n > 46) { m.mode = 0; m.n = 0; continue; }
      beat(s, m, i, 13, 18);
    } else if (d.kind === 'swift') {
      const k = (m.n + d.at) / d.period * 2 * Math.PI, x = d.x + Math.sin(k) * d.span;
      m.dir = x >= m.x ? 1 : -1; m.x = x; m.y = d.y + Math.sin(k * 2) * d.rise;
      beat(s, m, i, 12, 18);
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
  if (h.vy > 0.5 && h.wire < 0 && h.hang < 0 && h.y < m.y - tall * 0.3) {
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

// The Toll. A heron stands at one end of the bridge. It lays its neck along the deck and runs its beak from end to end, or
// stabs at her if she hangs about on a rope. Either way it then has to swallow with its head up, and a good swing from a
// rope knocks into it. After each knock it crosses to the other end. b.x, b.y is the head; b.bx, b.by the shoulders.
const STAND = 1.6, HIGH = 6.6, GULP = 4.6;
const perch = (A) => ({ hp: 3, side: 1, x: A.x1 - (STAND + 1) * T, y: A.y - HIGH * T, bx: A.x1 - STAND * T, by: A.y - 3.4 * T, mode: 'wait', n: 0, aim: 0, aimY: 0, fx: 0, fy: 0, low: 0, dir: -1 });
function heron(L, s) {
  const b = s.boss, h = s.hero, A = L.arena;
  b.n++;
  if (b.mode === 'gone') return;
  if (b.mode === 'wait') { if (h.x > A.x0 + 3 * T) { b.mode = 'watch'; b.n = 0; s.events.push({ k: 'boss' }); } return; }
  const hard = 3 - b.hp, home = (side) => (side > 0 ? A.x1 - STAND * T : A.x0 + STAND * T);
  const go = (mode) => { b.mode = mode; b.n = 0; b.fx = b.x; b.fy = b.y; };
  const to = (x, y, k) => { b.x += (x - b.x) * k; b.y += (y - b.y) * k; };
  const hits = (wide, tall) => { if (hitBy(h, b.x, b.y + tall / 2, wide, tall)) hurt(s, -b.side); };
  b.dir = -b.side;
  if (b.mode === 'watch') {
    to(b.bx - b.side * 1.1 * T, A.y - HIGH * T + Math.sin(b.n / 18) * 6, 0.09);
    if (b.n > 96 - hard * 18) {
      if (h.hang >= 0 && b.low) { b.low = 0; go('eye'); s.events.push({ k: 'call' }); } else { b.low = 1; go('lower'); s.events.push({ k: 'call' }); }
    }
  } else if (b.mode === 'lower') { // the neck folds and the beak comes down to the boards
    to(b.bx - b.side * 1.5 * T, A.y - 17, 0.14);
    if (b.n > 46 - hard * 5) go('lance');
  } else if (b.mode === 'lance') {
    const end = b.side > 0 ? A.x0 + 1.2 * T : A.x1 - 1.2 * T, k = Math.min(1, b.n / (26 - hard * 3));
    b.x = b.fx + (end - b.fx) * k; b.y = A.y - 17;
    hits(20, 26);
    if (k === 1) { go('draw'); s.events.push({ k: 'thud', x: b.x }); }
  } else if (b.mode === 'eye') { // it looks up at the rope she is on, and marks the spot
    to(b.bx - b.side * 0.6 * T, A.y - 6 * T, 0.12);
    if (b.n < 24) { b.aim = h.x; b.aimY = h.y - 24; }
    if (b.n > 44 - hard * 5) go('stab');
  } else if (b.mode === 'stab') {
    const k = Math.min(1, b.n / 11);
    b.x = b.fx + (b.aim - b.fx) * k; b.y = b.fy + (b.aimY - b.fy) * k;
    hits(14, 24);
    if (k === 1 && b.n > 16) go('draw');
  } else if (b.mode === 'draw') {
    to(b.bx - b.side * 2.5 * T, A.y - GULP * T, 0.12);
    if (b.n > 34) go('gulp');
  } else if (b.mode === 'gulp') {
    to(b.bx - b.side * 2.5 * T, A.y - GULP * T + Math.sin(b.n / 7) * 5, 0.2);
    const close = Math.abs(h.x - b.x) < 36 && Math.abs(h.y - 26 - b.y) < 46;
    if ((h.hang >= 0 && close && Math.abs(h.vx) > 2) || (h.hang < 0 && struck(h, b.x, b.y + 16, 16, 34))) {
      b.hp--; go(b.hp ? 'cross' : 'gone'); b.low = 0;
      s.events.push({ k: b.hp ? 'hit' : 'beaten', x: b.x, y: b.y + 30 });
      if (h.hang >= 0) s.ropes[h.hang].v *= -0.7;
      if (b.hp === 1 && s.cells.length) s.cells[s.cells.length - 1] = 0;
    } else if (b.n > 170 - hard * 25) go('watch');
  } else if (b.mode === 'cross') { // over the top of the bridge to the other end
    if (b.n === 30) b.side = -b.side;
    const k = Math.max(0, Math.min(1, (b.n - 24) / 80)), from = home(-b.side), e = k * k * (3 - 2 * k);
    if (b.n > 30) { b.bx = from + (home(b.side) - from) * e; b.by = A.y - 3.4 * T - Math.sin(e * Math.PI) * 5.5 * T; }
    to(b.bx - b.side * T, b.by - 3 * T, 0.2);
    if (b.n > 120) { b.bx = home(b.side); b.by = A.y - 3.4 * T; go('watch'); }
  }
}

// The Auditor. An owl sits over the floor and counts aloud with its back turned, then turns its head. Anything that moves
// while it looks, it goes for. Three lamps stand on the floor, and each one she knocks on with the pole dazzles it.
const COUNTS = [3, 4, 2, 5, 3, 2];
export const TICK = 34; // steps between one hoot and the next, before it starts to hurry
const roost = (A) => ({ hp: 3, x: (A.x0 + A.x1) / 2, y: A.y - 5.9 * T, mode: 'wait', n: 0, aim: 0, aimY: 0, fx: 0, fy: 0, on: 0, turn: 0, count: 3, dir: -1 });
function owl(L, s) {
  const b = s.boss, h = s.hero, A = L.arena, hard = 3 - b.hp, home = { x: (A.x0 + A.x1) / 2, y: A.y - 5.9 * T }, tick = TICK - hard * 5;
  b.n++;
  if (b.mode === 'gone') return;
  if (b.mode === 'wait') { if (h.x > A.x0 + 2.5 * T) { b.mode = 'away'; b.n = 0; s.events.push({ k: 'boss' }); } return; }
  const go = (mode) => { b.mode = mode; b.n = 0; b.fx = b.x; b.fy = b.y; };
  for (let i = 0; i < A.posts.length; i++) if (!(b.on >> i & 1) && h.ground && struck(h, A.posts[i], A.y, 8, 60)) {
    b.on |= 1 << i; b.hp--; go(b.hp ? 'dazzle' : 'gone'); s.events.push({ k: b.hp ? 'hit' : 'beaten', x: A.posts[i], y: A.y - 40 });
    if (b.hp === 1 && s.cells.length) s.cells[s.cells.length - 1] = 0;
    return;
  }
  if (b.mode === 'away') {
    if (b.n % tick === 1 && b.n < b.count * tick) s.events.push({ k: 'hoot', n: Math.floor(b.n / tick) });
    if (b.n >= b.count * tick) go('turn');
  } else if (b.mode === 'turn') { if (b.n > 20) go('look'); } else if (b.mode === 'look') {
    if (b.n > 6 && (Math.abs(h.vx) > 0.5 || !h.ground || h.swing) && !h.safe) { b.aim = h.x; b.aimY = h.y - 8; go('swoop'); s.events.push({ k: 'call' }); } else if (b.n > 62) { b.count = COUNTS[++b.turn % COUNTS.length]; go('away'); }
  } else if (b.mode === 'swoop') {
    const k = Math.min(1, b.n / (34 - hard * 4)); b.dir = b.aim < b.fx ? -1 : 1;
    b.x = b.fx + (b.aim - b.fx) * k; b.y = b.fy + (b.aimY - b.fy) * k * k;
    if (hitBy(h, b.x, b.y + 8, 20, 40)) hurt(s, b.dir);
    if (k === 1) go('rise');
  } else if (b.mode === 'rise') {
    const k = Math.min(1, b.n / 50), e = k * k * (3 - 2 * k); b.x = b.fx + (home.x - b.fx) * e; b.y = b.fy + (home.y - b.fy) * e;
    if (b.n < 8 && hitBy(h, b.x, b.y + 8, 18, 36)) hurt(s, b.dir);
    if (k === 1) { b.count = COUNTS[++b.turn % COUNTS.length]; go('away'); }
  } else if (b.mode === 'dazzle') { const k = Math.min(1, b.n / 40); b.x = b.fx + (home.x - b.fx) * k; b.y = b.fy + (home.y - b.fy) * k; if (b.n > 90) { b.count = COUNTS[++b.turn % COUNTS.length]; go('away'); } }
}

// The Collector. The first magpie of all, who has the valley's copper in its nest. It calls, then sweeps the floor from one
// side to the other. Two coils stand in its way. A knock on a coil's breaker charges it, and if the bird flies through a
// live coil it drops, and only then can the pole hurt it. The later it gets, the more sweeps it makes in a row.
export const CHARGE = 20; // steps between the knock and the spark
const side = (A, d) => (d < 0 ? A.x0 + 1.6 * T : A.x1 - 1.6 * T);
const nest = (A) => ({ hp: 3, x: side(A, 1), y: A.y - 7 * T, mode: 'wait', n: 0, dir: -1, fx: 0, fy: 0, hot: 0, coil: 0, pass: 0 });
function collector(L, s) {
  const b = s.boss, h = s.hero, A = L.arena, hard = 3 - b.hp, up = A.y - 7 * T;
  b.n++;
  if (b.mode === 'gone') return;
  if (b.mode === 'wait') { if (h.x > A.x0 + 3 * T) { b.mode = 'perch'; b.n = 0; s.events.push({ k: 'boss' }); } return; }
  const go = (mode) => { b.mode = mode; b.n = 0; b.fx = b.x; b.fy = b.y; };
  if (b.hot) b.hot--;
  else A.boxes.forEach((x, i) => { if (!b.hot && struck(h, x, A.y, 8, 50)) { b.hot = 110 + CHARGE; b.coil = i; s.events.push({ k: 'charge', x }); } });
  const live = b.hot > 0 && b.hot <= 110, coil = A.posts[b.coil];
  if (live && Math.abs(h.x - coil) < 18 && h.y > A.y - 4 * T) hurt(s, h.x < coil ? -1 : 1);
  if (b.mode === 'perch') { b.dir = b.x < (A.x0 + A.x1) / 2 ? 1 : -1; if (b.n > 80 - hard * 16) { b.pass = 0; go('call'); s.events.push({ k: 'call' }); } } else if (b.mode === 'call') { if (b.n > 36 - hard * 6) go('sweep'); } else if (b.mode === 'sweep') {
    const k = Math.min(1, b.n / (92 - hard * 10)), to = side(A, b.dir), low = Math.min(1, Math.min(k, 1 - k) / 0.24);
    b.x = b.fx + (to - b.fx) * k; b.y = up + (A.y - 6 - up) * low * low * (3 - 2 * low);
    if (live && Math.abs(b.x - coil) < 20 && b.y > A.y - 4 * T) { go('down'); s.events.push({ k: 'zap', x: b.x, y: b.y }); return; }
    if (hitBy(h, b.x, b.y, 15, 32)) hurt(s, b.dir);
    if (k === 1) { b.dir = -b.dir; if (++b.pass <= hard) { go('call'); s.events.push({ k: 'call' }); } else go('perch'); }
  } else if (b.mode === 'down') {
    b.y = Math.min(A.y, b.y + 6);
    if (struck(h, b.x, b.y, 18, 34)) { b.hp--; go(b.hp ? 'up' : 'gone'); s.events.push({ k: b.hp ? 'hit' : 'beaten', x: b.x, y: b.y }); if (b.hp === 1 && s.cells.length) s.cells[s.cells.length - 1] = 0; } else if (b.n > 130) go('up');
  } else if (b.mode === 'up') {
    const k = Math.min(1, b.n / 46), e = k * k * (3 - 2 * k), to = side(A, b.fx < (A.x0 + A.x1) / 2 ? -1 : 1); b.x = b.fx + (to - b.fx) * e; b.y = b.fy + (up - b.fy) * e; if (k === 1) go('perch');
  }
}
