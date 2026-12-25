// Builds the city as plain triangles. Light is worked out once, here, and stored in each corner's colour, so the phone
// only has to add haze and windows. Each corner is x, y, z, r, g, b, u, w: u runs along a wall, w says it has windows.
import { points, makeRoad } from '../core/road.js';

const SUN = (() => { const v = [-0.45, 0.62, 0.64], l = Math.hypot(...v); return v.map((n) => n / l); })();
export const SUNWAY = SUN;
export const CELL = 240;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const COLOURS = {
  sand: rgb('#E6C48E'), road: rgb('#45464F'), verge: rgb('#D7B074'), line: rgb('#F4F0E4'), yellow: rgb('#F2B535'),
  kerb: rgb('#CFC7B6'), shade: rgb('#9C86A0'), deck: rgb('#B9B4AC'), pillar: rgb('#A49E95'), leaf: rgb('#3F7A52'), frond: rgb('#56925A'), trunk: rgb('#8A5E3B'),
  metro: rgb('#D9D5CC'), shell: rgb('#C9A15B'), pole: rgb('#6F7078'), sign: rgb('#1C5E9E'), finish: rgb('#F0A23B'), dark: rgb('#2A2B33'),
};
const WALLS = ['#E9DFD0', '#C9D6DF', '#D9B48F', '#8FB0C2', '#F1E9DC', '#B7A69A', '#7E9DB5'].map(rgb);
const LOW = ['#EBD9BC', '#DCC3A0', '#F3E8D2', '#CFA986', '#D8CDBD'].map(rgb);

export function makeMesh() {
  const cells = new Map();
  let into = null;
  const cell = (x, z) => {
    const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    let c = cells.get(key);
    if (!c) cells.set(key, (c = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, data: [] }));
    return c;
  };
  const corner = (p, c, u = 0, w = 0) => into.push(p[0], p[1], p[2], c[0], c[1], c[2], u, w);
  // a, b, c, d go round the face. normal decides how brightly the sun catches it.
  function quad(a, b, c, d, colour, normal, u = [0, 0], w = 0, at = a) {
    into = cell(at[0], at[2]).data;
    const lit = normal ? 0.66 + 0.42 * Math.max(0, normal[0] * SUN[0] + normal[1] * SUN[1] + normal[2] * SUN[2]) : 1;
    const k = colour.map((v) => Math.min(1, v * lit));
    corner(a, k, u[0], w); corner(b, k, u[1], w); corner(c, k, u[1], w);
    corner(a, k, u[0], w); corner(c, k, u[1], w); corner(d, k, u[0], w);
  }
  return { cells, quad };
}

const UP = [0, 1, 0];
// A flat strip along a line: width in metres, at height y (a number, or a function of the point's index).
function strip(mesh, pts, width, y, colour, offset = 0) {
  const high = typeof y === 'function' ? y : () => y;
  const side = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    return [[p[0] + nx * (offset - width / 2), high(i), p[1] + nz * (offset - width / 2)], [p[0] + nx * (offset + width / 2), high(i), p[1] + nz * (offset + width / 2)]];
  });
  for (let i = 1; i < pts.length; i++) mesh.quad(side[i - 1][0], side[i - 1][1], side[i][1], side[i][0], colour, UP);
}

// A box standing on the ground or in the air, turned to heading h.
function box(mesh, x, y, z, long, high, wide, h, colour) {
  const c = Math.cos(h), s = Math.sin(h), p = (a, b, t) => [x + a * c - b * s, y + t, z + a * s + b * c];
  const l = long / 2, w = wide / 2, at = [x, y, z];
  const face = (a, b, d, e, n) => mesh.quad(a, b, d, e, colour, n, [0, 0], 0, at);
  face(p(-l, -w, high), p(-l, w, high), p(l, w, high), p(l, -w, high), UP);
  face(p(l, -w, 0), p(l, w, 0), p(l, w, high), p(l, -w, high), [c, 0, s]);
  face(p(-l, w, 0), p(-l, -w, 0), p(-l, -w, high), p(-l, w, high), [-c, 0, -s]);
  face(p(l, w, 0), p(-l, w, 0), p(-l, w, high), p(l, w, high), [-s, 0, c]);
  face(p(-l, -w, 0), p(l, -w, 0), p(l, -w, high), p(-l, -w, high), [s, 0, -c]);
}

function area(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
  return a / 2;
}

