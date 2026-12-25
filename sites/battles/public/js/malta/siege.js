// St Elmo in marble: a star cut from honey stone, set on a polished map of the harbour. By day the guns crack it. By night
// boats cross with lamps, and every crack is filled with brass. The star gets more seams and keeps its shape, until a night
// when the boats can't get through; the next day's cracks stay open and it comes apart.
// This file says where everything is at any moment. slab.js draws it.
import { BATTERIES, RUIN, UNITS } from './battle.js';
import { ground, keepTo } from './harbour.js';
import { buildArmy, poseAt, place, rng } from '../engine/timeline.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u, TAU = Math.PI * 2;
// The middle of each night drawn. Four weeks of nights are squeezed into seven; the last boats don't arrive.
export const NIGHTS = [31, 36, 41, 46, 51, 56, 61], HALF = 1.75, STORM = 63, FALLEN = 67.5;
export const night = (t) => NIGHTS.reduce((dark, n) => Math.max(dark, 1 - ease((Math.abs(t - n) - 0.8) / 0.95)), 0);
/** The sun crosses once a day: -1 in the east, 1 in the west. */
export function sun(t) { const i = NIGHTS.findIndex((n) => t < n), from = i < 0 ? 61 : NIGHTS[i - 1] ?? 26, to = i < 0 ? 72 : NIGHTS[i]; return mix(-1, 1, clamp((t - from - HALF * 0.5) / (to - from - HALF))); }

// The fort's plan is the page's own, drawn a third larger so that its cracks can be read.
const BIG = 1.36, MID = [23.9, -41.7], TALL = 2.2, YARD = 0.95;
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
const GUNS = BATTERIES.filter((b) => ['sciberras', 'dragutPoint', 'gallows'].includes(b.id));
export const SHOTS = (() => {
  const rand = rng(23), out = []; SHARDS.forEach((s) => { s.hits = []; });
  for (let t = 25.3, last = 0; t < 62.6; t += 0.36 + rand() * 0.1) {
    if (night(t) > 0.35 || night(t + 0.8) > 0.6) continue; const ready = GUNS.filter((g) => g.fire.some(([a, b]) => t > a && t < b + 0.6)); if (!ready.length) continue; const g = ready[last++ % ready.length], n = Math.floor(rand() * g.guns), aim = [g.to[0] - g.x, g.to[1] - g.z], far = Math.hypot(...aim), side = (n - (g.guns - 1) / 2) * 1.5, x = g.x - (aim[1] / far) * side, z = g.z + (aim[0] / far) * side;
    const nearest = SHARDS.map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) + s.luck * 7 + s.hits.length * 2.4 + (s.yard ? 4 : 0) })).sort((a, b) => a.d - b.d)[0].s, land = t + 0.75; out.push({ t, land, x, z, to: [nearest.x, nearest.tall, nearest.z], seed: rand() });
    // A shot opens the piece it strikes and loosens those beside it.
    SHARDS.forEach((s) => { const d = Math.hypot(s.x - nearest.x, s.z - nearest.z), reach = 0.9 + ruin(land) * 1.9; if (d < reach) s.hits.push([land + d * 0.07, 1 - (d / reach) * 0.55]); });
  }
  return out;
})();
/** One piece at a moment: how far open its cracks are, how much brass is in them, and where it has shifted. */
export function shard(s, t, out) {
  let open = 0, brass = 0, shift = 0;
  for (const [when, force] of s.hits) { if (t < when) break; const mended = NIGHTS.slice(0, 6).find((n) => n > when), k = ease((t - when) / 0.16) * force, m = mended === undefined ? 0 : ease((t - mended - s.luck * 0.9 + 0.4) / 0.5); open = Math.max(open, k * (1 - m)); brass = Math.max(brass * (1 - k * (1 - m)), m); shift += k * 0.055; }
  const fall = STORM - 0.4 + (1 - s.luck) * 3.4, f = clamp((t - fall) / 1.1), down = f * f * (3 - 2 * f), away = Math.atan2(s.z - MID[1], s.x - MID[0]) + (s.seed - 0.5) * 1.3; shift = Math.min(0.2, shift);
  let slide = shift * (0.4 + open) * 0.7 + down * (s.yard ? 0.3 : 0.7 + s.seed * 1.5);
  const reach = down * slide; s.wet ??= ground(s.x + Math.cos(away) * (0.9 + s.seed * 1.6), s.z + Math.sin(away) * (0.9 + s.seed * 1.6)) < 1; if (s.wet) slide -= reach * 0.75;
  out[0] = Math.cos(away) * slide; out[1] = -open * 0.12 * s.seed - down * (s.yard ? 0.3 : s.tall * (0.52 + 0.3 * s.luck)); out[2] = Math.sin(away) * slide; out[3] = open * 0.06 * (s.luck - 0.3) + down * (0.3 + s.seed * 0.55) * (s.yard ? 0.3 : 1);
  out[4] = brass * (1 - down); out[5] = Math.max(open, down); out[6] = s.turn; out[7] = s.seed; return out;
}
/** Is the piece of wall at this place still standing? Used for the men on top of it. */
export const heightNow = (x, z, t) => { const st = []; let best = 0, near = 1e9; for (const s of SHARDS) { const d = Math.hypot(s.x - x, s.z - z); if (d < near) { near = d; shard(s, t, st); best = d < 1.5 ? s.tall + st[1] : 0; } } return Math.max(0, best); };

