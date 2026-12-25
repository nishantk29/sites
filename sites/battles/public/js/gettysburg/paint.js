// The hand work of the print, drawn once on 2D canvases: the coloured and lettered ground, and the sheet of little ink drawings
// (trees, smoke, muzzle flashes) that the renderer stands up on it.
import { rng } from '../engine/timeline.js';
import { ROADS, LANES, STREETS, CREEKS, RUNS } from './ways.js';
const INK = '#2a231e';
import { HALF, NAMES, WOODS, WHEAT, ORCHARDS, BUILDINGS, TREES, at, heightAt, inside } from './land.js';

export const SHEET = 86; // the picture of the ground reaches this far from the centre, with the map inside it
const EDGE = '#c5cb9c'; // round the map: open country, which the far haze takes over (lithograph.js)

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// --- the ground ---------------------------------------------------------------------------------------------------
export function paintGround(size) {
  const canvas = canvasOf(size, size), g = canvas.getContext('2d');
  const S = size / (SHEET * 2), rand = rng(1864);
  g.setTransform(S, 0, 0, S, size / 2, size / 2);
  g.lineCap = g.lineJoin = 'round';
  const trace = (points, close) => { g.beginPath(); points.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); if (close) g.closePath(); };
  const way = (line) => { g.beginPath(); for (let i = 0; i < line.length; i += 2) i ? g.lineTo(line[i], line[i + 1]) : g.moveTo(line[i], line[i + 1]); };
  const wobble = (points, by) => points.map(([x, z]) => [x + (rand() - 0.5) * by, z + (rand() - 0.5) * by]);

  g.fillStyle = EDGE; g.fillRect(-SHEET, -SHEET, SHEET * 2, SHEET * 2);
  g.save();
  g.beginPath(); g.rect(-HALF.x, -HALF.z, HALF.x * 2, HALF.z * 2); g.clip();
  g.fillStyle = '#cfcd97'; g.fillRect(-HALF.x, -HALF.z, HALF.x * 2, HALF.z * 2);

  // Farm lots: the land cut again and again into fields, each with its own wash and a rail fence.
  const washes = ['#c8cc8c', '#b9c47f', '#d6cf94', '#e3d7a0', '#cdc588', '#aebd78', '#dfcf95', '#c3c786', '#e6dcae', '#d5c385'];
  const lots = [];
  const cut = (quad, depth) => {
    const [a, b, c, d] = quad, len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (depth > 9 || (Math.max(len(a, b), len(b, c)) < 6 + rand() * 11)) { lots.push(quad); return; }
    const mix = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], u = 0.36 + rand() * 0.28, v = u + (rand() - 0.5) * 0.08;
    if (len(a, b) > len(b, c)) { const m = mix(a, b, u), n = mix(d, c, v); cut([a, m, n, d], depth + 1); cut([m, b, c, n], depth + 1); }
    else { const m = mix(b, c, u), n = mix(a, d, v); cut([a, b, m, n], depth + 1); cut([n, m, c, d], depth + 1); }
  };
  const lean = 0.24, R = 100; // the fields follow the lie of the ridges, a little east of north
  cut([[-R, -R], [R, -R], [R, R], [-R, R]].map(([x, z]) => [x * Math.cos(lean) - z * Math.sin(lean), x * Math.sin(lean) + z * Math.cos(lean)]), 0);
  for (const quad of lots) {
    const wash = washes[Math.floor(rand() * washes.length)];
    trace(wobble(quad, 0.35), true); g.globalAlpha = 0.5; g.fillStyle = wash; g.fill();
    g.globalAlpha = 0.3; g.strokeStyle = wash; g.lineWidth = 0.5; g.stroke(); // colour pools at the edge of a wash
    if (rand() < 0.3) { // ploughed or planted in rows
      g.save(); trace(quad, true); g.clip(); g.globalAlpha = 0.22; g.strokeStyle = '#7a6c3e'; g.lineWidth = 0.09; g.beginPath();
      const [p, q, r, s] = quad;
      for (let u = 0.03; u < 1; u += 0.055) { g.moveTo(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u); g.lineTo(s[0] + (r[0] - s[0]) * u, s[1] + (r[1] - s[1]) * u); }
      g.stroke(); g.restore();
    }
  }
  const field = (poly, wash, row) => {
    trace(poly, true); g.globalAlpha = 1; g.fillStyle = wash; g.fill();
    g.save(); g.clip(); g.globalAlpha = 0.5; g.strokeStyle = row; g.lineWidth = 0.1; g.beginPath();
    for (let k = -30; k < 30; k += 0.42) { g.moveTo(poly[0][0] - 20 + k, poly[0][1] - 30); g.lineTo(poly[0][0] + k, poly[0][1] + 30); }
    g.stroke(); g.restore();
  };
  field(WHEAT, '#ecc75c', '#a97a24');
  for (const poly of ORCHARDS) field(poly, '#c6cf86', '#8c9a55');

  // Woods, as a dark wash laid in several passes.
  for (const poly of WOODS) for (const [by, tone, alpha] of [[2.2, '#8fa263', 0.5], [1.2, '#748b50', 0.6], [0.4, '#5d7542', 0.6]]) {
    trace(wobble(poly, by), true); g.globalAlpha = alpha; g.fillStyle = tone; g.strokeStyle = tone; g.lineWidth = 0.8; g.fill(); g.stroke();
  }

  // Hachures: short strokes running downhill, thicker where the slope is steeper, as mapmakers drew hills.
  const bins = [0.12, 0.19, 0.27, 0.36].map((alpha) => ({ alpha, path: new Path2D() }));
  for (let i = 0; i < 52000; i++) {
    let x = (rand() - 0.5) * HALF.x * 2, z = (rand() - 0.5) * HALF.z * 2;
    const e = 0.7, gx = heightAt(x + e, z) - heightAt(x - e, z), gz = heightAt(x, z + e) - heightAt(x, z - e), slope = Math.hypot(gx, gz) / (2 * e);
    if (slope < 0.055 + rand() * 0.16) continue;
    const { path } = bins[Math.min(3, Math.floor(slope * 9))], len = 0.35 + rand() * 0.45;
    path.moveTo(x, z);
    x -= (gx / (slope * 2 * e)) * len; z -= (gz / (slope * 2 * e)) * len;
    path.lineTo(x + (rand() - 0.5) * 0.1, z + (rand() - 0.5) * 0.1);
  }
  g.strokeStyle = '#6a5f45'; g.lineWidth = 0.05; // fine and pale: seen from the ground a heavy hachure reads as a dirty shadow
  for (const { alpha, path } of bins) { g.globalAlpha = alpha; g.stroke(path); }

  // Lot lines: a thin pale line where a fence ran. The fences that matter stand on the ground as rails (country.js).
  g.globalAlpha = 0.3; g.strokeStyle = '#5b513c'; g.lineWidth = 0.05; g.beginPath();
  for (const quad of lots) for (const k of [0, 1]) { if (rand() < 0.25) continue; g.moveTo(quad[k][0], quad[k][1]); g.lineTo(quad[k + 1][0], quad[k + 1][1]); }
  g.stroke();

  // Streams: a blue wash between ink banks, the colour a little off the line.
  for (const [set, w] of [[RUNS, 0.42], [CREEKS, 1.05]]) {
    g.globalAlpha = 0.85; g.strokeStyle = '#3d4d52'; g.lineWidth = w + 0.2; for (const l of set) { way(l); g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = '#8fb6bd'; g.lineWidth = w; for (const l of set) { way(l); g.stroke(); }
    g.save(); g.translate(0.12, -0.1); g.globalAlpha = 0.5; g.strokeStyle = '#5f98a6'; g.lineWidth = w * 0.45; for (const l of set) { way(l); g.stroke(); } g.restore();
  }
  // Roads: bare paper between two ink lines.
  for (const [set, w] of [[LANES, 0.5], [STREETS, 0.62], [ROADS, 0.78]]) {
    g.globalAlpha = 0.8; g.strokeStyle = INK; g.lineWidth = w + 0.17; for (const l of set) { way(l); g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = '#eadbb6'; g.lineWidth = w; for (const l of set) { way(l); g.stroke(); }
  }
  // Wheel ruts in the roads.
  g.globalAlpha = 0.32; g.strokeStyle = '#8a7350'; g.lineWidth = 0.045;
  for (const l of ROADS) for (const off of [-0.17, 0.15]) { g.beginPath(); for (let i = 0; i + 3 < l.length; i += 2) { const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], n = Math.hypot(dx, dz) || 1, ox = (-dz / n) * off, oz = (dx / n) * off; g.moveTo(l[i] + ox, l[i + 1] + oz); g.lineTo(l[i + 2] + ox, l[i + 3] + oz); } g.stroke(); }
  // The unfinished railroad beside the Chambersburg road: a cut through the ridges with no rails laid.
  const cutting = [at(39.8335, -77.238), at(39.8372, -77.2475), at(39.8398, -77.2535), at(39.8432, -77.2625)].map((p) => [p.x, p.z]);
  trace(cutting); g.globalAlpha = 0.75; g.strokeStyle = '#6d5a43'; g.lineWidth = 0.6; g.stroke();
  g.strokeStyle = '#cdb68c'; g.lineWidth = 0.3; g.stroke();
  // The stone wall on Cemetery Ridge, with the corner called the Angle.
  const wall = [[2.3, 4.2], [2.5, 9.2], [0.9, 9.5], [0.7, 14.6], [0.4, 17.6]];
  trace(wall); g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 0.36; g.stroke();
  g.strokeStyle = '#d9d0bd'; g.lineWidth = 0.2; g.setLineDash([0.22, 0.12]); g.stroke(); g.setLineDash([]);
  // Soft shadows under trees and houses.
  g.fillStyle = '#2f3524';
  for (const [x, z, s] of TREES) { g.globalAlpha = 0.24; g.beginPath(); g.ellipse(x + s * 0.18, z + 0.04, s * 0.42, s * 0.26, 0, 0, 7); g.fill(); }
  for (const [x, z, w, d] of BUILDINGS) { g.globalAlpha = 0.3; g.beginPath(); g.ellipse(x + 0.15, z + 0.12, w * 0.72, d * 0.8, 0, 0, 7); g.fill(); }
  g.restore();
  g.globalAlpha = 1;
  return canvas;
}

