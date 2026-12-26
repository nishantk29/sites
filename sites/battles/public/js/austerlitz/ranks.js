// Where every man of a unit stands, which way he looks and how far he has walked, as plain functions of the battle's time.
// No drawing here, so tests can run it. battle.js says where a unit is and how much ground it covers; this file draws the
// men up inside that ground in companies, with gaps a reader can see, and walks each man from one order to the next.
import { poseAt, smooth, rng } from '../engine/timeline.js';

export const STEP = 0.2;
// The ground one full stride (two paces) covers, in units of 100 m on this map, where a man is drawn 1.2 high.
export const CYCLE = { foot: 1.0, horse: 3.0 };
export const mounted = (kind) => /horse|heavy|staff/i.test(kind);

/** Places for n men in a block w wide and d deep, as [u, v] pairs from 0 to 1: companies of files, ranks in threes. */
export function slots(n, w, d, horse = false) {
  const deep = horse ? 2.3 : 1.25, cols = Math.max(1, Math.min(n, Math.round(Math.sqrt((n * w * deep) / d)))), rows = Math.ceil(n / cols);
  const files = horse ? 6 : 8, ranks = horse ? 2 : 3, gapX = 1.1, gapZ = horse ? 0.7 : 1.15;
  const x = (i) => i + Math.floor(i / files) * gapX, z = (j) => j + Math.floor(j / ranks) * gapZ, wide = x(cols - 1) || 1, long = z(rows - 1) || 1;
  const out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols), col = i - row * cols, last = row === rows - 1 ? n - row * cols : cols;
    out[i * 2] = cols === 1 ? 0.5 : (x(col) + (x(cols - 1) - x(last - 1)) / 2) / wide; out[i * 2 + 1] = rows === 1 ? 0.5 : z(row) / long;
  }
  return out;
}

/** The orders a unit stands in, one for each of its keys. Where the ground it fills changes shape, each new place goes to the nearest man still free. */
export function drillBook(unit) {
  const n = unit.figures.length, horse = mounted(unit.kind), book = [];
  for (const k of unit.keys) {
    const was = book[book.length - 1];
    if (was && Math.abs(Math.log((k.w / k.d) / was.shape)) < 0.12) { book.push(was); continue; }
    const want = slots(n, k.w, k.d, horse), got = new Float32Array(n * 2);
    if (!was) got.set(want);
    else {
      const free = new Set(Array.from({ length: n }, (_, i) => i));
      for (let s = 0; s < n; s++) {
        let best = -1, near = Infinity;
        for (const i of free) { const dx = (was.at[i * 2] - want[s * 2]) * k.w, dz = (was.at[i * 2 + 1] - want[s * 2 + 1]) * k.d, far = dx * dx + dz * dz; if (far < near) { near = far; best = i; } }
        free.delete(best); got[best * 2] = want[s * 2]; got[best * 2 + 1] = want[s * 2 + 1];
      }
    }
    book.push({ at: got, shape: k.w / k.d });
  }
  return book;
}

// Three units share their ground with foot soldiers for a while. They are drawn a little to one side then, so that guns roll beside
// the column and not through it, and the Guards' horses meet clear of the infantry: how far, from, fully, until, over, and which way.
const ASIDE = { russianGuns: [3.6, -2, -1, 27, 38, 0.5, 0.87], guardHorse: [4.2, 95, 99.5, 107, 112, 0.05, 1], tsarHorse: [4.2, 93, 98, 107, 112, 0.05, 1] };
// What a unit is doing at a moment, worked out once for all its men: its ground, and the two orders it is between.
export function orders(unit, t) {
  const { keys, book } = unit; let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const j = Math.min(i + 1, keys.length - 1), a = keys[i], b = keys[j], pose = poseAt(keys, t), r = (pose.a * Math.PI) / 180, side = ASIDE[unit.id];
  if (side) { const [by, on, full, off, gone] = side, k = by * smooth(Math.min(1, Math.max(0, Math.min((t - on) / (full - on), (gone - t) / (gone - off))))); pose.x += k * side[5]; pose.z += k * side[6]; }
  return { pose, from: book[i].at, to: book[j].at, k: b.t > a.t ? smooth(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))) : 0, c: Math.cos(r), s: Math.sin(r), room: mounted(unit.kind) ? 1.35 : 1 };
}
/** Where man i stands: his place in the order, a little ragged, and more so the wilder the fight. */
export function stand(o, f, i, out) {
  const { pose, from, to, k, c, s, room } = o, loose = 0.16 + pose.wild * 1.7;
  const u = from[i * 2] + (to[i * 2] - from[i * 2]) * k, v = from[i * 2 + 1] + (to[i * 2 + 1] - from[i * 2 + 1]) * k;
  const x = (u - 0.5) * pose.w * (0.93 + room * 0.07) + f.jx * loose, z = (v - 0.5) * pose.d * room + f.jz * loose;
  out[0] = pose.x + x * c - z * s; out[1] = pose.z + x * s + z * c;
  return out;
}

