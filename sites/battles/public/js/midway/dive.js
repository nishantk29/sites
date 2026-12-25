// Midway, as a chart you fall into. It begins at the scale the plotters used, with the squadrons as pencil lines. Then the
// two groups of dive bombers arrive, and the chart comes up: a fleet plan, then one ship, then the drawing of what is
// under her deck. Three times, once for each carrier.
// This file says where the eye is and what is on the chart. glass.js draws it.
import { hourAt, TORPEDOES, UNITS } from './battle.js';
import { fleetOf } from './flight.js';
import { buildArmy, poseAt, rng } from '../engine/timeline.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
export const FROM = 64, END = 98, army = buildArmy(UNITS), fleet = fleetOf(army);
export const HULL = { akagi: [12.4, 0], kaga: [12, 1], soryu: [10.8, 2], hiryu: [10.8, 3], yorktown: [11.4, 4], battleship: [10.6, 5], cruiser: [7.6, 6], destroyer: [4.4, 7] };
export const carrier = (id) => fleet.byId.get(id);
/** A ship's place and heading. She weaves under attack, but a ship this size takes her time about it. */
const BIG = ['akagi', 'kaga', 'soryu', 'hiryu'];
// Asked for several times a frame, so the answers for the present moment are kept.
let asked = NaN; const known = new Map();
export function shipNow(s, t) { if (t !== asked) { asked = t; known.clear(); } let now = known.get(s); if (!now) known.set(s, now = workOut(s, t)); return now; }
function workOut(s, t) { let [x, z] = fleet.shipAt(s, t); const a = poseAt(s.keys, t - 3.5), b = poseAt(s.keys, t + 3.5), wild = poseAt(s.keys, t).wild, turn = Math.atan2(b.z - a.z, b.x - a.x) + Math.sin(t * 0.42 + s.phase) * 0.42 * wild; if (!HULL[s.hull] || HULL[s.hull][1] > 4) for (const id of BIG) { const c = shipNow(carrier(id), t), ux = Math.cos(c.turn), uz = Math.sin(c.turn), along = clamp((x - c.x) * ux + (z - c.z) * uz, -5, 5), dx = x - c.x - ux * along, dz = z - c.z - uz * along, d = Math.hypot(dx, dz) || 0.01, room = HULL[s.hull][0] * 0.36 + 1.9; if (d < room) { x += (dx / d) * (room - d); z += (dz / d) * (room - d); } } const burn = s.fire ? burning(s, t) : 0; return { x, z, turn, burn, moving: Math.hypot(b.x - a.x, b.z - a.z) / 7 }; }
// When each carrier is first hit comes from the battle's own record of her fires; later bombs that hit are matched by place.
const hitsOn = (id) => { const s = carrier(id); return [s.fire[0][0], ...fleet.bursts.filter((b) => { const [x, z] = fleet.shipAt(s, b.t); return b.hit && b.t < END && Math.hypot(b.x - x, b.z - z) < 4.5; }).map((b) => b.t)].sort((a, b) => a - b); };
export const HITS = Object.fromEntries(['kaga', 'soryu', 'akagi'].map((id) => [id, hitsOn(id)]));
const burning = (s, t) => (HITS[s.id]?.length ? clamp((t - HITS[s.id][0]) / 8.5) : 0);

