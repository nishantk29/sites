// The rules of On the Hour, a sixtieth of a second at a time. Bas always runs to the right. There are two buttons, Jump and
// Tuck, and one thing to run out of: the seconds on the watch. No drawing, sound or clock in here, so a test can play it.
import { height, lean, roadsAt, street } from './track.js';

export const DT = 1 / 60, G = 27, BASE = 9.5, TOP = 27, JUMP = 11.8, TALL = 1.75, SMALL = 0.95;
const TURN = Math.PI * 2;
export const press = (o = {}) => ({ jump: false, tuck: false, ...o });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function begin(L, from = {}) {
  const n = Math.min(from.clock || 0, L.clocks.length - 1), c = L.clocks[n];
  return {
    t: from.t || 0, time: from.time || 0, falls: from.falls || 0, knocks: from.knocks || 0, spent: from.spent || 0,
    mode: 'run', x: c.x, y: c.y, vx: 7, vy: 0, v: 7, path: under(L, c.x, c.y), tuck: false, buffer: 0, coyote: 0, held: false, rise: false, safe: 0, daze: 0, wait: 0, skip: 0,
    secs: (from.secs ?? (L.onlyWatch && n ? c.left : c.gives)) * 60, clock: n, door: Uint8Array.from(L.doors, (_, i) => (from.door?.includes(i) ? 1 : 0)), tick: new Uint8Array(L.ticks.length), broke: new Uint8Array(L.carts.length),
    loose: [], cracked: {}, flood: L.floods.map((f) => (f.x < c.x && f.to > c.x ? c.x - 24 : null)), at: -1, a: 0, w: 0, laps: 0, done: 0, events: [],
  };
}
export const clone = (s) => ({ ...s, door: s.door.slice(), tick: s.tick.slice(), broke: s.broke.slice(), loose: s.loose.map((q) => ({ ...q })), cracked: { ...s.cracked }, flood: s.flood.slice(), events: [] });
// what is worth saving: the last clock passed, what the watch said there, and the doors reached
export const keep = (s) => ({ clock: s.clock, secs: Math.max(0, Math.round(s.saved ?? s.secs / 60)), time: s.time, falls: s.falls, knocks: s.knocks, door: [...s.door.keys()].filter((i) => s.door[i]) });

function under(L, x, y) { let best = null, d = 1.2; for (const p of roadsAt(L, x)) if (x >= p.x0 && x <= p.x1) { const q = Math.abs(height(p, x) - y); if (q < d) { d = q; best = p; } } return best ? best.n : -1; }
const tell = (s, k, o = {}) => s.events.push({ k, x: s.x, y: s.y, ...o });

// where moving things are at a given sixtieth
export const cartAt = (c, t) => (c.go ? c.x + Math.sin(t / c.go.period * TURN + (c.go.phase || 0)) * c.go.far : c.x);
export const hookAngle = (h, t) => h.amp * Math.sin((t / h.period + h.phase) * TURN);
export const hookAt = (h, a) => ({ x: h.x + h.len * Math.sin(a), y: h.y - h.len * Math.cos(a) });
export const notch = (w, t) => ((t / w.period + w.phase) % 1) * TURN;
export const opens = (w, t, a) => { let d = Math.abs(notch(w, t) - a) % TURN; if (d > Math.PI) d = TURN - d; return d < 0.62; };
export const quarter = (q, t) => ((t / q.period + q.phase) * 4) % 1; // a revolving door shows its opening when this is near 0
export const gone = (s, p) => p.kind === 'glass' && s.cracked[p.n] !== undefined && s.t - s.cracked[p.n] > 64;

export function step(L, s, input) {
  s.events.length = 0; s.t++;
  const tapped = input.jump && !s.held; s.held = input.jump; if (tapped) s.buffer = 8; else if (s.buffer) s.buffer--;
  if (s.safe) s.safe--; if (s.skip) s.skip--; if (s.coyote) s.coyote--; if (s.daze) s.daze--;
  if (s.mode === 'lost') { if (++s.wait >= 60) back(L, s); return s; }
  if (s.done) { s.done++; s.v = Math.max(0, s.v * 0.955 - 0.02); s.x += s.v * DT; const p = L.paths[s.path]; if (p) s.y = height(p, s.x); s.vx = s.v; return s; }
  s.time++; s.secs--;
  s.tuck = input.tuck && (s.mode === 'run' || s.mode === 'air');
  const x0 = s.x, y0 = s.y;
  MODES[s.mode](L, s, input);
  if (s.mode === 'run' || s.mode === 'air') machines(L, s, x0);
  meet(L, s, x0, y0);
  water(L, s); spilt(L, s);
  if (s.mode !== 'lost' && s.secs <= 0) { s.secs = 0; lose(s, 'stopped'); }
  if (s.mode === 'run' && s.x >= L.end.x && Math.abs(s.y - L.end.y) < 4) { s.done = 1; tell(s, 'done'); }
  return s;
}

