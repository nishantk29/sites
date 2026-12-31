// Cannae's deciding moment as a floor that re-lays itself. The plain starts in straight rows. As the jaws close, its
// stones slide into rings around the legions, from the south round both sides, and the last gap shuts behind them when
// Hasdrubal's horsemen arrive. Where men fall, their stones come out and leave the bare mortar.
// Everything is a pure function of the battle's clock; the men stand where the battle's UNITS put them.
import { UNITS } from './battle.js';
import { buildArmy, poseAt, place, fallTime, rng } from '../engine/timeline.js';

export const FLOATS = 11, RING = { r: 31, z: 0, from: 55, to: 71 };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), set = (...list) => list.map(rgb);
const PLAIN = set('#8f5a2a', '#844f22', '#9a6430', '#7a4a22', '#a06c38', '#8a5726'), SCRUB = set('#5f5a2c', '#6f5a28', '#6c3f1b');
const C = Object.fromEntries(Object.entries({ dark: '#1d1512', red: '#a32a17', brick: '#c9512b', cream: '#eadbb8', gold: '#e2a52e', teal: '#12686b', aqua: '#3f9c97', brown: '#5a3218', skin: '#cf8a58', steel: '#a4adae', deep: '#0f4a50', wine: '#6d2146', plum: '#7d2f86', lilac: '#a65fb5', ochre: '#c2862e', bay: '#7d3f22', sand: '#dcc08a' }).map(([k, v]) => [k, rgb(v)]));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const army = buildArmy(UNITS, 216), spot = [0, 0];
// Two units turn from a column into a line during this moment; each man walks from his place in one to his place in the other.
const LINES = { africaWest: [10, 47, 58], africaEast: [10, 47, 58], heavyHorse: [12, 58, 71] };
for (const unit of army) { const line = LINES[unit.id]; if (!line) continue; const [cols, from, to] = line, many = unit.figures.length, rows = Math.ceil(many / cols), order = [...unit.figures].sort((a, b) => a.u - b.u || a.v - b.v); order.forEach((f, i) => { const c = Math.floor(i / rows), r = i % rows; f.line = { u: (c + 0.5) / cols, v: (r + 0.5) / rows, from, to }; }); }

// Seen from this far up the ends of the lines would lie over each other: on the floor the Africans close in a little higher up the
// Romans' sides, and the middle draws in between them.
const tidy = (unit, at, t) => { if (unit.kind === 'african') at[1] -= 4.5 * ease((t - 54) / 10); else if (unit.id === 'centre') at[0] *= 1 - 0.2 * ease((t - 54) / 10); };
function stand(unit, f, t) { const p = poseAt(unit.keys, Math.min(t, f.falls)); const k = f.line ? ease((t - f.line.from) / (f.line.to - f.line.from)) : 0; place(p, k ? f.u + (f.line.u - f.u) * k : f.u, k ? f.v + (f.line.v - f.v) * k : f.v, spot); tidy(unit, spot, t); const loose = 0.3 + p.wild * 0.7; return { x: spot[0] + f.jx * loose, z: spot[1] + f.jz * loose, p }; }