const army = buildArmy(UNITS.filter((u) => ['janissaries', 'sipahis', 'volunteers', 'dragut', 'elmo'].includes(u.id)), 1565), spot = [0, 0];
export const KINDS = { janissaries: 0, sipahis: 1, volunteers: 2, dragut: 3, elmo: 4 };
// Thirty of the garrison's places: along the top of the wall.
const POSTS = STAR.flatMap((p, i) => [0.12, 0.62].map((u) => { const q = STAR[(i + 1) % 10], x = mix(p[0], q[0], u), z = mix(p[1], q[1], u); return [mix(MID[0], x, 0.78), mix(MID[1], z, 0.78)]; }));
/** Fills lists of men by kind: [x, y, z, facing, lean, size, seed]. */
export function men(t, lists) {
  lists.forEach((l) => { l.length = 0; });
  for (const unit of army) { const pose = poseAt(unit.keys, t), was = poseAt(unit.keys, t - 0.3), k = KINDS[unit.id], go = Math.min(1, Math.hypot(pose.x - was.x, pose.z - was.z) * 1.2); if (Math.abs(pose.z) > 500) continue; unit.figures.forEach((f, i) => {
    const gone = t - f.falls; if (gone > 3) return; let y = 0, x, z, face;
    if (k === 4) { [x, z] = POSTS[(i * 7) % POSTS.length]; y = heightNow(x, z, t); face = Math.atan2(x - MID[0], z - MID[1]); }
    else { place(gone > 0 ? poseAt(unit.keys, f.falls) : pose, f.u, f.v, spot); x = spot[0] + f.jx * (0.7 + pose.wild); z = spot[1] + f.jz * (0.7 + pose.wild); keepTo(1, x, z, 1.2, spot); [x, z] = spot;
      // Until the walls go down nobody stands inside them.
      const dx = x - MID[0], dz = z - MID[1], r = Math.hypot(dx, dz) || 1, keep = 7.4 * (1 - ease((t - f.luck * 2.4 - STORM) / 2.6)); if (r < keep) { x = MID[0] + (dx / r) * keep; z = MID[1] + (dz / r) * keep; keepTo(1, x, z, 0.5, spot); [x, z] = spot; } if (r < 8 && t > STORM) y = heightNow(x, z, t) * 0.9; face = Math.atan2(MID[0] - x, MID[1] - z) + (f.luck - 0.5) * 0.7; }
    const hop = go * Math.abs(Math.sin(t * 6 + f.phase)) * 0.22, down = clamp(gone / 0.5); lists[k].push([x, y + hop * (1 - down) - clamp((gone - 1.6) / 1.4) * 0.9, z, face, down * down * 1.5, 0.94 + f.luck * 0.12, f.phase]);
  }); }
}
/** Boats: [x, y, z, heading, roll, size, seed], and whether each still has its lamp. */
export function boats(t, out, lamps) {
  out.length = 0; lamps.length = 0; const n = NIGHTS.findIndex((c) => Math.abs(t - c) < 2.3); if (n < 0) return; const u = (t - NIGHTS[n] + 2.3) / 4.6, last = n === 6, few = n === 5;
  for (let i = 0; i < 6; i++) {
    const lag = (i % 3) * 0.05 + (i > 2 ? 0.07 : 0), away = clamp((u - lag) / 0.42), back = clamp((u - 0.56 - lag * 0.7) / 0.42), k = ease(away) * (last || (few && i > 2) ? 0.42 + i * 0.035 : 1) - ease(back), lane = (i - 2.5) * 1.5, end = [31.4 + (i % 3) * 1.1, -36.4 - i * 0.5 + (i % 2)], from = [35 + lane * 1.5, -11], bend = Math.sin(k * Math.PI) * 2.2, x = mix(from[0], end[0], k) + bend + lane * 0.12, z = mix(from[1], end[1], k), way = Math.atan2(end[0] - from[0] + Math.cos(k * Math.PI) * 5, end[1] - from[1]) + (back > 0 ? Math.PI : 0);
    const hit = (last || (few && i > 2)) && u > 0.5 + i * 0.03, sunk = hit ? clamp((u - 0.5 - i * 0.03) / 0.16) : 0; if (sunk >= 1) continue; out.push([hit ? mix(from[0], end[0], 0.42 + i * 0.035) + Math.sin((0.42 + i * 0.035) * Math.PI) * 2.2 + lane * 0.12 : x, -sunk * 1.3, hit ? mix(from[1], end[1], 0.42 + i * 0.035) : z, hit ? Math.PI : way, sunk * 0.9 + Math.sin(t * 2 + i) * 0.04, 1.15, i * 0.17]); lamps.push((1 - sunk) * ease(u * 8) * ease((1 - u) * 8));
  }
}
/** Shot in flight, chips from where it strikes, and the flash at the gun. */
export function fire(t, balls, chips, lights) {
  balls.length = chips.length = 0; for (const s of SHOTS) { const age = t - s.t; if (age < 0 || age > 2.4) continue; const u = age / 0.75; if (age < 0.4) lights.push([s.x, 1.1, s.z, (1 - age / 0.4) * 2.2]);
    if (u < 1) balls.push([mix(s.x, s.to[0], u), 1 + (s.to[1] - 1) * u + Math.sin(u * Math.PI) * 3.4, mix(s.z, s.to[2], u), 0, 0, 0.42, 0]);
    else { const a = age - 0.75; for (let i = 0; i < 7; i++) { const w = s.seed * 9 + i * 2.4, r = a * (1.6 + (i % 3)), y = s.to[1] + a * (4.4 + (i % 4)) - a * a * 7; if (y > 0) chips.push([s.to[0] + Math.cos(w) * r, y, s.to[2] + Math.sin(w) * r, a * 7 + i, a * 5, 0.16 + 0.07 * (i % 3), i * 0.1]); } } }
}
export const gunsAt = (t) => GUNS.flatMap((g) => t < g.from ? [] : Array.from({ length: g.guns }, (_, n) => { const aim = [g.to[0] - g.x, g.to[1] - g.z], far = Math.hypot(...aim), side = (n - (g.guns - 1) / 2) * 1.5, shot = SHOTS.findLast((s) => s.t <= t && Math.hypot(s.x - (g.x - (aim[1] / far) * side), s.z - (g.z + (aim[0] / far) * side)) < 0.1), kick = shot ? Math.max(0, 1 - (t - shot.t) / 0.7) * 0.6 : 0, rise = ease((t - g.from) / 1.5); return [g.x - (aim[1] / far) * side - (aim[0] / far) * kick, (rise - 1) * 1.6, g.z + (aim[0] / far) * side - (aim[1] / far) * kick, Math.atan2(aim[0], aim[1]), 0, 1, n * 0.2]; }));
export const flag = (t) => ({ x: MID[0], z: MID[1], y: YARD, fall: ease((t - FALLEN + 0.9) / 0.9) });
/** The harbour as a picture: red is height on land, green is distance from the shore on water. */
export const AREA = { x: -22, z: -92, w: 92, h: 92 };
export function harbourPicture(n = 256) { const d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const g = ground(AREA.x + ((i + 0.5) / n) * AREA.w, AREA.z + ((j + 0.5) / n) * AREA.h), k = (j * n + i) * 4; d[k] = clamp(0.5 + (g > 0 ? g * 0.06 : g * 0.12)) * 255; d[k + 1] = clamp(g / 40) * 255; d[k + 3] = 255; } return d; }
export function viewFor(width, height) { const wide = width / height > 1.35; return { at: wide ? [23.4, 0, -40.6] : [24.6, 0, -39.5], far: wide ? 39 : 44, pitch: wide ? 0.80 : 0.86, fov: 0.62, aspect: width / height }; }
