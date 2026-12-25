// Midway's ships, the island's few buildings, and (from craft.js) its aircraft, built here from flat pieces: no image or
// model files. Every model points along +z and stands on the water at y = 0. Lengths are in field units and are not to
// the scale of the map (see battle.js).
import { buildCraft } from './craft.js';
import { bake, FLOATS, rgb, shape } from './shape.js';

export { FLOATS };
const C = Object.fromEntries(Object.entries({
  sun: '#c22a22', dark: '#2b2f36', wood: '#cfa468', wood2: '#a97c46', steelUs: '#8d9fa9', steelJ: '#88948f', deckUs: '#5f8298', deckUs2: '#466679', linoleum: '#9a7a55', white: '#f3ecd9', boat: '#d8cdb0',
  wall: '#e9dcc0', roof: '#8e5a48', tank: '#e8e6da', tree: '#3f5a3a', tree2: '#56743f', sandbag: '#b79d6c',
}).map(([k, v]) => [k, rgb(v)]));
// The shader draws planks on a colour marked this way: seams along the deck for Japan, across it for America.
const planks = ([r, g, b], across) => [r + (across ? 6 : 4), g, b];

// A hull from stations, bow to stern: [z at the water, z at the deck, half width at the water, half width at the deck, deck height].
function hull(m, stations, col, deck) {
  m.soft(() => {
    for (const s of [1, -1]) for (let i = 1; i < stations.length; i++) {
      const [a, b] = [stations[i - 1], stations[i]], low = (q) => [s * q[2], -0.3, q[0]], high = (q) => [s * q[3], q[4], q[1]];
      if (s > 0) m.quad(high(a), low(a), low(b), high(b), col); else m.quad(high(b), low(b), low(a), high(a), col);
    }
  });
  for (let i = 1; i < stations.length; i++) { const [a, b] = [stations[i - 1], stations[i]]; m.quad([-a[3], a[4], a[1]], [a[3], a[4], a[1]], [b[3], b[4], b[1]], [-b[3], b[4], b[1]], deck); }
  const e = stations[stations.length - 1]; m.quad([-e[3], e[4], e[1]], [e[3], e[4], e[1]], [e[2], -0.3, e[0]], [-e[2], -0.3, e[0]], col);
}
const gun = (m, x, y, z, turn, long = 0.3, thick = 0.035) => {
  const c = Math.cos(turn), s = Math.sin(turn), at = (side, up, out) => [x + side * c + out * s * 0.85, y + up + out * 0.45, z - side * s + out * c * 0.85];
  for (const [p, q] of [[-1, 1]]) { m.quad(at(p * thick, thick, 0), at(q * thick, thick, 0), at(q * thick, thick, long), at(p * thick, thick, long), C.dark); m.quad(at(q * thick, 0, 0), at(p * thick, 0, 0), at(p * thick, 0, long), at(q * thick, 0, long), C.dark); }
};

