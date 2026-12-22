// Red Cliffs' brushwork: every mark in the painting (ships, soldiers, cliffs, trees, flames, smoke) is painted here
// once, with a seeded brush, onto one sheet that the renderer cuts sprites from. Nothing is traced from a painting.
// Sizes are in sheet pixels at 2048; a larger sheet is the same drawing, scaled up.
import { rng } from '../engine/timeline.js';

export const INK = '#1a1714';
export const INDIGO = '#2c4860';
export const OCHRE = '#a26f38';
export const CINNABAR = '#b2371d';
const PAPER = '#ece2c8';

// --- the brush ----------------------------------------------------------------------------------------------------
// Points every `step` pixels along a line, each with the direction across it.
function walk(pts, step = 1.3) {
  const out = [];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay);
    if (l < 1e-6) continue;
    const nx = -(by - ay) / l, ny = (bx - ax) / l;
    for (let d = carry; d < l; d += step) out.push([ax + ((bx - ax) * d) / l, ay + ((by - ay) * d) / l, nx, ny]);
    carry = (carry + Math.ceil((l - carry) / step) * step) - l;
  }
  const last = pts[pts.length - 1], tail = out[out.length - 1];
  if (tail) out.push([last[0], last[1], tail[2], tail[3]]);
  return out;
}
// One stroke of a hair brush. Each hair carries its own ink and runs dry on the way, so a fast stroke breaks into
// streaks ("flying white"); `press` is how the stroke swells: [how soon it reaches full width, how late it lifts].
function stroke(c, rand, pts, width, { dry = 0.3, press = [0.2, 0.55], alpha = 0.92, color = INK, load = 1 } = {}) {
  const path = walk(pts), n = path.length;
  if (n < 2) return;
  const hairs = Math.max(2, Math.round(width * 1.5));
  c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let k = 0; k < hairs; k++) {
    const across = hairs === 1 ? 0 : k / (hairs - 1) - 0.5;
    const ink = load * (0.75 + rand() * 0.5), thirst = dry * (0.25 + rand() * 1.1) * (0.5 + Math.abs(across) * 1.5);
    c.lineWidth = Math.min(2.4, 0.8 + rand() * 0.9 + width * 0.05);
    c.globalAlpha = alpha * (0.5 + rand() * 0.5);
    c.beginPath();
    let down = false;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), [x, y, nx, ny] = path[i];
      const swell = Math.max(0.1, Math.min(1, (u / press[0]) ** 0.7, ((1 - u) / press[1]) ** 0.8));
      const left = ink - thirst * u * 1.6;
      if (left < 0.42 && rand() > (left - 0.05) * 2.6) { down = false; continue; }
      const px = x + nx * across * width * swell, py = y + ny * across * width * swell;
      if (down) c.lineTo(px, py); else { c.moveTo(px, py); down = true; }
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}
// A wet touch of the brush tip: a small irregular pool of ink.
function dot(c, rand, x, y, rx, ry = rx, { alpha = 0.9, color = INK, turn = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(turn);
  c.globalAlpha = alpha * (0.75 + rand() * 0.25); c.fillStyle = color; c.beginPath();
  for (let i = 0; i <= 9; i++) { const a = (i / 9) * 6.283, r = 0.8 + rand() * 0.35; c.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); }
  c.closePath(); c.fill(); c.restore(); c.globalAlpha = 1;
}
// The same colour with no strength, so a wash thins out without turning grey at its edge.
const clear = (hex) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},0)`;
const curve = (a, b, d, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [v * v * a[0] + 2 * v * u * b[0] + u * u * d[0], v * v * a[1] + 2 * v * u * b[1] + u * u * d[1]]; });
// A wet wash: a soft pool of thin colour.
function wash(c, x, y, rx, ry, color, alpha, core = 0.5) {
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, color); g.addColorStop(core, color); g.addColorStop(1, clear(color));
  c.globalAlpha = alpha; c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1;
}
function trace(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
function fill(c, pts, color, alpha) { c.globalAlpha = alpha; c.fillStyle = color; trace(c, pts); c.fill(); c.globalAlpha = 1; }
// Rubs out part of what is painted, softly: the mist that Chinese painters leave as bare paper.
function lift(c, x, y, rx, ry, amount) {
  c.globalCompositeOperation = 'destination-out'; wash(c, x, y, rx, ry, '#000000', amount, 0.35); c.globalCompositeOperation = 'source-over';
}
function fadeDown(c, w, h, from, strength = 1) {
  c.globalCompositeOperation = 'destination-out';
  const g = c.createLinearGradient(0, h * from, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, `rgba(0,0,0,${0.85 * strength})`); g.addColorStop(1, `rgba(0,0,0,${strength})`);
  c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
}

// --- ships ------------------------------------------------------------------------------------------------------
// A hull: one loaded stroke for the keel line, upswept at both ends, with the planking above it left paler.
function hull(c, rand, x0, x1, y, { sag = 9, rise = 9, thick = 7, deck = 9, alpha = 0.6 } = {}) {
  const keel = curve([x0, y - rise], [(x0 + x1) / 2, y + sag], [x1, y - rise - 3], 22);
  const rail = curve([x1 - 3, y - rise - deck], [(x0 + x1) / 2, y - deck + sag * 0.35], [x0 + 3, y - rise - deck + 2], 22);
  fill(c, [...keel, ...rail], INK, alpha);
  stroke(c, rand, keel, thick, { dry: 0.18, press: [0.12, 0.3] });
  stroke(c, rand, [...rail].reverse(), 1.8, { dry: 0.35, alpha: 0.85 });
  return (u) => { const v = 1 - u; return y - deck - (v * v + u * u) * rise + 2 * v * u * sag * 0.35 + 1; };
}
function oars(c, rand, x0, x1, y, n) {
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; stroke(c, rand, [[x + 3, y - 4], [x - 5, y + 9 + rand() * 3]], 1.3, { dry: 0.5, alpha: 0.7 }); }
}
function banner(c, rand, x, y, len, color, drop = 6) {
  const top = curve([x, y], [x - len * 0.45, y - 4 - rand() * 3], [x - len, y + 1 + rand() * 4], 10);
  const low = curve([x - len * 0.92, y + drop + 2], [x - len * 0.5, y + drop - 3], [x, y + drop + 3], 10);
  fill(c, [...top, ...low], color, 0.86);
  stroke(c, rand, top, 1.4, { color, dry: 0.2 });
  wash(c, x - len * 0.5, y + drop * 0.5, len * 0.5, drop, PAPER, 0.16);
}
function mast(c, rand, x, foot, top, color, len, drop) {
  stroke(c, rand, [[x - 0.5, foot], [x + 0.8, top]], 2.2, { dry: 0.15, press: [0.05, 0.1] });
  if (color) banner(c, rand, x + 0.5, top + 2, len, color, drop);
}
// A deck house: pale walls, posts, and a roof laid on with one sagging stroke that turns up at the eaves.
function house(c, rand, x0, x1, y0, y1, posts = true) {
  fill(c, [[x0, y1], [x1, y1], [x1, y0], [x0, y0]], PAPER, 0.82);
  if (posts) for (let x = x0 + 4; x < x1 - 2; x += 8 + rand() * 3) stroke(c, rand, [[x, y0 + 3], [x, y1 - 1]], 1.6, { dry: 0.4, alpha: 0.7 });
  stroke(c, rand, [[x0, y1], [x0, y0]], 1.8, { dry: 0.2 }); stroke(c, rand, [[x1, y1], [x1, y0]], 1.8, { dry: 0.2 });
  stroke(c, rand, curve([x0 - 7, y0 - 1], [(x0 + x1) / 2, y0 + 3], [x1 + 7, y0 - 2], 14), 3.6, { dry: 0.2, press: [0.2, 0.2] });
  stroke(c, rand, [[x0 - 2, y0 - 3], [x1 + 2, y0 - 4]], 1.4, { dry: 0.5, alpha: 0.7 });
}
// Cao Cao's ships: the Jing fleet. v 0 and 1 are tall decked warships, 2 a lower one; all under indigo banners.
function caoShip(c, w, h, rand, v) {
  const y = h - 20, deck = hull(c, rand, 8, w - 8, y, { sag: 11, rise: 10, thick: 8.5, deck: 11 });
  oars(c, rand, 26, w - 30, y + 4, 8);
  const a = 36 + v * 3, b = w - 40, d = deck(0.5) + 2;
  house(c, rand, a, b, d - 24, d);
  for (let x = a - 12; x < b + 14; x += 7) dot(c, rand, x, d - 1 - rand(), 2.1, 2.6, { alpha: 0.8 });
  if (v < 2) { house(c, rand, a + 16, b - 16, d - 44, d - 26); mast(c, rand, (a + b) / 2 + 3 - v * 7, d - 46, 10, INDIGO, 40, 10); }
  else mast(c, rand, (a + b) / 2 - 4, d - 26, 26, INDIGO, 34, 9);
  mast(c, rand, a - 6, d - 2, d - 40, INDIGO, 20, 6);
  if (v === 0) mast(c, rand, b + 8, d - 2, d - 34, INDIGO, 16, 5);
}
// The small covered assault boats that made up most of any fleet of the time.
function caoBoat(c, w, h, rand, v) {
  const y = h - 16, deck = hull(c, rand, 8, w - 8, y, { sag: 7, rise: 7, thick: 6, deck: 7 });
  oars(c, rand, 22, w - 24, y + 3, 6);
  const d = deck(0.5);
  const cover = curve([24, d + 1], [w / 2, d - 20 - v * 2], [w - 26, d + 1], 14);
  fill(c, cover, INK, 0.42); stroke(c, rand, cover, 2.6, { dry: 0.3 });
  for (let i = 0; i < 4; i++) stroke(c, rand, [[38 + i * 12, d - 3], [40 + i * 11, d - 12]], 1.2, { dry: 0.5, alpha: 0.6 });
  mast(c, rand, 22 + v * 4, d + 2, d - 30, INDIGO, 18, 6);
}
function sail(c, rand, x, top, foot, wide, color, alpha) {
  const shape = [[x - 2, top], [x - wide, top + 5], [x - wide - 3, foot - 6], [x - 2, foot]];
  fill(c, shape, PAPER, 0.9); fill(c, shape, color, alpha);
  const n = Math.round((foot - top) / 11);
  for (let i = 0; i <= n; i++) { const yy = top + ((foot - top - 3) * i) / n; stroke(c, rand, curve([x - 1, yy], [x - wide / 2, yy + 4], [x - wide - 2, yy + 5 - i * 0.2], 8), 1.3, { color: '#46331f', dry: 0.35, alpha: 0.85 }); }
  stroke(c, rand, [[x - wide, top + 5], [x - wide - 3, foot - 6]], 1.2, { color: '#46331f', dry: 0.4, alpha: 0.7 });
}
// Sun Quan's ships: lighter river craft under a battened sail washed with ochre.
function alliedShip(c, w, h, rand, v) {
  const y = h - 18, deck = hull(c, rand, 10, w - 10, y, { sag: 9, rise: 9, thick: 6.5, deck: 9 });
  const m = w / 2 + 6 - v * 4, d = deck(0.5);
  mast(c, rand, m, d, 8, OCHRE, 20, 6);
  sail(c, rand, m, 15, d - 12, 30 + v * 3, OCHRE, 0.5);
  house(c, rand, m + 8, m + 30, d - 13, d - 1, false);
  for (let x = 20; x < m - 4; x += 8) dot(c, rand, x, d - 2, 2, 2.6, { alpha: 0.8 });
  if (v % 2) oars(c, rand, 26, w - 30, y + 4, 5);
}
function alliedBoat(c, w, h, rand, v) {
  const y = h - 14, deck = hull(c, rand, 8, w - 8, y, { sag: 6, rise: 7, thick: 5, deck: 6 });
  const d = deck(0.5);
  oars(c, rand, 22, w - 24, y + 3, 4);
  for (let x = 26; x < w - 24; x += 9) { dot(c, rand, x, d - 3, 2.2, 3.2, { alpha: 0.85 }); dot(c, rand, x, d - 8, 1.7); }
  mast(c, rand, w - 30 - v * 8, d + 1, d - 30, OCHRE, 18, 6);
}
// Huang Gai's ships: the load of reeds and oil hidden under red cloths, with banners and long pennants.
function fireShip(c, w, h, rand, sailed) {
  const y = h - 18, deck = hull(c, rand, 10, w - 10, y, { sag: 9, rise: 9, thick: 6.5, deck: 9 });
  const d = deck(0.5);
  const heap = curve([20, d + 2], [w / 2 - 4, d - 38], [w - 26, d + 1], 18);
  fill(c, heap, CINNABAR, 0.9); wash(c, w / 2 - 14, d - 14, 22, 10, '#d9694a', 0.35);
  stroke(c, rand, heap, 2, { color: '#5e170c', dry: 0.3 });
  for (let i = 0; i < 5; i++) stroke(c, rand, curve([30 + i * 15, d - 1], [34 + i * 14, d - 12], [40 + i * 12, d - 20 + i * 2], 6), 1.3, { color: '#5e170c', dry: 0.45, alpha: 0.7 });
  stroke(c, rand, [[w - 28, d], [w - 26, 30]], 1.8, { dry: 0.15, press: [0.05, 0.1] });
  stroke(c, rand, curve([w - 27, 32], [w - 50, 22], [w - 76, 38], 14), 4, { color: CINNABAR, dry: 0.4, press: [0.1, 0.8] });
  stroke(c, rand, [[26, d + 1], [27, 44]], 1.6, { dry: 0.15, press: [0.05, 0.1] });
  stroke(c, rand, curve([27, 46], [14, 40], [3, 54], 12), 3.2, { color: OCHRE, dry: 0.4, press: [0.1, 0.8] });
  if (sailed) { const m = w / 2 + 8; mast(c, rand, m, d - 18, 6); sail(c, rand, m, 10, d - 24, 30, '#d9cba6', 0.5); }
}
function skiff(c, w, h, rand) {
  stroke(c, rand, curve([5, h - 15], [w / 2, h - 5], [w - 5, h - 16], 12), 4, { dry: 0.2, press: [0.15, 0.3] });
  for (const x of [w / 2 - 10, w / 2 + 5]) { dot(c, rand, x, h - 19, 2.4, 4); dot(c, rand, x + 0.5, h - 26, 2); }
  stroke(c, rand, [[w / 2 + 8, h - 22], [w - 3, h - 5]], 1.1, { dry: 0.3 });
}
// What the fire leaves: the keel line and a few ribs, in dry ink.
function hulk(c, w, h, rand, v) {
  stroke(c, rand, curve([8, h - 24], [w / 2, h - 5], [w - 16, h - 28 + v * 4], 18), 7.5, { dry: 0.75, press: [0.2, 0.5] });
  for (let i = 0; i < 7; i++) stroke(c, rand, [[24 + i * 13, h - 15], [20 + i * 14 + rand() * 7, h - 34 - rand() * 16]], 2, { dry: 0.7, alpha: 0.85 });
  stroke(c, rand, [[w / 2 + 4, h - 16], [w / 2 + 26 - v * 40, h - 62]], 2.6, { dry: 0.6 });
  wash(c, w / 2, h - 10, w * 0.4, 9, INK, 0.2);
}

// --- people -----------------------------------------------------------------------------------------------------
// A soldier is three touches: a body, a head, and the line of a spear or halberd.
function soldier(c, rand, x, y, s, arm = 1) {
  const lean = (rand() - 0.5) * 3;
  stroke(c, rand, [[x + lean, y - 17 * s], [x, y - 5 * s]], 6 * s, { dry: 0.12, press: [0.3, 0.25] });
  stroke(c, rand, [[x - 1.4 * s, y - 6 * s], [x - 2.2 * s, y]], 1.9 * s, { dry: 0.2 }); stroke(c, rand, [[x + 1.4 * s, y - 6 * s], [x + 2.4 * s, y]], 1.9 * s, { dry: 0.2 });
  dot(c, rand, x + lean * 1.2, y - 20.5 * s, 2.5 * s, 2.7 * s);
  if (arm === 1) stroke(c, rand, [[x + 4 * s, y - 1 * s], [x + 7.5 * s + lean, y - 35 * s]], 1.1, { dry: 0.25, press: [0.05, 0.05] });
  if (arm === 2) { stroke(c, rand, [[x + 3 * s, y - 14 * s], [x + 9 * s, y - 20 * s]], 1.2, { dry: 0.2 }); stroke(c, rand, curve([x + 8 * s, y - 27 * s], [x + 12 * s, y - 20 * s], [x + 8 * s, y - 13 * s], 6), 1, { dry: 0.2 }); }
}
function foot(c, w, h, rand, v, color) {
  const n = 5 + (v % 3), men = Array.from({ length: n }, (_, i) => [12 + ((w - 26) * (i + rand() * 0.7)) / n, h - 5 - rand() * 16]).sort((a, b) => a[1] - b[1]);
  men.forEach(([x, y], i) => soldier(c, rand, x, y, 0.94 + rand() * 0.12, (i + v) % 4 === 0 ? 2 : 1));
  if (v !== 2) { const [x, y] = men[Math.floor(n / 2)]; stroke(c, rand, [[x - 4, y - 8], [x - 3, 7]], 1.4, { dry: 0.15, press: [0.05, 0.05] }); banner(c, rand, x - 3, 9, 19, color, 11); }
}
function horse(c, w, h, rand, v, color) {
  const x = w / 2 - 4, y = h - 31, run = v === 1 ? 6 : 0;
  stroke(c, rand, curve([x - 17, y + 1], [x, y - 5], [x + 16, y - 1], 10), 11.5, { dry: 0.12, press: [0.25, 0.3] });
  stroke(c, rand, curve([x + 13, y - 1], [x + 21, y - 10], [x + 25, y - 22], 8), 6.5, { dry: 0.15, press: [0.15, 0.5] });
  stroke(c, rand, [[x + 24, y - 23], [x + 33, y - 17 + run * 0.3]], 4.6, { dry: 0.15, press: [0.2, 0.6] });
  stroke(c, rand, [[x + 22, y - 25], [x + 20, y - 30]], 1.4);
  for (const [a, b] of [[-15, -21 - run], [-11, -7 + run], [10, 7 - run], [14, 22 + run]]) stroke(c, rand, curve([x + a, y + 3], [x + (a + b) / 2 + 2, y + 13], [x + b, y + 25], 6), 2.3, { dry: 0.25, press: [0.1, 0.5] });
  stroke(c, rand, curve([x - 17, y - 3], [x - 28, y - 6 - run], [x - 31, y + 8 - run], 8), 3, { dry: 0.7, press: [0.1, 0.8] });
  soldier(c, rand, x + 1, y - 1, 0.95, v === 2 ? 0 : 1);
  if (v === 2) { stroke(c, rand, [[x - 5, y - 8], [x - 4, 5]], 1.4, { dry: 0.15, press: [0.05, 0.05] }); banner(c, rand, x - 4, 7, 18, color, 10); }
}
// The fallen are shown quietly: a few low grey touches and a dropped spear.
function fallen(c, w, h, rand) {
  for (let i = 0; i < 3; i++) { const x = 10 + i * 18 + rand() * 6, y = h - 7 - rand() * 9; stroke(c, rand, [[x, y], [x + 12, y + (rand() - 0.5) * 4]], 4.2, { dry: 0.6, alpha: 0.7 }); dot(c, rand, x + 15, y, 1.9, 1.9, { alpha: 0.7 }); }
  stroke(c, rand, [[8, h - 5], [w - 10, h - 19]], 1, { dry: 0.6, alpha: 0.7 });
}
function tent(c, w, h, rand, v) {
  const x = w / 2, top = 24 + v * 5, half = 30 + v * 3;
  fill(c, [[x, top], [x + half, h - 7], [x - half, h - 7]], PAPER, 0.92);
  wash(c, x + half * 0.4, h - 22, half * 0.6, 22, INK, 0.12);
  stroke(c, rand, curve([x, top], [x - half * 0.36, h - 34], [x - half - 3, h - 6], 10), 3.2, { dry: 0.3, press: [0.1, 0.4] });
  stroke(c, rand, curve([x, top], [x + half * 0.36, h - 34], [x + half + 3, h - 6], 10), 3.2, { dry: 0.3, press: [0.1, 0.4] });
  stroke(c, rand, curve([x - 5, h - 7], [x, h - 30], [x + 4, h - 7], 8), 1.6, { dry: 0.3, alpha: 0.8 });
  stroke(c, rand, [[x, top + 2], [x, 6]], 1.3, { dry: 0.15, press: [0.05, 0.05] });
  banner(c, rand, x, 8, 15, INDIGO, 6);
}

// --- land -------------------------------------------------------------------------------------------------------
// The outline of one peak from foot to foot: `steep` above 1 gives a cliff, below 1 a rounded southern hill.
function peak(rand, x, top, base, half, steep, rough) {
  const pts = [], n = 30;
  let drift = 0;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, fall = Math.abs(u) ** steep;
    drift = drift * 0.7 + (rand() - 0.5) * rough;
    pts.push([x + u * half * (1 + (u < 0 ? -0.12 : 0.1) * Math.sin(fall * 3)), top + (base - top) * fall + drift * (1 - Math.abs(u) ** 6)]);
  }
  return pts;
}
// A mountain is several peaks painted from the back forwards. Each gets a wash that is darkest at the crest and
// thins to nothing ("mist") at the foot, long fibre strokes down its slopes, a contour line, and moss dots.
function mountain(c, w, h, rand, v, { tint = null, steep = 0.95, rough = 2.2, tone = 1, trees = 3 } = {}) {
  const base = h - 4, count = 3 + (v % 3);
  const peaks = Array.from({ length: count }, (_, i) => {
    const back = i < count / 2;
    return { x: w * (0.2 + 0.6 * ((i * 0.618 + v * 0.27) % 1)), top: h * (back ? 0.06 + rand() * 0.16 : 0.3 + rand() * 0.22), half: w * (back ? 0.2 + rand() * 0.1 : 0.16 + rand() * 0.12), back };
  }).sort((a, b) => a.top - b.top);
  peaks.forEach((p, order) => {
    const line = peak(rand, p.x, p.top, base, p.half, steep * (0.85 + rand() * 0.4), rough), crest = line[15];
    const k = tone * (0.72 + 0.28 * (order / (count - 1 || 1)));
    c.save(); trace(c, line); c.clip();
    // Bare paper first, so a near peak hides the ones behind it.
    c.clearRect(0, 0, w, h); c.fillStyle = PAPER; c.globalAlpha = 0.93; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
    const g = c.createLinearGradient(0, p.top, 0, base);
    g.addColorStop(0, `rgba(38,40,36,${0.6 * k})`); g.addColorStop(0.45, `rgba(60,62,54,${0.3 * k})`); g.addColorStop(1, 'rgba(70,72,62,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // The shaded side.
    fill(c, [crest, ...line.slice(0, 15).reverse(), [crest[0] - p.half * 0.1, base]], INK, 0.1 * k);
    if (tint) for (let i = 0; i < 4; i++) wash(c, p.x + (rand() - 0.5) * p.half, p.top + (base - p.top) * (0.25 + rand() * 0.4), p.half * 0.7, (base - p.top) * 0.4, tint, 0.15);
    // Fibre strokes: from the crest and the shoulders, running down and outwards.
    for (let i = 0; i < 34; i++) {
      const from = line[5 + Math.floor(rand() * 21)], side = (from[0] - p.x) / p.half, len = (base - from[1]) * (0.25 + rand() * 0.45);
      const bend = side * len * (steep > 1.3 ? 0.08 : 0.5) + (rand() - 0.5) * 8;
      stroke(c, rand, curve([from[0] - side * 3, from[1] + 2], [from[0] + bend * 0.3, from[1] + len * 0.55], [from[0] + bend, from[1] + len], 10), 1.6 + rand() * 2.4, { dry: 0.8, alpha: 0.34 * k, press: [0.1, 0.9] });
    }
    // A fold or two inside the form.
    for (let i = 0; i < 2; i++) { const from = line[11 + i * 7]; stroke(c, rand, curve(from, [from[0] + (i ? 10 : -12), from[1] + 30], [from[0] + (i ? -4 : 6), from[1] + 70 + rand() * 30], 10), 2.2, { dry: 0.6, alpha: 0.55 * k, press: [0.1, 0.8] }); }
    c.restore();
    stroke(c, rand, line.slice(3, 16), 2.6, { dry: 0.5, alpha: 0.8 * k, press: [0.5, 0.15] });
    stroke(c, rand, line.slice(15, 28), 3.4, { dry: 0.4, alpha: 0.9 * k, press: [0.12, 0.6] });
    for (let i = 0; i < 26; i++) { const at = line[7 + Math.floor(rand() * 17)]; dot(c, rand, at[0] + (rand() - 0.5) * 8, at[1] + rand() * 14 - 2, 2.6 + rand() * 2, 1.5, { alpha: 0.7 * k, turn: (rand() - 0.5) * 0.5 }); }
    for (let i = 0; i < trees; i++) { const at = line[9 + Math.floor(rand() * 13)]; stroke(c, rand, [[at[0], at[1] + 1], [at[0] + 1, at[1] - 9]], 1.3, { dry: 0.2 }); for (let j = 0; j < 4; j++) dot(c, rand, at[0] + (rand() - 0.5) * 9, at[1] - 8 - rand() * 6, 4, 1.6, { alpha: 0.8 * k }); }
  });
  for (let i = 0; i < 2; i++) lift(c, rand() * w, base - 14 - rand() * h * 0.2, w * (0.3 + rand() * 0.2), 16 + rand() * 12, 0.75);
  fadeDown(c, w, h, 0.5);
}
const hill = (c, w, h, rand, v) => mountain(c, w, h, rand, v, { steep: [0.95, 1.5, 1.15, 1.9, 1.3][v] });
// The Red Cliffs: sheer faces, cut with hard downward strokes and washed with a little red earth.
const cliff = (c, w, h, rand, v) => mountain(c, w, h, rand, v + 1, { steep: 2.6, rough: 4.5, tint: '#a5492c', tone: 1, trees: 4 });
function farHill(c, w, h, rand, v) {
  for (let i = 0; i < 3; i++) {
    const line = peak(rand, w * (0.24 + i * 0.26 + rand() * 0.06), h * (0.12 + rand() * 0.3 + (i === v ? 0 : 0.12)), h, w * (0.2 + rand() * 0.08), 0.8, 1.2);
    trace(c, line);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(58,72,76,0.46)'); g.addColorStop(1, 'rgba(58,72,76,0)');
    c.fillStyle = g; c.fill();
  }
  fadeDown(c, w, h, 0.35);
}
// Winter trees. v 0 to 2 are bare, branching like antlers; 3 and 4 are pines; 5 is an evergreen in dotted leaf.
function tree(c, w, h, rand, v) {
  const x = w / 2 + (rand() - 0.5) * 10, lean = (rand() - 0.5) * 16;
  const trunk = curve([x, h - 3], [x + lean * 0.3, h - 44], [x + lean, h - 78], 14);
  stroke(c, rand, trunk, 4.6, { dry: 0.35, press: [0.05, 0.75] });
  const grow = (from, angle, len, depth) => {
    const to = [from[0] + Math.cos(angle) * len, from[1] + Math.sin(angle) * len], mid = [(from[0] + to[0]) / 2 + (rand() - 0.5) * len * 0.3, (from[1] + to[1]) / 2 + len * 0.12];
    stroke(c, rand, curve(from, mid, to, 8), Math.max(0.9, depth * 0.9), { dry: 0.3, press: [0.05, 0.7] });
    if (depth > 1) for (let i = 0; i < 2 + (rand() < 0.4 ? 1 : 0); i++) grow(curve(from, mid, to, 8)[4 + Math.floor(rand() * 5)], angle + (rand() - 0.5) * 1.5, len * (0.55 + rand() * 0.2), depth - 1);
    else if (v < 3 && rand() < 0.5) dot(c, rand, to[0], to[1], 1.6, 1.1, { alpha: 0.6 });
  };
  if (v < 3) {
    for (let i = 0; i < 6; i++) grow(trunk[5 + i * 2 - (i > 4 ? 1 : 0)], -Math.PI / 2 + (i % 2 ? 1 : -1) * (0.5 + rand() * 0.6), 20 + rand() * 16, 3);
  } else if (v < 5) {
    for (let i = 0; i < 5; i++) {
      const at = trunk[6 + i * 2], side = i % 2 ? 1 : -1, reach = 30 - i * 3 + rand() * 8, bough = curve(at, [at[0] + side * reach * 0.5, at[1] - 6], [at[0] + side * reach, at[1] + 2 + rand() * 6], 8);
      stroke(c, rand, bough, 1.8, { dry: 0.3, press: [0.05, 0.6] });
      for (let k = 2; k <= 8; k += 2) for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j - 3) * 0.32; stroke(c, rand, [bough[k], [bough[k][0] + Math.cos(a) * 8, bough[k][1] + Math.sin(a) * 7]], 0.9, { dry: 0.2, alpha: 0.85 }); }
    }
  } else {
    for (let i = 0; i < 4; i++) grow(trunk[7 + i * 2], -Math.PI / 2 + (i % 2 ? 1 : -1) * (0.5 + rand() * 0.5), 18 + rand() * 10, 2);
    for (let i = 0; i < 60; i++) { const a = rand() * 6.283, r = Math.sqrt(rand()) * 30; dot(c, rand, x + lean * 0.7 + Math.cos(a) * r * 1.05, h - 82 + Math.sin(a) * r * 0.75, 3.4 + rand() * 2.6, 1.7, { alpha: 0.4 + rand() * 0.5, turn: (rand() - 0.5) * 0.6 }); }
  }
  wash(c, x, h - 4, 16, 4, INK, 0.2);
}
function reed(c, w, h, rand) {
  for (let i = 0; i < 13; i++) {
    const x = 8 + rand() * (w - 16), lean = (rand() - 0.25) * 34, tall = 20 + rand() * 34;
    stroke(c, rand, curve([x, h - 2], [x + lean * 0.15, h - tall * 0.6], [x + lean, h - tall], 8), 1.4, { dry: 0.45, press: [0.05, 0.8], alpha: 0.85 });
    if (rand() < 0.45) stroke(c, rand, [[x + lean, h - tall], [x + lean * 1.25 + 4, h - tall + 3]], 2.6, { dry: 0.5, alpha: 0.7, press: [0.2, 0.7] });
  }
}
// A bank of mist: bare paper, laid over whatever stands behind it.
function mist(c, w, h, rand) {
  for (let i = 0; i < 9; i++) wash(c, w * (0.15 + rand() * 0.7), h * (0.4 + rand() * 0.2), w * (0.18 + rand() * 0.16), h * (0.2 + rand() * 0.14), PAPER, 0.34, 0.2);
}

// --- fire and smoke ---------------------------------------------------------------------------------------------
// Flames as the handscroll painters drew them: long tongues that curl at the tip, pale at the root and red at the
// edge, each one outlined with a fine red line.
function flame(c, w, h, rand, v) {
  const tongue = (x, tall, wide, lean, curl, hot) => {
    const left = [], right = [], n = 20;
    for (let i = 0; i <= n; i++) {
      const s = i / n, y = h - 3 - s * tall;
      // The tip hooks over, the way a tongue of fire is drawn on the scrolls.
      const mid = x + lean * s ** 1.5 + Math.sin(s * 4.6 + curl) * wide * 0.7 * s - wide * 1.6 * Math.max(0, s - 0.78) ** 0.7;
      const half = wide * (1 - s) ** 0.7 * (0.82 + 0.3 * Math.sin(s * 7 + curl * 2));
      left.push([mid - half, y]); right.push([mid + half, y]);
    }
    const shape = [...left, ...right.reverse()];
    const g = c.createLinearGradient(0, h, 0, h - tall);
    if (hot) { g.addColorStop(0, 'rgba(252,236,180,0.97)'); g.addColorStop(0.4, 'rgba(244,170,70,0.95)'); g.addColorStop(1, 'rgba(214,84,36,0.9)'); }
    else { g.addColorStop(0, 'rgba(246,190,96,0.95)'); g.addColorStop(0.3, 'rgba(226,104,40,0.94)'); g.addColorStop(0.7, 'rgba(184,52,26,0.92)'); g.addColorStop(1, 'rgba(128,30,18,0.8)'); }
    c.fillStyle = g; trace(c, shape); c.fill();
    stroke(c, rand, left, 1.3, { color: '#7c1f12', dry: 0.3, alpha: hot ? 0.45 : 0.85, press: [0.3, 0.3] });
    stroke(c, rand, shape.slice(n + 1), 1.1, { color: '#7c1f12', dry: 0.4, alpha: hot ? 0.4 : 0.75, press: [0.3, 0.3] });
  };
  wash(c, w / 2, h - 34, w * 0.48, h * 0.36, '#e8742c', 0.34, 0.25);
  const back = 5 + (v % 2);
  for (let i = 0; i < back; i++) tongue(w * 0.56 + ((i + 0.5) / back - 0.5) * w * 0.56, h * (0.55 + rand() * 0.4), 6.5 + rand() * 5, -10 - rand() * 18 + v * 2, rand() * 6, false);
  for (let i = 0; i < 4; i++) tongue(w * 0.56 + (i - 1.5) * w * 0.13 + (rand() - 0.5) * 6, h * (0.26 + rand() * 0.24), 4.5 + rand() * 3, -6 - rand() * 8, rand() * 6, true);
  for (let i = 0; i < 4; i++) { const x = w * (0.16 + rand() * 0.5), y = h * (0.08 + rand() * 0.3); stroke(c, rand, curve([x + 4, y + 13], [x - 5, y + 6], [x - 1, y], 6), 2.4, { color: CINNABAR, dry: 0.3, press: [0.3, 0.6] }); }
}
// Smoke as wet ink let loose on the paper: a dense rolling heart, ragged edges, and a few curling lines.
function smoke(c, w, h, rand, v) {
  const cx = w / 2, cy = h / 2, lobes = Array.from({ length: 5 + v }, () => { const a = rand() * 6.283, r = rand() * w * 0.2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, w * (0.1 + rand() * 0.1)]; });
  for (const [x, y, r] of lobes) {
    for (let i = 0; i < 9; i++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * r; wash(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.5 + rand() * 0.6), r * (0.45 + rand() * 0.5), '#1c1916', 0.17, 0.4); }
    // Each billow is darkest low on one side, as if lit from above.
    wash(c, x + r * 0.2, y + r * 0.25, r * 0.7, r * 0.55, '#12100e', 0.3, 0.3);
  }
  c.fillStyle = '#1c1916';
  for (let i = 0; i < 1100; i++) { const a = rand() * 6.283, r = (0.2 + rand() * 0.8) * w * 0.43; c.globalAlpha = 0.03 + rand() * 0.08; c.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.3 + rand(), 1.3 + rand()); }
  c.globalAlpha = 1;
}
function ember(c, w, h) { wash(c, w / 2, h / 2, w / 2 - 2, w / 2 - 2, '#f08a36', 1, 0.3); }
function arrow(c, w, h, rand) { stroke(c, rand, [[3, h / 2], [w - 3, h / 2]], 1.4, { dry: 0.1, press: [0.05, 0.05] }); }

// name, width, height, painter, how many variants, how far the wet ink spreads (0 for none), and how much larger
// than its drawing size it is painted (small marks are painted large so they stay sharp close up).
const SHEET = [
  ['caoShip', 184, 150, caoShip, 3, 1, 1.5], ['caoBoat', 124, 76, caoBoat, 3, 1, 1.5], ['alliedShip', 134, 140, alliedShip, 4, 1, 1.5], ['alliedBoat', 112, 72, alliedBoat, 2, 1, 1.5],
  ['fireShip', 136, 132, (c, w, h, r) => fireShip(c, w, h, r, false), 1, 1, 1.5], ['fireShipSail', 136, 132, (c, w, h, r) => fireShip(c, w, h, r, true), 1, 1, 1.5],
  ['skiff', 72, 48, skiff, 1, 1, 1.5], ['hulk', 136, 80, hulk, 3, 1, 1.5],
  ['footCao', 110, 84, (c, w, h, r, v) => foot(c, w, h, r, v, INDIGO), 4, 1, 1.6], ['footAllied', 110, 84, (c, w, h, r, v) => foot(c, w, h, r, v, OCHRE), 3, 1, 1.6],
  ['horse', 110, 90, (c, w, h, r, v) => horse(c, w, h, r, v, INDIGO), 3, 1, 1.6], ['fallen', 72, 36, fallen, 2, 1, 1.6], ['tent', 100, 80, tent, 3, 1, 1.5],
  ['hill', 420, 250, hill, 5, 2, 1], ['cliff', 420, 240, cliff, 3, 2, 1], ['farHill', 420, 120, farHill, 2, 0, 1],
  ['tree', 124, 142, tree, 6, 1, 1.3], ['reed', 104, 64, reed, 3, 1, 1.4], ['mist', 256, 128, mist, 1, 0, 1],
  ['flame', 112, 152, flame, 5, 1, 1.4], ['smoke', 256, 256, smoke, 3, 0, 1], ['ember', 20, 20, ember, 1, 0, 1], ['arrow', 40, 10, arrow, 1, 0, 1.5],
];

// Paints the sheet. Returns the canvas and, per name, a list of [u0, v0, u1, v1] rectangles.
export function paintAtlas(size = 2048) {
  const canvas = document.createElement('canvas'), scratch = document.createElement('canvas'), small = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d'), k = size / 2048, pad = 6;
  const rand = rng(208);
  const cells = {}, jobs = [];
  SHEET.forEach(([name, w, h, paint, count, wet, zoom]) => { cells[name] = []; for (let v = 0; v < count; v++) jobs.push({ name, w, h, paint, v, wet, zoom }); });
  let x = 0, y = 0, row = 0;
  // Tallest first, so the shelves pack tightly; the order within a name is kept.
  for (const job of [...jobs].sort((a, b) => b.h * b.zoom - a.h * a.zoom)) {
    const { name, paint, v, wet, zoom } = job, w = job.w * zoom, h = job.h * zoom;
    if (x + w + pad * 2 > 2048) { x = 0; y += row; row = 0; }
    scratch.width = Math.ceil(w * k); scratch.height = Math.ceil(h * k);
    const s = scratch.getContext('2d');
    s.scale(k * zoom, k * zoom);
    paint(s, job.w, job.h, rand, v);
    const ox = Math.round((x + pad) * k), oy = Math.round((y + pad) * k);
    if (wet) {
      // Ink spreads a little into the paper: lay a blurred copy under the crisp strokes.
      const f = 3 * wet * zoom;
      small.width = Math.ceil(scratch.width / f); small.height = Math.ceil(scratch.height / f);
      const m = small.getContext('2d');
      m.imageSmoothingQuality = 'high'; m.drawImage(scratch, 0, 0, small.width, small.height);
      c.globalAlpha = 0.5; c.imageSmoothingQuality = 'high'; c.drawImage(small, ox, oy, scratch.width, scratch.height); c.globalAlpha = 1;
    }
    c.drawImage(scratch, ox, oy);
    cells[name][v] = [ox / size, oy / size, (ox + scratch.width) / size, (oy + scratch.height) / size];
    x += w + pad * 2; row = Math.max(row, h + pad * 2);
  }
  if (y + row > 2048) console.warn('Red Cliffs: the brush sheet is too small for its marks');
  return { canvas, cells };
}

// The writing on the painting: place names in brush script and one red seal. `rect` is the ground it covers.
export function paintNames(font, rect, size = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = Math.round(size * (rect.d / rect.w));
  const c = canvas.getContext('2d'), k = size / rect.w;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const put = (text, x, z, tall, alpha) => {
    c.font = `${tall * k}px ${font}`; c.fillStyle = INK; c.globalAlpha = alpha;
    [...text].forEach((ch, i) => c.fillText(ch, (x - rect.x) * k, (z - rect.z + i * tall * 1.04) * k));
  };
  put('赤壁', 52, 22, 9, 0.9);
  put('乌林', 62, -36, 7, 0.82);
  put('长江', 68, -3.4, 6.4, 0.5);
  put('华容道', -71, -54, 4.6, 0.62);
  // The seal under the title: the two characters again, cut in red.
  const sx = (52 - rect.x) * k, sz = (40.5 - rect.z) * k, s = 5.2 * k;
  c.globalAlpha = 0.9; c.fillStyle = CINNABAR; c.fillRect(sx - s / 2, sz - s / 2, s, s);
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.font = `${2.5 * k}px ${font}`;
  c.fillText('赤', sx, sz - s * 0.23); c.fillText('壁', sx, sz + s * 0.25);
  c.globalCompositeOperation = 'source-over';
  return canvas;
}
