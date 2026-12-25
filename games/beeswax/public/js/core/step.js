// The rules of Beeswax, in fixed sixtieths of a second. No drawing, no clock, no chance outside s.seed: the same
// presses always give the same night. RULES.md says all of this in words.
import { DX, DY, UP, back, beside, LANE, DOOR_A, DOOR_B, VASE, MIRROR } from './floor.js';

export const TICK = 60, KEYS = 3;
// tiles a second
export const PACE = { dull: 5.2, shine: 6.1, slide: 7.9 };
const SLOW = { armour: 3.5, bust: 5.2, moths: 3.0, skeleton: 3.4, cat: 6.6, wax: 2.5, guest: 2.0 };
const FAST = { armour: 5.0, bust: 6.6, moths: 3.0, skeleton: 4.8, cat: 8.2, wax: 3.2, guest: 2.4 };
export const HARMLESS = new Set(['wax', 'guest']);
export const COVERED = 7 * TICK, LAMP = 8 * TICK, DOOR = 7 * TICK, CASE = 100, SAFE = 110, TILT = 9 * TICK, LOST = 16 * TICK;
export const SWEEP = 6 * TICK, SWEEP_WARN = 150, SWEEP_HIT = 24;
const BUMP = 5.6;                       // a vase falls if you reach it faster than this
// more hands, more work: three or four cleaners have to go over every tile twice
export const coats = (cleaners) => (cleaners > 2 ? 2 : 1);
const WAKE = 100;                       // the first exhibit steps down this long after the start, the rest follow
const TOUCH = 0.62;