// Cuts a simple outline into triangles by snipping off one corner at a time.
export function triangles(ring) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const sign = Math.sign(area(ring)) || 1, left = ring.map((_, i) => i), out = [];
  const inside = (p, a, b, c) => turn(a, b, p) * sign >= 0 && turn(b, c, p) * sign >= 0 && turn(c, a, p) * sign >= 0;
  for (let guard = 0; left.length > 3 && guard < 400; guard++) {
    let cut = false;
    for (let i = 0; i < left.length; i++) {
      const a = ring[left[(i + left.length - 1) % left.length]], b = ring[left[i]], c = ring[left[(i + 1) % left.length]];
      if (turn(a, b, c) * sign <= 0) continue;
      if (left.some((k) => ring[k] !== a && ring[k] !== b && ring[k] !== c && inside(ring[k], a, b, c))) continue;
      out.push([a, b, c]); left.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (left.length === 3) out.push(left.map((i) => ring[i]));
  return out;
}

function building(mesh, shadows, [height, base, flat], n) {
  let ring = points(flat);
  if (area(ring) < 0) ring = ring.reverse();
  const tall = height > 45, colour = tall ? WALLS[(n * 5) % WALLS.length] : LOW[(n * 3) % LOW.length];
  const at = [ring[0][0], 0, ring[0][1]];
  let run = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.05) continue;
    mesh.quad([a[0], base, a[1]], [b[0], base, b[1]], [b[0], height, b[1]], [a[0], height, a[1]], colour, [dz / l, 0, -dx / l], [run, run + l], tall ? 1 : height > 8 ? 2 : 0, at);
    run += l;
    // The shadow each wall throws on the ground.
    if (base < 3) {
      const reach = Math.min(height, 130) / SUN[1], ox = -SUN[0] * reach, oz = -SUN[2] * reach;
      shadows.quad([a[0], 0.05, a[1]], [b[0], 0.05, b[1]], [b[0] + ox, 0.05, b[1] + oz], [a[0] + ox, 0.05, a[1] + oz], COLOURS.shade, null, [0, 0], 0, at);
    }
  }
  const roof = colour.map((v) => v * 0.93);
  for (const [a, b, c] of triangles(ring)) mesh.quad([a[0], height, a[1]], [b[0], height, b[1]], [c[0], height, c[1]], [c[0], height, c[1]], roof, UP, [0, 0], 0, at);
}

function palm(mesh, x, z, n) {
  const high = 7 + (n % 3), at = [x, 0, z];
  box(mesh, x, 0, z, 0.4, high, 0.4, n, COLOURS.trunk);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + n, c = Math.cos(a), s = Math.sin(a);
    mesh.quad([x, high, z], [x + c * 1.6 - s * 0.55, high + 0.5, z + s * 1.6 + c * 0.55], [x + c * 3.3, high - 0.9, z + s * 3.3], [x + c * 1.6 + s * 0.55, high + 0.5, z + s * 1.6 - c * 0.55], k % 2 ? COLOURS.frond : COLOURS.leaf, UP, [0, 0], 0, at);
  }
}

function highway(mesh, road, sandY) {
  const along = (from, to, gap) => { const out = []; for (let s = from; s < to; s += gap) out.push(s); out.push(to); return out; };
  const line = (from, to, d) => along(from, to, 12).map((s) => { const p = road.place(s, d); return [p.x, p.z]; });
  const all = (d) => line(-60, road.length + 160, d);
  strip(mesh, all(0), 19.6, sandY + 0.06, COLOURS.road);
  for (const side of [-1, 1]) {
    strip(mesh, all(side * 9.45), 0.22, sandY + 0.09, side < 0 ? COLOURS.yellow : COLOURS.line);
    strip(mesh, all(side * 10.1), 0.6, sandY + 0.55, COLOURS.kerb);
    for (let s = -40; s < road.length + 140; s += 6) {
      const p = road.place(s, side * 10.1);
      box(mesh, p.x, 0, p.z, 0.3, 0.55, 0.3, p.h, COLOURS.kerb);
    }
  }
  for (const d of [-5.4, -1.8, 1.8, 5.4]) for (let s = -40; s < road.length + 100; s += 12) strip(mesh, [s, s + 4.5].map((q) => { const p = road.place(q, d); return [p.x, p.z]; }), 0.18, sandY + 0.09, COLOURS.line);
}