function carrier({ l = 11, w = 1.7, side, island = 1, islandZ = 0.12, square = false, funnels = 1, gunhouses = false }) {
  const m = shape(), jp = side === 'japan', grey = jp ? C.steelJ : C.steelUs, y = 1.16;
  hull(m, [[0.45, 0.5, 0.0, 0.03, 0.8], [0.4, 0.44, 0.08, 0.2, 0.72], [0.31, 0.33, 0.24, 0.32, 0.66], [0.16, 0.16, 0.38, 0.4, 0.64], [-0.2, -0.2, 0.4, 0.41, 0.64], [-0.36, -0.37, 0.32, 0.38, 0.64], [-0.455, -0.475, 0.12, 0.28, 0.64]].map(([a, b, c, d, h]) => [a * l, b * l, c * w, d * w, h]), grey, jp ? C.linoleum : C.deckUs2);
  // The hangar, set in from the edge of the deck, with its shutters.
  const hall = jp ? rgb('#a3aca5') : rgb('#74899a');
  m.box(0, 0.62, -l * 0.03, w * 0.76, 0.42, l * 0.7, hall);
  for (let i = -6; i <= 5; i++) for (const s of [-1, 1]) m.box(s * w * 0.385, 0.7, (i + 0.5) * l * 0.055 - l * 0.03, 0.02, 0.26, l * 0.034, i % 3 ? rgb(jp ? '#7d8882' : '#5d7284') : C.dark);
  const f = l * 0.485, a = -l * 0.485, half = square ? [[0, f], [w * 0.4, f], [w * 0.5, l * 0.36], [w * 0.5, a + 0.5], [w * 0.42, a], [0, a]] : [[0, f], [w * 0.26, f], [w * 0.38, l * 0.41], [w * 0.5, l * 0.28], [w * 0.5, a + 0.8], [w * 0.4, a], [0, a]];
  const whole = [...half, ...half.slice().reverse().filter(([x]) => x > 1e-6).map(([x, z]) => [-x, z])].reverse();
  m.loft(whole, 1.04, whole, y, grey, planks(jp ? C.wood : C.deckUs, !jp));
  // Posts that hold up the two ends of the flight deck.
  for (const [z, x] of [[0.455, 0.12], [0.42, 0.2], [0.385, 0.26], [-0.43, 0.3], [-0.465, 0.28]]) for (const s of [-1, 1]) m.box(s * x * w, 0.6, z * l, 0.06, 0.46, 0.06, grey);
  const mark = (x, z, wide, long, col, up = 0.008) => m.quad([x - wide / 2, y + up, z - long / 2], [x - wide / 2, y + up, z + long / 2], [x + wide / 2, y + up, z + long / 2], [x + wide / 2, y + up, z - long / 2], col);
  for (let i = -8; i <= 6; i++) mark(0, i * l * 0.055, 0.06, l * 0.032, C.white);
  for (const z of [0.27, 0, -0.3]) { mark(0, z * l, w * 0.46, w * 0.46, C.dark, 0.006); mark(0, z * l, w * 0.42, w * 0.42, jp ? C.wood2 : C.deckUs2, 0.01); }
  for (let i = 0; i < 6; i++) mark(0, -l * (0.2 + i * 0.035), w * 0.86, 0.025, jp ? C.dark : C.white, 0.014);
  if (jp) { m.disc(0, y + 0.012, l * 0.385, w * 0.27, C.white, 20); m.disc(0, y + 0.018, l * 0.385, w * 0.245, C.sun, 20); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mark(s * w * (0.16 + i * 0.08), a + 0.35, w * 0.075, 0.5, i % 2 ? C.white : C.sun); }
  // Gun tubs along both sides.
  for (const s of [-1, 1]) for (const z of [0.3, 0.22, -0.16, -0.24, -0.34]) { m.drum(s * w * 0.52, 0.72, z * l, 0.1, 0.2, grey, C.dark, 7, 0.17); for (const e of [-0.05, 0.05]) gun(m, s * w * 0.53, 0.93, z * l + e, s * 1.35, 0.3, 0.018); }
  for (const s of [-1, 1]) for (const z of [0.1, -0.06]) m.plate(s * w * 0.46, 0.07, [[z * l + 0.34, 0.6], [z * l + 0.26, 0.46], [z * l - 0.26, 0.46], [z * l - 0.32, 0.6]], C.boat);
  if (jp) {
    const x = island * w * 0.5, z = l * islandZ;
    m.box(x, 0.86, z, 0.36, 0.84, 0.86, grey); m.box(x, 1.7, z + 0.08, 0.44, 0.18, 0.56, C.white); m.box(x, 1.74, z + 0.09, 0.46, 0.08, 0.54, C.dark); m.box(x, 1.88, z + 0.02, 0.3, 0.16, 0.36, grey);
    for (const e of [0, 0.16]) m.box(x, 2.0, z - 0.12 - e, 0.035, 0.62 - e, 0.035, C.dark); m.box(x, 2.36, z - 0.14, 0.42, 0.03, 0.03, C.dark);
    for (let i = 0; i < 4; i++) m.box(x + (island * 0.2), 0.95 + i * 0.16, z, 0.03, 0.06, 0.88, i % 2 ? grey : C.sandbag);
    // Funnels bend out over the starboard side and down to the sea.
    for (let i = 0; i < funnels; i++) { const fz = l * (0.05 - i * 0.12), at = (q, r) => Array.from({ length: 8 }, (_, k) => { const b = (k / 8) * Math.PI * 2; return [-w * 0.42 - Math.sin(q) * 0.42 + Math.cos(b) * r * Math.cos(q) * -1, 0.92 - (1 - Math.cos(q)) * 0.3 + Math.cos(b) * r * Math.sin(q), fz + Math.sin(b) * r * 1.35]; }); m.soft(() => { for (let q = 0; q < 3; q++) { const p = at(1.5708 - 0.9 + q * 0.5, 0.17), n = at(1.5708 - 0.4 + q * 0.5, 0.17); for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; m.quad(p[k], p[j], n[j], n[k], q === 2 ? C.dark : grey); m.quad(p[j], p[k], n[k], n[j], C.dark); } } }); }
  } else {
    const x = -w * 0.42;
    m.box(x, y, 0.35, 0.36, 0.5, 2.6, grey); m.box(x, y + 0.5, 1.15, 0.36, 0.55, 0.75, grey); m.box(x, y + 0.86, 1.18, 0.4, 0.1, 0.78, C.dark); m.box(x, y + 1.05, 1.1, 0.28, 0.2, 0.4, grey);
    m.loft(m.ring(x, 0.0, 0.17, 8, 3.4), y + 0.5, m.ring(x, 0.0, 0.17, 8, 3.4), y + 1.45, grey, C.dark); m.loft(m.ring(x, 0, 0.18, 8, 3.4), y + 1.3, m.ring(x, 0, 0.18, 8, 3.4), y + 1.47, C.dark);
    m.box(x, y + 1.2, 0.85, 0.05, 1.3, 0.05, C.dark); m.box(x, y + 2.1, 0.85, 0.5, 0.04, 0.04, C.dark); m.box(x, y + 2.3, 0.9, 0.3, 0.22, 0.03, C.dark); m.box(x, y + 1.0, -0.75, 0.04, 0.9, 0.04, C.dark);
    for (const z of [1.75, -1.05]) { m.drum(x, y, z, 0.16, 0.16, grey, C.dark, 7); gun(m, x, y + 0.2, z, z > 0 ? 0.2 : 2.9, 0.34, 0.025); }
  }
  if (gunhouses) for (const s of [-1, 1]) m.box(s * w * 0.42, 0.4, -l * 0.33, 0.24, 0.2, 0.5, grey);
  return bake(m);
}