export function begin(f, { cleaners = 1, seed = 1, brisk = 1 } = {}) {
  const s = {
    t: 0, seed, brisk: brisk * (1 + 0.05 * (cleaners - 1)), coats: coats(cleaners), state: 'play', over: 0, keys: KEYS, used: 0, broken: 0, locked: 0, left: f.polish.length * coats(cleaners),
    shine: new Uint8Array(f.w * f.h), sheets: f.sheets.map(() => 1), vases: f.vases.map(() => 1), known: f.mirrors.map(() => 0),
    lamp: -1, lampT: 0, angry: 0, lost: { state: 0, t: 0 }, events: [],
    cleaners: Array.from({ length: cleaners }, (_, n) => walker(f.starts[n % f.starts.length], { n, want: -1, state: 'free', sheet: 0, safe: 0, stun: 0, run: 0, held: 0, polished: 0, freed: 0 })),
    exhibits: f.exhibits.map((e, n) => walker(e.at, { kind: e.kind, n, home: e.at, sleep: wakeAt(e, n), cover: 0, mode: 0, dash: 0, still: 0, trail: [], bones: 1 })),
  };
  for (const c of s.cleaners) polish(f, s, c.at, c);
  s.events.length = 0;
  return s;
}
const wakeAt = (e, n) => (e.kind === 'guest' ? 24 * TICK + n * 200 : WAKE + n * 210);
const walker = (at, more) => ({ at, d: -1, face: UP, p: 0, v: 0, wait: 0, ...more });
export const clone = (s) => ({
  ...s, shine: s.shine.slice(), sheets: s.sheets.slice(), vases: s.vases.slice(), known: s.known.slice(), lost: { ...s.lost }, events: [],
  cleaners: s.cleaners.map((c) => ({ ...c })), exhibits: s.exhibits.map((e) => ({ ...e, trail: e.trail.slice() })),
});
function chance(s) { s.seed = (s.seed + 0x6D2B79F5) | 0; let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ---- where things are
export const place = (f, e) => ({ x: e.at % f.w + (e.d >= 0 ? DX[e.d] * e.p : 0), y: Math.floor(e.at / f.w) + (e.d >= 0 ? DY[e.d] * e.p : 0) });
export const doorOpen = (s, kind) => (Math.floor(s.t / DOOR) % 2 === 0) === (kind === DOOR_A);
export const tiltAt = (t) => (t / TILT) * (Math.PI / 2); // the way downhill points, in turns of a quarter
export const lean = (f, s, d) => (f.tilts ? DX[d] * Math.cos(tiltAt(s.t)) + DY[d] * Math.sin(tiltAt(s.t)) : 0);
export const limit = (f) => f.time * TICK;
// The clock on the wall: midnight at the start, six at the end.
export const hour = (f, s) => Math.min(6, 6 * s.t / limit(f));

// Which part of the floor the whale's tail is over, and how far through the swing it is.
export function sweep(f, s) {
  if (!f.sweeps) return null;
  const t = s.t - 5 * TICK; if (t < 0) return null;
  const n = Math.floor(t / SWEEP) % f.sweeps.length, at = t % SWEEP;
  return { zone: f.sweeps[n], n, at, hit: at >= SWEEP_WARN && at < SWEEP_WARN + SWEEP_HIT, warn: at < SWEEP_WARN };
}
const inZone = (z, q) => q.x > z[0] - 0.5 && q.y > z[1] - 0.5 && q.x < z[2] + 0.5 && q.y < z[3] + 0.5;

export function canEnter(f, s, i, exhibit) {
  const c = f.cell[i];
  if (c === LANE) return true;
  if (c === DOOR_A || c === DOOR_B) return doorOpen(s, c);
  return c === MIRROR ? exhibit : false;
}
const go = (f, s, e, d) => d >= 0 && canEnter(f, s, beside(f, e.at, d), !!e.kind);

// ---- one sixtieth of a second. wants[n] is the way cleaner n is being asked to go, or -1.
export function step(f, s, wants = []) {
  s.events.length = 0;
  if (s.state !== 'play') { s.over++; return s; }
  s.t++;
  if (s.angry) s.angry--;
  if (s.lampT && --s.lampT === 0) { s.lamp = -1; s.events.push({ k: 'dark' }); }
  if (f.doors.length && s.t % DOOR === 0) s.events.push({ k: 'doors' });
  for (const c of s.cleaners) if (wants[c.n] >= 0) c.want = wants[c.n];
  if (s.locked) return unlock(f, s);
  for (const c of s.cleaners) cleaner(f, s, c);
  lostProperty(f, s);
  const seekers = s.cleaners.filter((c) => c.state === 'free');
  for (const e of s.exhibits) exhibit(f, s, e, seekers);
  swept(f, s);
  touching(f, s);
  if (s.left === 0) { s.state = 'won'; s.events.push({ k: 'won' }); } else if (s.t >= limit(f)) { s.state = 'late'; s.events.push({ k: 'late' }); }
  return s;
}

// ---- cleaners
function cleaner(f, s, c) {
  if (c.safe) c.safe--;
  if (c.state !== 'free') return;
  if (c.stun) { c.stun--; return; }
  if (c.wait) { c.wait--; return; }
  // turning straight back works anywhere between two tiles
  if (c.d >= 0 && c.p > 0 && c.want === back(c.d)) { c.at = beside(f, c.at, c.d); c.p = 1 - c.p; c.d = c.face = c.want; c.run = 0; c.v *= 0.6; }
  if (c.p === 0) turn(f, s, c);
  if (c.d < 0) { c.v = 0; return; }
  const here = s.shine[beside(f, c.at, c.d)]; // the tile being crossed into, so a dull stretch is one even pace
  const top = (here ? Math.min(PACE.slide, PACE.shine + c.run * 0.3) : PACE.dull) * (1 + 0.3 * lean(f, s, c.d));
  c.v += Math.max(-0.25, Math.min(0.35, top - c.v));
  c.p += c.v / TICK;
  if (c.p < 1) return;
  const over = c.p - 1;
  c.at = beside(f, c.at, c.d); c.p = 0;
  c.run = s.shine[c.at] ? c.run + 1 : 0;
  polish(f, s, c.at, c); pickUp(f, s, c);
  if (f.lift[c.at] >= 0) { ride(f, s, c); polish(f, s, c.at, c); return; }
  turn(f, s, c);
  if (c.d >= 0) c.p = over;
}
function turn(f, s, c) {
  if (c.want >= 0 && c.want !== c.d && go(f, s, c, c.want)) { if (c.d >= 0) c.v *= 0.82; c.d = c.face = c.want; c.run = 0; return; }
  if (c.d >= 0 && go(f, s, c, c.d)) return;
  if (c.d >= 0) bump(f, s, c);
  if (c.want >= 0 && c.want !== c.d) c.face = c.want;
  c.d = -1; c.run = 0;
}
function bump(f, s, c) {
  const i = beside(f, c.at, c.d), v = f.cell[i] === VASE ? f.vases.indexOf(i) : -1, m = f.cell[i] === MIRROR ? f.mirrors.indexOf(i) : -1;
  if (m >= 0 && !s.known[m]) { s.known[m] = 1; s.events.push({ k: 'mirror', at: i, n: c.n }); }
  if (v < 0 || !s.vases[v] || c.v < BUMP) return;
  s.vases[v] = 0; s.broken++; s.angry = 4 * TICK;
  const x = i % f.w, y = Math.floor(i / f.w);
  for (let b = y - 2; b <= y + 2; b++) for (let a = x - 2; a <= x + 2; a++) if (a >= 0 && b >= 0 && a < f.w && b < f.h && Math.abs(a - x) + Math.abs(b - y) < 4) dull(f, s, b * f.w + a);
  s.events.push({ k: 'smash', at: i, n: c.n });
}
function polish(f, s, i, c) {
  if (s.shine[i] === s.coats) return;
  s.shine[i]++; s.left--; c.polished++;
  s.events.push({ k: 'polish', at: i, n: c.n, d: c.d });
}
function dull(f, s, i) { s.left += s.shine[i]; s.shine[i] = 0; }
function ride(f, s, e) { e.at = f.lift[e.at]; e.wait = 26; e.p = 0; if (e.want >= 0) e.run = 0; s.events.push({ k: 'lift', at: e.at, n: e.kind ? -1 : e.n }); }
function pickUp(f, s, c) {
  const i = f.sheets.indexOf(c.at), l = f.lamps.indexOf(c.at);
  if (i >= 0 && s.sheets[i] && !c.sheet) { s.sheets[i] = 0; c.sheet = 1; s.events.push({ k: 'sheet', at: c.at, n: c.n }); }
  if (l >= 0) { if (s.lamp !== l) s.events.push({ k: 'lamp', at: c.at, n: c.n }); s.lamp = l; s.lampT = LAMP; }
}
// Something left behind turns up once half the floor shines, and is gone again if nobody fetches it.
function lostProperty(f, s) {
  const q = s.lost; if (f.lost < 0) return;
  if (q.state === 0 && s.left * 2 < f.polish.length * s.coats) { q.state = 1; q.t = LOST; s.events.push({ k: 'found', at: f.lost }); }
  if (q.state !== 1) return;
  const c = s.cleaners.find((c) => c.state === 'free' && near(f, place(f, c), { x: f.lost % f.w, y: Math.floor(f.lost / f.w) }));
  if (c) { q.state = 2; s.events.push({ k: 'lost', at: f.lost, n: c.n }); } else if (--q.t <= 0) { q.state = 3; s.events.push({ k: 'gone', at: f.lost }); }
}

// ---- exhibits
export function watched(f, e, seekers) {
  const q = place(f, e);
  return seekers.some((c) => { const p = place(f, c), x = q.x - p.x, y = q.y - p.y, far = Math.hypot(x, y); return far > 0.01 && far < 11 && (x * DX[c.face] + y * DY[c.face]) / far > 0.7; });
}
function exhibit(f, s, e, seekers) {
  if (e.sleep) { if (--e.sleep === 0) s.events.push({ k: 'wake', n: e.n, kind: e.kind }); return; }
  if (e.cover) { if (--e.cover === 0) s.events.push({ k: 'wake', n: e.n, kind: e.kind }); return; }
  if (e.wait) { e.wait--; return; }
  e.mode++;
  if (e.kind === 'bust' && watched(f, e, seekers)) { e.v = 0; e.still = 1; return; }
  e.still = 0;
  if (e.kind === 'skeleton' && e.bones < 6 && e.mode % (9 * TICK) === 0) { e.bones++; s.events.push({ k: 'bone', n: e.n }); }
  if (e.p === 0) choose(f, s, e, seekers);
  if (e.d < 0) { e.v = 0; return; }
  const kind = e.kind, on = s.shine[e.p < 0.5 ? e.at : beside(f, e.at, e.d)];
  let top = (on ? FAST : SLOW)[kind] * s.brisk * (f.brisk || 1) * (1 + 0.3 * lean(f, s, e.d));
  if (s.angry && !HARMLESS.has(kind)) top *= 1.25;
  if (kind === 'cat' && !e.dash) top = 2.4;
  e.v += Math.max(-0.4, Math.min(0.2, top - e.v));
  e.p += e.v / TICK;
  if (e.p < 1) return;
  if (kind === 'skeleton') { e.trail.unshift(e.at); if (e.trail.length > 7) e.trail.pop(); }
  e.at = beside(f, e.at, e.d); e.p = 0;
  if (s.shine[e.at] && (kind === 'wax' || (kind === 'guest' && chance(s) < 0.3))) { dull(f, s, e.at); s.events.push({ k: 'scuff', at: e.at }); }
  if (f.lift[e.at] >= 0) { ride(f, s, e); if (kind === 'skeleton') e.trail.length = 0; }
}
const ways = (f, s, e) => [0, 1, 2, 3].filter((d) => go(f, s, e, d));

// how many steps every cell is from the nearest of `goals`, for something that walks through mirrors but not shut doors
export function steps(f, s, goals, exhibit = true) {
  const far = new Int16Array(f.w * f.h).fill(-1), list = [];
  for (const g of goals) if (far[g] < 0) { far[g] = 0; list.push(g); }
  for (let n = 0; n < list.length; n++) for (let d = 0; d < 4; d++) {
    const i = list[n]; let j = beside(f, i, d);
    if (!canEnter(f, s, j, exhibit)) continue;
    // reaching a lift from here means coming out at its other end
    if (far[j] < 0) { far[j] = far[i] + 1; list.push(j); }
    if (f.lift[j] >= 0 && far[f.lift[j]] < 0) { far[f.lift[j]] = far[i] + 1; list.push(f.lift[j]); }
  }
  return far;
}
function inLine(f, s, e, seekers) {
  for (let d = 0; d < 4; d++) { let i = e.at; for (let n = 0; n < 12; n++) { i = beside(f, i, d); if (!canEnter(f, s, i, true)) break; if (seekers.some((c) => c.at === i)) return d; } }
  return -1;
}
function choose(f, s, e, seekers) {
  const all = ways(f, s, e); let open = all.filter((d) => e.d < 0 || d !== back(e.d)); if (!open.length) open = all;
  if (!open.length) { e.d = -1; return; }
  const any = () => open[Math.floor(chance(s) * open.length)], set = (d) => { e.d = e.face = d; };
  if (HARMLESS.has(e.kind) || !seekers.length) return set(any());
  const toward = (goals) => { const far = steps(f, s, goals); let best = any(), n = 1e9; for (const d of open) { const q = far[beside(f, e.at, d)]; if (q >= 0 && q < n) { n = q; best = d; } } return best; };
  const prey = seekers.map((c) => c.at);
  if (e.kind === 'armour') {
    // straight on, unless somebody is standing in plain sight down a side aisle
    const seen = inLine(f, s, e, seekers);
    if (seen >= 0 && open.includes(seen)) return set(seen);
    if (open.includes(e.d)) return;
    return set(chance(s) < 0.25 ? any() : toward(prey));
  }
  if (e.kind === 'moths') return set(toward(s.lamp >= 0 ? [f.lamps[s.lamp]] : prey));
  if (e.kind === 'cat') {
    const seen = inLine(f, s, e, seekers);
    if (seen >= 0) { if (!e.dash) s.events.push({ k: 'pounce', n: e.n }); e.dash = 1; return set(seen); }
    if (e.dash && open.includes(e.d)) return;
    e.dash = 0;
    if (e.at === e.home) { e.d = -1; return; }
    open = all; return set(toward([e.home]));
  }
  if (e.kind === 'skeleton') {
    if (e.mode % (17 * TICK) > 12 * TICK) return set(any()); // it loses the scent now and then
    // it makes for where you are going, not where you are
    const ahead = seekers.map((c) => { let i = c.at; for (let n = 0; n < 3; n++) { const j = beside(f, i, c.face); if (!canEnter(f, s, j, true)) break; i = j; } return i; });
    return set(toward(ahead.includes(e.at) ? prey : ahead));
  }
  set(toward(prey));
}

// Where each bone of the skeleton is: the skull first, then the rest along the way it came.
export function bones(f, e) {
  const head = place(f, e), out = [head];
  if (e.kind !== 'skeleton') return out;
  for (let n = 1; n < e.bones; n++) {
    const q = n * 0.8 - e.p, k = q < 0 ? -1 : Math.floor(q), a = k < 0 ? e.at : k === 0 ? e.at : e.trail[k - 1], b = k < 0 ? null : e.trail[k];
    if (a === undefined) break;
    const x = a % f.w, y = Math.floor(a / f.w);
    if (b === null) { out.push({ x: x + DX[e.d] * -q, y: y + DY[e.d] * -q }); continue; }
    if (b === undefined) { out.push({ x, y }); break; }
    const u = q - k, bx = b % f.w, by = Math.floor(b / f.w);
    out.push(Math.abs(bx - x) + Math.abs(by - y) > 1 ? { x, y } : { x: x + (bx - x) * u, y: y + (by - y) * u });
  }
  return out;
}

// ---- meeting
const near = (f, a, b, r = TOUCH) => { let x = Math.abs(a.x - b.x), y = Math.abs(a.y - b.y); x = Math.min(x, f.w - x); y = Math.min(y, f.h - y); return x * x + y * y < r * r; };
function swept(f, s) {
  const w = sweep(f, s); if (!w || !w.hit) return;
  for (const c of s.cleaners) if (c.state === 'free' && !c.stun && !c.safe && inZone(w.zone, place(f, c))) { c.stun = 80; c.safe = 80; c.v = 0; s.events.push({ k: 'swept', n: c.n }); }
}
function touching(f, s) {
  for (const c of s.cleaners) {
    if (c.state !== 'free') continue;
    const p = place(f, c);
    for (const o of s.cleaners) if (o.state === 'case' && o.held > 30 && near(f, p, place(f, o))) { o.state = 'free'; o.safe = SAFE; o.d = -1; o.want = -1; c.freed++; s.events.push({ k: 'freed', n: o.n, by: c.n }); }
    if (c.safe) continue;
    for (const e of s.exhibits) {
      if (e.sleep || e.cover) continue;
      if (!bones(f, e).some((q) => near(f, p, q))) continue;
      if (e.kind === 'guest') continue;
      if (e.kind === 'wax') { e.cover = COVERED; s.events.push({ k: 'lid', n: c.n, e: e.n }); continue; }
      if (c.sheet) { c.sheet = 0; c.safe = 20; e.cover = COVERED; e.dash = 0; s.events.push({ k: 'cover', n: c.n, e: e.n }); continue; }
      // a case needs a whole tile, so it goes on the nearer one
      if (c.p >= 0.5) c.at = beside(f, c.at, c.d);
      c.state = 'case'; c.held = 0; c.d = -1; c.p = 0; c.v = 0; c.run = 0; c.want = -1;
      s.events.push({ k: 'caught', n: c.n, e: e.n, kind: e.kind });
      break;
    }
  }
  for (const c of s.cleaners) if (c.state === 'case') c.held++;
  if (s.cleaners.some((c) => c.state === 'case') && s.cleaners.every((c) => c.state !== 'free')) s.locked = 1;
}
// Everyone is shut in. A spare key lets all of them out at the door, and the exhibits go back to their places.
function unlock(f, s) {
  if (++s.locked < CASE) return s;
  s.locked = 0;
  if (s.keys === 0) { s.state = 'shut'; s.events.push({ k: 'shut' }); return s; }
  s.keys--; s.used++;
  s.cleaners.forEach((c) => { if (c.state === 'gone') return; Object.assign(c, walker(f.starts[c.n % f.starts.length], {}), { state: 'free', want: -1, safe: SAFE, run: 0, stun: 0 }); });
  s.exhibits.forEach((e, n) => Object.assign(e, walker(e.home, {}), { sleep: e.kind === 'guest' ? Math.max(1, wakeAt(e, n) - s.t) : WAKE + n * 120, cover: 0, mode: 0, dash: 0, trail: [], bones: Math.max(1, e.bones - 2) }));
  s.sheets.fill(1); s.angry = 0;
  s.events.push({ k: 'key' });
  return s;
}

