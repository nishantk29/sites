// Puts one moment of a race on the canvas: where the camera is, how light it is, and what is near enough to draw.
import { painter } from './gl.js';
import { Shape, MADE as M, mat } from './shape.js';
import { makeCity, SQUARE } from './city.js';
import { makeCarts } from './carts.js';
import { makeThings } from './things.js';
import { lightAt } from './light.js';
import { CARTS } from '../core/carts.js';
import { spot, ground, groundKind } from '../core/track.js';

const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function makeStage(canvas, { calm = false } = {}) {
  const gfx = painter(canvas); if (!gfx) return null;
  const carts = makeCarts(gfx), blob = gfx.keep(new Shape(200).with(mat.turnX(-Math.PI / 2)).disc(1, 0, [10, 10, 16], M.shade, { sides: 20 }).done());
  let T = null, city = null, things = null, kept = new Map(), wide = 1, tall = 1, upright = false, cam = null, sparks = [], jolt = 0, spin = [], sky = 0, under = 0;
  const spray = (x, y, z, n, c, o = {}) => { const { up = 3, out = 3, big = 0.2, life = 1, puff = true, vx = 0, vz = 0 } = o; if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n && sparks.length < 320; i++) sparks.push({ x: x + (Math.random() - 0.5) * 0.4, y, z: z + (Math.random() - 0.5) * 0.4, vx: vx + (Math.random() - 0.5) * out, vy: Math.random() * up, vz: vz + (Math.random() - 0.5) * out, t: 1, d: (0.02 + Math.random() * 0.02) / life, s: big * (0.6 + Math.random() * 0.8), c, puff }); };

  function load(track) { for (const f of kept.values()) gfx.drop(f); things?.drop(); kept = new Map(); T = track; cam = null; sparks = []; spin = []; city = makeCity(T); for (const [k, s] of city.squares) { const [i, j] = k.split(',').map(Number); let lo = 1e9, hi = -1e9; for (let n = 0; n < s.n; n += 7) { const y = s.f[n * 7 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; } kept.set(k, Object.assign(gfx.keep(s), { at: [(i + 0.5) * SQUARE, (lo + hi) / 2, (j + 0.5) * SQUARE], r: Math.hypot(SQUARE * 0.75, (hi - lo) / 2) + 8 })); } city.squares.clear(); things = makeThings(T, gfx); sky = 0; }
  function size(w, h, ratio, free = 0) { wide = w; tall = h; under = free; upright = h > w; gfx.size(Math.round(w * ratio), Math.round(h * ratio)); }

  function happen(e, s, me) {
    const dust = [0.72, 0.67, 0.6], gold = [1, 0.72, 0.3], y = (e.y ?? 0) + 0.2;
    if (e.k === 'wall') { spray(e.x, y + 0.3, e.z, 8, gold, { puff: false, up: 4, out: 6, big: 0.22 }); spray(e.x, y, e.z, 6, dust, { big: 0.6 }); }
    if (e.k === 'bump') spray(e.x, y + 0.3, e.z, 6, gold, { puff: false, up: 3, out: 5, big: 0.2 });
    if (e.k === 'land') spray(e.x, y, e.z, 9, dust, { big: 0.7, up: 1.4, out: 5 });
    if (e.k === 'fall') spray(e.x, y - 1.5, e.z, 26, T.spec.look.sea || T.spec.look.canal != null ? [0.7, 0.85, 0.9] : dust, { big: 0.7, up: 8, out: 6, life: 1.4 });
    if (e.k === 'hit') spray(e.x, y + 0.7, e.z, 16, [0.93, 0.9, 0.83], { big: 0.34, up: 5, out: 7, life: 1.4 });
    if (e.k === 'squash') spray(e.x, y, e.z, 12, [0.95, 0.5, 0.12], { big: 0.26, up: 4, out: 6 });
    if (e.k === 'slip') spray(e.x, y, e.z, 12, [0.96, 0.95, 0.92], { big: 0.3, up: 3, out: 6 });
    if (e.k === 'push' && !calm) spray(e.x, y + 0.1, e.z, e.big ? 12 : 6, gold, { puff: false, up: 2, out: 4, big: 0.34 });
    if (e.k === 'back') spray(e.x, y + 0.5, e.z, 12, dust, { big: 0.7, up: 2 });
    if (['wall', 'bump', 'hit', 'land'].includes(e.k) && (e.n === me || e.m === me)) jolt = calm ? 0 : Math.min(1, (e.hard || 8) / 14);
  }

  // behind the cart and a little above it, turning a moment after it does. pose: a camera set by hand, for the pictures
  function view(c, s, dt, wideShot, pose) {
    const v = Math.hypot(c.vx, c.vz), way = v > 3 && !c.out ? turnTo(c.a, Math.atan2(c.vz, c.vx), 0.45) : c.a; if (!cam || Math.hypot(cam.x - c.x, cam.z - c.z) > 40) cam = { x: c.x, y: c.y, z: c.z, a: way, far: 0, up: 0 };
    cam.a = turnTo(cam.a, way, 1 - 0.90 ** dt); cam.x = c.x; cam.z = c.z; cam.y += (c.y - cam.y) * (1 - (c.air ? 0.93 : 0.80) ** dt); cam.far += (clamp(v / 26, 0, 1.35) - cam.far) * (1 - 0.95 ** dt); jolt *= 0.86 ** dt;
    const way1 = pose ? c.a + pose.turn : cam.a, back = pose ? pose.back : (upright ? 6.6 : 5.6) + cam.far * 1.3 + (wideShot ? 4 : 0), high = pose ? pose.high : (upright ? 3.7 : 2.75) + (wideShot ? 2.5 : 0), cx = Math.cos(way1), cz = Math.sin(way1), p = spot(T.roads[c.road], c.s + 0), slope = p.slope * (cx * p.tx + cz * p.tz), shake = Math.sin(jolt * 40) * jolt * 0.22;
    const at = [cam.x - cx * back, Math.max(cam.y + high - slope * back * 0.4, city.land(cam.x - cx * back, cam.z - cz * back) + 1.2) + shake, cam.z - cz * back], look = pose ? [cam.x + cx * pose.past, cam.y + pose.look, cam.z + cz * pose.past] : [cam.x + cx * 7, cam.y + (upright ? 0.9 : 1.15) + slope * 7, cam.z + cz * 7];
    const f = unit([look[0] - at[0], look[1] - at[1], look[2] - at[2]]), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), V = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, at), -dot(u, at), dot(f, at), 1]);
    const asp = wide / tall, k = (upright ? 1.12 : asp < 1.5 ? 1.35 : 1.42) - cam.far * 0.16 + (pose?.zoom || 0), n = 0.4, z = 620, P = new Float32Array([k / asp, 0, 0, 0, 0, k, 0, 0, 0, -under / tall, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
    return { eye: mat.mul(P, V), back: turned(r, u, f, at, k / asp, k, under / tall), at, f, r, u, k, kx: k / asp };
  }
  // from a place on the picture back to a direction: all the sky needs
  function turned(r, u, f, at, kx, ky, sh) { const o = new Float32Array(16); for (let i = 0; i < 3; i++) { o[i] = r[i] / kx; o[4 + i] = u[i] / ky; o[8 + i] = 0; o[12 + i] = f[i] + at[i] - u[i] * sh / ky; } o[15] = 1; return o; }
  function sunBox(L, x, y, z, half) { const f = L.sun.map((v) => -v), r = unit([-f[2], 0, f[0]]), u = cross(r, f), step = half * 2 / 1024, c = [x, y, z], cx = Math.round(dot(r, c) / step) * step, cy = Math.round(dot(u, c) / step) * step, cz = dot(f, c), D = 90, k = 0.5 / half, q = 0.5 / D; return new Float32Array([r[0] * k, u[0] * k, f[0] * q, 0, r[1] * k, u[1] * k, f[1] * q, 0, r[2] * k, u[2] * k, f[2] * q, 0, 0.5 - cx * k, 0.5 - cy * k, 0.5 - cz * q, 1]); }

  function draw(s, was, part, time, dt, me, { wideShot = false, ghost = null, pose = null } = {}) {
    const now = s.carts.map((c, n) => { const w = was.carts[n]; return Math.hypot(c.x - w.x, c.z - w.z) > 4 ? c : { ...c, x: mix(w.x, c.x, part), y: mix(w.y, c.y, part), z: mix(w.z, c.z, part), a: turnTo(w.a, c.a, part), skid: mix(w.skid || 0, c.skid || 0, part) }; });
    const c = now[me], v = view(c, s, dt, wideShot, pose), t = mix(was.t, s.t, part), list = [], clear = [], dots = [], puffs = [];
    const lead = clamp(Math.max(...s.carts.map((q) => q.gone)) / (T.len * s.laps), 0, 1), L = lightAt(sky = mix(sky || T.spec.hour, T.spec.hour + lead * (T.spec.look.last ? 0.16 : 0.3), 0.05)), tunnel = T.spec.look.mark === 'under' && c.y < -3.4;
    for (const f of kept.values()) { const d = [f.at[0] - v.at[0], f.at[1] - v.at[1], f.at[2] - v.at[2]], z = dot(d, v.f), side = Math.abs(dot(d, v.r)), far = Math.hypot(d[0], d[2]); if (z < -f.r || far > 380 + f.r || side * v.kx > z + f.r * Math.hypot(1, v.kx)) { if (far < 70) list.push({ f, near: true, hide: true }); continue; } list.push({ f, near: far < 92 }); }
    things.place(list, clear, puffs, s, t, v.at);
    now.forEach((q, n) => { if (q.out && q.out < 60 && (calm || true) && q.air) return; one(q, n, list, clear, puffs, dots, s, t, time, dt, false); }); if (ghost) one(ghost, 9, list, clear, puffs, dots, s, t, time, 0, true);
    sparks = sparks.filter((q) => (q.t -= q.d * dt) > 0); for (const q of sparks) { q.x += q.vx * dt / 60; q.y += q.vy * dt / 60; q.z += q.vz * dt / 60; q.vy -= (q.puff ? 4 : 9) * dt / 60; (q.puff ? puffs : dots).push(q.x, q.y, q.z, q.s * (q.puff ? 2 - q.t : 1), q.c[0], q.c[1], q.c[2], q.t * (q.puff ? 0.55 : 1)); }
    if (c.blind && !calm) for (let i = 0; i < 46; i++) { const a = i * 2.4 + time * (0.5 + (i % 4) * 0.2), d = 0.15 + ((i * 29) % 46) / 46 * 0.95, z = 1.5, g = Math.min(1, c.blind / 40), C = [[0.85, 0.3, 0.42], [0.95, 0.72, 0.78], [0.96, 0.7, 0.25]][i % 3]; const w = Math.cos(a) * d / v.kx * z, h = Math.sin(a) * d / v.k * z; puffs.push(v.at[0] + v.f[0] * z + v.r[0] * w + v.u[0] * h, v.at[1] + v.f[1] * z + v.r[1] * w + v.u[1] * h, v.at[2] + v.f[2] * z + v.r[2] * w + v.u[2] * h, 0.13, ...C, 0.9 * g); }
    const lampAt = new Float32Array(24), on = city.lamps.filter((q) => (q[3] || L.lamps > 0.02) && Math.hypot(q[0] - c.x, q[2] - c.z) < 95), ahead = [c.x + v.f[0] * 9, c.z + v.f[2] * 9]; on.sort((a, b) => Math.hypot(a[0] - ahead[0], a[2] - ahead[1]) - Math.hypot(b[0] - ahead[0], b[2] - ahead[1])).slice(0, 6).forEach((q, i) => lampAt.set([q[0], q[1], q[2], q[3] ? 13 : 12 * (0.3 + 0.7 * L.lamps)], i * 4));
    for (const q of on) dots.push(q[0], q[1], q[2], 2.6, 1, 0.72, 0.36, 0.38 * (q[3] ? 1 : L.lamps));
    const power = tunnel ? 0.75 : (0.35 + L.night * 0.9) * (T.spec.look.mark === 'under' ? 1.2 : 1);
    gfx.draw({ eye: v.eye, back: v.back, at: v.at, shade: sunBox(L, c.x + v.f[0] * 24, c.y, c.z + v.f[2] * 24, 46), list, clear, dots, puffs, zoom: v.k / 2, sun: L.sun, sunCol: L.sunCol, sky: L.sky, low: L.low, fog: L.fog, haze: [38, L.thick, 0, -99], night: L.night, lit: L.lit, clouds: L.clouds, time: time % 1000, hour: 4 + 2.6 * sky + 0.0001, glowCol: [1, 0.62, 0.27], lampCol: [1.5 * power, 0.95 * power, 0.48 * power], lampAt, calm });
  }
  function one(q, n, list, clear, puffs, dots, s, t, time, dt, ghost) {
    const K = CARTS[q.kind], g = carts[K.id], road = T.roads[q.road], p = spot(road, q.s), v = Math.hypot(q.vx, q.vz), w = (spin[n] ||= { roll: 0, lean: 0, pitch: 0, turn: 0, tilt: 0 }), cx = Math.cos(q.a), cz = Math.sin(q.a);
    w.turn = (w.turn + v * dt / 60) % 1000; w.lean += (clamp(q.steer * v * 0.006 + (q.skid || 0) * 0.16, -0.24, 0.24) - w.lean) * (1 - 0.86 ** dt); const near = q.air ? clamp(q.vy * 0.025, -0.35, 0.3) : Math.atan(p.slope * (cx * p.tx + cz * p.tz)); w.pitch += (near - w.pitch) * (1 - 0.8 ** dt);
    const shake = q.slip ? Math.sin(s.t * 0.5) * 0.12 : 0, wob = q.stun ? Math.sin(s.t * 0.7) * 0.05 : 0, hop = v > 2 && groundKind(T, road, q.s) === 'cobble' && !q.air ? Math.abs(Math.sin(w.turn * 5)) * 0.02 : 0, body = mat.chain(mat.move(q.x, q.y + hop, q.z), mat.turnY(-(q.a + (q.skid || 0) + shake)), mat.turnZ(w.pitch)), top = mat.chain(body, mat.turnX(w.lean + wob)), tint = ghost ? [0.55, 0.75, 1, 0.75] : null, put = (f, m) => (ghost ? clear.push({ f, m, tint, alpha: 0.35 }) : list.push({ f, m, glow: 0.05 }));
    if (ghost) { put(g.body, top); return; }
    put(g.body, top); for (const [x, z, r, st] of g.wheels) put(g.tyres.get(r), mat.chain(body, mat.move(x, r, z), mat.turnY(st ? -clamp(q.steer * 0.4 - (q.skid || 0) * 0.6, -0.6, 0.6) : 0), mat.turnZ(-w.turn / r)));
    for (let i = 0; i < q.items; i++) put(g.item, mat.mul(top, mat.move(...g.slots[i]))); put(g.driver, mat.chain(top, mat.move(g.seat[0], g.seat[1], 0), mat.turnX(w.lean * 1.4), mat.turnZ(q.push ? -0.18 : q.stun ? 0.3 : 0)));
    const floor = ground(T, road, q.s, q.d, s.t, s.phase); if (floor != null && q.y - floor < 9) { const h = q.y - floor, z = 1 + h * 0.06; clear.unshift({ f: blob, m: mat.chain(mat.move(q.x, floor + 0.05, q.z), mat.turnY(-(q.a + (q.skid || 0))), mat.turnZ(Math.atan(p.slope * (cx * p.tx + cz * p.tz))), mat.size(1.5 * z, 1, 1.05 * z)), alpha: 0.62 / z }); }
    if (!dt || calm && Math.random() < 0.7) return; const bx = q.x - cx * 1.0, bz = q.z - cz * 1.0;
    if (q.slide && !q.air) { const hot = q.charge >= 80 ? [1, 0.55, 0.2] : q.charge >= 34 ? [1, 0.85, 0.45] : null; for (const e of [-0.65, 0.65]) { spray(bx - cz * e, q.y + 0.1, bz + cx * e, 1, [0.75, 0.72, 0.7], { big: 0.4, up: 0.8, out: 1.6 }); if (hot) spray(bx - cz * e, q.y + 0.1, bz + cx * e, 1, hot, { puff: false, big: 0.24, up: 2.6, out: 3 }); } }
    if (q.push && Math.random() < 0.9) spray(bx, q.y + 0.35, bz, 1, [1, 0.75, 0.4], { puff: false, big: 0.5, up: 0.6, out: 1.2 }); if (K.id === 'coffee' && Math.random() < 0.3) spray(q.x - cx * 0.65, q.y + 2.05, q.z - cz * 0.65, 1, [0.62, 0.62, 0.68], { big: 0.16, up: 1.6, out: 0.4, life: 0.7, vx: q.vx * 0.6, vz: q.vz * 0.6 });
    if ((q.wet > 0.2 || groundKind(T, road, q.s) === 'wet') && v > 8 && !q.air && Math.random() < 0.6) spray(bx, q.y + 0.1, bz, q.wet > 0.2 ? 3 : 1, [0.75, 0.85, 0.9], { big: 0.3, up: 2 + q.wet * 3, out: 2.4 });
  }
  return { load, draw, size, happen, shadows: gfx.shadows, cut() { cam = null; }, lost: () => gfx.gl.isContextLost() };
}