const MODES = {
  run(L, s, input) {
    const p = L.paths[s.path], m = lean(p, s.x), c = 1 / Math.hypot(1, m), sin = m * c, legs = p.kind === 'wet' ? 0.3 : p.kind === 'rail' ? 0 : 1, uphill = sin > 0;
    let a = -G * sin * (s.tuck ? 1 : p.kind === 'wet' || p.kind === 'rail' ? 0.9 : uphill ? 0.3 : 0.32);
    if (s.tuck) a -= 0.35 + 0.0075 * s.v * s.v;
    else { a -= 0.004 * s.v * s.v; if (s.v < BASE) a += (s.daze ? 5 : 11) * legs * (1.1 - s.v / BASE); else a -= (s.v - BASE) * 0.38 * legs; }
    if (p.push) a += clamp(p.push + BASE - s.v, -4, 12) * (s.tuck ? 1.4 : 1);
    s.v = clamp(s.v + a * DT, s.tuck ? 3.5 : p.kind === 'rail' ? 8 : 4, TOP);
    s.x += s.v * c * DT;
    if (s.buffer) { hop(s, s.v * c - sin * 0.6, s.v * sin + JUMP * c); return; }
    if (s.x > p.x1) {
      const y = height(p, p.x1), q = roadsAt(L, s.x).find((r) => r !== p && s.x >= r.x0 && s.x <= r.x1 && Math.abs(height(r, s.x) - y) < 0.5 && !gone(s, r));
      if (q) { if (q.kind !== p.kind) tell(s, 'ground', { kind: q.kind }); s.path = q.n; s.y = height(q, s.x); touch(s, q); return; }
      off(s, s.v * c, s.v * sin); s.coyote = 7; return;
    }
    const y = height(p, s.x), m2 = lean(p, s.x), c2 = 1 / Math.hypot(1, m2);
    // the ground drops away faster than he can fall: he takes off, unless he is tucked, which keeps him down
    if (s.v * (sin - m2 * c2) > G * DT * (s.tuck ? 3 : 1.15)) { off(s, s.v * c, s.v * sin); s.y = Math.max(y, s.y + s.vy * DT); return; }
    s.y = y; s.vx = s.v * c2; s.vy = s.v * m2 * c2;
    if (gone(s, p)) { tell(s, 'fell'); off(s, s.vx, 0); s.skip = 20; }
  },
  air(L, s, input) {
    if (s.buffer && s.coyote) { hop(s, s.vx, JUMP + Math.max(0, s.vy)); return; }
    if (s.vy <= 0) s.rise = false;
    if (s.rise && !input.jump) { s.vy = Math.min(s.vy, Math.max(4.6, s.vy * 0.62)); s.rise = false; }
    const x0 = s.x, y0 = s.y;
    s.vy -= G * (s.tuck ? 1.9 : s.vy > 0 ? 0.9 : 1.05) * DT; s.vy = Math.max(s.vy, s.tuck ? -32 : -24);
    if (s.vx < BASE) s.vx += 4 * DT;
    for (const v of L.vents) if (!s.tuck && s.x > v.x && s.x < v.x + v.w && s.y > v.y - 1 && s.y < v.y + v.tall) { const want = v.power * Math.sqrt(1 - Math.max(0, s.y - v.y) / v.tall); if (s.vy < want) { if (s.vy < 0) tell(s, 'lifted'); s.vy += (want - s.vy) * 0.16; } }
    s.x += s.vx * DT; s.y += s.vy * DT;
    let land = null, high = -1e9;
    for (const p of roadsAt(L, s.x)) {
      if (s.x < p.x0 || s.x > p.x1 || gone(s, p) || (s.skip && p.kind === 'glass')) continue;
      const y = height(p, s.x);
      if (s.y <= y && y0 >= height(p, Math.max(p.x0, x0)) - 0.05 && x0 >= p.x0 - 0.001 && y > high) { land = p; high = y; }
      else if (x0 < p.x0 && s.y < y && !(p.thin && s.y < y - 1.8)) { // he meets the front of it
        const up = y - s.y;
        if (up < 0.7) { land = p; high = y; } else if (up < 3.4 && y0 < y) { s.x = p.x0 + 0.05; s.mode = 'climb'; s.a = s.y; s.w = y; s.wait = 0; s.path = p.n; tell(s, 'grab'); return; } else if (!p.bridge) { s.x = p.x0 - 0.05; s.vx = 0; if (s.vy > 0) s.vy = 0; } // a high road is a bridge, and he passes under it
      }
    }
    if (!land) { if (s.y < street(L, s.x)) lose(s, 'fell'); return; }
    const m = lean(land, s.x), c = 1 / Math.hypot(1, m), v = (s.vx + s.vy * m) * c, hard = Math.abs(s.vy - s.vx * m) * c;
    s.y = high; s.v = clamp(v, 4, TOP); s.vx = s.v * c; s.vy = s.v * m * c; s.mode = 'run'; s.path = land.n; s.coyote = 0;
    tell(s, 'land', { hard, kind: land.kind, clean: v > Math.hypot(s.vx, s.vy) * 0.97 && m < -0.12 }); touch(s, land);
  },
  // hands on the edge and over: slow, but never the end of a run
  climb(L, s) {
    const up = s.w - s.a, n = 12 + up * 11; s.wait++; s.y = s.a + up * Math.min(1, s.wait / n); s.vx = s.vy = 0;
    if (s.wait >= n) { s.mode = 'run'; s.y = s.w; s.v = 5; s.x += 0.1; }
  },
  // inside a turning gear wheel: he runs round until the notch is where he is
  wheel(L, s) {
    const w = L.wheels[s.at], high = w.high * Math.PI / 180, a0 = s.a;
    s.v = clamp(s.v + ((15 - s.v) * 0.8 - G * Math.sin(s.a) * 0.22) * DT, 11, TOP); s.a += s.v / (w.r - 0.1) * DT;
    const lap = Math.floor(s.a / TURN), was = Math.floor(a0 / TURN);
    s.x = w.x + w.r * Math.sin(s.a); s.y = w.y + w.r - w.r * Math.cos(s.a); s.vx = s.v * Math.cos(s.a); s.vy = s.v * Math.sin(s.a);
    if (a0 % TURN < high && (s.a % TURN >= high || lap > was) && opens(w, s.t, high)) { s.mode = 'air'; s.vx = 24 * Math.cos(high); s.vy = 24 * Math.sin(high); s.rise = false; s.skip = 30; s.path = -1; tell(s, 'thrown', { high: true }); return; }
    if (lap > was) { s.laps++; if (opens(w, s.t, 0) || s.laps > 2) { s.mode = 'run'; s.x = w.x + 0.1; s.y = w.y; s.path = under(L, s.x, s.y); s.v = Math.max(s.v, 16); s.skip = 30; tell(s, 'thrown', { high: false }); } }
  },
  hook(L, s) {
    const h = L.hooks[s.at]; s.w -= G * 0.62 / h.len * Math.sin(s.a) * DT; s.w *= Math.abs(s.a) > 1.1 ? 0.9 : 1; s.a = clamp(s.a + s.w * DT, -1.25, 1.25);
    if (Math.abs(s.a) < 0.05 && Math.abs(s.w) < 1.5) s.w = Math.sign(s.w || 1) * 1.5;
    const q = hookAt(h, s.a); s.x = q.x; s.y = q.y - 1.95; s.vx = s.w * h.len * Math.cos(s.a); s.vy = s.w * h.len * Math.sin(s.a);
    if (s.buffer) { hop(s, Math.max(8, s.vx + 3), Math.max(7, s.vy * 0.8 + 8)); s.skip = 30; }
  },
  lift(L, s) {
    const q = L.lifts[s.at], top = q.y + q.floors.at(-1); s.y = Math.min(top, s.y + q.speed * DT); s.x = q.x + 1.2; s.vx = s.vy = 0;
    const floor = q.floors.map((f) => q.y + f).find((f) => Math.abs(f - s.y) < 0.75);
    if (s.y >= top || (s.buffer && floor !== undefined)) { s.y = floor ?? top; s.buffer = 0; s.x = q.x + 2.6; s.path = under(L, s.x, s.y); s.mode = s.path < 0 ? 'air' : 'run'; s.v = s.vx = 9; s.skip = 40; tell(s, 'out'); }
  },
  // a revolving door: press Jump as the opening comes round to be flung out, or wait to be let out
  spin(L, s) {
    const q = L.spins[s.at], now = quarter(q, s.t); s.wait++; s.x = q.x + 1.2; s.vx = s.vy = 0;
    const flung = s.buffer && s.wait > 6 && (now < 0.24 || now > 0.8);
    if (flung || (s.wait > 25 && now < 0.05)) { s.buffer = 0; s.x = q.x + 2.6; s.path = under(L, s.x, s.y); s.mode = 'run'; s.v = s.vx = flung ? 23 : 10; s.skip = 40; tell(s, flung ? 'flung' : 'out'); }
  },
};
const off = (s, vx, vy) => { s.mode = 'air'; s.vx = vx; s.vy = vy; s.path = -1; s.rise = false; };
function hop(s, vx, vy) { off(s, vx, vy); s.rise = true; s.buffer = 0; s.coyote = 0; tell(s, 'jump'); }
const touch = (s, p) => { if (p.kind === 'glass' && s.cracked[p.n] === undefined) { s.cracked[p.n] = s.t; tell(s, 'crack', { n: p.n }); } };