// The lettering goes on last, once the typeface is there.
export function letterGround(size = 2048) {
  const canvas = canvasOf(size, size), g = canvas.getContext('2d'), S = canvas.width / (SHEET * 2), C = canvas.width / 2;
  g.save();
  g.lineJoin = 'round';
  const write = (text, x, z, height, turn, space, font, halo, ink = '#1f1914') => {
    g.setTransform(S, 0, 0, S, C, C);
    g.translate(x, z); g.rotate((turn * Math.PI) / 180);
    const k = height / 100; g.scale(k, k);
    g.font = `${font} 130px Besley, Georgia, serif`; g.textBaseline = 'middle'; g.textAlign = 'left';
    const gap = space * 130, chars = [...text], widths = chars.map((c, i) => g.measureText(text.slice(0, i + 1)).width - g.measureText(text.slice(0, i)).width + gap);
    let cx = -(widths.reduce((a, b) => a + b, 0) - gap) / 2;
    const spots = chars.map((c, i) => { const p = cx; cx += widths[i]; return p; });
    if (halo) { g.strokeStyle = 'rgba(240,231,205,.78)'; g.lineWidth = 34; chars.forEach((c, i) => g.strokeText(c, spots[i], 0)); }
    g.fillStyle = ink; chars.forEach((c, i) => g.fillText(c, spots[i], 0));
  };
  for (const [text, lat, lon, height, turn, space] of NAMES) { const p = at(lat, lon); write(text, p.x, p.z, height, turn, space, 'italic 600', true); }
  g.setTransform(S, 0, 0, S, C, C);
  write('North', 0, -73.6, 2.6, 0, 0.1, 'italic 600', false, '#6b6250');
  g.restore();
  return canvas;
}