function gunship({ l, w, turrets, tower, funnels, side, pagoda = false, casemates = 0 }) {
  const m = shape(), jp = side === 'japan', grey = jp ? C.steelJ : C.steelUs, high = 0.24 + w * 0.2, low = high * 0.78;
  hull(m, [[0.45, 0.5, 0, 0.015, high * 1.45], [0.4, 0.43, 0.1, 0.2, high * 1.25], [0.28, 0.29, 0.3, 0.38, high * 1.06], [0.1, 0.1, 0.45, 0.48, high], [-0.15, -0.15, 0.46, 0.48, high], [-0.17, -0.17, 0.46, 0.48, low], [-0.36, -0.37, 0.34, 0.4, low], [-0.47, -0.49, 0.08, 0.2, low]].map(([a, b, c, d, h]) => [a * l, b * l, c * w, d * w, h]), grey, jp ? planks(C.linoleum) : C.deckUs2);
  const b = high - 0.02; m.box(0, b - 0.06, 0, w * 0.6, 0.24 + w * 0.06, l * 0.34, grey);
  const t0 = b + 0.16 + w * 0.06, tz = l * 0.13;
  // The tower: tier on tier for a Japanese battleship, a plain bridge for the rest.
  const tiers = pagoda ? 6 : 3; for (let i = 0; i < tiers; i++) { const u = i / tiers, wide = w * (0.5 - u * 0.26) * (i % 2 ? 0.84 : 1.08); m.box(0, t0 + u * tower * 0.82, tz - u * 0.12, wide, (tower * 0.86) / tiers, l * (0.085 - u * 0.045), i % 2 ? C.dark : grey, i % 2 ? grey : C.white); }
  m.box(0, t0 + tower * 0.8, tz - 0.12, 0.045, tower * 0.55, 0.045, C.dark); m.box(0, t0 + tower * 1.1, tz - 0.12, w * 0.5, 0.03, 0.03, C.dark);
  for (let i = 0; i < funnels; i++) { const fz = l * (0.02 - i * 0.105), r = w * 0.15, p = m.ring(0, fz, r, 8, 1.4), q = m.ring(0, fz - 0.06, r, 8, 1.4); m.loft(p, t0 - 0.1, q, t0 + tower * 0.5, grey); m.loft(q, t0 + tower * 0.42, q, t0 + tower * 0.52, C.dark); }
  m.box(0, b, -l * 0.17, 0.05, tower * 0.95, 0.05, C.dark); m.box(0, b + tower * 0.7, -l * 0.17, w * 0.4, 0.03, 0.03, C.dark);
  for (const z of turrets) {
    const base = z > 0 ? high * (z > 0.3 ? 1.08 : 1.0) : z > -0.17 ? high : low, inner = Math.abs(z) < 0.3 && turrets.some((o) => o * z > 0 && Math.abs(o) > Math.abs(z)) ? 0.16 : 0, r = w * 0.2, d = Math.sign(z);
    m.drum(0, base - 0.05, z * l, r, 0.08 + inner, grey, grey, 8);
    m.loft(m.ring(0, z * l, r * 1.05, 6, 1.25), base + inner, m.ring(0, z * l - d * 0.03, r * 0.8, 6, 1.2), base + inner + w * 0.2, grey);
    for (const s of [-1, 1]) m.box(s * w * 0.075, base + inner + w * 0.09, z * l + d * (r + w * 0.22), 0.04, 0.04, w * 0.5, C.dark);
  }
  for (let i = 0; i < casemates; i++) for (const s of [-1, 1]) gun(m, s * w * 0.44, high * 0.72, l * (0.14 - i * 0.07), s * 1.3, 0.2, 0.022);
  for (const s of [-1, 1]) { m.plate(s * w * 0.36, 0.05, [[-l * 0.1 + 0.3, b + 0.24], [-l * 0.1 + 0.22, b + 0.1], [-l * 0.1 - 0.2, b + 0.1], [-l * 0.1 - 0.28, b + 0.24]], C.boat); m.drum(s * w * 0.36, b, l * 0.05, 0.07, 0.1, grey, C.dark, 6); gun(m, s * w * 0.38, b + 0.12, l * 0.05, s * 1.2, 0.22, 0.016); }
  return bake(m);
}

