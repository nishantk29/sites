// The hand work of the print, drawn once on 2D canvases: the coloured and lettered ground, and the sheet of little ink drawings
// (soldiers, horses, cannon, trees, smoke) that the renderer stands up on it.
import { rng } from '../engine/timeline.js';
import { ROADS, LANES, STREETS, CREEKS, RUNS } from './ways.js';
import { INK, MEN, POSE, drawSoldiers } from './soldiers.js';
import { HALF, NAMES, WOODS, WHEAT, ORCHARDS, BUILDINGS, TREES, at, heightAt, inside } from './land.js';

export const SHEET = 86; // the picture of the ground reaches this far from the centre, with the map inside it
const EDGE = '#332b25'; // round the map: the same dark as the empty stage (clearColor in lithograph.js), so no sheet shows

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

// The lettering goes on last, once the typeface is there.
export function letterGround(canvas) {
  const g = canvas.getContext('2d'), S = canvas.width / (SHEET * 2), C = canvas.width / 2;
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
  write('North', 0, -73.6, 2.6, 0, 0.1, 'italic 600', false, '#c9bda0');
  g.restore();
}

// --- the little drawings --------------------------------------------------------------------------------------------
export const CELLS = 12, ROWS = 8;
// Cell numbers. The soldiers' own (POSE, MEN) are in soldiers.js: two rows a side, then horses, then the colours.
export const DRAW = { horse: MEN * 2, colours: MEN * 2 + 16, gun: 72, gunToward: 73, tree: 74, flash: 78, dab: 79, smoke: 84 };
export { MEN, POSE };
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

  drawSoldiers(g, cell, { shape, poly, oval, stroke, limb, hatch });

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

  // Smoke: a soft bank rubbed in with the side of the crayon, torn at its edges, darker and grained underneath.
  for (let n = 0; n < SMOKES; n++) cell(DRAW.smoke + n, () => {
    const lumps = Array.from({ length: 26 }, () => { const a = rand() * 6.3, q = Math.sqrt(rand()); return [64 + Math.cos(a) * q * 40, 66 + Math.sin(a) * q * 24 - (1 - q) * 6, 11 + rand() * 13]; }).sort((p, q) => p[1] - q[1]);
    const blob = (x, y, r, tone, a) => { const w = g.createRadialGradient(x, y, r * 0.15, x, y, r); w.addColorStop(0, `rgba(${tone},${a})`); w.addColorStop(0.55, `rgba(${tone},${a * 0.72})`); w.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = w; g.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const [x, y, r] of lumps) { blob(x + 2, y + 5, r * 1.05, '134,126,118', 0.34); blob(x - 1, y - 2, r, '246,241,228', 0.62); }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 520; i++) { const [x, y, r] = lumps[Math.floor(rand() * lumps.length)], a = rand() * 2.6 + 0.2, q = r * (0.35 + rand() * 0.6), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q, l = 1.5 + rand() * 4; g.globalAlpha = 0.10 + rand() * 0.2; stroke('#5d544c', 1, px, py, px - l, py + l * 0.35); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; // the grain of the stone shows through where the crayon skipped
    for (let i = 0; i < 900; i++) { const a = rand() * 6.3, q = 26 + rand() * 36; g.globalAlpha = 0.25 + rand() * 0.5; g.fillRect(64 + Math.cos(a) * q * 1.05, 64 + Math.sin(a) * q * 0.72, 1.3, 1.3); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  });
  cell(DRAW.flash, () => { for (const [c, r] of [['#c9432a', 50], ['#ef9a35', 36], ['#fbe48a', 20]]) { g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, q = i % 2 ? r * 0.45 : r * (0.8 + rand() * 0.25); g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); } });
  cell(DRAW.dab, () => { const q = g.createRadialGradient(64, 64, 8, 64, 64, 60); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(0.7, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  return canvas;
}