// --- the little drawings --------------------------------------------------------------------------------------------
export const CELLS = 12, ROWS = 8;
// Cell numbers on the sheet. The soldiers are no longer drawings: they are jointed models (men.js).
export const DRAW = { flash: 78, smoke: 84 };
export const SMOKES = 6;

export function paintDrawings(px = 128) {
  const canvas = canvasOf(px * CELLS, px * ROWS), g = canvas.getContext('2d'), rand = rng(1861), k = px / 128;
  g.lineCap = g.lineJoin = 'round';
  const cell = (n, fn) => { g.save(); g.setTransform(k, 0, 0, k, (n % CELLS) * px, Math.floor(n / CELLS) * px); g.beginPath(); g.rect(1, 1, 126, 126); g.clip(); fn(); g.restore(); };
  // Every shape is a flat hand-laid colour set slightly off its ink outline.
  const shape = (colour, draw, line = 3.4) => {
    g.save(); g.translate(1.6, -1.2); g.beginPath(); draw(); g.fillStyle = colour; g.fill(); g.restore();
    g.beginPath(); draw(); g.fillStyle = colour; g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1; if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); }
  };
  const poly = (...p) => () => { for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); };
  const oval = (x, y, a, b, r = 0) => () => g.ellipse(x, y, a, b, r, 0, 7);
  const stroke = (colour, w, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.strokeStyle = colour; g.lineWidth = w; g.stroke(); };
  const limb = (colour, w, ...p) => { stroke(INK, w + 5, ...p); stroke(colour, w, ...p); };
  const hatch = (x, y, w, h, n) => { for (let i = 0; i < n; i++) { const u = x + (w * i) / n; stroke('rgba(30,22,16,.55)', 1.4, u, y, u - 4, y + h); } };

  // Smoke: a soft bank rubbed in with the side of the crayon, torn at its edges, darker and grained underneath.
  for (let n = 0; n < SMOKES; n++) cell(DRAW.smoke + n, () => {
    const lumps = Array.from({ length: 26 }, () => { const a = rand() * 6.3, q = Math.sqrt(rand()); return [64 + Math.cos(a) * q * 40, 66 + Math.sin(a) * q * 24 - (1 - q) * 6, 11 + rand() * 13]; }).sort((p, q) => p[1] - q[1]);
    const blob = (x, y, r, tone, a) => { const w = g.createRadialGradient(x, y, r * 0.15, x, y, r); w.addColorStop(0, `rgba(${tone},${a})`); w.addColorStop(0.55, `rgba(${tone},${a * 0.72})`); w.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = w; g.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const [x, y, r] of lumps) { blob(x + 2, y + 6, r * 1.08, '116,126,150', 0.4); blob(x - 1, y - 2, r, '252,246,232', 0.66); }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 520; i++) { const [x, y, r] = lumps[Math.floor(rand() * lumps.length)], a = rand() * 2.6 + 0.2, q = r * (0.35 + rand() * 0.6), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q, l = 1.5 + rand() * 4; g.globalAlpha = 0.10 + rand() * 0.2; stroke('#58607a', 1, px, py, px - l, py + l * 0.35); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; // the grain of the stone shows through where the crayon skipped
    for (let i = 0; i < 900; i++) { const a = rand() * 6.3, q = 26 + rand() * 36; g.globalAlpha = 0.25 + rand() * 0.5; g.fillRect(64 + Math.cos(a) * q * 1.05, 64 + Math.sin(a) * q * 0.72, 1.3, 1.3); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  });
  cell(DRAW.flash, () => { for (const [c, r] of [['#c9432a', 50], ['#ef9a35', 36], ['#fbe48a', 20]]) { g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, q = i % 2 ? r * 0.45 : r * (0.8 + rand() * 0.25); g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); } });
  return canvas;
}

