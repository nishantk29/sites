// The words a level is written in. Metres, with y going up. A level is made of roads, and a road is laid piece by piece
// from left to right: flat, slope, dip, hump, kick (a ramp that throws you), gap. Things are put down beside the last piece.
export const GAP = 0.5; // a road remembers its height every half metre

const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2;

class Road {
  constructor(L, x, y, kind = 'stone') { this.L = L; this.x = x; this.y = y; this.k = kind; this.laid = []; this.path = null; }
  // ---- ground
  #lay(n, f) {
    if (!this.path) { this.path = { n: this.L.paths.length, x0: this.x, x1: this.x, ys: [this.y], kind: this.k, ...this.o }; this.L.paths.push(this.path); this.laid.push(this.path); }
    const steps = Math.round(n / GAP), y = this.y;
    for (let i = 1; i <= steps; i++) this.path.ys.push(y + f(i / steps));
    this.x += steps * GAP; this.y = this.path.ys.at(-1); this.path.x1 = this.x;
    return this;
  }
  flat(n) { return this.#lay(n, () => 0); }
  slope(n, dy) { return this.#lay(n, (t) => dy * ease(t)); }
  dip(n, d) { return this.#lay(n, (t) => -d * (1 - Math.cos(2 * Math.PI * t)) / 2); }
  hump(n, h) { return this.dip(n, -h); }
  kick(n, h) { return this.#lay(n, (t) => h * t * t); }
  line(n, dy) { return this.#lay(n, (t) => dy * t); }
  gap(n, dy = 0) { this.path = null; this.x += n; this.y += dy; return this; }
  // from here on the ground is something else: stone, wet, rail, glass, belt. o may hold push (a belt's speed) or thin (nothing underneath)
  on(kind, o = {}) { this.path = null; this.k = kind; this.o = o; return this; }
  panes(n, len = 5, space = 0.5, dy = 0) { this.on('glass', { thin: true }); for (let i = 0; i < n; i++) this.flat(len).gap(space, dy); return this; }
  // another road, starting dx along and dy up from here
  fork(dx, dy, kind = 'stone', o = {}) { const r = new Road(this.L, this.x + dx, this.y + dy, kind); r.o = o; return r; }
  // ---- things: d is how far from the end of the last piece (minus is back along it)
  #put(list, d, o, h = 0) { this.L[list].push({ x: this.x + d, y: this.y, h, road: this, ...o }); return this; }
  door(d = 0, h = 1.1) { return this.#put('doors', d, {}, h); }
  ticks(d, n, h = 1.1, arc = 0, space = 2) { for (let i = 0; i < n; i++) this.#put('ticks', d + i * space, {}, h + arc * Math.sin(Math.PI * i / Math.max(1, n - 1))); return this; }
  // seconds that follow a jump: from a point, over dx, to a height up on the way
  arc(d, n, dx, up, dy = 0) { for (let i = 0; i < n; i++) { const t = i / (n - 1); this.L.ticks.push({ x: this.x + d + dx * t, y: this.y + 1.1 + up * 4 * t * (1 - t) + dy * t }); } return this; }
  bar(d = 0, o = {}) { return this.#put('bars', d, { look: 'beam', ...o }); }
  arch(d = 0) { return this.#put('bars', d, { look: 'arch', tall: 5 }); }
  cart(d = 0, o = {}) { return this.#put('carts', d, { w: 2.2, tall: 1.3, look: 'cart', ...o }); }
  crate(d = 0) { return this.#put('carts', d, { w: 1.1, tall: 1.1, look: 'crate' }); }
  crowd(d = 0, o = {}) { return this.#put('carts', d, { w: 2.6, tall: 1.75, look: 'crowd', ...o }); }
  clock(d = 0) { return this.#put('clocks', d, {}); }
  wheel(d = 0, o = {}) { return this.#put('wheels', d, { r: 5.5, period: 240, phase: 0, high: 62, ...o }); }
  hook(d, h, o = {}) { return this.#put('hooks', d, { len: 6, amp: 0.5, period: 200, phase: 0, fixed: true, ...o }, h); }
  vent(d, w = 4, tall = 12, power = 13) { return this.#put('vents', d, { w, tall, power }); }
  lift(d, floors, speed = 5) { return this.#put('lifts', d, { floors, speed }); }
  spin(d, o = {}) { return this.#put('spins', d, { period: 200, phase: 0, ...o }); }
  flood(d, to, speed = 13) { return this.#put('floods', d, { to: this.x + to, speed }); }
  sign(touch, keys = touch, d = 0) { return this.#put('signs', d, { touch, keys }); }
  deco(look, d = 0, o = {}) { return this.#put('deco', d, { look, ...o }); }
  end(d = 0) { return this.#put('ends', d, {}); }
}

export function level(about, build) {
  const L = { budget: 11, spare: 24, ...about, paths: [], doors: [], ticks: [], bars: [], carts: [], clocks: [], wheels: [], hooks: [], vents: [], lifts: [], spins: [], floods: [], signs: [], deco: [], ends: [] };
  build(new Road(L, 0, 0));
  for (const p of L.paths) { p.ys = Float32Array.from(p.ys); p.top = Math.max(...p.ys); p.foot = Math.min(...p.ys); }
  for (const p of L.paths) p.bridge = !!p.thin || L.paths.some((q) => q !== p && q.x0 < p.x0 + 8 && q.x1 > p.x0 - 12 && height(q, Math.max(q.x0, Math.min(q.x1, p.x0))) < p.ys[0] - 3.4);
  for (const list of ['doors', 'ticks', 'bars', 'carts', 'clocks', 'wheels', 'hooks', 'vents', 'lifts', 'spins', 'floods', 'signs', 'deco', 'ends']) for (const q of L[list]) {
    if (!q.road) continue;
    const under = q.fixed ? null : q.road.laid.find((p) => q.x >= p.x0 && q.x <= p.x1);
    q.g = under ? height(under, q.x) : q.y; q.y = q.g + q.h; delete q.road; delete q.fixed; delete q.h;
  }
  for (const list of ['ticks', 'doors', 'clocks', 'floods', 'signs']) L[list].sort((a, b) => a.x - b.x);
  L.end = L.ends[0]; L.start = { x: 3, y: height(L.paths[0], 3) };
  L.clocks.unshift({ x: L.start.x, y: L.start.y, first: true });
  // each clock gives the time a steady run to the next one takes, and some to spare
  L.clocks.forEach((c, i) => { const to = L.clocks[i + 1]?.x ?? L.end.x; c.gives = Math.round((to - c.x) / L.budget + (i ? 6 : L.spare)); });
  if (L.onlyWatch) { const all = L.clocks.reduce((n, c) => n + c.gives, 0); L.clocks.forEach((c, i) => { c.left = Math.round((L.end.x - c.x) / L.budget + L.spare / 2); c.gives = i ? 0 : all; }); }
  L.grid = new Map(); // which roads pass over each ten metres, so a step only looks at those
  for (const p of L.paths) for (let i = Math.floor((p.x0 - 1) / 10); i <= Math.floor((p.x1 + 1) / 10); i++) { if (!L.grid.has(i)) L.grid.set(i, []); L.grid.get(i).push(p); }
  return L;
}

export function height(p, x) {
  const q = Math.max(0, Math.min(p.ys.length - 1, (x - p.x0) / GAP)), i = Math.min(p.ys.length - 2, Math.floor(q)), t = q - i;
  return p.ys[i] + (p.ys[i + 1] - p.ys[i]) * t;
}
// how steep the road is, smoothed between its remembered points
export function lean(p, x) {
  const n = p.ys.length - 1, at = (i) => (p.ys[Math.min(n, i + 1)] - p.ys[Math.max(0, i - 1)]) / ((Math.min(n, i + 1) - Math.max(0, i - 1)) * GAP);
  const q = Math.max(0, Math.min(n, (x - p.x0) / GAP)), i = Math.min(n - 1, Math.floor(q)), t = q - i;
  return at(i) * (1 - t) + at(i + 1) * t;
}
const NONE = [];
export const roadsAt = (L, x) => L.grid.get(Math.floor(x / 10)) || NONE;
// falling below this is falling into the street
export function street(L, x) { let low = 1e9; for (let i = -1; i <= 1; i++) for (const p of roadsAt(L, x + i * 10)) low = Math.min(low, p.foot); return (low > 1e8 ? -1e9 : low) - 7; }