function machines(L, s, x0) {
  if (s.skip) return;
  const enter = (list, high = 1.2) => list.findIndex((q) => x0 < q.x && s.x >= q.x && s.y > q.y - 0.8 && s.y < q.y + (s.mode === 'air' ? high : 0.8));
  let i = enter(L.wheels, 2.6); if (i >= 0) { s.v = Math.max(12, Math.hypot(s.vx, s.vy)); Object.assign(s, { mode: 'wheel', at: i, a: 0, laps: 0, path: -1 }); tell(s, 'wheel'); return; }
  i = enter(L.lifts, 2.4); if (i >= 0) { Object.assign(s, { mode: 'lift', at: i, path: -1, y: L.lifts[i].y, buffer: 0 }); tell(s, 'lift'); return; }
  i = enter(L.spins, 2.6); if (i >= 0) { Object.assign(s, { mode: 'spin', at: i, path: -1, y: L.spins[i].y, buffer: 0, wait: 0 }); tell(s, 'spin'); return; }
  if (s.mode !== 'air') return;
  i = L.hooks.findIndex((h) => { const q = hookAt(h, hookAngle(h, s.t)); return Math.hypot(q.x - s.x, q.y - s.y - 1.6) < 1.5; });
  if (i >= 0) { const h = L.hooks[i], a = hookAngle(h, s.t); Object.assign(s, { mode: 'hook', at: i, a, w: clamp((s.vx * Math.cos(a) + s.vy * Math.sin(a)) / h.len, 1.4, 2.6) }); tell(s, 'hook'); }
}