/** The plain: every stone's place in the rows, its place in the rings, when it goes, and when it is lost. */
export function* plain(view) {
  const rand = rng(1831), S = view.stone, X = view.wide / 2 + 2, stones = [], cell = 2, grid = new Map(), key = (x, z) => Math.floor(x / cell) * 4096 + Math.floor(z / cell);
  for (let z = view.top - 1, j = 0; z < view.top + view.high + 2; z += S, j++, yield) for (let x = -X + (j % 3) * S * 0.33; x < X; x += S) {
    const s = { x: x + (rand() - 0.5) * 0.1 * S, z: z + (rand() - 0.5) * 0.08 * S + Math.sin(x * 0.16 + z * 0.05) * 0.35, a: Math.cos(x * 0.16 + z * 0.05) * 0.056 + (rand() - 0.5) * 0.12, w: S * (0.84 + rand() * 0.1), h: S * (0.84 + rand() * 0.08), start: 1e6, long: 1, out: 1e6, seed: rand() };
    const pick = rand(); s.dye = pick < 0.08 ? SCRUB[Math.floor(rand() * 3)] : PLAIN[Math.floor(rand() * 6)];
    s.to = s; stones.push(s); if (Math.hypot(s.x, s.z - RING.z) < RING.r) { const k = key(s.x, s.z); grid.has(k) ? grid.get(k).push(s) : grid.set(k, [s]); }
  }
  // Each place in the rings is filled by a free stone from close by, so nothing travels far.
  const slots = []; for (let r = S * 0.5, n = 0; r < RING.r - S * 0.5; r += S, n++) { const many = Math.max(1, Math.round((2 * Math.PI * r) / S)); for (let i = 0; i < many; i++) { const a = ((i + (n % 2) * 0.5) / many) * Math.PI * 2; slots.push({ x: Math.cos(a) * r, z: RING.z + Math.sin(a) * r, a: a + Math.PI / 2, r, n, wide: (2 * Math.PI * r) / many, luck: rand() }); } }
  slots.sort((p, q) => q.r - p.r + (p.luck - q.luck) * 2);
  yield; let done = 0;
  for (const slot of slots) {
    if (++done % 40 === 0) yield;
    const mark = view.bands.find((b) => slot.n >= b.at && slot.n < b.at + b.wide), stray = mark ? 26 : 0.8, wantX = slot.x + (rand() - 0.5) * stray, wantZ = slot.z + (rand() - 0.5) * stray; let best = null, near = 1e9;
    for (let ring = 0; ring < 34 && (!best || ring < 2); ring++) for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue; for (const s of grid.get(key(wantX + i * cell, wantZ + j * cell)) ?? []) { if (s.taken) continue; const d = (s.x - wantX) ** 2 + (s.z - wantZ) ** 2; if (d < near) { near = d; best = s; } } }
    if (!best) continue; best.taken = true;
    // The ring is laid from the south round both sides, and meets in the north.
    const round = Math.abs(Math.atan2(slot.x, slot.z - RING.z)) / Math.PI; best.to = { x: slot.x, z: slot.z, a: slot.a + Math.round((best.a - slot.a) / (Math.PI / 2)) * (Math.PI / 2) }; const quarter = Math.round((best.a - slot.a) / (Math.PI / 2)) % 2 !== 0;
    best.start = RING.from + (RING.to - RING.from) * round + slot.luck * 2.4 - 1.5 + (RING.r - slot.r) * 0.05; best.long = 2.2 + slot.luck * 1.4;
    if (mark) { best.shade = 0.8 + slot.luck * 0.4; best.dye = C[mark.hue]; } if (quarter) best.h = Math.min(best.h, slot.wide * 0.92); else best.w = Math.min(best.w, slot.wide * 0.92);
  }
  // A stone goes when the man standing on it does.
  const lost = new Map(), lostKey = (x, z) => Math.round(x / 1.6) * 4096 + Math.round(z / 1.6);
  for (const unit of army) for (const f of unit.figures) if (f.falls < 200 && !off(unit, f.falls)) { const at = stand(unit, f, f.falls), k = lostKey(at.x, at.z), item = { x: at.x, z: at.z, t: f.falls }; lost.has(k) ? lost.get(k).push(item) : lost.set(k, [item]); }
  yield; for (const s of stones) { if (++done % 400 === 0) yield; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const d of lost.get(lostKey(s.x + i * 1.6, s.z + j * 1.6)) ?? []) { const place_ = d.t > s.start + s.long * 0.5 ? s.to : s; if (Math.hypot(place_.x - d.x, place_.z - d.z) < 0.78 + s.seed * 0.35) s.out = Math.min(s.out, d.t + s.seed * 0.9); } }
  return stones;
}

// A man from above, facing up: [across, ahead, width, depth, colour, round]. The shield leads.
const foot = (coat, shield, helmet, { boss, wide = 1.36, spear = C.dark, deep = 0.42 } = {}) => [[-0.02, 0.02, 1.62, 1.56, C.dark, 0.5], ...(spear ? [[0.72, 0.5, 0.13, 2.3, spear, 0.06]] : []), [-0.42, -0.22, 0.56, 0.72, coat, 0.2], [0.42, -0.22, 0.56, 0.72, coat, 0.2], [-wide * 0.27, 0.5, wide * 0.5, deep, shield, 0.12], [wide * 0.27, 0.5, wide * 0.5, deep, shield, 0.12], [0, -0.12, 0.66, 0.66, helmet, 0.32], ...(boss ? [[0, 0.52, 0.3, 0.3, boss, 0.15]] : [])];
const horse = (coat, cloak, shield, cloth = null, mane = C.dark) => [[0, 0, 1.4, 3.3, C.dark, 0.7], [0, -1.55, 0.26, 0.7, mane, 0.12], [-0.28, -0.72, 0.5, 0.8, coat, 0.22], [0.28, -0.72, 0.5, 0.8, coat, 0.22], [-0.26, 0.48, 0.46, 0.8, coat, 0.2], [0.26, 0.48, 0.46, 0.8, coat, 0.2], [0, 1.2, 0.42, 0.74, coat, 0.18], [0, 1.72, 0.32, 0.44, mane, 0.14], ...(cloth ? [[0, -0.3, 1.1, 1.5, cloth, 0.2]] : []), [0, -0.1, 0.96, 0.54, cloak, 0.22], [0, -0.06, 0.5, 0.5, C.skin, 0.25], [-0.6, 0.1, 0.36, 0.92, shield, 0.17]];
const LOOKS = {
  legion: (f) => foot(C.red, f.luck < 0.3 ? C.brick : C.red, C.brick, { boss: C.gold }),
  light: (f, u) => foot(u.side === 'rome' ? C.cream : C.sand, u.side === 'rome' ? C.brick : C.aqua, C.brown, { spear: null, wide: 0.9 }),
  gaul: (f) => (Math.floor(f.u * 10) % 2 ? foot(C.lilac, C.plum, C.lilac, { wide: 1.2 }) : foot(C.plum, C.lilac, C.wine, { wide: 1.2 })),
  african: () => foot(C.aqua, C.deep, C.cream, { boss: C.cream }),
  horse: (f, u) => (u.side === 'rome' ? horse(C.bay, C.red, C.gold) : horse(f.luck < 0.5 ? C.cream : C.sand, C.deep, C.aqua, C.aqua)),
  numidian: () => horse(C.sand, C.cream, C.aqua, C.teal),
};
const HORSED = { horse: 1, numidian: 1 }, looks = army.map((u) => u.figures.map((f) => LOOKS[u.kind](f, u)));
export const MOST = looks.flat().reduce((n, l) => n + l.length, 0);

