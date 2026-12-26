// The walls and towns of 1565, simplified from later descriptions and period maps, and how they come down. The same rule
// that lowers a wall in the drawing program (shaders.js) is worked out here, so men stand on what is left of it.
import { rng } from '../engine/timeline.js';
import { ground, heightAt } from './harbour.js';
import { CREAM, DARK, Mesh, ROOF, STONE, STONE_DARK, STONE_LIT, WOOD, hex } from './shapes.js';

export const RUINS = ['elmo', 'ravelin', 'angelo', 'michael', 'birguWall', 'castile', 'town'];
// Where the guns beat hardest on each work: x, z, and how wide the breach opens.
export const HITS = [[21.2, -40.6, 3], [16.4, -42, 3], [27.5, -1.5, 2], [26, 25.4, 2.6], [36.4, 19.6, 2.6], [46.4, 16.9, 2.7], [0, 0, 0.001]];

const fract = (n) => n - Math.floor(n), step = (a, b, n) => { const u = Math.min(1, Math.max(0, (n - a) / (b - a))); return u * u * (3 - 2 * u); };
const hash = (x, y) => { let a = fract(x * 0.1031), b = fract(y * 0.1030); const d = a * (b + 33.33) + b * (a + 33.33); a += d; b += d; return fract((a + b) * a); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
/** How much of a wall's height is left at a place, 1 to about 0.1, when its work is `ruin` broken. */
export function stands(group, x, z, ruin) {
  const [hx, hz, wide] = HITS[group], k = noise(x * 0.9 + 11, z * 0.9 + 11) * 0.55 + noise(x * 2.7, z * 2.7) * 0.4 + 0.75 * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (wide * wide));
  return 1 - ruin * step(0.25, 1.05, k + ruin * 0.3 - 0.12) * 0.9;
}

export const WALLS = {
  elmo: [[18.6, -40.2], [22, -41.6], [22.3, -46.6], [24.6, -43.8], [28.4, -45], [26.3, -42], [27.6, -38.2], [23.8, -39.4], [21.3, -36.6], [21.4, -39.6]],
  birguLand: [[31.4, 16.5], [34, 17.2], [35, 19.8], [38, 19.6], [38.6, 17.2], [42.4, 16.2]],
  castile: [[42.4, 16.2], [43.6, 18.2], [47.4, 16.6], [47.2, 13.6], [49.4, 9.6]],
  michael: [[17.6, 24.2], [20, 24], [20.6, 26.6], [23.8, 26.8], [24.6, 24.4], [27, 24.4], [27.8, 26.4], [30.2, 25.4]],
};
// Places along the top of each wall, filled as the walls are built: { x, z, base, top, nx, nz (the way out) }.
export const TOPS = {};
const spread = (a, b, gap) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };

function wall(m, name, points, tall, thick, group, within, closed) {
  const move = 10 + RUINS.indexOf(group), line = closed ? [...points, points[0]] : points, tops = (TOPS[name] ||= []);
  for (let k = 0; k < line.length - 1; k++) {
    const pts = spread(line[k], line[k + 1], 0.45), dx = line[k + 1][0] - line[k][0], dz = line[k + 1][1] - line[k][1], l = Math.hypot(dx, dz);
    let nx = -dz / l, nz = dx / l; // the way out, away from the middle of the work
    if ((line[k][0] + dx / 2 - within[0]) * nx + (line[k][1] + dz / 2 - within[1]) * nz < 0) { nx = -nx; nz = -nz; }
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], ha = heightAt(...a), hb = heightAt(...b), T = Math.max(heightAt(...line[k]), heightAt(...line[k + 1]), ha, hb) * 0.35;
      const top = (h) => h * 0.65 + T + tall, foot = Math.min(ha, hb) - 0.2, base = Math.min(ha, hb), at = (p, h, o) => [p[0] + nx * o, h, p[1] + nz * o], cr = thick * 0.5, out = cr + tall * 0.16;
      m.style(i % 2 ? STONE : STONE_LIT, 3, move, base);
      m.quad(at(b, foot, out), at(a, foot, out), at(a, top(ha) * 0.86 + foot * 0.14, cr), at(b, top(hb) * 0.86 + foot * 0.14, cr));
      m.style(STONE_LIT, 0, move, base).quad(at(b, top(hb) * 0.86 + foot * 0.14, cr + 0.07), at(a, top(ha) * 0.86 + foot * 0.14, cr + 0.07), at(a, top(ha) * 0.89 + foot * 0.11, cr + 0.07), at(b, top(hb) * 0.89 + foot * 0.11, cr + 0.07));
      m.style(i % 2 ? STONE : STONE_LIT, 3, move, base).quad(at(b, top(hb) * 0.86 + foot * 0.14, cr), at(a, top(ha) * 0.86 + foot * 0.14, cr), at(a, top(ha), cr), at(b, top(hb), cr));
      m.style(i % 2 ? STONE_DARK : STONE, 3, move, base).quad(at(a, foot, -cr), at(b, foot, -cr), at(b, top(hb), -cr), at(a, top(ha), -cr));
      m.style(ROOF, 0, move, base).quad(at(a, top(ha), cr), at(a, top(ha), -cr), at(b, top(hb), -cr), at(b, top(hb), cr));
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], high = top((ha + hb) / 2);
      if (i % 2) m.style(STONE_LIT, 3, move, base).box(mid[0] + nx * cr * 0.82, high, mid[1] + nz * cr * 0.82, 0.36, 0.3, 0.2, Math.atan2(dz, dx));
      tops.push({ x: mid[0] - nx * cr * 0.1, z: mid[1] - nz * cr * 0.1, base, top: high, nx, nz, group: move - 10, thick });
    }
  }
}
function block(m, x, z, w, h, d, turn, group, colour = STONE, base = heightAt(x, z)) {
  const g = group ? 10 + RUINS.indexOf(group) : 0, c = Math.cos(turn), s = Math.sin(turn);
  if (group && group !== 'town') return keep(m, x, z, w, h, d, c, s, g, colour, base);
  m.style(colour, 3, g, base).box(x, base - 0.3, z, w, h + 0.3, d, turn);
  m.style(ROOF, 0, g, base).box(x, base + h, z, w * 1.05, 0.07, d * 1.05, turn);
  m.style(STONE_DARK, 0, g, base).box(x, base + h + 0.02, z, w * 0.86, 0.06, d * 0.84, turn);
  return { q: (i, j) => [x + i * c - (d / 2 + 0.02) * s, base + j, z + i * s + (d / 2 + 0.02) * c], g, base };
}
// A gun tower of a fort, built in small squares so that it breaks unevenly, with a string course and a parapet with gaps for guns.
function keep(m, x, z, w, h, d, c, s, g, colour, base) {
  const nx = Math.round(w / 0.45), nz = Math.round(d / 0.45), at = (i, j, y, out = 1) => { const u = (i / nx - 0.5) * w * out, v = (j / nz - 0.5) * d * out; return [x + u * c - v * s, y, z + u * s + v * c]; }, foot = base - 0.3, top = base + h, rows = [foot, base + h * 0.5, top];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) m.style((i + j) % 2 ? ROOF : STONE_LIT, 0, g, base).quad(at(i, j + 1, top), at(i + 1, j + 1, top), at(i + 1, j, top), at(i, j, top));
  const face = (p, q, k) => {
    for (let r = 0; r < 2; r++) m.style((k + r) % 2 ? STONE : colour, 3, g, base).quad(p(rows[r], 1.05 - r * 0.02), q(rows[r], 1.05 - r * 0.02), q(rows[r + 1], 1.03 - r * 0.03), p(rows[r + 1], 1.03 - r * 0.03));
    m.style(STONE_LIT, 0, g, base).quad(p(top - 0.1, 1.05), q(top - 0.1, 1.05), q(top, 1.05), p(top, 1.05)).quad(p(top, 1.05), q(top, 1.05), q(top, 0.98), p(top, 0.98));
    if (k % 3) { const y = top + 0.34; m.style(STONE_LIT, 3, g, base).quad(p(top, 1), q(top, 1), q(y, 1), p(y, 1)).quad(q(top, 0.86), p(top, 0.86), p(y, 0.86), q(y, 0.86)).quad(p(y, 1), q(y, 1), q(y, 0.86), p(y, 0.86)).quad(p(top, 0.86), p(top, 1), p(y, 1), p(y, 0.86)).quad(q(top, 1), q(top, 0.86), q(y, 0.86), q(y, 1)); }
  };
  for (let i = 0; i < nx; i++) { face((y, o) => at(i, nz, y, o), (y, o) => at(i + 1, nz, y, o), i + 1); face((y, o) => at(i + 1, 0, y, o), (y, o) => at(i, 0, y, o), i + 1); }
  for (let j = 0; j < nz; j++) { face((y, o) => at(nx, j + 1, y, o), (y, o) => at(nx, j, y, o), j + 1); face((y, o) => at(0, j, y, o), (y, o) => at(0, j + 1, y, o), j + 1); }
}
function house(m, x, z, w, h, d, turn, colour, luck) {
  const { q, g, base } = block(m, x, z, w, h, d, turn, 'town', colour), hole = (i, j, a, b, c = DARK) => m.style(c, 0, g, base).quad(q(i - a, j), q(i + a, j), q(i + a, j + b), q(i - a, j + b));
  hole(-w * 0.18, 0, 0.17, 0.62); hole(-w * 0.18, 0.62, 0.21, 0.07, STONE_LIT);
  if (h > 1.25) { hole(w * 0.24, h * 0.58, 0.11, 0.3); hole(w * 0.24, h * 0.58 - 0.06, 0.16, 0.06, STONE_LIT); if (w > 1.7) hole(-w * 0.3, h * 0.62, 0.1, 0.26); }
  if (luck > 0.6) m.style(luck > 0.8 ? hex('#a8432f') : hex('#6b7f8a'), 0, g, base).quad(q(-w * 0.34, 0.86), q(w * 0.02, 0.86), [q(w * 0.02, 0.66)[0] - Math.sin(turn) * 0.36, base + 0.68, q(w * 0.02, 0.66)[2] + Math.cos(turn) * 0.36], [q(-w * 0.34, 0.66)[0] - Math.sin(turn) * 0.36, base + 0.68, q(-w * 0.34, 0.66)[2] + Math.cos(turn) * 0.36]);
}
export const HOUSES = [];
function town(m, inside, count, seed, faces, k = 1) {
  const rand = rng(seed), placed = [];
  for (let n = 0; n < 6000 && placed.length < count; n++) {
    const [x, z] = inside(rand), w = (1.35 + rand() * 0.95) * k, d = (1.2 + rand() * 0.7) * k;
    if (ground(x, z) < 3 || placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + w) * 0.6)) continue;
    placed.push([x, z, w]); HOUSES.push([x, z, w]);
    house(m, x, z, w, (1.05 + rand() * 1.15) * k, d, faces + (rand() - 0.5) * 0.3, [STONE, STONE_LIT, STONE_DARK, hex('#e6d0a4')][(rand() * 4) | 0], rand());
  }
}
function church(m, x, z, turn, k = 1) {
  const y = heightAt(x, z), g = 10 + RUINS.indexOf('town'), TILE = hex('#b9805a');
  const { q } = block(m, x, z, 1.5 * k, 1.35 * k, 2.4 * k, turn, 'town', STONE_LIT);
  m.style(DARK, 0, g, y).quad(q(-0.22 * k, 0), q(0.22 * k, 0), q(0.22 * k, 0.7 * k), q(-0.22 * k, 0.7 * k));
  m.style(TILE, 0, g, y).turned(x, z, [[y + 1.35 * k, 0.6 * k], [y + 1.75 * k, 0.55 * k], [y + 2.1 * k, 0.3 * k], [y + 2.28 * k, 0.03]], 10);
  const tx = x + Math.cos(turn) * 1.1 * k, tz = z + Math.sin(turn) * 1.1 * k;
  block(m, tx, tz, 0.6 * k, 2.7 * k, 0.6 * k, turn, 'town', STONE, y);
  m.style(TILE, 0, g, y).turned(tx, tz, [[y + 2.75 * k, 0.4 * k], [y + 3.3 * k, 0.02]], 4, 1, turn + Math.PI / 4);
}
export const MILLS = [[13.6, 7.4], [16.4, 9.8], [18.6, 13.2]];
function windmill(m, x, z) {
  const y = heightAt(x, z);
  m.style(STONE_LIT, 3).turned(x, z, [[y - 0.2, 0.62], [y + 1.9, 0.48]], 10);
  m.style(hex('#a8794f')).turned(x, z, [[y + 1.9, 0.56], [y + 2.5, 0.02]], 10);
}