// What stands on Midway's two islands: hangars, huts, oil tanks, a mast and the ironwood trees. Places are those of the
// sand drawn in shaders.js. Nothing stands on a runway.
export const TANKS = [[-3.5, 3.55], [-3.1, 3.3], [-3.62, 3.1]];
function atoll() {
  const m = shape();
  const shed = (x, z, w, h, d, wall = C.wall, roof = C.roof) => { m.box(x, 0, z, w, h, d, wall); m.quad([x - w / 2 - 0.03, h, z - d / 2], [x - w / 2 - 0.03, h, z + d / 2], [x, h * 1.55, z + d / 2], [x, h * 1.55, z - d / 2], roof); m.quad([x, h * 1.55, z - d / 2], [x, h * 1.55, z + d / 2], [x + w / 2 + 0.03, h, z + d / 2], [x + w / 2 + 0.03, h, z - d / 2], roof); for (const s of [-1, 1]) { const p = [[x - w / 2, h, z + (s * d) / 2], [x + w / 2, h, z + (s * d) / 2], [x, h * 1.55, z + (s * d) / 2]]; m.tri(...(s > 0 ? p : [p[1], p[0], p[2]]), wall); } };
  shed(-1.75, 3.3, 0.62, 0.3, 0.74); shed(-0.95, 3.45, 0.5, 0.26, 0.6); shed(-1.75, 4.45, 0.34, 0.16, 0.5); shed(-1.25, 4.6, 0.3, 0.16, 0.5); shed(-2.3, 4.85, 0.32, 0.16, 0.5, C.tank); shed(-2.85, 4.4, 0.32, 0.16, 0.5);
  shed(2.05, 3.5, 0.44, 0.22, 0.5); shed(4.5, 4.1, 0.3, 0.16, 0.4, C.tank); shed(1.5, 4.45, 0.24, 0.14, 0.4); shed(4.15, 5.2, 0.3, 0.15, 0.36);
  for (const [x, z] of TANKS) m.drum(x, 0, z, 0.17, 0.22, C.tank, C.white, 10);
  m.box(-0.55, 0, 4.3, 0.035, 1.25, 0.035, C.dark); m.box(-0.55, 0.9, 4.3, 0.3, 0.025, 0.025, C.dark); m.box(3.75, 0, 3.42, 0.16, 0.5, 0.16, C.wall); m.box(3.75, 0.5, 3.42, 0.26, 0.12, 0.26, C.dark, C.roof);
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [cx, cz, n, r] of [[-3.9, 4.35, 9, 0.5], [-2.25, 3.95, 8, 0.42], [-0.6, 5.0, 6, 0.36], [3.6, 5.45, 5, 0.3]]) for (let i = 0; i < n; i++) { const a = rand() * 6.3, q = Math.sqrt(rand()) * r, s = 0.1 + rand() * 0.08; m.drum(cx + Math.sin(a) * q, 0.04, cz + Math.cos(a) * q, s, s * 1.2, i % 2 ? C.tree : C.tree2, i % 2 ? C.tree2 : C.tree, 6, s * 0.55); }
  return bake(m);
}