export function makeCity(data) {
  const mesh = makeMesh(), shadows = makeMesh(), ground = makeMesh();
  const road = makeRoad(points(data.route)), back = makeRoad(points(data.back));
  for (const [width, bridge, flat] of data.roads) {
    const pts = points(flat);
    if (pts.length < 2) continue;
    // A bridge rises to six metres and comes down again at its ends.
    const rise = (i) => (bridge ? 0.1 + 6 * Math.min(1, Math.min(i, pts.length - 1 - i) / 2) : 0.04);
    strip(bridge ? mesh : ground, pts, width, rise, bridge ? COLOURS.deck : COLOURS.road);
    if (bridge) strip(mesh, pts, width - 1.4, (i) => rise(i) + 0.04, COLOURS.road);
  }
  highway(ground, road, 0);
  highway(ground, back, 0);
  data.buildings.forEach((b, n) => building(mesh, shadows, b, n));
  // Palms and lamps beside the road.
  for (let s = 20, n = 0; s < road.length; s += 26, n++) {
    const p = road.place(s, 13.2);
    palm(mesh, p.x, p.z, n);
    if (n % 2) {
      const q = road.place(s + 13, -11.4);
      box(mesh, q.x, 0, q.z, 0.25, 10, 0.25, q.h, COLOURS.pole);
      const arm = road.place(s + 13, -10);
      box(mesh, arm.x, 9.8, arm.z, 0.3, 0.3, 2.8, q.h, COLOURS.pole);
    }
  }
  // Overhead sign frames.
  for (let s = 520; s < road.length - 300; s += 640) {
    for (const d of [-11, 11]) { const p = road.place(s, d); box(mesh, p.x, 0, p.z, 0.4, 7.6, 0.4, p.h, COLOURS.pole); }
    const m = road.place(s, 0);
    box(mesh, m.x, 7.2, m.z, 0.35, 0.35, 22.4, m.h, COLOURS.pole);
    for (const d of [-5.4, 3.6]) { const p = road.place(s, d); box(mesh, p.x, 6, p.z, 0.3, 2.4, 6.4, p.h, COLOURS.sign); const q = road.place(s - 0.2, d); box(mesh, q.x, 6.7, q.z, 0.05, 0.3, 4.6, q.h, COLOURS.line); }
  }
  // The finish: an amber frame across the road, a little past where the drive stops so the last view is of all of it.
  for (const d of [-11, 11]) { const p = road.place(road.length + 32, d); box(mesh, p.x, 0, p.z, 1, 8, 1, p.h, COLOURS.finish); }
  const end = road.place(road.length + 32, 0);
  box(mesh, end.x, 6.6, end.z, 0.8, 1.5, 23, end.h, COLOURS.finish);
  // The metro above the ground, on its pillars.
  for (const flat of data.rail) {
    const pts = points(flat);
    if (pts.length < 2) continue;
    const line = makeRoad(pts), fine = [];
    for (let s = 0; s < line.length; s += 14) { const p = line.place(s); fine.push([p.x, p.z]); }
    fine.push(pts[pts.length - 1]);
    strip(mesh, fine, 4.6, 9, COLOURS.metro);
    for (const side of [-2.4, 2.4]) strip(mesh, fine, 0.35, 9.7, COLOURS.pillar, side);
    for (let s = 10; s < line.length; s += 34) { const p = line.place(s); box(mesh, p.x, 0, p.z, 1.6, 9, 2.2, p.h, COLOURS.pillar); }
  }
  return { mesh, shadows, ground, road, back };
}

// One car, drawn around its own middle and facing +x. Paint is white here and coloured when drawn.
export function carShape() {
  const mesh = makeMesh(), white = [1, 1, 1], glass = [0.16, 0.2, 0.27], tyre = [0.09, 0.09, 0.11], c = [0, 0, 0];
  const quad = (a, b, d, e, colour, n) => mesh.quad(a, b, d, e, colour, n, [0, 0], 0, c);
  // A side profile pushed across the car: [x, y] points going over the top from the nose to the tail.
  const shell = (profile, half, floor, colour, sides) => {
    for (let i = 1; i < profile.length; i++) {
      const [x0, y0] = profile[i - 1], [x1, y1] = profile[i], l = Math.hypot(x1 - x0, y1 - y0);
      quad([x0, y0, -half], [x0, y0, half], [x1, y1, half], [x1, y1, -half], sides?.[i] || colour, [(y1 - y0) / l, (x0 - x1) / l, 0]);
      for (const z of [-half, half]) quad([x0, floor, z], [x1, floor, z], [x1, y1, z], [x0, y0, z], colour, [0, 0, Math.sign(z)]);
    }
  };
  // The shadow under the car, so it sits on the road.
  quad([-2.45, 0.05, -1.12], [2.3, 0.05, -1.12], [2.3, 0.05, 1.12], [-2.45, 0.05, 1.12], [0.14, 0.13, 0.17], null);
  shell([[2.3, 0.5], [2.22, 0.86], [1.1, 1.02], [-1.55, 1.08], [-2.25, 1], [-2.3, 0.5]], 0.96, 0.36, white);
  shell([[0.95, 1.03], [0.2, 1.55], [-0.95, 1.55], [-1.7, 1.08]], 0.84, 1.03, glass, { 2: white });
  box(mesh, -0.38, 1.55, 0, 1.1, 0.05, 1.6, 0, white);
  for (const x of [-1.45, 1.45]) for (const z of [-0.93, 0.93]) box(mesh, x, 0.02, z, 0.74, 0.66, 0.26, 0, tyre);
  box(mesh, -2.3, 0.72, -0.64, 0.06, 0.18, 0.46, 0, [1, 0.16, 0.1]);
  box(mesh, -2.3, 0.72, 0.64, 0.06, 0.18, 0.46, 0, [1, 0.16, 0.1]);
  box(mesh, -2.31, 0.52, 0, 0.04, 0.2, 0.62, 0, [0.95, 0.95, 0.9]);
  return [...mesh.cells.values()].flatMap((cell) => cell.data);
}
