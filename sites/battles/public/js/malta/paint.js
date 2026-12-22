// The painted ground: thousands of brush strokes laid along the slopes on a 2D canvas, once, then used as the surface of
// the 3D land. A second canvas holds the place names, lettered on land and water as painters of siege maps did.
import { rng } from '../engine/timeline.js';
import { ground } from './harbour.js';
import { WALLS } from './shapes.js';

export const PAINTED = { x: 90, z: 86 }; // the canvas covers -x to x, -z to z

// From light to shade, the few pigments that lime plaster holds: lime white, ochres, green earth, sienna, umber.
const DRY = ['#efdcb0', '#e3c88f', '#d6b273', '#c0945a', '#9c7148', '#755239'];
const GREEN = ['#d3d0a0', '#bcbd87', '#a3a872', '#868f5f', '#69734d', '#4f573e'];
const ROCK = ['#f3e6c6', '#e8d3a5', '#dcc18e', '#c4a071', '#a07b57', '#755744'];

export function paintGround(size) {
  const c = document.createElement('canvas');
  const S = size / (PAINTED.x * 2);
  c.width = size; c.height = Math.round(PAINTED.z * 2 * S);
  const g = c.getContext('2d');
  g.fillStyle = DRY[2]; g.fillRect(0, 0, c.width, c.height);
  g.lineCap = 'round';
  const rand = rng(1576);
  const px = (x) => (x + PAINTED.x) * S, pz = (z) => (z + PAINTED.z) * S;
  const slope = (x, z) => [ground(x + 0.7, z) - ground(x - 0.7, z), ground(x, z + 0.7) - ground(x, z - 0.7)];
  const patch = (x, z, k) => Math.sin(x * k + 1.7 * Math.sin(z * k * 0.8)) * Math.cos(z * k * 1.1 + 1.3 * Math.sin(x * k * 0.7));

  // Broad strokes first, then finer ones on top.
  for (const [step, long, wide, alpha] of [[1.5, 2.6, 1.25, 0.9], [0.8, 1.5, 0.42, 0.75], [0.7, 0.95, 0.17, 0.6]]) {
    for (let z = -PAINTED.z; z < PAINTED.z; z += step) for (let x = -PAINTED.x; x < PAINTED.x; x += step) {
      const X = x + rand() * step, Z = z + rand() * step, h = ground(X, Z);
      if (h < -1.2) continue;
      const [sx, sz] = slope(X, Z), steep = Math.hypot(sx, sz);
      const light = (-sx * 0.75 - sz * 0.45) * 0.17; // lit from the north-west, high on the left
      const set = h < 3.5 && steep > 2 ? ROCK : patch(X, Z, 0.11) + patch(X, Z, 0.31) * 0.6 + (h < 14 ? 0.45 : -0.15) > 0.42 ? GREEN : steep > 5 ? ROCK : DRY;
      const tone = 1.55 - light + (rand() - 0.5) * 1.7 + (h < 1.2 ? 0.9 : 0);
      g.strokeStyle = set[Math.min(5, Math.max(0, Math.round(tone)))];
      g.globalAlpha = alpha;
      g.lineWidth = wide * S * (0.7 + rand() * 0.6);
      // Along the slope where there is one, slanting across the flats.
      const a = steep > 0.7 ? Math.atan2(sx, -sz) : -0.35 + patch(X, Z, 0.07) * 0.6;
      const l = long * S * (0.6 + rand() * 0.7), b = a + (rand() - 0.5) * 0.5;
      g.beginPath();
      g.moveTo(px(X) - Math.cos(a) * l * 0.5, pz(Z) - Math.sin(a) * l * 0.5);
      g.quadraticCurveTo(px(X), pz(Z), px(X) + Math.cos(b) * l * 0.5, pz(Z) + Math.sin(b) * l * 0.5);
      g.stroke();
    }
  }

  // Dry-stone field walls and lanes on the farmland, never on the bare rock of Sciberras.
  const farm = (x, z) => ground(x, z) > 2 && !(x > -40 && x < 30 && z > -50 && z < 24) && !(x > 8 && x < 51 && z < 27 && z > -4);
  const line = (x, z, a, n, colour, width, alpha, allowed) => {
    g.strokeStyle = colour; g.lineWidth = width * S; g.globalAlpha = alpha; g.beginPath();
    let on = false;
    for (let i = 0; i < n; i++) {
      if (allowed(x, z)) { on ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z)); on = true; } else on = false;
      a += (rand() - 0.5) * 0.16; x += Math.cos(a) * 0.8; z += Math.sin(a) * 0.8;
    }
    g.stroke();
  };
  for (let i = 0; i < 230; i++) {
    const x = (rand() - 0.5) * 176, z = (rand() - 0.5) * 168, a = 0.35 + (i % 2) * 1.57 + (rand() - 0.5) * 0.4, n = 7 + rand() * 13;
    if (!farm(x, z)) continue;
    const s = rand; // the same wobble twice: shade, then the lit edge
    line(x, z + 0.1, a, n, '#6d4f38', 0.16, 0.6, farm);
    if (s() > 0.5) line(x, z - 0.05, a, n * 0.7, '#f1e2bd', 0.1, 0.7, farm);
  }
  const land = (x, z) => ground(x, z) > 1;
  for (const [x, z, a, n] of [[-34, 34, 2.4, 40], [-42, 20, -1.2, 26], [-33, -4, -0.62, 60], [34, 24, 1.4, 50], [-20, 58, 0.1, 70], [48, 26, 0.7, 40]]) {
    line(x, z, a, n, '#8d6a47', 0.55, 0.35, land); line(x, z, a, n, '#f0deb4', 0.34, 0.55, land);
  }
  // Ditches cut in the rock before the walls, and the trodden streets inside.
  const trace = (pts, colour, width, alpha, closed) => {
    g.strokeStyle = colour; g.lineWidth = width * S; g.globalAlpha = alpha; g.lineJoin = 'miter'; g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z))));
    if (closed) g.closePath();
    g.stroke();
  };
  for (const [pts, closed] of [[WALLS.elmo, true], [[...WALLS.birguLand, ...WALLS.castile], false], [WALLS.michael, false]]) {
    trace(pts, '#5d4331', 2.7, 0.55, closed); trace(pts, '#8a6646', 1.7, 0.6, closed);
  }
  g.globalAlpha = 1;
  return c;
}

const NAMES = [ // text, x, z, size, turn, on water
  ['Marsamxett', -10, -47.5, 4.2, -0.6, 1], ['The Grand Harbour', 13, -10, 4.4, -0.93, 1], ['Mount Sciberras', -9, -13, 4, -0.62, 0],
  ['The Marsa', -52, 62, 4.6, 0, 0], ['Corradino', 1, 36, 3.4, 0, 0], ['Santa Margherita', 40, 44, 3.6, 0, 0], ['Salvatore', 63, 8, 3.2, 0, 0],
  ['Gallows Point', 60, -18, 2.9, 0.5, 0], ['The open sea', 50, -58, 5, 0.3, 1], ['Bormla', 29, 34.5, 2.2, 0, 0],
];
export function paintNames(size, font) {
  const c = document.createElement('canvas');
  const S = size / (PAINTED.x * 2);
  c.width = size; c.height = Math.round(PAINTED.z * 2 * S);
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [text, x, z, h, turn] of NAMES) {
    g.save();
    g.translate((x + PAINTED.x) * S, (z + PAINTED.z) * S); g.rotate(turn);
    g.font = `${h * S}px ${font}`;
    g.fillText(text, 0, 0);
    g.restore();
  }
  return c;
}
