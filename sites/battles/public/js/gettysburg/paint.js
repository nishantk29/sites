// The hand work of the print, drawn once on 2D canvases: the coloured and lettered ground, and the sheet of little ink drawings
// (soldiers, horses, cannon, trees, smoke) that the renderer stands up on it.
import { rng } from '../engine/timeline.js';
import { ROADS, LANES, STREETS, CREEKS, RUNS } from './ways.js';
import { HALF, NAMES, WOODS, WHEAT, ORCHARDS, BUILDINGS, TREES, at, heightAt, inside } from './land.js';

export const SHEET = 86; // the paper reaches this far from the centre, with the print inside it
const INK = '#2a231e', PAPER = '#efe5cd';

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

  g.fillStyle = PAPER; g.fillRect(-SHEET, -SHEET, SHEET * 2, SHEET * 2);
  g.save();
  g.beginPath(); g.rect(-HALF.x, -HALF.z, HALF.x * 2, HALF.z * 2); g.clip();
  g.fillStyle = '#d9d3a2'; g.fillRect(-HALF.x, -HALF.z, HALF.x * 2, HALF.z * 2);

  // Farm lots: the land cut again and again into fields, each with its own wash and a rail fence.
  const washes = ['#c8cc8c', '#b9c47f', '#d6cf94', '#e3d7a0', '#cdc588', '#aebd78', '#dfcf95', '#c3c786', '#e6dcae', '#d5c385'];
  const lots = [];
  const cut = (quad, depth) => {
    const [a, b, c, d] = quad, len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (depth > 9 || (Math.max(len(a, b), len(b, c)) < 7 + rand() * 4)) { lots.push(quad); return; }
    const mix = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], u = 0.36 + rand() * 0.28, v = u + (rand() - 0.5) * 0.08;
    if (len(a, b) > len(b, c)) { const m = mix(a, b, u), n = mix(d, c, v); cut([a, m, n, d], depth + 1); cut([m, b, c, n], depth + 1); }
    else { const m = mix(b, c, u), n = mix(a, d, v); cut([a, b, m, n], depth + 1); cut([n, m, c, d], depth + 1); }
  };
  const lean = 0.24, R = 100; // the fields follow the lie of the ridges, a little east of north
  cut([[-R, -R], [R, -R], [R, R], [-R, R]].map(([x, z]) => [x * Math.cos(lean) - z * Math.sin(lean), x * Math.sin(lean) + z * Math.cos(lean)]), 0);
  for (const quad of lots) {
    const wash = washes[Math.floor(rand() * washes.length)];
    trace(wobble(quad, 0.35), true); g.globalAlpha = 0.85; g.fillStyle = wash; g.fill();
    g.globalAlpha = 0.35; g.strokeStyle = wash; g.lineWidth = 0.5; g.stroke(); // colour pools at the edge of a wash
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
  const bins = [0.16, 0.26, 0.38, 0.5].map((alpha) => ({ alpha, path: new Path2D() }));
  for (let i = 0; i < 52000; i++) {
    let x = (rand() - 0.5) * HALF.x * 2, z = (rand() - 0.5) * HALF.z * 2;
    const e = 0.7, gx = heightAt(x + e, z) - heightAt(x - e, z), gz = heightAt(x, z + e) - heightAt(x, z - e), slope = Math.hypot(gx, gz) / (2 * e);
    if (slope < 0.055 + rand() * 0.16) continue;
    const { path } = bins[Math.min(3, Math.floor(slope * 9))], len = 0.45 + rand() * 0.55;
    path.moveTo(x, z);
    x -= (gx / (slope * 2 * e)) * len; z -= (gz / (slope * 2 * e)) * len;
    path.lineTo(x + (rand() - 0.5) * 0.1, z + (rand() - 0.5) * 0.1);
  }
  g.strokeStyle = '#4a3f2f'; g.lineWidth = 0.075;
  for (const { alpha, path } of bins) { g.globalAlpha = alpha; g.stroke(path); }

  // Rail fences zigzag round the lots.
  g.globalAlpha = 0.6; g.strokeStyle = INK; g.lineWidth = 0.07; g.beginPath();
  for (const quad of lots) for (const k of [0, 1]) {
    if (rand() < 0.25) continue;
    const [ax, az] = quad[k], [bx, bz] = quad[k + 1], n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 0.32)), nx = -(bz - az) / n, nz = (bx - ax) / n;
    for (let i = 0; i <= n; i++) { const w = i % 2 ? 0.28 : -0.28, x = ax + ((bx - ax) * i) / n + nx * w, z = az + ((bz - az) * i) / n + nz * w; i ? g.lineTo(x, z) : g.moveTo(x, z); }
  }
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
  // The unfinished railroad beside the Chambersburg road: a cut through the ridges with no rails laid.
  const cutting = [at(39.8335, -77.238), at(39.8372, -77.2475), at(39.8398, -77.2535), at(39.8432, -77.2625)].map((p) => [p.x, p.z]);
  trace(cutting); g.globalAlpha = 0.75; g.strokeStyle = '#6d5a43'; g.lineWidth = 0.6; g.stroke();
  g.strokeStyle = '#cdb68c'; g.lineWidth = 0.3; g.stroke();
  // The stone wall on Cemetery Ridge, with the corner called the Angle.
  const wall = [[2.3, 4.2], [2.5, 9.2], [0.9, 9.5], [0.7, 14.6], [0.4, 17.6]];
  trace(wall); g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 0.36; g.stroke();
  g.strokeStyle = '#d9d0bd'; g.lineWidth = 0.2; g.setLineDash([0.22, 0.12]); g.stroke(); g.setLineDash([]);
  // Boulders at Devil's Den and on Little Round Top's bare face.
  for (let i = 0; i < 190; i++) {
    const den = i < 95, c = den ? at(39.7915, -77.2422) : at(39.7922, -77.2372), x = c.x + (rand() - 0.5) * (den ? 4 : 3.4), z = c.z + (rand() - 0.5) * 6, r = 0.1 + rand() * 0.25;
    g.globalAlpha = 1; g.beginPath(); g.ellipse(x, z, r * 1.3, r, rand() * 3, 0, 7); g.fillStyle = '#cfc6b2'; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.08; g.stroke();
  }
  // Soft shadows under trees and houses.
  g.fillStyle = '#2f3524';
  for (const [x, z, s] of TREES) { g.globalAlpha = 0.24; g.beginPath(); g.ellipse(x + s * 0.18, z + 0.04, s * 0.42, s * 0.26, 0, 0, 7); g.fill(); }
  for (const [x, z, w, d] of BUILDINGS) { g.globalAlpha = 0.3; g.beginPath(); g.ellipse(x + 0.15, z + 0.12, w * 0.72, d * 0.8, 0, 0, 7); g.fill(); }
  g.restore();
  g.globalAlpha = 1;
  return canvas;
}