// The eye: when, over what, and how many units of sea fit across the picture. The narrow number is for phones.
const EYE = [[64, [14, -8], 124, 92], [71, [-3, 0], 70, 54], [81, [-3, -4], 54, 42], [82.2, 'kaga', 46, 36], [84.1, 'kaga', 15.4, 13.2], [86.2, 'kaga', 14, 12.2], [87.2, 'mid', 30, 24], [88.15, 'soryu', 14.8, 12.8], [89.3, 'soryu', 13.6, 12], [89.8, 'low', 25, 21], [90.35, 'akagi', 15, 13], [92.4, 'akagi', 14, 12.2], [95.4, [-1, -5.5], 50, 42], [98, [-1, -5.5], 60, 47]];
const MID = { mid: ['kaga', 'soryu'], low: ['soryu', 'akagi'] };
const over = (what, t) => { if (Array.isArray(what)) return what; if (MID[what]) { const [a, b] = MID[what].map((id) => over(id, t)); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } return fleet.shipAt(carrier(what), t); };
export function eyeAt(t, wide = true) {
  let i = 0; while (i < EYE.length - 2 && EYE[i + 1][0] <= t) i++; const a = EYE[i], b = EYE[i + 1], u = ease((t - a[0]) / (b[0] - a[0])), k = wide ? 2 : 3, p = over(a[1], t), q = over(b[1], t), across = Math.exp(mix(Math.log(a[k]), Math.log(b[k]), u));
  const close = ease((30 - across) / 16); return { x: mix(p[0], q[0], u), z: mix(p[1], q[1], u), across, high: across * 0.86, roll: close * 0.16 * Math.sin(t * 0.55), close };
}
/** Chart to screen, in picture heights from the middle, with how much nearer (bigger) something at height h is. */
export function see(eye, x, z, h = 0) { const k = h < eye.high * 0.985 ? eye.high / (eye.high - h) : 0, dx = ((x - eye.x) / eye.across) * k, dz = ((z - eye.z) / eye.across) * k, c = Math.cos(eye.roll), s = Math.sin(eye.roll); return [dx * c - dz * s, dx * s + dz * c, k]; }

const FLIGHTS = ['vt8', 'vt6', 'vt3', 'thach', 'mcclusky', 'best', 'leslie', 'patrol'], TYPE = { dauntless: 0, devastator: 1, wildcat: 2, zero: 3 }, o = new Float32Array(7);
export const CELL = { splash: 4, flash: 5, smoke: 6, cross: 7, cloud: 8, glow: 9 };
/** Everything in the air at `t`: [x, z, height, turn, size, cell, alpha], lowest first. */
export function air(t, out) {
  out.length = 0; for (const id of FLIGHTS) { const u = fleet.planes.find((p) => p.id === id); for (const f of u.figures) { const how = fleet.planeAt(u, f, t, 0, o); if (!how || how === 'deck') continue; const gone = how === 'falling' ? (t - f.falls) / fleet.FALL : 0, yaw = Math.atan2(Math.cos(o[3]), Math.sin(o[3])); out.push([o[0], o[2], o[1], yaw, (u.type === 'devastator' ? 2.3 : u.type === 'dauntless' ? 1.95 : 1.65) * (1 - Math.abs(o[5]) * 0.25), TYPE[u.type], 1 - gone * gone, Math.cos(o[4])]); if (gone > 0) for (let i = 0; i < 4; i++) out.push([o[0] - Math.cos(yaw) * i * 0.7, o[2] - Math.sin(yaw) * i * 0.7, o[1], i, 0.9 + i * 0.35, CELL.smoke, (0.55 - i * 0.12) * (1 - gone), 1]); } }
  return out.sort((a, b) => a[2] - b[2]);
}
const lost = fleet.deaths.filter(({ u, f }) => FLIGHTS.includes(u.id) && u.side === 'america' && f.falls < END).map(({ u, f, end }) => { fleet.planeAt(u, f, end - 0.02, 0, o); return [end, o[0], o[2], f.phase]; });
/** A cross in pencil for every American plane shot down so far. */
export const crosses = (t) => lost.filter((l) => l[0] < t).map(([end, x, z, a]) => [x, z, 0, 0.6 + (a % 0.5), 1.5, CELL.cross, clamp((t - end) * 3) * 0.95, 1]);
export function sea(t, out) {
  out.length = 0; for (const b of fleet.bursts) { const age = t - b.t; if (age < 0 || age > 3 || b.t < FROM) continue; if (!b.hit) out.push([b.x, b.z, 0, b.seed, 1.2 + ease(age * 3) * 1.7, CELL.splash, 0.95 * (1 - age / 3), 1]); else if (age < 0.7) out.push([b.x, b.z, 0.4, b.seed, 2 + age * 6, CELL.flash, 1 - age / 0.7, 1]); }
  for (const id in HITS) { const age = t - HITS[id][0]; if (age > 0 && age < 0.7) { const [x, z] = fleet.shipAt(carrier(id), t); out.push([x, z, 0.4, 0, 2.5 + age * 7, CELL.flash, 1 - age / 0.7, 1]); } }
  return out;
}
/** Smoke from a burning ship, oldest first, drifting off to the north-west. */
export function smoke(s, t, out) {
  out.length = 0; const first = HITS[s.id]?.[0]; if (first === undefined || t < first) return out; for (let i = 25; i >= 0; i--) { const born = Math.floor((t - i * 0.34) / 0.34) * 0.34, age = t - born; if (born < first) continue; const [x, z] = fleet.shipAt(s, born), k = Math.sin(born * 12.9) * 0.5; out.push([x + k * 3 - age * 0.95, z + k - age * 0.62, 0.8 + age * 0.12, born * 3, 2.1 + age * 0.72, CELL.smoke, 0.52 * ease(age * 2) * (1 - age / 9.2), 1]); } return out;
}
const rand = rng(41); export const CLOUDS = Array.from({ length: 13 }, (_, i) => [-26 + rand() * 48, -26 + rand() * 40, 13.5 + (i % 4) * 3.2, rand() * 6.3, 5 + rand() * 6]);