export function buildModels() {
  const planes = {};
  for (const [name, { full, plain }] of Object.entries(buildCraft())) { planes[name] = full; planes[name + 'Far'] = plain; }
  return {
    ...planes,
    // Akagi and Hiryū carried their islands to port, Kaga and Sōryū to starboard. (+x is to port when facing +z.)
    akagi: carrier({ l: 12, w: 1.9, side: 'japan', island: 1, islandZ: 0.03, gunhouses: true }),
    kaga: carrier({ l: 11.6, w: 2, side: 'japan', island: -1, islandZ: 0.2, gunhouses: true }),
    soryu: carrier({ l: 10.6, w: 1.6, side: 'japan', island: -1, islandZ: 0.2, funnels: 2 }),
    hiryu: carrier({ l: 10.6, w: 1.65, side: 'japan', island: 1, islandZ: 0.03, funnels: 2 }),
    yorktown: carrier({ l: 11.2, w: 1.95, side: 'america', square: true }),
    battleship: gunship({ l: 9.6, w: 1.35, turrets: [0.33, 0.25, -0.24, -0.36], tower: 1.9, funnels: 2, side: 'japan', pagoda: true, casemates: 5 }),
    cruiserJ: gunship({ l: 7.6, w: 0.9, turrets: [0.36, 0.3, 0.22], tower: 1.1, funnels: 1, side: 'japan' }),
    destroyerJ: gunship({ l: 4.4, w: 0.55, turrets: [0.33, -0.28, -0.38], tower: 0.62, funnels: 2, side: 'japan' }),
    cruiserA: gunship({ l: 6.6, w: 0.85, turrets: [0.34, 0.26, -0.32], tower: 1.15, funnels: 2, side: 'america' }),
    destroyerA: gunship({ l: 4.2, w: 0.55, turrets: [0.35, 0.28, -0.3, -0.38], tower: 0.62, funnels: 1, side: 'america' }),
    atoll: atoll(),
  };
}