// The lettering and the border go on last, once the typeface is there.
export function letterGround(canvas) {
  const g = canvas.getContext('2d'), S = canvas.width / (SHEET * 2), C = canvas.width / 2;
  g.save();
  g.lineJoin = 'round';
  const write = (text, x, z, height, turn, space, font, halo) => {
    g.setTransform(S, 0, 0, S, C, C);
    g.translate(x, z); g.rotate((turn * Math.PI) / 180);
    const k = height / 100; g.scale(k, k);
    g.font = `${font} 130px Besley, Georgia, serif`; g.textBaseline = 'middle'; g.textAlign = 'left';
    const gap = space * 130, chars = [...text], widths = chars.map((c, i) => g.measureText(text.slice(0, i + 1)).width - g.measureText(text.slice(0, i)).width + gap);
    let cx = -(widths.reduce((a, b) => a + b, 0) - gap) / 2;
    const spots = chars.map((c, i) => { const p = cx; cx += widths[i]; return p; });
    if (halo) { g.strokeStyle = 'rgba(240,231,205,.78)'; g.lineWidth = 34; chars.forEach((c, i) => g.strokeText(c, spots[i], 0)); }
    g.fillStyle = '#1f1914'; chars.forEach((c, i) => g.fillText(c, spots[i], 0));
  };
  for (const [text, lat, lon, height, turn, space] of NAMES) { const p = at(lat, lon); write(text, p.x, p.z, height, turn, space, 'italic 600', true); }
  g.setTransform(S, 0, 0, S, C, C);
  g.strokeStyle = '#2a231e';
  for (const [o, w] of [[0.15, 0.3], [0.9, 0.12], [1.5, 0.5]]) { g.lineWidth = w; g.strokeRect(-HALF.x - o, -HALF.z - o, (HALF.x + o) * 2, (HALF.z + o) * 2); }
  write('The Battle of Gettysburg', 0, 77.2, 4.8, 0, 0.03, 'normal 700');
  write('Pennsylvania, July 1st, 2d & 3d, 1863', 0, 82.4, 2, 0, 0.04, 'italic 600');
  write('North', 0, -77, 2.6, 0, 0.1, 'italic 600');
  g.restore();
}