const path = (n, from, to, at) => Array.from({ length: n + 1 }, (_, i) => at(mix(from, to, i / n)));
/** Pencil lines: { points: [x, z][], tint, dash, weight }. */
export function lines(t) {
  const out = []; for (const s of fleet.ships) { if (s.side !== 'japan' || !['akagi', 'kaga', 'soryu', 'hiryu'].includes(s.id)) continue; out.push({ points: path(34, Math.max(50, t - 15), t, (q) => fleet.shipAt(s, q)), tint: 'pale', dash: 1, weight: 0.8, fade: 1 }); }
  for (const id of ['vt8', 'vt6', 'vt3', 'mcclusky', 'leslie', 'best']) { const u = fleet.planes.find((p) => p.id === id), low = u.type === 'devastator', stop = u.dive ? u.dive[1] : u.lost === u.figures.length ? u.figures.reduce((a, f) => Math.max(a, f.falls), 0) : 79, end = Math.min(t, stop); if (end <= u.from[1] + 1) continue; out.push({ points: path(46, u.from[1], end, (q) => { const p = poseAt(u.keys, q); return [p.x, p.z]; }), tint: 'amber', dash: low ? 1 : 0, weight: low ? 1 : 1.35, fade: 0 }); }
  for (const [id, ship, a, b, hits, n] of TORPEDOES) { if (a < FROM || a > END || t < a || t > b + 3) continue; const u = fleet.planes.find((p) => p.id === id), p = poseAt(u.keys, a), to = fleet.shipAt(carrier(ship), (a + b) / 2); for (let i = 0; i < Math.max(3, n); i++) { const off = (i - 1.5) * 2.1, dx = to[0] - p.x, dz = to[1] - p.z, l = Math.hypot(dx, dz), run = clamp((t - a - i * 0.2) / (b - a)) * (l + 7), ox = (-dz / l) * (off + 2.4), oz = (dx / l) * (off + 2.4); if (run > 0) out.push({ points: path(8, Math.max(0, run - 9), run, (q) => [p.x + ox + (dx / l) * q, p.z + oz + (dz / l) * q]), tint: 'white', dash: 0, weight: 0.7, fade: 1, alpha: 1 - clamp((t - b) / 3) }); } }
  return out;
}
const clock = (t) => { const h = hourAt(t), m = Math.round((h % 1) * 60); return `${Math.floor(h)}:${String(m).padStart(2, '0')}`; };
/** Names beside the four carriers, and the time in red once a carrier is hit. */
export const NAMES = ['akagi', 'kaga', 'soryu', 'hiryu'].map((id) => ({ id, name: id.toUpperCase(), when: HITS[id]?.[0], time: HITS[id]?.length ? clock(HITS[id][0]) : '' }));