function meet(L, s, x0, y0) {
  if (s.mode === 'lost') return;
  const near = (q, r) => q.x > s.x - r && q.x < s.x + r, mid = s.y + (s.tuck ? 0.5 : 0.95);
  for (let i = 0; i < L.ticks.length; i++) { const q = L.ticks[i]; if (q.x > s.x + 2) break; if (!s.tick[i] && q.x > s.x - 2 && Math.hypot(q.x - s.x, q.y - mid) < 1.25) { s.tick[i] = 1; s.secs += 60; tell(s, 'tick', { n: i }); } }
  L.doors.forEach((q, i) => { if (!s.door[i] && near(q, 2) && Math.hypot(q.x - s.x, q.y - mid) < 1.7) { s.door[i] = 1; tell(s, 'door', { n: i }); } });
  const c = L.clocks[s.clock + 1]; if (c && s.x >= c.x) { s.clock++; if (!L.onlyWatch) s.secs = Math.max(s.secs, 0) + c.gives * 60; s.saved = L.onlyWatch ? Math.max(c.left, s.secs / 60) : Math.min(s.secs / 60, c.gives + 30); tell(s, 'clock', { n: s.clock }); }
  if (s.mode !== 'run' && s.mode !== 'air') return;
  const head = s.y + (s.tuck ? SMALL : TALL);
  for (const b of L.bars) if (near(b, 0.55) && head > b.y + 1.15 && s.y < b.y + 1.15 + (b.tall || 0.5)) { knock(s, 'bar'); break; }
  for (let i = 0; i < L.carts.length; i++) {
    const q = L.carts[i]; if (s.broke[i] || Math.abs(q.x - s.x) > 14) continue;
    const x = cartAt(q, s.t); if (Math.abs(x - s.x) > q.w / 2 + 0.3 || s.y > q.y + q.tall + 0.1 || head < q.y) continue;
    if (s.mode === 'air' && s.vy <= 1 && Math.max(s.y, y0) > q.y + q.tall - 0.6) { s.y = q.y + q.tall; s.vy = s.held ? 10.5 : 8; s.vx = Math.min(TOP, s.vx + 2); s.rise = false; tell(s, 'vault', { n: i }); }
    else if (q.look === 'crate' && s.tuck) { s.broke[i] = 1; s.v *= 0.93; tell(s, 'smash', { n: i }); } else if (s.y < q.y + q.tall - 0.35) knock(s, 'cart');
  }
}
// A knock spills seconds. They hang in the air ahead for a moment, and he can snatch them back.
function knock(s, by) {
  if (s.safe) return;
  const lost = Math.min(9, Math.floor(s.secs / 120)); s.secs -= lost * 60; s.knocks++; s.safe = 80; s.daze = 40;
  for (let i = 0; i < lost; i++) s.loose.push({ x: s.x + 0.5, y: s.y + 1.2, vx: 9 + i * 1.7, vy: 5 + (i % 3) * 2.2, t: 150 });
  s.v = Math.max(5, s.v * 0.5); if (s.mode === 'air') { s.vx = Math.max(5, s.vx * 0.55); s.vy = Math.min(s.vy, 2); }
  tell(s, 'knock', { by, lost });
}
function spilt(L, s) {
  for (const q of s.loose) {
    q.t--; q.vx *= 0.965; q.vy = q.vy * 0.93 - 0.06; q.x += q.vx * DT; q.y += q.vy * DT;
    for (const p of roadsAt(L, q.x)) if (q.x >= p.x0 && q.x <= p.x1) { const y = height(p, q.x); if (q.y < y + 0.7 && q.y > y - 1.5) q.y = y + 0.7; }
    if (q.t < 138 && Math.hypot(q.x - s.x, q.y - s.y - 0.9) < 1.35) { q.t = 0; s.secs += 60; tell(s, 'snatch'); }
  }
  if (s.loose.length) s.loose = s.loose.filter((q) => q.t > 0);
}
function water(L, s) {
  L.floods.forEach((f, i) => {
    if (s.flood[i] === null) { if (s.x > f.x && s.x < f.x + 40) { s.flood[i] = f.x - 18; tell(s, 'flood'); } return; }
    if (s.x > f.to) { s.flood[i] += (s.x - 60 - s.flood[i]) * 0.02; return; }
    s.flood[i] = Math.max(s.flood[i] + f.speed * DT, s.x - 26);
    if (s.flood[i] > s.x - 0.8 && s.mode !== 'lost') { s.safe = 0; knock(s, 'water'); s.v = 15; s.vx = Math.max(s.vx, 13); s.flood[i] = s.x - 13; }
  });
}
function lose(s, why) { s.mode = 'lost'; s.wait = 0; s.falls++; tell(s, why); }
function back(L, s) {
  const c = L.clocks[s.clock], full = L.onlyWatch ? c.left ?? c.gives : c.gives + 6, secs = Math.max(full, Math.min(s.saved ?? 0, full + 24) - 5);
  const fresh = begin(L, { clock: s.clock, secs, t: s.t, time: s.time, falls: s.falls, knocks: s.knocks }), tick = s.tick, saved = s.saved;
  L.ticks.forEach((q, i) => { if (q.x > c.x) tick[i] = 0; });
  Object.assign(s, fresh, { door: s.door, tick, held: s.held, safe: 90, saved, events: s.events }); tell(s, 'back');
}