// Left off the floor: the slingers and javelin men, who had fallen back behind the lines, and the horsemen until they close the ring
// from behind. The lines told over the floor before that are about the men on foot, and riders at its edges were taken for a puzzle.
const BACK = 55, off = (unit, t) => unit.kind === 'light' || (HORSED[unit.kind] && t < BACK);

/** Writes every man's stones for this moment and returns how many there are. */
export function men(data, view, t) {
  let o = 0;
  army.forEach((unit, ui) => {
    if (off(unit, t)) return;
    const rome = unit.side === 'rome', was = poseAt(unit.keys, t - 0.3), pose = poseAt(unit.keys, t), go = clamp(Math.hypot(pose.x - was.x, pose.z - was.z) * 1.8);
    unit.figures.forEach((f, fi) => {
      const gone = t - f.falls; if (gone > 1.1) return;
      const at = stand(unit, f, t), { p } = at; if (Math.abs(at.x) > view.wide / 2 + 3 || at.z < view.top - 3 || at.z > view.top + view.high + 3) return;
      let face = ((p.a + (rome ? 180 : 0)) * Math.PI) / 180; if (rome && unit.kind === 'legion') { const edge = clamp((t - 50) / 14) * clamp((Math.max(Math.abs(f.u - 0.5) * 2, Math.abs(f.v - 0.5) * 2) - 0.45) * 3), away = Math.atan2(at.x - p.x, -(at.z - p.z)); face += Math.atan2(Math.sin(away - face), Math.cos(away - face)) * edge; }
      if (unit.id === 'centre') face += (f.u - 0.5) * -p.b * -0.16;
      const stir = p.wild * 0.5 + (unit.kind === 'legion' ? 0.25 : 0.1), beat = t * (HORSED[unit.kind] ? 7 : 4.6) + f.phase; face += Math.sin(beat * 0.45) * 0.16 * stir; const c = Math.cos(face), s = Math.sin(face);
      const jab = (HORSED[unit.kind] ? 0.12 : 0.1) * Math.max(go, stir * 0.8), fall = clamp(gone / 1.1);
      looks[ui][fi].forEach(([dx, ahead, w, h, dye, round], k) => {
        const step = k ? Math.sin(beat + k * 1.9) * jab : 0, X = dx * 1.08, Z = -(ahead * 1.08 + step), spread = fall * (0.3 + (k % 4) * 0.22);
        data[o] = at.x + X * c - Z * s + Math.cos(f.phase + k * 2.4) * spread; data[o + 1] = at.z + X * s + Z * c + Math.sin(f.phase + k * 2.4) * spread; data[o + 2] = face + fall * Math.sin(k * 2.1 + f.phase) * 0.9; data[o + 3] = 1 - fall * (k ? 1 : 3);
        data[o + 4] = w * 1.08; data[o + 5] = h * 1.08; data[o + 6] = k ? round : -round; data[o + 7] = dye[0]; data[o + 8] = dye[1]; data[o + 9] = dye[2]; data[o + 10] = (f.luck + k * 0.37) % 1; o += FLOATS;
      });
    });
  });
  return o / FLOATS;
}

/**
 * Wide boxes see the whole field at once. A narrow one stands back until both ends of Hannibal's line are in it, and comes down
 * to the ring as it closes: `at` is that box at a moment, as [left, top, width, height].
 */
export function viewFor(width, height) {
  const shape = width / height, wide = shape > 1.35, high = wide ? 54 : 88 / shape, top = wide ? -28 : 1 - high / 2;
  const at = (t) => { const k = wide ? 0 : ease((t - 50) / 9), h = high + (50 - high) * k; return [-shape * h / 2, top + (-26 - top) * k, shape * h, h]; };
  return { high, top, at, wide: shape * high, stone: wide ? 0.86 : 0.98, bands: [[28, 1, 'dark'], [29, 1, 'cream'], [30, 1, 'dark']].map(([n, many, hue]) => ({ at: n - (wide ? 0 : 3), wide: many, hue })) };
}
