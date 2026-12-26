// St Elmo in marble: a star cut from honey stone, set on a polished map of the harbour, with carved people on its walls. By day
// the guns crack it. By night boats cross with lamps, and every crack is filled with brass, so the star gets more seams and
// keeps its shape. How it fell in the end is shown on the wall itself, among the men (views.js).
// This file says where everything is at any moment. slab.js draws it.
import { BATTERIES, RUIN, UNITS } from './battle.js';
import { ground, keepTo } from './harbour.js';
import { buildArmy, poseAt, place, rng } from '../engine/timeline.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u, TAU = Math.PI * 2;
// The middle of each night drawn. The first two weeks of nights are squeezed into two.
export const NIGHTS = [29.4, 33.9], HALF = 1.75;
export const night = (t) => NIGHTS.reduce((dark, n) => Math.max(dark, 1 - ease((Math.abs(t - n) - 0.8) / 0.95)), 0);
/** The sun crosses once a day: -1 in the east, 1 in the west. */
export function sun(t) { const i = NIGHTS.findIndex((n) => t < n), from = i < 0 ? NIGHTS.at(-1) : NIGHTS[i - 1] ?? 24, to = i < 0 ? 39 : NIGHTS[i]; return mix(-1, 1, clamp((t - from - HALF * 0.5) / (to - from - HALF))); }

