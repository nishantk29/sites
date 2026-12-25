// Puts one moment of a lock on the canvas: where the camera hangs, what is moving, which lamps are lit.
import { painter } from './gl.js';
import { Shape, MADE as M, hex, tone, mat } from './shape.js';
import { LOOKS, METAL, linear } from './looks.js';
import { buildPlan, STEP } from './plan.js';
import { makeThings, IVORY, INK } from './things.js';
import { odo, placeFoes, cog } from './folk.js';
import { placeBoss } from './wardens.js';
import { WAYS, look, spun, grid } from '../core/logic.js';

const { move, turnX, turnY, turnZ, size, chain } = mat, near = (a, b, k) => a + (b - a) * k, soft = (t) => t * t * (3 - 2 * t);
const MARK = ['M32 12a20 20 0 1 0 .1 0z', 'M32 10 54 52H10z', 'M14 14h36v36H14z', 'M25 10h14v15h15v14H39v15H25V39H10V25h15z']; // a ring, a peak, a square and a cross

function sheet() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `700 100px Rubik, system-ui, sans-serif`;
  for (let i = 0; i < 26; i++) { g.setTransform(0.84, 0, 0, 1.2, (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 106); g.fillText(String.fromCharCode(65 + i), 0, 0); } g.setTransform(1, 0, 0, 1, 0, 0); // drawn tall, since the floor is seen at a slant
  MARK.forEach((d, k) => { const i = 26 + k; g.save(); g.translate((i % 8) * 128, Math.floor(i / 8) * 128); g.scale(2, 2); g.fill(new Path2D(d)); if (k === 0) { g.fillStyle = '#000'; g.fill(new Path2D('M32 23a9 9 0 1 0 .1 0z')); } g.restore(); }); return c;
}