// --- trees and what grows -----------------------------------------------------------------------------------------------
// Drawn the way a lithographer drew foliage: no outline round the whole tree, but masses of leaves stippled with the point of the
// crayon, dark underneath, light where the sun falls, sky showing between them, and a trunk and limbs that carry them.
export const GROW = { cols: 4, rows: 3, oak: 0, tall: 2, cedar: 4, orchard: 5, scrub: 6, broken: 7, wheat: 8, grass: 9, corn: 10, weed: 11 };
export function paintTrees(px = 256) {
  const canvas = canvasOf(px * GROW.cols, px * GROW.rows), g = canvas.getContext('2d'), rand = rng(1855), k = px / 128;
  g.lineCap = g.lineJoin = 'round';
  const cell = (n, fn) => { g.save(); g.setTransform(k, 0, 0, k, (n % GROW.cols) * px, Math.floor(n / GROW.cols) * px); g.beginPath(); g.rect(1, 1, 126, 126); g.clip(); fn(); g.restore(); g.globalAlpha = 1; };
  const line = (colour, w, alpha, ...p) => { g.globalAlpha = alpha; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.strokeStyle = colour; g.lineWidth = w; g.stroke(); g.globalAlpha = 1; };
  const dabs = (tone, n, x, y, rx, ry, r0, r1, alpha) => { g.fillStyle = tone; for (let i = 0; i < n; i++) { const a = rand() * 6.283, q = Math.sqrt(rand()), r = r0 + rand() * r1; g.globalAlpha = alpha * (0.55 + rand() * 0.45); g.beginPath(); g.ellipse(x + Math.cos(a) * q * rx, y + Math.sin(a) * q * ry, r, r * 0.75, rand() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  const mass = (x, y, rx, ry, [dark, mid, light]) => {
    dabs(dark, 60, x + 1, y + ry * 0.25, rx, ry * 0.9, 1.6, 2.4, 1); dabs(mid, 70, x, y - ry * 0.05, rx * 0.95, ry * 0.85, 1.3, 2.2, 1); dabs(light, 34, x - rx * 0.25, y - ry * 0.32, rx * 0.62, ry * 0.5, 1, 1.8, 0.95);
    dabs('#1f2a1c', 16, x + rx * 0.2, y + ry * 0.5, rx * 0.7, ry * 0.35, 0.5, 0.9, 0.55); // the point of the crayon in the shade
    g.strokeStyle = INK; g.lineWidth = 0.7;
    for (let i = 0; i < 4; i++) { const a = 0.15 + rand() * 1.7; g.globalAlpha = 0.25 + rand() * 0.3; g.beginPath(); g.ellipse(x + 1, y + ry * 0.2, rx * (0.9 + rand() * 0.15), ry * (0.85 + rand() * 0.2), 0, a, a + 0.2 + rand() * 0.4); g.stroke(); }
    g.globalAlpha = 1;
  };
  const trunk = (x, base, top, w, lean, tone = '#6e5c49') => {
    g.beginPath(); g.moveTo(x - w * 1.3, base); g.lineTo(x + lean - w * 0.45, top); g.lineTo(x + lean + w * 0.45, top); g.lineTo(x + w * 1.3, base); g.closePath(); g.fillStyle = tone; g.fill();
    g.beginPath(); g.moveTo(x + w * 0.2, base); g.lineTo(x + lean + w * 0.1, top); g.lineTo(x + lean + w * 0.45, top); g.lineTo(x + w * 1.3, base); g.closePath(); g.fillStyle = 'rgba(38,30,24,.55)'; g.fill();
    line(INK, 0.7, 0.5, x + w * 1.3, base, x + lean + w * 0.45, top); line('#e9dcc0', 0.6, 0.35, x - w * 0.8, base - 3, x + lean - w * 0.3, top + 4);
  };
  const limb = (x0, y0, x1, y1, w) => { line('#5e4d3d', w, 1, x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 + 2, x1, y1); line(INK, 0.5, 0.4, x0 + w / 2, y0, (x0 + x1) / 2 + w / 2, (y0 + y1) / 2 + 2, x1, y1); };
  const j = (v) => (rand() - 0.5) * v;
  const OAK = [['#3c5231', '#5c7a43', '#93a85e'], ['#445a2e', '#6a8242', '#a3ad5f']], TALL = [['#37502f', '#557440', '#86a058'], ['#3f5535', '#627b47', '#98a862']];
  for (const n of [0, 1]) cell(GROW.oak + n, () => {
    trunk(64, 125, 70, 4.6, j(4)); for (const [x, y] of [[38, 60], [90, 58], [52, 42], [78, 40]]) limb(64, 80, x, y, 2.4);
    for (const [x, y, rx, ry] of [[64, 62, 17, 9], [34, 58, 17, 12], [94, 56, 18, 12], [48, 38, 20, 13], [82, 36, 19, 13], [64, 22, 18, 11], [20, 46, 10, 7], [108, 44, 10, 7]]) mass(x + j(5), y + j(4), rx, ry, OAK[n]);
  });
  for (const n of [0, 1]) cell(GROW.tall + n, () => {
    trunk(64, 125, 40, 3.2, j(3), '#75675a'); limb(64, 64, 50, 52, 1.6); limb(64, 56, 80, 46, 1.6);
    for (const [x, y, rx, ry] of [[50, 52, 12, 7], [80, 46, 13, 8], [64, 36, 19, 12], [52, 22, 15, 10], [76, 20, 14, 10], [64, 9, 12, 7]]) mass(x + j(4), y + j(3), rx, ry, TALL[n]);
  });
  cell(GROW.cedar, () => { trunk(64, 125, 96, 2.4, 0, '#5c4a3c'); for (let y = 104; y > 10; y -= 9) mass(64 + j(3), y, 4 + (y - 4) * 0.2, 6.5, ['#27382b', '#3c5439', '#5a7247']); });
  cell(GROW.orchard, () => {
    trunk(64, 125, 96, 2.6, 0); limb(64, 100, 46, 82, 1.8); limb(64, 100, 82, 80, 1.8);
    for (const [x, y, rx, ry] of [[44, 78, 14, 9], [84, 76, 14, 9], [64, 66, 18, 11], [64, 82, 12, 7]]) mass(x + j(3), y + j(3), rx, ry, ['#56712f', '#7d9846', '#b0bf66']);
    for (let i = 0; i < 12; i++) { g.fillStyle = '#d98a52'; g.beginPath(); g.arc(40 + rand() * 48, 62 + rand() * 24, 1.5, 0, 7); g.fill(); }
  });
  cell(GROW.scrub, () => { for (const [x, y, rx, ry] of [[46, 112, 16, 9], [80, 110, 18, 10], [64, 100, 15, 9]]) mass(x + j(4), y, rx, ry, ['#465a30', '#71853f', '#a5ae5c']); for (let i = 0; i < 14; i++) { const x = 30 + rand() * 70; line('#5d6f38', 0.9, 0.8, x, 125, x + j(6), 112 + rand() * 6); } });
  cell(GROW.broken, () => { // a tree a shell has gone through
    g.beginPath(); g.moveTo(58, 125); g.lineTo(60, 66); g.lineTo(62, 74); g.lineTo(64, 58); g.lineTo(66, 72); g.lineTo(68, 62); g.lineTo(70, 125); g.closePath(); g.fillStyle = '#6e5c49'; g.fill();
    g.beginPath(); g.moveTo(65, 125); g.lineTo(66, 72); g.lineTo(68, 62); g.lineTo(70, 125); g.closePath(); g.fillStyle = 'rgba(38,30,24,.55)'; g.fill();
    line('#e3d2a4', 1.6, 0.95, 61, 74, 62, 68, 64, 60, 66, 70, 68, 64); limb(64, 86, 40, 72, 2); limb(66, 92, 92, 96, 2.2); limb(92, 96, 104, 116, 1.6);
    mass(38, 68, 11, 7, OAK[0]); mass(100, 112, 12, 6, ['#4d5a30', '#7a7f40', '#a9a45a']);
  });
  // What stands in the fields: a clump as wide as the cell, so that clumps side by side close up into a crop.
  const blades = (n, top, tones, ear, spread = 6) => { for (let i = 0; i < n; i++) { const x = 8 + rand() * 112, h = top + rand() * (125 - top) * 0.35, x1 = x + j(spread); line(tones[i % tones.length], 1.5 + rand(), 0.95, x, 126, (x + x1) / 2 + j(2), (126 + h) / 2, x1, h); if (ear) { g.globalAlpha = 1; g.fillStyle = ear; g.beginPath(); g.ellipse(x1, h + 1, 1.6, 4.4, j(0.5), 0, 7); g.fill(); } } };
  cell(GROW.wheat, () => blades(48, 34, ['#b98f35', '#d7ae4b', '#e9c866', '#9c7a2e'], '#f0d27a', 5));
  cell(GROW.grass, () => blades(30, 78, ['#5f7438', '#7f9147', '#a3ad5e', '#c4c47c'], null, 14));
  cell(GROW.corn, () => { for (let i = 0; i < 7; i++) { const x = 14 + i * 16 + j(6); line('#5f7a36', 2.2, 1, x, 126, x + j(3), 30 + rand() * 14); for (let b = 0; b < 5; b++) { const y = 110 - b * 16 + j(5), s = b % 2 ? 1 : -1; line(b % 2 ? '#7d9a44' : '#96ab55', 2.4, 0.95, x, y, x + s * 9, y - 9, x + s * 17, y + 1); } } });
  cell(GROW.weed, () => { blades(16, 86, ['#66783a', '#8c9a4c'], null, 12); for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? '#f1ead2' : '#e2c35a'; g.beginPath(); g.arc(20 + rand() * 88, 88 + rand() * 20, 2.2, 0, 7); g.fill(); } });
  return canvas;
}