// The fort's plan is the page's own, drawn a third larger so that its cracks can be read.
const BIG = 1.36, MID = [23.9, -41.7], TALL = 2.4, YARD = 0.95;
const grow = ([x, z], k = BIG) => [MID[0] + (x - 23.9) * k, MID[1] + (z + 41.7) * k];
const STAR = [[18.6, -40.2], [22, -41.6], [22.3, -46.6], [24.6, -43.8], [28.4, -45], [26.3, -42], [27.6, -38.2], [23.8, -39.4], [21.3, -36.6], [21.4, -39.6]].map((p) => grow(p)), INNER = STAR.map(([x, z]) => [mix(MID[0], x, 0.52), mix(MID[1], z, 0.52)]);
const cut = (poly, a, b, c) => { const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c; if (dp <= 0) out.push(p); if (dp * dq < 0) { const u = dp / (dp - dq); out.push([mix(p[0], q[0], u), mix(p[1], q[1], u)]); } }); return out; };
const area = (p) => p.reduce((s, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * z; }, 0) / 2;
/** The pieces the star will break into: { poly, x, z, tall, yard, seed }. Whole, they meet edge to edge. */
export const SHARDS = (() => {
  const rand = rng(1565), seeds = [], out = [];
  for (let n = 0; n < 6000 && seeds.length < 150; n++) { const p = [MID[0] + (rand() - 0.5) * 16, MID[1] + (rand() - 0.5) * 16]; if (seeds.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.16)) seeds.push(p); }
  STAR.forEach((a, i) => { const b = STAR[(i + 1) % 10], c = INNER[(i + 1) % 10], d = INNER[i]; for (const [part, yard] of [[[a, b, c, d], false], [[d, c, MID], true]]) for (const s of seeds) {
    let poly = part; for (const q of seeds) if (q !== s && poly.length) { const dx = q[0] - s[0], dz = q[1] - s[1]; poly = cut(poly, dx, dz, (q[0] ** 2 + q[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2); }
    if (poly.length < 3) continue; if (area(poly) < 0) poly = [...poly].reverse(); if (area(poly) < 0.05) continue; const x = poly.reduce((u, p) => u + p[0], 0) / poly.length, z = poly.reduce((u, p) => u + p[1], 0) / poly.length; out.push({ poly, x, z, yard, tall: yard ? YARD : TALL, seed: rand(), luck: rand(), turn: rand() * TAU });
  } });
  return out;
})();

// Guns fire by day. Each shot is aimed at one piece; more pieces are hit as the page's own ruin line climbs.
const ruin = (t) => { const k = RUIN.elmo; if (t <= k[0][0]) return 0; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return mix(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k.at(-1)[1]; };
const GUNS = BATTERIES.filter((b) => b.id === 'sciberras').map((b) => ({ ...b, x: b.x + (b.to[0] - b.x) * 0.16, z: b.z + (b.to[1] - b.z) * 0.16 })); // a little nearer than on the ground, to be in the same picture
export const SHOTS = (() => {
  const rand = rng(23), out = []; SHARDS.forEach((s) => { s.hits = []; });
  for (let t = 25.2, last = 0; t < 33; t += 0.24 + rand() * 0.08) {
    if (night(t) > 0.35 || night(t + 0.8) > 0.6) continue; const ready = GUNS.filter((g) => g.fire.some(([a, b]) => t > a && t < b + 0.6)); if (!ready.length) continue; const g = ready[last++ % ready.length], n = Math.floor(rand() * g.guns), aim = [g.to[0] - g.x, g.to[1] - g.z], far = Math.hypot(...aim), side = (n - (g.guns - 1) / 2) * 1.5, x = g.x - (aim[1] / far) * side, z = g.z + (aim[0] / far) * side;
    const nearest = SHARDS.map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) + s.luck * 7 + s.hits.length * 2.4 + (s.yard ? 4 : 0) })).sort((a, b) => a.d - b.d)[0].s, land = t + 0.75; out.push({ t, land, x, z, to: [nearest.x, nearest.tall, nearest.z], seed: rand() });
    // A shot opens the piece it strikes and loosens those beside it.
    SHARDS.forEach((s) => { const d = Math.hypot(s.x - nearest.x, s.z - nearest.z), reach = 1.25 + ruin(land) * 1.9; if (d < reach) s.hits.push([land + d * 0.07, 1 - (d / reach) * 0.55]); });
  }
  return out;
})();
/** One piece at a moment: how far open its cracks are, how much brass is in them, and where it has shifted. */
export function shard(s, t, out) {
  let open = 0, brass = 0, shift = 0;
  for (const [when, force] of s.hits) { if (t < when) break; const mended = NIGHTS.find((n) => n > when), k = ease((t - when) / 0.16) * force, m = mended === undefined ? 0 : ease((t - mended - s.luck * 0.9 + 0.7) / 0.5); open = Math.max(open, k * (1 - m)); brass = Math.max(brass * (1 - k * (1 - m)), m); shift += k * 0.055; }
  const away = Math.atan2(s.z - MID[1], s.x - MID[0]) + (s.seed - 0.5) * 1.3, slide = Math.min(0.2, shift) * (0.4 + open) * 0.7;
  out[0] = Math.cos(away) * slide; out[1] = -open * 0.12 * s.seed; out[2] = Math.sin(away) * slide; out[3] = open * 0.06 * (s.luck - 0.3); out[4] = brass; out[5] = open; out[6] = s.turn; out[7] = s.seed; return out;
}
/** Who is carved: the besiegers, their gunners, the garrison, and the men who row. */
export const KINDS = { janissaries: 0, sipahis: 1, gunner: 2, elmo: 3, rower: 4 };
const army = buildArmy(UNITS.filter((u) => u.id in KINDS), 1565), spot = [0, 0];
// Thirty of the garrison's places: along the top of the wall.
const POSTS = STAR.flatMap((p, i) => [0.12, 0.62].map((u) => { const q = STAR[(i + 1) % 10], x = mix(p[0], q[0], u), z = mix(p[1], q[1], u); return [mix(MID[0], x, 0.78), mix(MID[1], z, 0.78)]; }));
/** Fills lists of men by kind: [x, y, z, facing, lean, size, seed]. */
export function men(t, lists) {
  lists.forEach((l) => { l.length = 0; });
  for (const unit of army) { const k = KINDS[unit.id], pose = poseAt(unit.keys, t), was = poseAt(unit.keys, t - 0.3), go = Math.min(1, Math.hypot(pose.x - was.x, pose.z - was.z) * 1.2); unit.figures.forEach((f, i) => {
    const gone = t - f.falls; if (gone > 3) return; let y = 0, x, z, face;
    if (unit.id === 'elmo') { [x, z] = POSTS[(i * 7) % POSTS.length]; y = TALL; face = Math.atan2(x - MID[0], z - MID[1]); }
    else { place(gone > 0 ? poseAt(unit.keys, f.falls) : pose, f.u, f.v, spot); keepTo(1, spot[0] + f.jx * 0.7, spot[1] + f.jz * 0.7, 1.2, spot); [x, z] = spot; if (x < 3) return; face = Math.atan2(MID[0] - x, MID[1] - z) + (f.luck - 0.5) * 0.7; }
    const hop = go * Math.abs(Math.sin(t * 6 + f.phase)) * 0.22, down = clamp(gone / 0.5); lists[k].push([x, y + hop * (1 - down), z, face, down * down * 1.5, 0.94 + f.luck * 0.12, f.phase]);
  }); }
  for (const g of gunsAt(t)) for (const [across, along, turn] of [[-0.95, -0.5, 0.35], [0.95, -1.3, -0.3]]) lists[KINDS.gunner].push([g[0] + Math.cos(g[3]) * across + Math.sin(g[3]) * along, g[1], g[2] - Math.sin(g[3]) * across + Math.cos(g[3]) * along, g[3] + turn, 0, 1, g[6] + across]);
}
/** Boats: [x, y, z, heading, roll, size, seed, stroke], and how bright each one's lamp is. Fresh men go across; the wounded come back. */
export function boats(t, out, lamps, lists) {
  out.length = 0; lamps.length = 0; const n = NIGHTS.findIndex((c) => Math.abs(t - c) < 2.3); if (n < 0) return; const u = (t - NIGHTS[n] + 2.3) / 4.6;
  for (let i = 0; i < 6; i++) {
    const lag = (i % 3) * 0.05 + (i > 2 ? 0.07 : 0), away = clamp((u - lag) / 0.42), back = clamp((u - 0.56 - lag * 0.7) / 0.42), k = ease(away) - ease(back), home = back > 0, lane = (i - 2.5) * 1.5, end = [30.9 + (i % 3) * 1.55, -39.2 + (i > 2 ? 3.6 : 0) + (i % 3) * 0.5], from = [33 + lane * 1.5, -20];
    const at = (q) => [mix(from[0], end[0], q) + Math.sin(q * Math.PI) * 1.4, mix(from[1], end[1], q)], [x, z] = at(k), [x1, z1] = at(Math.min(1, k + 0.02)), [x0, z0] = at(Math.max(0, k - 0.02)), way = Math.atan2(x1 - x0, z1 - z0) + ease(back * 6) * Math.PI, bob = Math.sin(t * 2.4 + i) * 0.05;
    const s = Math.sin(way), c = Math.cos(way), aboard = (kind, along, across, face, lean, size, y = 0.12) => lists?.[KINDS[kind]].push([x + s * along + c * across, y + bob, z + c * along - s * across, way + face, lean, size, i * 0.17 + along]);
    out.push([x, bob, z, way, 0, 1, i * 0.17, away > 0 && away < 1 || home && back < 1 ? t * 7 + i : 0]); lamps.push(clamp(u * 9) * clamp((1 - u) * 9));
    aboard('rower', -1.2, 0, 0, 0, 0.86); if (home) aboard('rower', 0.75, 0.05, Math.PI, 1.5, 0.84, 0.42); else for (const [along, across, face] of [[0.95, 0, 0], [0.35, 0.16, 0.2], [-0.35, -0.14, -0.15]]) aboard('elmo', along, across, face, 0, 0.86);
  }
}
/** Shot in flight, chips from where it strikes, and the flash at the gun. */
export function fire(t, balls, chips, lights) {
  balls.length = chips.length = 0; for (const s of SHOTS) { const age = t - s.t; if (age < 0 || age > 2.4) continue; const u = age / 0.75; if (age < 0.4) lights.push([s.x, 1.1, s.z, (1 - age / 0.4) * 2.2]);
    if (u < 1) balls.push([mix(s.x, s.to[0], u), 1 + (s.to[1] - 1) * u + Math.sin(u * Math.PI) * 3.4, mix(s.z, s.to[2], u), 0, 0, 0.42, 0]);
    else { const a = age - 0.75; for (let i = 0; i < 7; i++) { const w = s.seed * 9 + i * 2.4, r = a * (1.6 + (i % 3)), y = s.to[1] + a * (4.4 + (i % 4)) - a * a * 7; if (y > 0) chips.push([s.to[0] + Math.cos(w) * r, y, s.to[2] + Math.sin(w) * r, a * 7 + i, a * 5, 0.16 + 0.07 * (i % 3), i * 0.1]); } } }
}
export const gunsAt = (t) => GUNS.flatMap((g) => t < g.from ? [] : Array.from({ length: g.guns }, (_, n) => { const aim = [g.to[0] - g.x, g.to[1] - g.z], far = Math.hypot(...aim), side = (n - (g.guns - 1) / 2) * 1.5, shot = SHOTS.findLast((s) => s.t <= t && Math.hypot(s.x - (g.x - (aim[1] / far) * side), s.z - (g.z + (aim[0] / far) * side)) < 0.1), kick = shot ? Math.max(0, 1 - (t - shot.t) / 0.7) * 0.6 : 0, rise = ease((t - g.from) / 1.5); return [g.x - (aim[1] / far) * side - (aim[0] / far) * kick, (rise - 1) * 1.6, g.z + (aim[0] / far) * side - (aim[1] / far) * kick, Math.atan2(aim[0], aim[1]), 0, 1, n * 0.2]; }));
export const FLAGPOLE = [MID[0], YARD, MID[1]];
/** The harbour as a picture: red is height on land, green is distance from the shore on water. */
export const AREA = { x: -22, z: -92, w: 92, h: 92 };
export function* harbourPicture(n = 256) { const d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) { if (j % 8 === 0) yield; for (let i = 0; i < n; i++) { const g = ground(AREA.x + ((i + 0.5) / n) * AREA.w, AREA.z + ((j + 0.5) / n) * AREA.h), k = (j * n + i) * 4; d[k] = clamp(0.5 + (g > 0 ? g * 0.06 : g * 0.12)) * 255; d[k + 1] = clamp(g / 40) * 255; d[k + 3] = 255; } } return d; }
export function viewFor(width, height) { const wide = width / height > 1.35; return { at: [wide ? 23.2 : 23.4, 0, wide ? -41 : -41.4], far: wide ? 29 : 33, pitch: 0.66, fov: 0.62, aspect: width / height }; }