// keeps the view (that reaches `half` each way) from looking far past the edge of a lock
const within = (v, half, before, after, n) => { const a = half - 0.5 - before, b = n - 0.5 + after - half; return a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)); };
export function makeStage(canvas, { calm = false } = {}) {
  const gfx = painter(canvas, sheet()); if (!gfx) return null;
  const mine = new Shape(9000); let p = null, parts = [], things = null, light = null, wide = 1, tall = 1, under = 0, cam = null, sparks = [], jolt = 0, blob = null, gears = [], hoop = null, water = null, waters = [], go = 0, level = 1, last = null, sign = null;
  const spray = (x, y, z, n, c, o = {}) => { const { up = 2, out = 2, big = 0.1, life = 1, puff = false } = o; if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n && sparks.length < 260; i++) { const a = Math.random() * 6.28, v = Math.random() * out; sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.random() * up, vz: Math.sin(a) * v, t: 1, d: (0.02 + Math.random() * 0.025) / life, s: big * (0.6 + Math.random() * 0.8), c, puff }); } };

  function load(lock) {
    for (const f of parts) gfx.drop(f); things?.drop(); p = lock; const L = LOOKS[p.lock.id], metal = METAL[p.lock.metal]; parts = buildPlan(p).map((s) => gfx.keep(s)); things = makeThings(p, gfx); const kept = new Map(); things.ease = (k, to, v) => { const a = kept.get(k) ?? to, b = a + (to - a) * v; kept.set(k, b); return b; };
    const dark = !!L.dark; light = { sun: [-0.42, 0.80, 0.43], sunCol: dark ? [0.42, 0.44, 0.62] : [1.55, 1.36, 1.10], sky: dark ? [0.15, 0.17, 0.26] : [0.26, 0.31, 0.40], low: dark ? [0.05, 0.05, 0.08] : [0.075, 0.07, 0.085], deep: linear(hex(L.deep), 1), inlay: linear(metal, 0.9), back: hex(L.deep).map((v) => v / 255), dark };
    cam = null; sign = null; sparks = []; level = p.lock.dials?.w ? 1 : 0; last = null;
    if (!blob) { blob = gfx.keep(new Shape(200).with(turnX(-Math.PI / 2)).disc(1, 0, [10, 10, 16], M.shade, { sides: 20 }).done()); hoop = gfx.keep(new Shape(800).with(turnX(-Math.PI / 2)).ring(0.94, 1.04, 0, 0.05, hex('#FFD48A'), M.glow, { steps: 56 }).done()); water = gfx.keep(new Shape(8).quad([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, -0.5], hex('#2C8FA0'), M.water, [0, 0, 1, 1])); }
    for (const g of gears) gfx.drop(g.f); gears = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // the works underneath, seen through every gap in the floor
    for (let k = 0; k < 9; k++) { const r = 2.4 + rnd() * 2.8, n = Math.round(r * 7), s = new Shape(4000); cog(s, r, n, -0.3, 0, tone(metal, 0.8), M.turned, 0.32, r * 0.72); s.lathe([[0.5, -0.4], [0.5, 0.15], [0, 0.2]], tone(metal, 0.9), M.metal, { sides: 20 }); for (let q = 0; q < 5; q++) s.with(turnY(q / 5 * Math.PI * 2)).box(0.3, -0.26, -0.16, r * 0.76, -0.06, 0.16, tone(metal, 0.7), M.metal, { e: 0.05 }).done(); gears.push({ f: gfx.keep(s), x: p.w * ((k % 3) + 0.5) / 3 + rnd() * 2 - 1, z: p.h * (Math.floor(k / 3) + 0.5) / 3 + rnd() * 2 - 1, y: -2.0 - (k % 2) * 0.7, v: (k % 2 ? 1 : -1) * 0.9 / r }); }
    waters = []; p.thing.forEach((t, i) => { if (t?.wet || t?.raft) waters.push(i); });
  }
  function resize(w, h, ratio, free = 0) { wide = w; tall = h; under = free; gfx.size(Math.round(w * ratio), Math.round(h * ratio)); }

  // ---- where a moving part has got to, as a matrix, and the turn still to go for whoever is riding on it
  function carried(s) {
    const T = s.turn, u = T ? soft(Math.min(1, T.t / T.n)) : 1, G = [], left = [];
    p.groups.forEach((g, k) => {
      const v = s.L.dials[g.dial] ?? 0, w = T?.was[g.dial] ?? v;
      if (g.high) { G[k] = move(0, near(g.high[w], g.high[v], u) * STEP, 0); left[k] = null; } else if (g.at) { const a = g.at[w] || [0, 0], b = g.at[v] || [0, 0]; G[k] = move(near(a[0], b[0], u), 0, near(a[1], b[1], u)); left[k] = w === v ? null : move((a[0] - b[0]) * (1 - u), 0, (a[1] - b[1]) * (1 - u)); }
      else { let d = (v - w) * (g.by || 1); d = ((d % 4) + 4) % 4; if (d === 3) d = -1; const end = spun(g, v) * Math.PI / 2, a = end - d * (1 - u) * Math.PI / 2, [x, y] = g.ring, round = (q) => chain(move(x, 0, y), turnY(-q), move(-x, 0, -y)); G[k] = round(a); left[k] = w === v ? null : round(a - end); }
    });
    return { G, left };
  }

  function happen(e, s) {
    const gold = [1, 0.75, 0.32], y = 0.4 + (e.x !== undefined ? floor(s, e.x, e.y) : 0), at = [e.x, y, e.y];
    if (['coin', 'label', 'pin', 'tool'].includes(e.k)) spray(...at, 16, gold, { up: 3, out: 1.6, big: 0.16 });
    if (['clang'].includes(e.k)) spray(...at, 9, [1, 0.85, 0.6], { up: 2, out: 3, big: 0.1 }); if (e.k === 'hit') { spray(...at, 12, [1, 0.6, 0.25], { up: 2.4, out: 3, big: 0.14 }); jolt = calm ? 0 : 0.35; }
    if (e.k === 'break' || e.k === 'beaten') { spray(...at, 26, gold, { up: 4, out: 3.5, big: 0.16, life: 1.4 }); spray(...at, 8, [0.6, 0.55, 0.5], { puff: true, big: 0.5, up: 1 }); jolt = calm ? 0 : 0.6; }
    if (['lever', 'post', 'clasp', 'light', 'cut', 'press'].includes(e.k) && e.x !== undefined) spray(...at, 6, gold, { up: 1.6, out: 1.2, big: 0.1 }); if (e.k === 'spent') spray(...at, 4, [1, 0.6, 0.3], { big: 0.08 });
    if (e.k === 'hurt' || e.k === 'slam' || e.k === 'thud' || e.k === 'stomp') { jolt = calm ? 0 : e.k === 'hurt' ? 0.8 : 0.5; spray(...at, 8, [0.7, 0.66, 0.6], { puff: true, big: 0.5, up: 0.8, out: 2.4 }); } if (e.k === 'settled') jolt = calm ? 0 : 0.3; if (e.k === 'again' || e.k === 'rewind') cam = null;
    if (e.k === 'won') for (let i = 0; i < 4; i++) spray(s.boss.x + i - 1.5, 1, s.boss.y, 16, gold, { up: 5, out: 3, big: 0.2, life: 2 });
  }
  // how high the floor is at a point
  function floor(s, x, y) { const c = look(p, s.L, Math.round(x), Math.round(y)); let h = c.tall * STEP; if (c.t?.wet) h -= 0.42 * (1 - level); if (c.kind === 'plate') h += 0.05; if (c.kind === 'bench') h += 0.04; return h; }

  function view(s, x, y, h, dt) {
    const b = s.boss && !s.boss.dead ? s.boss : null, port = tall > wide, half = b ? 6.7 : port ? 4.7 : 5.4, asp = wide / Math.max(1, tall - under), D = 24; let tx = x, ty = y; if (b) { const [ax, ay, aw, ah] = p.lock.arena, cx = ax + (aw - 1) / 2, cy = ay + (ah - 1) / 2; tx = near(x, cx, port ? 0.72 : 0.55); ty = near(y, cy, 0.5); }
    const lens = Math.min(D * Math.max(0.42, asp) / half, D / (b ? 6.2 : 5.2)); if (!b) { tx = within(tx, D * asp / lens, 1.2, 1.2, p.w); ty = within(ty, D / lens / 0.84, 2.4, 1.6, p.h); } if (!cam) cam = { x: tx, y: ty, h, lens }; const v = 1 - 0.90 ** dt; cam.x += (tx - cam.x) * v; cam.y += (ty - cam.y) * v; cam.h += (h - cam.h) * (1 - 0.93 ** dt); cam.lens += ((s.mode === 'turn' ? lens * 0.93 : lens) - cam.lens) * (1 - 0.95 ** dt); jolt *= 0.86 ** dt;
    const pitch = 1.0, sp = Math.sin(pitch), cp = Math.cos(pitch), X = cam.x + Math.sin(jolt * 61) * jolt * 0.10, Z = cam.y + Math.cos(jolt * 53) * jolt * 0.10, at = [X, cam.h + 0.3 + sp * D, Z + cp * D], f = [0, -sp, -cp], u = [0, cp, -sp];
    const V = new Float32Array([1, u[0], 0, 0, 0, u[1], -f[1], 0, 0, u[2], -f[2], 0, -at[0], -(u[1] * at[1] + u[2] * at[2]), f[1] * at[1] + f[2] * at[2], 1]), n = 8, z = 60, a = wide / tall, k = cam.lens * (tall - under) / tall, P = new Float32Array([k / a, 0, 0, 0, 0, k, 0, 0, 0, -under / tall, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
    return { eye: mat.mul(P, V), at, k };
  }
  // the square of the lock that the lamp overhead can see, moved in whole texels so the edges of shadows don't crawl
  function sunBox(x, y, half) { const f = light.sun.map((v) => -v), r = (() => { const l = Math.hypot(f[2], f[0]) || 1; return [-f[2] / l, 0, f[0] / l]; })(), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], step = half * 2 / 1024, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], c = [x, 0, y], cx = Math.round(dot(r, c) / step) * step, cy = Math.round(dot(u, c) / step) * step, cz = dot(f, c), k = 0.5 / half, z = 0.5 / 30; return new Float32Array([r[0] * k, u[0] * k, f[0] * z, 0, r[1] * k, u[1] * k, f[1] * z, 0, r[2] * k, u[2] * k, f[2] * z, 0, 0.5 - cx * k, 0.5 - cy * k, 0.5 - cz * z, 1]); }

  // s: the rules' state. was: where Odo stood before the last step; part: how far between them
  function draw(s, was, part, time, dt) {
    const o = s.odo, C = carried(s), list = [], clear = [], dots = [], puffs = [], lamps = [], q = grid(p, s.L); s.was = was; go += ((Math.hypot(o.x - was.x, o.y - was.y) > 0.008 ? 1 : 0) - go) * Math.min(1, dt * 0.3);
    const drain = p.lock.dials?.w, want = s.boss?.kind === 'shackle' ? s.boss.level ?? 1 : drain ? (s.L.dials.w ? 1 : 0) : 0; level += (want - level) * Math.min(1, dt * 0.05);
    s.press = new Set(); for (let j = 0; j < p.n; j++) { const i = q.from[j]; if (i >= 0 && p.base[i] === 'plate') { const x = j % p.w, y = Math.floor(j / p.w), t = p.thing[i]; if ((!t.heavy && Math.round(o.x) === x && Math.round(o.y) === y) || (s.L.bar && s.L.bar.x === x && s.L.bar.y === y) || s.L.blocks.some((b) => b.x === x && b.y === y)) s.press.add(i); } }
    const home = (i) => { const x = i % p.w, y = Math.floor(i / p.w), g = p.group[i], m = move(x, p.tall[i] * STEP, y); return g >= 0 ? chain(C.G[g], m) : m; };
    // where something is standing now, carried along if its floor is on the move. b: a block, which sits on plates
    const stand = (x, y) => { const g = q.g[Math.round(y) * p.w + Math.round(x)] ?? -1; if (g >= 0 && p.groups[g].high) return chain(move(x, p.tall[q.from[Math.round(y) * p.w + Math.round(x)]] * STEP, y), C.G[g]); const m = move(x, floor(s, x, y), y); return g >= 0 && C.left[g] ? chain(C.left[g], m) : m; };
    const shade = (x, y, r) => { const m = stand(x, y); clear.push({ f: blob, m: chain(m, move(0, 0.02, 0), size(r)), alpha: 0.5 }); }, out = { list, clear, dots, puffs, lamps, stand, shade };
    parts.forEach((f, k) => list.push({ f, m: k ? C.G[k - 1] : null })); for (const g of gears) list.push({ f: g.f, m: chain(move(g.x, g.y, g.z), turnY(calm ? 0 : time * g.v * 0.35 + (s.mode === 'turn' ? soft(s.turn.t / s.turn.n) * 0.8 * Math.sign(g.v) : 0))), flat: true });
    things.place(out, s, home, time, dt, calm); placeFoes(out, s, things, time, dt, calm); mine.clear();
    const x = near(was.x, o.x, part), y = near(was.y, o.y, part), jump = Math.hypot(o.x - was.x, o.y - was.y) > 0.6, ox = jump ? o.x : x, oy = jump ? o.y : y, m = stand(ox, oy);
    { const hy = floor(s, ox, oy); if (last === null || jump) last = hy; last += (hy - last) * Math.min(1, dt * 0.25); if ((q.g[Math.round(oy) * p.w + Math.round(ox)] ?? -1) < 0) m[13] = last; else last = m[13]; }
    let spin = 0; { const g = q.g[Math.round(oy) * p.w + Math.round(ox)] ?? -1; if (g >= 0 && C.left[g] && p.groups[g].ring) spin = 1; }
    if (!(o.hurt > 0 && s.mode === 'play' && Math.floor(o.hurt / 5) % 2)) { mine.with(chain(m, turnY(-o.a), size(1.12))); odo(mine, { walk: o.walk, moving: go, swing: o.swing, guard: o.guard, reach: o.reach, lost: s.mode === 'lost' ? s.lost : 0, has: s.L.tools }, time, calm); mine.done(); } void spin; shade(ox, oy, 0.36);
    placeBoss(out, mine, s, p, things, time, dt, calm);
    if (s.boss) { for (const r of s.boss.rings) list.push({ f: hoop, m: chain(move(r.x, 0.06, r.y), size(r.r, 1.6, r.r)), glow: 1.1 * (1 - r.r / r.far * 0.6), flat: true }); for (const d of s.boss.drops) { const v = d.t / d.n; clear.push({ f: blob, m: chain(move(d.x, 0.03, d.y), size(d.r * (0.5 + v * 0.6))), alpha: 0.5 + v * 0.4 }); list.push({ f: things.make('weightdrop', (z) => z.lathe([[0.4, 0], [0.42, 0.05], [0.36, 0.5], [0.16, 0.6], [0.2, 0.7], [0, 0.74]], hex('#59616B'), M.metal, { sides: 20 })), m: move(d.x, (1 - v * v) * 9, d.y) }, { f: hoop, m: chain(move(d.x, 0.04, d.y), size(d.r, 0.6, d.r)), glow: 0.5 + v * 0.6, flat: true }); } }
    for (const b of s.shots) { const c = b.ours ? [0.6, 0.9, 1] : b.kind === 'ink' ? [0.6, 0.4, 1] : [1, 0.5, 0.2]; const n = b.kind === 'paper' ? 'paper' : b.kind === 'shard' ? 'shard' : b.kind === 'ink' ? 'ink' : 'bolt'; list.push({ f: things.make(`s${n}`, (z) => (n === 'paper' ? z.box(-0.16, -0.012, -0.12, 0.16, 0.012, 0.12, IVORY, 0) : n === 'ink' ? z.ball(0.15, INK, M.lacquer, { sides: 12, rows: 8 }) : n === 'shard' ? z.with(turnZ(-Math.PI / 2)).lathe([[0.02, -0.16], [0.08, 0], [0, 0.2]], hex('#AEB8C1'), M.metal, { sides: 5 }).done() : z.ball(0.13, hex('#FF9A4A'), M.glow, { sides: 12, rows: 8 }))), m: chain(move(b.x, 0.42 + floor(s, b.x, b.y), b.y), turnY(-Math.atan2(b.vy, b.vx) + (n === 'paper' && !calm ? time * 9 : 0))), glow: n === 'bolt' ? 1.2 : 0.1 }); dots.push(b.x, 0.42 + floor(s, b.x, b.y), b.y, 1.1, ...c, 0.5); clear.push({ f: blob, m: chain(move(b.x, floor(s, b.x, b.y) + 0.03, b.y), size(0.2)), alpha: 0.6 }); }
    // water in the channels, and over the floor when the shackle floods its hall
    if (level > 0.02) for (const i of waters) clear.push({ f: water, m: move(i % p.w, -0.44 + level * 0.37, Math.floor(i / p.w)), alpha: 0.82 }); if (s.boss?.kind === 'shackle' && level > 0.02) { const [ax, ay, aw, ah] = p.lock.arena; clear.push({ f: things.make('flood', (z) => z.quad([-0.5, 0, ah - 0.5], [aw - 0.5, 0, ah - 0.5], [aw - 0.5, 0, -0.5], [-0.5, 0, -0.5], hex('#2C8FA0'), M.water, [0, 0, aw, ah])), m: move(ax, 0.02 + level * 0.14, ay), alpha: 0.62 }); }
    // a hint: lights along the way, and a ring round the place
    if (sign) { const { deed, path } = sign, f = calm ? 0.5 : (time * 1.6) % 1; path.forEach(([a, b], i) => { if (i) dots.push(a, floor(s, a, b) + 0.25, b, 0.75, 1, 0.85, 0.45, calm ? 0.6 : 0.35 + 0.6 * Math.max(0, Math.sin((i * 0.35 - time * 3)))); }); for (const [a, b] of [[deed.x + (deed.d >= 0 && deed.do !== 'aim' ? WAYS[deed.d][0] : 0), deed.y + (deed.d >= 0 && deed.do !== 'aim' ? WAYS[deed.d][1] : 0)]]) list.push({ f: hoop, m: chain(move(a, floor(s, a, b) + 0.06, b), size(0.45 + f * 0.35, 1.4, 0.45 + f * 0.35)), glow: 1.6 * (1 - f), flat: true }); }
    if (mine.n) list.push({ f: gfx.pour(mine), glow: light.dark ? 0.10 : 0.05 });
    sparks = sparks.filter((e) => (e.t -= e.d * dt) > 0); for (const e of sparks) { e.x += e.vx * dt / 60; e.y = Math.max(0.03, e.y + e.vy * dt / 60); e.z += e.vz * dt / 60; e.vy -= (e.puff ? 1 : 8) * dt / 60; (e.puff ? puffs : dots).push(e.x, e.y, e.z, e.s * (e.puff ? 2 - e.t : 2), e.c[0], e.c[1], e.c[2], e.t * (e.puff ? 0.35 : 1)); }
    const carry = s.L.tools.includes('lamp'), a = o.a; if (light.dark || carry) lamps.unshift([ox + Math.cos(a) * 0.3, last + 0.9, oy + Math.sin(a) * 0.3, light.dark ? (carry ? 6 : 3.6) : 3, ...[1, 0.72, 0.4].map((v) => v * (light.dark ? 2.3 : 0.5))]);
    if (s.boss && light.dark) lamps.push([s.boss.x, 1.6, s.boss.y, 5, 1.5, 0.9, 0.5]);
    lamps.sort((e, f) => Math.hypot(e[0] - ox, e[2] - oy) - Math.hypot(f[0] - ox, f[2] - oy)); const lampAt = new Float32Array(32), lampCol = new Float32Array(24); lamps.slice(0, 8).forEach((e, i) => { lampAt.set(e.slice(0, 4), i * 4); lampCol.set(e.slice(4, 7), i * 3); });
    const v = view(s, ox, oy, last, dt), [ax, ay, aw, ah] = p.lock.arena, r = Math.max(9, Math.min(17, 24 / v.k * Math.max(1, wide / tall) + 2));
    gfx.draw({ eye: v.eye, at: v.at, shade: sunBox(cam.x, cam.y, r), list, clear, dots, puffs, zoom: v.k / 2, ...light, hall: [ax + (aw - 1) / 2, ay + (ah - 1) / 2, aw / 2, ah / 2], time: time % 1000, lampAt, lampCol });
  }
  return { load, draw, size: resize, happen, point: (h) => { sign = h; }, shadows: gfx.shadows, near: () => cam };
}

