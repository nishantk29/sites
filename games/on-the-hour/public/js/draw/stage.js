// Puts one moment of a run on the canvas: where the camera stands, where the sun is, what is near enough to draw.
// On an upright phone the camera swings round to look along the road, so there is time to see what is coming.
import { painter } from './gl.js';
import { Shape, MADE as M, hex, mat } from './shape.js';
import { makeCity, CHUNK } from './city.js';
import { makeThings } from './things.js';
import { makeBas } from './bas.js';
import { HOURS } from './hours.js';
import { lean, roadsAt, height } from '../core/track.js';

const near = (a, b, k) => a + (b - a) * k, clampTo = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeStage(canvas, { calm = false } = {}) {
  const gfx = painter(canvas); if (!gfx) return null;
  const mine = new Shape(6000), bas = makeBas(); let L = null, city = null, kept = new Map(), things = null, light = null, wide = 1, tall = 1, upright = false, cam = null, sparks = [], jolt = 0, under = 0, blob = null, birds = [];
  const spray = (x, y, n, c, o = {}) => { const { up = 3, out = 3, big = 0.14, z = 1, life = 1, puff = false, back = 0 } = o; if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n && sparks.length < 260; i++) sparks.push({ x, y, z: (Math.random() - 0.5) * z, vx: (Math.random() - 0.5) * out - back, vy: Math.random() * up, vz: (Math.random() - 0.3) * out * 0.5, t: 1, d: (0.018 + Math.random() * 0.02) / life, s: big * (0.6 + Math.random() * 0.8), c, puff }); };

  function load(level) {
    for (const f of kept.values()) gfx.drop(f); things?.drop(); kept = new Map(); L = level; light = HOURS[L.hour]; cam = null; sparks = []; bas.reset();
    city = makeCity(L); for (const [i, s] of city.chunks) kept.set(i, gfx.keep(s)); city.chunks.clear(); things = makeThings(L, gfx);
    blob ||= gfx.keep(new Shape(200).with(mat.turnX(-Math.PI / 2)).disc(1, 0, [10, 10, 16], M.shade, { sides: 20 }).done());
  }
  function size(w, h, ratio, free = 0) { wide = w; tall = h; under = free; upright = h > w * 1.05; gfx.size(Math.round(w * ratio), Math.round(h * ratio)); cam = cam && { ...cam, swing: null }; }

  function happen(e, s) {
    const dust = [0.8, 0.76, 0.7], gold = [1, 0.72, 0.3];
    if (e.k === 'land') { bas.thud(Math.min(1, e.hard / 14)); if (e.hard > 4) spray(e.x, e.y + 0.1, 5 + Math.min(9, e.hard), dust, { puff: true, big: 0.5, up: 1.4, back: 1 }); if (e.kind === 'wet') spray(e.x, e.y + 0.1, 14, [0.7, 0.8, 0.88], { puff: true, up: 4, big: 0.25 }); }
    if (e.k === 'tick' || e.k === 'snatch') spray(e.x + 0.4, e.y + 1, 4, gold, { up: 2.4, big: 0.3, out: 2 });
    if (e.k === 'door') { spray(e.x, e.y + 2.6, 26, gold, { up: 5, out: 6, big: 0.36, life: 1.6 }); scare(e.x + 6, e.y + 4); }
    if (e.k === 'clock') { spray(e.x, e.y + 4.4, 20, gold, { up: 3, out: 5, big: 0.4, life: 1.5 }); scare(e.x + 9, e.y + 5); }
    if (e.k === 'knock') { jolt = calm ? 0 : 1; spray(e.x, e.y + 1, 14, dust, { puff: true, big: 0.6, up: 3 }); }
    if (e.k === 'smash') spray(e.x + 0.6, e.y + 0.5, 22, [0.62, 0.42, 0.25], { puff: true, big: 0.3, up: 6, out: 9, life: 1.3 });
    if (e.k === 'vault' || e.k === 'jump') spray(e.x, e.y + 0.05, 5, dust, { puff: true, big: 0.42, up: 0.8 });
    if (e.k === 'crack') spray(e.x, e.y, 8, [0.8, 0.95, 1], { up: 2, big: 0.2 });
    if (e.k === 'thrown' || e.k === 'flung') spray(e.x, e.y + 0.8, 18, gold, { up: 4, out: 7, big: 0.3 });
    if (e.k === 'done') { for (let i = 0; i < 5; i++) spray(L.end.x + 2 + i * 2, L.end.y + 5 + (i % 2) * 2, 14, gold, { up: 6, out: 5, big: 0.4, life: 2 }); scare(L.end.x + 6, L.end.y + 8); }
    if (e.k === 'back') { cam = null; bas.reset(); }
    void s;
  }
  // pigeons go up when a clock strikes
  function scare(x, y) { if (calm) return; for (let i = 0; i < 7; i++) birds.push({ x: x + Math.random() * 5, y: y + Math.random() * 2, z: -3 - Math.random() * 3, vx: 3 + Math.random() * 5, vy: 3 + Math.random() * 3, p: Math.random() * 6, t: 260 }); birds = birds.slice(-28); }

  function view(s, x, y, dt) {
    const fast = clampTo((s.v - 9) / 15, 0, 1), yaw = upright ? 1.0 : 0.3 + Math.max(0, 1.6 - wide / tall) * 0.35, pitch = upright ? 0.30 : 0.17, lens = upright ? 1.62 : 2.32, far = upright ? 17 + fast * 5 : 19.8 + fast * 8;
    // look at where he is going: a little ahead, and down the slope if there is one
    let ahead = y, p = L.paths[s.path]; const look = upright ? 9 : 6; if (!p) p = roadsAt(L, x + 4).filter((q) => q.x0 < x + 4 && q.x1 > x + 4 && height(q, x + 4) < y + 1).sort((a, b) => b.top - a.top)[0]; if (p) ahead = height(p, Math.min(p.x1, x + look)); if (s.mode !== 'run') ahead = Math.max(y - 6, Math.min(y + 1, ahead));
    const tx = x + (upright ? 4.2 + fast * 1.2 : 6.4 + fast * 2), ty = near(y, ahead, 0.45) + (upright ? 2.6 : 3.1);
    if (!cam || cam.swing === null && !cam.x) cam = { x: tx, y: ty, far }; cam.swing = 1;
    cam.x = tx; cam.y += (ty - cam.y) * (1 - Math.pow(Math.abs(ty - cam.y) > 4 ? 0.84 : 0.915, dt)); cam.far += (far - cam.far) * (1 - Math.pow(0.975, dt));
    jolt *= Math.pow(0.88, dt);
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), X = cam.x + Math.sin(jolt * 40) * jolt * 0.16, Y = cam.y + Math.cos(jolt * 47) * jolt * 0.16, at = [X - sy * cp * cam.far, Y + sp * cam.far, cy * cp * cam.far];
    // forward, right, up
    const f = [sy * cp, -sp, -cy * cp], r = [cy, 0, sy], u = [sy * sp, cp, -cy * sp];
    const V = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -(r[0] * at[0] + r[1] * at[1] + r[2] * at[2]), -(u[0] * at[0] + u[1] * at[1] + u[2] * at[2]), f[0] * at[0] + f[1] * at[1] + f[2] * at[2], 1]);
    const n = 1.5, z = 420, asp = wide / tall, k = lens * (upright ? 1 : Math.min(1, asp / 1.5) * 0.2 + 0.8), shift = under / tall, P = new Float32Array([k / asp, 0, 0, 0, 0, k, 0, 0, 0, -shift, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
    return { eye: mat.mul(P, V), at, r, u, f, k };
  }
  function invert(m) { const o = new Float32Array(16), a = m; const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6], b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14], d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d; o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d; o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d; o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d; return o; }
  // what the sun sees: a square of the city round the runner, moved in whole texels so shadow edges don't crawl
  function sunBox(x, y, half) {
    const f = light.sun.map((v) => -v), r = (() => { const l = Math.hypot(f[2], f[0]) || 1; return [-f[2] / l, 0, f[0] / l]; })(), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], step = half * 2 / 1024, c = [x, y, -4], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cx = Math.round(dot(r, c) / step) * step, cy = Math.round(dot(u, c) / step) * step, cz = dot(f, c), D = 90, k = 0.5 / half, z = 0.5 / D;
    return new Float32Array([r[0] * k, u[0] * k, f[0] * z, 0, r[1] * k, u[1] * k, f[1] * z, 0, r[2] * k, u[2] * k, f[2] * z, 0, 0.5 - cx * k, 0.5 - cy * k, 0.5 - cz * z, 1]);
  }

  // s, was: the rules' state after and before the last step; part: how far between them
  function draw(s, was, part, time, dt) {
    const jump = Math.abs(s.x - was.x) > 5 || Math.abs(s.y - was.y) > 5, x = jump ? s.x : near(was.x, s.x, part), y = jump ? s.y : near(was.y, s.y, part), p = L.paths[s.path], a = s.mode === 'wheel' || s.mode === 'hook' ? (jump || Math.abs(s.a - was.a) > 1 || was.mode !== s.mode ? s.a : near(was.a, s.a, part)) : 0;
    const v = view(s, x, y, dt), list = [], clear = [], dots = [], puffs = [], lampOn = [], x0 = x - (upright ? 14 : 24), x1 = x + (upright ? 130 : 64);
    for (const [i, f] of kept) { const c = (i + 0.5) * CHUNK - x; if (c > (upright ? -60 : -110) && c < (upright ? 330 : 190)) list.push({ f, glow: 1, near: Math.abs(c - 8) < 60 }); }
    things.place(list, clear, dots, puffs, s, part, time, dt, x0, x1, calm, lampOn);
    mine.clear(); if (!(s.safe && s.mode !== 'lost' && s.safe < 76 && Math.floor(s.safe / 5) % 2)) bas.draw(mine, { x, y, v: s.mode === 'run' || s.mode === 'wheel' ? s.v : 8, vx: s.vx, vy: s.vy, mode: s.mode, tuck: s.tuck, slope: p ? lean(p, x) : 0, a, done: s.done > 30 }, calm ? 0 : time, dt, calm);
    for (const b of birds) { b.t -= dt; b.x += b.vx * dt / 60; b.y += b.vy * dt / 60; b.vy = near(b.vy, 1.6, 0.01 * dt); b.p += dt * 0.42; const w = Math.sin(b.p) * 0.2; mine.at(b.x, b.y, b.z); mine.tube([[-0.14, 0, 0, 0.03], [0, 0.01, 0, 0.06], [0.13, 0.03, 0, 0.035]], hex('#8E95A6'), 0, { sides: 6 }); for (const d of [-1, 1]) mine.quad([-0.09, 0.02, 0], [0.08, 0.02, 0], [0.02, 0.03 + w, d * 0.27], [-0.09, 0.03 + w, d * 0.27], hex('#B7BDCB'), 0); mine.done(); } birds = birds.filter((b) => b.t > 0);
    if (mine.n) list.push({ f: gfx.pour(mine), glow: 1.4 });
    // a soft dark patch straight below him, so a jump can be judged
    let floor = -1e9; for (const q of roadsAt(L, x)) if (x >= q.x0 && x <= q.x1) { const h = height(q, x); if (h <= y + 0.3 && h > floor) floor = h; } if (y - floor < 12) { const k = 0.62 + (y - floor) * 0.03, q = roadsAt(L, x).find((r) => x >= r.x0 && x <= r.x1 && height(r, x) === floor); clear.unshift({ f: blob, m: mat.chain(mat.move(x, floor + 0.04, 0), mat.turnZ(q ? Math.atan(lean(q, x)) : 0), mat.size(k, 1, k * 0.7)), alpha: 0.6 }); }
    if (p?.kind === 'rail' && s.mode === 'run' && dt) spray(x - 0.1, y + 0.05, 2, [1, 0.7, 0.3], { up: 2.6, big: 0.16, back: 4 }); if (p?.kind === 'wet' && s.mode === 'run' && dt && Math.random() < 0.7) spray(x - 0.2, y + 0.05, 1, [0.75, 0.85, 0.9], { up: 2, big: 0.24, back: 3, puff: true });
    if (s.tuck && s.mode === 'run' && s.v > 13 && dt) spray(x - 0.4, y + 0.05, 1, [0.85, 0.8, 0.72], { up: 0.8, big: 0.4, back: 3, puff: true });
    sparks = sparks.filter((q) => (q.t -= q.d * dt) > 0); for (const q of sparks) { q.x += q.vx * dt / 60; q.y += q.vy * dt / 60; q.z += q.vz * dt / 60; q.vy -= (q.puff ? 3 : 9) * dt / 60; (q.puff ? puffs : dots).push(q.x, q.y, q.z, q.s * (q.puff ? 2 - q.t : 1), q.c[0], q.c[1], q.c[2], q.t * (q.puff ? 0.5 : 1)); }

    const near6 = [...lampOn, ...(light.lit > 0 ? city.lamps.filter((q) => q[0] > x - 14 && q[0] < x + 40).map((q) => [...q, 8.5]) : [])].sort((q, r) => Math.abs(q[0] - x - 5) - Math.abs(r[0] - x - 5)).slice(0, 6), lampAt = new Float32Array(24); near6.forEach((q, i) => lampAt.set(q, i * 4));
    if (light.lit > 0) for (const q of city.lamps) if (q[0] > x0 && q[0] < x1) dots.push(q[0], q[1], q[2] + 0.1, 2.4, 1, 0.72, 0.36, 0.42 * Math.min(1, light.night + 0.25));
    const power = 0.25 + light.night * 0.95;
    gfx.draw({ eye: v.eye, back: invert(v.eye), at: v.at, shade: sunBox(x + 12, y, 44), list, clear, dots, puffs, zoom: v.k / 2, sun: light.sun, sunCol: light.sunCol, sky: light.sky, low: light.low, fog: light.fog, haze: [upright ? 34 : 46, light.thick, 0.55, y - 14], night: light.night, lit: light.lit, clouds: light.clouds, time: time % 1000, hour: L.hour, glowCol: [1, 0.62, 0.27], lampCol: [1.5 * power, 0.92 * power, 0.45 * power], lampAt, calm });
  }
  return { load, draw, size, happen, shadows: gfx.shadows, sun: () => light };
}