export function buildWorks() {
  const m = new Mesh(), ELMO = [23.8, -41.6];
  // St Elmo: a star with a tall gun platform towards the sea and an outwork on the Marsamxett side.
  wall(m, 'elmo', WALLS.elmo, 1.7, 0.8, 'elmo', ELMO, true);
  block(m, 24, -42.2, 2.1, 1.6, 1.7, -0.7, 'elmo');
  block(m, 27.1, -47, 1.9, 2.5, 1.7, -0.6, 'elmo', STONE_LIT);
  wall(m, 'ravelin', [[17.2, -43.8], [15.6, -41.6], [18.2, -41.8]], 1, 0.6, 'ravelin', [17, -42.4], true);
  // St Angelo: walls stepping up from the water to an old castle.
  wall(m, 'angelo', [[25.4, -1.8], [28.6, -2], [30, 0.2], [31, 2.4], [27.4, 3], [26, 0.6]], 1.6, 0.7, 'angelo', [28, 0.5], true);
  block(m, 27.9, -0.4, 2.6, 2.7, 2, 0.15, 'angelo');
  block(m, 28.6, 1.3, 1.9, 3.4, 1.5, 0.15, 'angelo', STONE_LIT);
  block(m, 27.2, -0.9, 1, 4.1, 1, 0.15, 'angelo', STONE_LIT);
  // The two land fronts.
  wall(m, 'birguLand', WALLS.birguLand, 2, 1.05, 'birguWall', [38, 10]);
  wall(m, 'castile', WALLS.castile, 2, 1.05, 'castile', [40, 10]);
  wall(m, 'michael', WALLS.michael, 1.9, 1, 'michael', [22, 18]);
  block(m, 23.6, 23.4, 2.7, 2.9, 1.7, 0.1, 'michael', STONE_LIT);
  // Low walls along the towns' shores.
  wall(m, 'bay', [[33, 3.8], [38, 5.8], [43, 7.6], [46.6, 8.6]], 0.9, 0.45, 'birguWall', [38, 10]);
  wall(m, 'spur', [[10.2, 4.6], [11.4, 8], [13.4, 12], [15.4, 16], [17, 20], [17.7, 24]], 1, 0.5, 'michael', [20, 12]);
  town(m, (r) => { const u = r(), v = r(); return [31 + u * 14, 5.6 + u * 4 + v * (9.8 - u * 5)]; }, 34, 7, 0.25);
  town(m, (r) => { const u = r(); return [13 + u * 12 + (r() - 0.5) * 5, 6.6 + u * 13 + (r() - 0.5) * 3]; }, 22, 11, 1.05);
  church(m, 36.4, 10.6, 0.3, 1.45);
  church(m, 21.6, 14.4, 1.0, 1.2);
  // Bormla and the scattered villages stood outside the walls.
  town(m, (r) => [27 + r() * 9, 30.5 + r() * 3.5], 6, 5, 0.2, 0.85);
  town(m, (r) => [-70 + r() * 12, 14 + r() * 9], 9, 21, 0.4); church(m, -64, 18, 0.4, 1.2);
  town(m, (r) => [48 + r() * 13, 56 + r() * 8], 10, 29, 0.1); church(m, 55, 60, 0.1, 1.3);
  for (const [x, z] of MILLS) windmill(m, x, z);
  return m;
}
export function millSails() {
  const m = new Mesh();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283, c = Math.cos(a), s = Math.sin(a), n = [-s, c];
    m.style(WOOD, 0, 5).bar([0, 0, 0], [c, s, 0], 0.05);
    m.style(CREAM, 0, 5).tri([c * 0.25, s * 0.25, 0.02], [c, s, 0.02], [c * 0.9 + n[0] * 0.42, s * 0.9 + n[1] * 0.42, 0.02]);
  }
  return m;
}
// The boom across the galley creek and the floating bridge behind it.
export const CHAIN = [[17.6, 3.4], [27.2, 3.2]];
export const BRIDGE = [[22.2, 8.6], [28.8, 8.6]];
export function buildCreek() {
  const m = new Mesh(), [a, b] = CHAIN, n = 11, IRON = hex('#4b4541');
  for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n; m.style(i % 2 ? WOOD : hex('#a07a50')).bar([x, 0.12, a[1] - 0.4], [x, 0.12, a[1] + 0.4], 0.34, 0.3); }
  for (let i = 0; i < n * 4; i++) { const u = i / (n * 4), x = a[0] + (b[0] - a[0]) * u, y = 0.34 + Math.sin(u * n * Math.PI) ** 2 * -0.12; m.style(IRON).bar([x, y, a[1]], [x + 0.21, y, a[1]], i % 2 ? 0.17 : 0.06, i % 2 ? 0.06 : 0.17); }
  const [c, d] = BRIDGE;
  for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, x = c[0] + (d[0] - c[0]) * u; m.style(i % 2 ? WOOD : hex('#a07a50')).box(x, 0.24, c[1], 0.52, 0.07, 0.9); if (i % 2) m.style(DARK).box(x, 0, c[1], 0.36, 0.24, 1.6); }
  return m;
}