/** How far a unit's men have walked by each moment: the mean over its corners, so that wheeling round counts as well as going on. */
export function track(unit, duration) {
  const n = Math.ceil(duration / STEP) + 1, out = new Float32Array(n), corners = [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]], was = corners.map(() => [0, 0]);
  for (let i = 0; i < n; i++) {
    const p = poseAt(unit.keys, i * STEP), r = (p.a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); let sum = 0;
    corners.forEach(([u, v], k) => { const x = p.x + u * p.w * c - v * p.d * s, z = p.z + u * p.w * s + v * p.d * c; if (i) sum += Math.hypot(x - was[k][0], z - was[k][1]); was[k][0] = x; was[k][1] = z; });
    out[i] = i ? out[i - 1] + sum / 4 : 0;
  }
  return out;
}
/** The value of a table at a moment. */
export function walked(table, t) {
  const x = Math.min(table.length - 1.001, Math.max(0, t / STEP)), i = Math.floor(x);
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}
// How hard the legs work at a speed in units a second: not at all standing, a full step from a steady march, more at a run.
export const gait = (speed) => { const s = (speed - 0.06) / 0.85; return s <= 0 ? 0 : Math.min(1.6, Math.sqrt(s) * smooth(Math.min(1, s / 0.3))); };

// Which way a man faces. On the march he looks where he goes; stepping back slowly he still faces the enemy; driven off, he turns round.
export function heading(a, dx, dz, speed, luck) {
  if (speed < 0.12) return a;
  let turn = Math.atan2(dx, -dz) - a; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const back = smooth(Math.min(1, Math.max(0, (Math.abs(turn) - 1.6) / 0.6))), k = smooth(Math.min(1, Math.max(0, (speed - 0.12 - back * 0.43) / 0.5)));
  if (Math.abs(turn) > 2.6 && (luck > 0.5) !== turn > 0) turn -= Math.sign(turn) * Math.PI * 2;
  return a + turn * k;
}

// A unit goes or halts, limbers up or unlimbers at a word, but its men take a moment over it. Worked out once for every fifth of a
// second: which way it is bound (`way`, never wrapped round) and how far its guns are hitched to their teams (`hitch`, 0 to 1).
export function manner(unit, duration) {
  const n = Math.ceil(duration / STEP) + 1, bound = new Float32Array(n), rolls = new Float32Array(n); let last = null;
  for (let i = 0; i < n; i++) {
    const p = orders(unit, i * STEP).pose, q = orders(unit, Math.min(duration, i * STEP + 0.25)).pose, dx = q.x - p.x, dz = q.z - p.z, speed = Math.hypot(dx, dz) * 4;
    const to = heading((p.a * Math.PI) / 180, dx, dz, speed, 0.6); last = last === null ? to : last + Math.atan2(Math.sin(to - last), Math.cos(to - last));
    bound[i] = last; rolls[i] = speed > 0.12 ? 1 : 0;
  }
  const eased = (list, by) => list.map((_, i) => { let sum = 0; for (let k = -by; k <= by; k++) sum += list[Math.min(n - 1, Math.max(0, i + k))]; return sum / (2 * by + 1); });
  return { way: eased(eased(bound, 2), 2), hitch: eased(rolls, 5) };
}

// Volley and reload, one round. `c` is seconds into it. up: musket at the shoulder; load: the ramrod's stroke; kick: the recoil.
export const ROUND = { long: 5.4, up: 0.7, shot: 1.15, down: 2.1 };
export function volley(c) {
  const k = (a, b) => smooth(Math.min(1, Math.max(0, (c - a) / (b - a))));
  return { up: k(0, ROUND.up) * (1 - k(ROUND.shot + 0.45, ROUND.down)), load: k(ROUND.down, 2.5) * (1 - k(4.8, 5.3)), kick: c >= ROUND.shot && c < 1.55 ? Math.sin(((c - ROUND.shot) / 0.4) * Math.PI) : 0, since: c - ROUND.shot };
}

// Who carries what. Each company's colours, its drummer and its officer stand in front, in the middle.
export function roles(unit) {
  const n = unit.figures.length, out = new Array(n).fill('');
  if (mounted(unit.kind) || unit.kind === 'gun') return out;
  const first = slots(n, unit.keys[0].w, unit.keys[0].d); let cols = 1; while (cols < n && first[cols * 2 + 1] === first[1]) cols++;
  const mid = Math.floor(cols / 2);
  for (let row = 0, k = 0; row * cols + mid < n; row += Math.max(3, Math.round(36 / cols / 3) * 3), k++) {
    const i = row * cols + mid; out[i] = 'flag';
    if (i + 1 < n && cols > 2) out[i + 1] = 'drum';
    if (i - 1 >= 0 && cols > 1) out[i - 1] = 'officer';
  }
  return out;
}

/** When each patch of ground was first walked on (0 to 255 over the battle) and how well trodden it is, as size x size pairs of bytes. */
export function trodden(army, duration, size, wide = 200) {
  const when = new Uint8Array(size * size).fill(255), out = new Uint8Array(size * size * 2), p = [0, 0], rand = rng(9);
  for (const u of army) for (let t = 0; t <= duration; t += 0.7) {
    const o = orders(u, t), mark = Math.round((t / duration) * 254);
    for (let i = Math.floor(rand() * 3); i < u.figures.length; i += 3) {
      if (u.figures[i].falls < t) continue;
      stand(o, u.figures[i], i, p);
      const cx = Math.round((p[0] / wide + 0.5) * size), cz = Math.round((p[1] / wide + 0.5) * size);
      for (let z = -1; z < 2; z++) for (let x = -1; x < 2; x++) { const k = (cz + z) * size + cx + x; if (when[k] > mark) when[k] = mark; }
    }
  }
  // Soften the edge: a patch beside trodden ground is half trodden, from the same time on.
  for (let z = 3; z < size - 3; z++) for (let x = 3; x < size - 3; x++) {
    let first = 255, sum = 0; for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) { const w = when[(z + b) * size + x + a]; if (w < 255) { sum++; if (w < first) first = w; } }
    const k = z * size + x; out[k * 2] = when[k] < 255 ? when[k] : first; out[k * 2 + 1] = (sum / 49) * 255;
  }
  return out;
}