// --- the little drawings --------------------------------------------------------------------------------------------
export const CELLS = 8;
const COATS = {
  union: { coat: '#2f5788', dark: '#1d3a60', legs: '#86a7c4', hat: '#24446d', kepi: true, flag: 'union' },
  confederate: { coat: '#b39a72', dark: '#7f6a4b', legs: '#a08d74', hat: '#6b5233', kepi: false, flag: 'confederate' },
};
// Cell numbers. Each side has a row of its own.
export const DRAW = { march: 0, fire: 4, toward: 5, away: 6, down: 7, horse: 16, horseToward: 18, horseAway: 19, gun: 24, gunToward: 25, colours: 26, tree: 32, smoke: 40, flash: 44, dab: 45 };

export function paintDrawings(px = 128) {
  const canvas = canvasOf(px * CELLS, px * CELLS), g = canvas.getContext('2d'), rand = rng(1861), k = px / 128;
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

  const head = (c, x, y, back) => {
    shape(back ? '#7a5a3e' : '#d9a67f', oval(x, y, 9, 10));
    if (c.kepi) shape(c.hat, poly(x - 10, y - 3, x - 8, y - 15, x + 8, y - 13, x + 10, y - 3, x + (back ? 10 : 15), y - 1));
    else { shape(c.hat, oval(x, y - 6, 16, 4.6)); shape(c.hat, poly(x - 9, y - 7, x - 7, y - 18, x + 7, y - 18, x + 9, y - 7)); }
  };
  const marching = (c, step) => {
    const a = Math.sin((step * Math.PI) / 2) * 17, b = -a, lift = Math.abs(Math.cos((step * Math.PI) / 2)) * 5;
    limb(c.legs, 9, 60, 78, 60 + b * 0.6, 97, 60 + b, 116 - (b < 0 ? lift : 0)); limb(c.legs, 10, 62, 78, 63 + a * 0.7, 97, 62 + a, 117 - (a < 0 ? lift : 0));
    stroke(INK, 8, 60 + a, 119, 70 + a, 119); stroke(INK, 8, 58 + b, 118, 67 + b, 118);
    shape(c.dark, poly(40, 48, 52, 44, 53, 66, 41, 68)); // knapsack or blanket roll
    shape(c.coat, poly(50, 42, 70, 42, 75, 84, 48, 84));
    hatch(54, 58, 14, 24, 5);
    stroke(INK, 5, 49, 70, 74, 71);
    stroke(INK, 7, 80, 66, 46, 4); stroke('#8c6238', 3.4, 80, 66, 60, 29); stroke('#c9c9c2', 2.4, 58, 26, 47, 6);
    limb(c.coat, 8, 61, 50, 73, 66, 79, 63);
    head(c, 62, 30);
  };
  const firing = (c) => {
    limb(c.legs, 10, 56, 80, 44, 98, 36, 117); limb(c.legs, 10, 60, 80, 74, 97, 76, 117); stroke(INK, 8, 32, 119, 42, 119); stroke(INK, 8, 74, 119, 86, 119);
    shape(c.coat, poly(48, 42, 70, 44, 68, 84, 45, 82)); hatch(50, 56, 14, 24, 5); stroke(INK, 5, 46, 69, 69, 71);
    stroke(INK, 7, 56, 47, 124, 41); stroke('#8c6238', 3.4, 56, 47, 92, 44); stroke('#d5d5cd', 2.4, 94, 43.6, 122, 41);
    limb(c.coat, 8, 62, 52, 78, 58, 88, 47); head(c, 62, 31);
  };
  const facing = (c, back) => {
    limb(c.legs, 10, 56, 80, 53, 116); limb(c.legs, 10, 69, 80, 72, 112); stroke(INK, 8, 49, 119, 55, 119); stroke(INK, 8, 71, 116, 76, 116);
    shape(c.coat, poly(46, 43, 80, 43, 78, 84, 48, 84)); hatch(64, 52, 14, 28, 5);
    if (back) shape(c.dark, poly(50, 45, 76, 45, 75, 66, 51, 66)); else { stroke('#e8ddc2', 3, 50, 45, 74, 78); }
    stroke(INK, 5, 48, 72, 78, 72);
    limb(c.coat, 8, 47, 48, 42, 66, 47, 74); limb(c.coat, 8, 79, 48, 85, 62, 80, 70);
    stroke(INK, 7, 83, 76, 87, 6); stroke('#8c6238', 3.2, 83, 74, 85, 38); stroke('#c9c9c2', 2.4, 85, 36, 87, 8);
    head(c, 63, 30, back);
  };
  // A fallen soldier is a quiet shape on the ground, drawn in grey crayon.
  const down = (c) => {
    g.globalAlpha = 0.85; shape('#8d8778', oval(64, 108, 46, 8), 0); g.globalAlpha = 1;
    stroke('#4d463d', 12, 26, 104, 60, 100); stroke(c.dark, 7, 27, 104, 58, 100); shape(c.coat, poly(56, 92, 92, 92, 94, 107, 56, 108), 2.6); shape('#a88a70', oval(101, 99, 7, 7), 2.6);
  };
  const mounted = (c, step) => {
    const coat = c.kepi ? '#7b4a2c' : '#5d4632', s = step ? 9 : -7;
    for (const [x, d] of [[34, s], [44, -s], [84, -s], [93, s]]) limb(coat, 6, x, 82, x + d * 0.6, 99, x + d, 118);
    shape(coat, () => { g.moveTo(25, 66); g.quadraticCurveTo(58, 56, 92, 64); g.lineTo(108, 34); g.lineTo(122, 44); g.lineTo(118, 52); g.lineTo(108, 52); g.quadraticCurveTo(104, 78, 94, 87); g.quadraticCurveTo(60, 94, 32, 87); g.closePath(); });
    stroke(INK, 5, 26, 68, 14, 78, 16, 96); stroke(INK, 5, 104, 38, 94, 60); hatch(44, 70, 46, 14, 11);
    limb(c.legs, 9, 60, 58, 68, 76, 64, 92); shape(c.coat, poly(50, 28, 69, 28, 72, 62, 50, 62)); hatch(54, 40, 13, 18, 4);
    limb(c.coat, 7, 62, 35, 76, 50, 88, 52); head(c, 60, 17);
  };
  const mountedFacing = (c, back) => {
    const coat = c.kepi ? '#7b4a2c' : '#5d4632';
    limb(coat, 7, 54, 84, 53, 118); limb(coat, 7, 74, 84, 75, 116); shape(coat, oval(64, 74, 18, 21));
    if (back) stroke(INK, 7, 64, 66, 65, 104); else shape(coat, poly(55, 42, 73, 42, 71, 74, 64, 82, 57, 74));
    limb(c.legs, 8, 50, 58, 42, 78, 46, 92); limb(c.legs, 8, 78, 58, 86, 78, 82, 92);
    if (!back) shape(c.coat, poly(50, 26, 78, 26, 77, 48, 51, 48)); else shape(c.coat, poly(50, 26, 78, 26, 80, 62, 48, 62));
    head(c, 64, 16, back);
  };
  Object.values(COATS).forEach((c, row) => {
    const o = row * 8;
    for (let i = 0; i < 4; i++) cell(o + DRAW.march + i, () => marching(c, i));
    cell(o + DRAW.fire, () => firing(c)); cell(o + DRAW.toward, () => facing(c)); cell(o + DRAW.away, () => facing(c, true)); cell(o + DRAW.down, () => down(c));
    const h = DRAW.horse + row * 4;
    cell(h, () => mounted(c, 0)); cell(h + 1, () => mounted(c, 1)); cell(h + 2, () => mountedFacing(c)); cell(h + 3, () => mountedFacing(c, true));
    // A colour bearer. The Confederate flag is left as plain red cloth.
    cell(DRAW.colours + row, () => {
      g.save(); g.translate(8, 52); g.scale(0.6, 0.6); marching(c, 1); g.restore();
      stroke(INK, 5, 52, 96, 60, 4); stroke('#b98f54', 2.4, 52, 94, 60, 6);
      const cloth = () => { g.moveTo(61, 6); g.bezierCurveTo(78, 0, 96, 16, 120, 8); g.lineTo(116, 46); g.bezierCurveTo(94, 54, 76, 38, 57, 46); g.closePath(); };
      if (row) shape('#b23a2c', cloth);
      else {
        shape('#efe4cc', cloth); g.save(); g.beginPath(); cloth(); g.clip();
        for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(54, 10 + i * 11); g.bezierCurveTo(76, 4 + i * 11, 96, 19 + i * 11, 122, 11 + i * 11); g.strokeStyle = '#b23a2c'; g.lineWidth = 5; g.stroke(); }
        g.fillStyle = '#2f5788'; g.beginPath(); poly(54, 2, 84, 2, 82, 28, 54, 28)(); g.fill(); g.restore();
        g.beginPath(); cloth(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
      }
    });
  });

  cell(DRAW.gun, () => { // a field gun from the side, muzzle to the right
    stroke(INK, 12, 50, 84, 8, 112); stroke('#7f8a55', 7, 50, 84, 9, 111);
    shape('#b98d3f', poly(34, 66, 70, 62, 118, 66, 118, 75, 70, 82, 34, 80)); hatch(62, 72, 40, 6, 9);
    shape('#cdbb8c', oval(58, 90, 28, 28)); shape('#d9d3a2', oval(58, 90, 21, 21), 2);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; stroke(INK, 2.6, 58, 90, 58 + Math.cos(a) * 26, 90 + Math.sin(a) * 26); }
    shape('#7f8a55', oval(58, 90, 6, 6));
  });
  cell(DRAW.gunToward, () => {
    stroke(INK, 10, 26, 90, 102, 90); for (const x of [26, 102]) { shape('#cdbb8c', oval(x, 90, 9, 28)); stroke(INK, 2.4, x, 64, x, 116); }
    shape('#b98d3f', oval(64, 78, 14, 14)); shape(INK, oval(64, 78, 6, 6), 0); stroke('#7f8a55', 6, 42, 90, 86, 90);
  });

  // Trees: clumps of leaf dabs, light on the left, crayon dark on the right.
  for (let n = 0; n < 4; n++) cell(DRAW.tree + n, () => {
    const fruit = n === 3, r = fruit ? 34 : 40, cy = fruit ? 62 : 48, tall = n === 1 ? 1.12 : 0.95;
    stroke(INK, fruit ? 8 : 11, 64, 122, 63, 84); stroke('#7a6040', 5, 64, 120, 63, 84);
    const dabs = [];
    for (let i = 0; i < 46; i++) { const a = rand() * 6.3, q = Math.sqrt(rand()) * r; dabs.push([64 + Math.cos(a) * q, cy + Math.sin(a) * q * tall, 8 + rand() * 6]); }
    g.fillStyle = INK; for (const [x, y, s] of dabs) { g.beginPath(); g.arc(x, y, s + 2.4, 0, 7); g.fill(); }
    const tones = fruit ? ['#8fa45a', '#a9ba6a', '#c0cb80'] : [['#4f6b3a', '#6d8a49', '#93a962'], ['#48613a', '#638048', '#87a05c'], ['#5b6f3b', '#7d8f4c', '#a5b069']][n];
    dabs.sort((p, q) => q[1] - q[0] * 0 - p[1]);
    for (const [x, y, s] of dabs) { const lit = (64 - x) / r + (cy - y) / r + (rand() - 0.5) * 0.5; g.fillStyle = tones[lit > 0.55 ? 2 : lit > -0.35 ? 1 : 0]; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    for (let i = 0; i < 60; i++) { const [x, y, s] = dabs[Math.floor(rand() * dabs.length)], dark = (x - 64) / r + (y - cy) / r; if (dark < rand() * 0.8 - 0.4) continue; g.beginPath(); g.arc(x, y, s * 0.7, 0.2, 1.9); g.strokeStyle = 'rgba(26,24,16,.7)'; g.lineWidth = 1.8; g.stroke(); }
    if (fruit) for (let i = 0; i < 14; i++) { const [x, y] = dabs[i]; g.fillStyle = '#cf7a45'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  });

  // Smoke: round white billows with crayon shading underneath, the way battle prints drew it.
  for (let n = 0; n < 4; n++) cell(DRAW.smoke + n, () => {
    const puffs = [];
    for (let i = 0; i < 15; i++) { const a = rand() * 6.3, q = Math.sqrt(rand()) * 30; puffs.push([64 + Math.cos(a) * q * 1.15, 64 + Math.sin(a) * q * 0.85, 13 + rand() * 12]); }
    puffs.sort((p, q) => p[1] - q[1]);
    for (const [x, y, s] of puffs) {
      g.beginPath(); g.arc(x, y, s, 0, 7); g.fillStyle = 'rgba(248,242,226,.95)'; g.fill();
      for (let i = 0; i < 16; i++) { const a = 0.1 + rand() * 1.9, q = s * (0.62 + rand() * 0.34); g.beginPath(); g.arc(x, y, q, a, a + 0.35 + rand() * 0.4); g.strokeStyle = 'rgba(92,82,72,.34)'; g.lineWidth = 1.5; g.stroke(); }
      g.beginPath(); g.arc(x, y, s, 2.6 + rand() * 0.4, 5.6); g.strokeStyle = 'rgba(70,60,52,.4)'; g.lineWidth = 1.5; g.stroke();
    }
  });
  cell(DRAW.flash, () => { for (const [c, r] of [['#c9432a', 50], ['#ef9a35', 36], ['#fbe48a', 20]]) { g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, q = i % 2 ? r * 0.45 : r * (0.8 + rand() * 0.25); g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); } });
  cell(DRAW.dab, () => { const q = g.createRadialGradient(64, 64, 8, 64, 64, 60); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(0.7, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  return canvas;
}
