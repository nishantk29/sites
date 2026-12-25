// The page the battle is painted on: vellum with an ivy-leaf border, the ploughed field, the painted sky that stands
// up behind it, and the trees, castle, banners and other single pieces. All drawn here in code.
import { rng } from '../engine/timeline.js';
import { C, INK, mix } from './figures.js';

// Sizes in field units. The picture runs from HINGE (where the sky is hinged) to FOOT.
export const PAGE = { x: 96, top: -122, bottom: 112 };
export const PICTURE = { x: 66, hinge: -60, foot: 64 };
export const SKY = 42;
// The inner edge of the woods: the open ground narrows from the French side to the English side.
export const woodEdge = (z, s) => 45 - 0.1 * (z + 30) + 2.2 * Math.sin(z / 9 + s * 2) + 1.2 * Math.sin(z / 3.7 + s);

const TAU = Math.PI * 2;
const board = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };

// Gold is painted twice: as colour, and as a mark on a second board that tells the light where the metal is.
function pens(c, scale, ox, oz) {
  const m = board(c.width, c.height);
  const both = [c, m].map((b) => { const g = b.getContext('2d'); g.setTransform(scale, 0, 0, scale, ox * scale, oz * scale); g.lineJoin = g.lineCap = 'round'; return g; });
  const [g, metal] = both;
  metal.fillStyle = '#000'; metal.save(); metal.setTransform(1, 0, 0, 1, 0, 0); metal.fillRect(0, 0, m.width, m.height); metal.restore();
  const shape = (path, colour, line = 0.18) => { g.fillStyle = colour; g.fill(path); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(path); } metal.fillStyle = colour === C.gold ? '#fff' : '#000'; metal.fill(path); };
  return { g, shape, m, dull: (path) => { metal.fillStyle = '#000'; metal.fill(path); } };
}
const poly = (points) => { const p = new Path2D(); points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
const box = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
const disc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };

// The three-pointed ivy leaf of Paris borders.
function leaf(x, y, r, turn) {
  const p = new Path2D(), at = (a, k) => [x + Math.cos(turn + a) * r * k, y + Math.sin(turn + a) * r * k];
  const pts = [at(Math.PI, 0.55), at(2.2, 0.62), at(1.35, 1.05), at(0.75, 0.5), at(0, 1.25), at(-0.75, 0.5), at(-1.35, 1.05), at(-2.2, 0.62)];
  p.moveTo(...pts[0]);
  for (let i = 1; i <= 8; i++) { const q = pts[i % 8], o = pts[i - 1]; p.quadraticCurveTo((o[0] + q[0]) / 2 + (x - (o[0] + q[0]) / 2) * 0.12, (o[1] + q[1]) / 2 + (y - (o[1] + q[1]) / 2) * 0.12, ...q); }
  p.closePath();
  return p;
}

export function paintPage(scale) {
  const w = PAGE.x * 2, h = PAGE.bottom - PAGE.top, c = board(w * scale, h * scale);
  const { g, shape, m } = pens(c, scale, PAGE.x, -PAGE.top), rand = rng(1415);
  g.fillStyle = '#eadfc4'; g.fillRect(-PAGE.x, PAGE.top, w, h);
  // Skin side and hair side: faint clouds, follicles, darker edges.
  for (let i = 0; i < 130; i++) {
    const x = (rand() - 0.5) * w, y = PAGE.top + rand() * h, r = 6 + rand() * 22, f = g.createRadialGradient(x, y, 0, x, y, r);
    const tone = rand() < 0.5 ? '255,248,228' : '190,160,112';
    f.addColorStop(0, `rgba(${tone},.13)`); f.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.fillStyle = 'rgba(120,88,52,.2)';
  for (let i = 0; i < 2600; i++) g.fillRect((rand() - 0.5) * w, PAGE.top + rand() * h, 0.12, 0.12);
  for (const [x0, y0, x1, y1] of [[-PAGE.x, 0, -PAGE.x + 9, 0], [PAGE.x, 0, PAGE.x - 9, 0], [0, PAGE.top, 0, PAGE.top + 9], [0, PAGE.bottom, 0, PAGE.bottom - 9]]) {
    const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, 'rgba(120,84,44,.4)'); f.addColorStop(1, 'rgba(120,84,44,0)'); g.fillStyle = f; g.fillRect(-PAGE.x, PAGE.top, w, h);
  }

  // The border: pen-fine vines that curl outwards and carry gold, blue and red leaves.
  const inside = (x, y, pad) => Math.abs(x) < 71.5 + pad && y > -106 - pad && y < 93 + pad;
  const taken = [];
  const free = (x, y, r) => Math.abs(x) < PAGE.x - 3 && y > PAGE.top + 3 && y < PAGE.bottom - 3 && !inside(x, y, r * 0.7) && taken.every(([a, b, q]) => Math.hypot(a - x, b - y) > q + r);
  const curl = (x, y, dir, turn, len, deep) => {
    g.beginPath(); g.moveTo(x, y);
    const path = [];
    for (let i = 0; i < len; i++) { dir += turn * (0.7 + i / len * 1.5); x += Math.cos(dir) * 0.7; y += Math.sin(dir) * 0.7; if (inside(x, y, 0.4) || Math.abs(x) > PAGE.x - 2.5 || y < PAGE.top + 2.5 || y > PAGE.bottom - 2.5) break; g.lineTo(x, y); path.push([x, y, dir]); }
    g.lineWidth = deep ? 0.16 : 0.24; g.strokeStyle = '#3b2a20'; g.stroke();
    path.forEach(([px, py, d], i) => {
      if (i % 3 !== 1 && i !== path.length - 1) return;
      const s = i % 2 ? 1 : -1, end = i === path.length - 1, a = d + (end ? 0 : s * 1.1), r = end ? 1.5 : 1 + rand() * 0.45, lx = px + Math.cos(a) * (end ? 0.8 : 2), ly = py + Math.sin(a) * (end ? 0.8 : 2);
      if (!free(lx, ly, r)) return;
      taken.push([lx, ly, r]);
      g.beginPath(); g.moveTo(px, py); g.lineTo(lx, ly); g.lineWidth = 0.13; g.strokeStyle = '#3b2a20'; g.stroke();
      const pick = rand();
      if (pick < 0.62) shape(leaf(lx, ly, r, a), C.gold);
      else if (pick < 0.86) { shape(leaf(lx, ly, r, a), pick < 0.75 ? C.blue : C.red); g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(a) * r * 0.8, ly + Math.sin(a) * r * 0.8); g.strokeStyle = C.white; g.lineWidth = 0.13; g.stroke(); }
      else shape(disc(lx, ly, 0.55), C.gold);
      if (!deep && i > 4 && i % 6 === 1) curl(px, py, d + s * 0.9, s * 0.13, 16 + rand() * 12, true);
    });
  };
  for (const s of [-1, 1]) {
    for (let y = -100; y < 92; y += 8.5) curl(s * 72, y, s > 0 ? -0.35 : Math.PI + 0.35, (Math.round(y) % 2 ? 1 : -1) * 0.075, 48);
    for (let x = 4; x < 72; x += 9.5) { curl(s * x, 93.5, Math.PI / 2 - s * 0.6, s * 0.08, 44); curl(s * x, -106.5, -Math.PI / 2 + s * 0.6, -s * 0.08, 36); }
  }

  // The bars that hold the picture and the text: gold with runs of blue and rose.
  const bar = (x, y, bw, bh) => {
    shape(box(x, y, bw, bh), C.gold, 0.28);
    const long = Math.max(bw, bh), n = Math.max(1, Math.round(long / 14)), up = bh > bw;
    for (let i = 0; i < n; i++) {
      const a = (long / n) * i + 1.2, len = long / n - 2.4, t = 0.6, r = up ? box(x + t, y + a, bw - 2 * t, len) : box(x + a, y + t, len, bh - 2 * t);
      shape(r, i % 2 ? C.blue : '#b4545f', 0.16);
      g.strokeStyle = 'rgba(255,246,223,.85)'; g.lineWidth = 0.13; g.beginPath();
      for (let k = 0; k <= 40; k++) { const q = a + 0.5 + ((len - 1) * k) / 40, o = Math.sin(k * 0.9) * (Math.min(bw, bh) / 2 - 0.95) + Math.min(bw, bh) / 2; if (up) g.lineTo(x + o, y + q); else g.lineTo(x + q, y + o); }
      g.stroke();
    }
  };
  bar(-70, PICTURE.hinge, 2.8, 151); bar(67.2, PICTURE.hinge, 2.8, 151); bar(-70, 64.4, 140, 2.6); bar(-70, 88.8, 140, 2.6);
  for (const x of [-68.6, 68.6]) for (const y of [65.7, 90.1]) { shape(disc(x, y, 3), C.gold, 0.28); for (let i = 0; i < 6; i++) shape(disc(x + Math.cos(i * TAU / 6) * 1.4, y + Math.sin(i * TAU / 6) * 1.4, 0.75), i % 2 ? C.blue : C.red, 0.13); }

  // The text block: a gilded letter and the battle's name and day.
  shape(box(-64, 69.6, 17.4, 17), C.gold, 0.3); shape(box(-62.8, 70.8, 15, 14.6), C.blue, 0.2);
  g.strokeStyle = 'rgba(240,231,211,.55)'; g.lineWidth = 0.16;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(-61.3 + i * 3, 72.2 + j * 2.95, 1.05, 0, TAU); g.stroke(); }
  const letters = (text, x, y, size, colour, align = 'left') => { g.font = `700 ${size}px "Grenze Gotisch", serif`; g.textAlign = align; g.fillStyle = colour; g.fillText(text, x, y); };
  g.font = '700 17px "Grenze Gotisch", serif'; g.textAlign = 'center'; g.lineWidth = 0.7; g.strokeStyle = INK; g.strokeText('A', -55.3, 83.7); letters('A', -55.3, 83.7, 17, '#efe3c6', 'center');
  letters('Agincourt', -43, 79.4, 12.6, INK); letters('25 October 1415', 64, 79.4, 8.2, '#a92c1c', 'right');
  g.strokeStyle = 'rgba(150,84,70,.45)'; g.lineWidth = 0.1; for (const y of [72, 80.4, 86.4]) { g.beginPath(); g.moveTo(-44, y); g.lineTo(64, y); g.stroke(); }
  // Pen flourishes that fill out the last line, as scribes did.
  for (let i = 0; i < 13; i++) { const x = -43 + i * 8.3; shape(box(x, 82.6, 7.4, 2.6), i % 2 ? C.blue : '#b4545f', 0.16); shape(disc(x + 3.7, 83.9, 0.8), C.gold, 0.13); }
  return { colour: c, metal: m };
}

export function paintField(scale) {
  const { x: X, hinge, foot } = PICTURE, c = board(X * 2 * scale, (foot - hinge) * scale), g = c.getContext('2d'), rand = rng(25);
  g.setTransform(scale, 0, 0, scale, X * scale, -hinge * scale); g.lineCap = 'round';
  const wash = g.createLinearGradient(0, hinge, 0, foot);
  for (const [k, col] of [[0, '#a9b48a'], [0.22, '#a3a368'], [0.5, '#9a8a55'], [0.75, '#8f9152'], [1, '#6f8446']]) wash.addColorStop(k, col);
  g.fillStyle = wash; g.fillRect(-X, hinge, X * 2, foot - hinge);
  // Newly sown strips: brown furrows, each drawn as a dark line with a light one beside it.
  const strip = (x0, x1, z0, z1, lean, earth) => {
    g.save(); g.beginPath(); g.moveTo(x0, z0); g.lineTo(x1, z0); g.lineTo(x1 + lean, z1); g.lineTo(x0 + lean, z1); g.closePath(); g.globalAlpha = 0.8; g.fillStyle = earth; g.fill(); g.globalAlpha = 1; g.clip();
    for (let x = x0 - Math.abs(lean); x < x1 + Math.abs(lean); x += 1.5) for (const [o, col, w] of [[0, 'rgba(58,36,24,.5)', 0.42], [0.5, 'rgba(238,214,160,.42)', 0.2], [0.85, 'rgba(58,36,24,.18)', 0.2]]) {
      g.beginPath(); for (let z = z0; z <= z1; z += 2) g.lineTo(x + o + (lean * (z - z0)) / (z1 - z0) + Math.sin(z * 0.35 + x) * 0.14, z); g.lineWidth = w; g.strokeStyle = col; g.stroke();
    }
    g.restore();
  };
  strip(-41, -13, -31, 33, 2, '#8d6a43'); strip(-12, 15, -34, 31, 1, '#7f5c3b'); strip(16, 43, -29, 34, -2, '#93704a');
  strip(-30, 2, 38, 56, -3, '#8a7a45'); strip(6, 36, 40, 58, 3, '#94854c');
  // Darker, heavier ground in the middle. The standing water and the churned mud are laid over it in ground.js.
  for (let i = 0; i < 420; i++) {
    const x = (rand() + rand() - 1) * 36, z = 2 + (rand() + rand() - 1) * 30, r = 0.4 + rand() * 1.5;
    g.beginPath(); g.ellipse(x, z, r, r * 0.45, rand() * 0.6 - 0.3, 0, TAU); g.fillStyle = i % 4 ? 'rgba(62,40,27,.13)' : 'rgba(150,116,72,.2)'; g.fill();
  }
  // Grass, laid in short strokes with yellow lights, and small flowers near the foot of the page.
  for (let i = 0; i < 9000; i++) {
    const x = (rand() - 0.5) * 2 * X, z = hinge + rand() * (foot - hinge), open = Math.abs(x) < woodEdge(z, x < 0 ? 0 : 1);
    if (open && z > -33 && z < 33 && rand() < 0.93) continue;
    g.beginPath(); g.moveTo(x, z); g.lineTo(x + (rand() - 0.5) * 0.7, z - 0.5 - rand() * 1.1); g.lineWidth = 0.12 + rand() * 0.16;
    g.strokeStyle = ['#4d6a35', '#5d7a3e', '#c5b765', '#39552f'][Math.floor(rand() * 4)]; g.stroke();
  }
  for (let i = 0; i < 240; i++) { const x = (rand() - 0.5) * 2 * X, z = 35 + rand() * 28; g.fillStyle = [C.white, C.red, C.gold, C.rose][i % 4]; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.57) * 0.3, z + Math.sin(k * 1.57) * 0.3, 0.2, 0, TAU); g.fill(); } }
  // Shade under the woods.
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * X, hinge); for (let z = hinge; z <= foot; z += 1) g.lineTo(s * (woodEdge(z, s < 0 ? 0 : 1) + 0.5), z); g.lineTo(s * X, foot); g.closePath(); g.fillStyle = 'rgba(28,48,30,.62)'; g.fill();
  }
  // The road to Calais.
  for (const [w, col] of [[4.2, 'rgba(94,66,42,.7)'], [3.2, '#cbb283'], [0.3, 'rgba(94,66,42,.6)']]) { g.beginPath(); for (let z = foot; z >= hinge; z -= 2) g.lineTo(46 - 0.13 * (z + 30) + Math.sin(z / 14) * 2.4 - 6, z); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
  return c;
}

// The sky panel: distant blue hills under a sky that deepens to ultramarine, in a gold frame with an arched top.
export function paintSky(scale) {
  const X = 70, c = board(X * 2 * scale, SKY * scale), { g, shape, m, dull } = pens(c, scale, X, SKY), rand = rng(1410);
  const arch = (r, y0) => { const p = new Path2D(); p.moveTo(-r, 0); p.lineTo(-r, -20); p.lineTo(-r + 14, -20); p.bezierCurveTo(-r + 14, y0 + 3, -26, y0, 0, y0); p.bezierCurveTo(26, y0, r - 14, y0 + 3, r - 14, -20); p.lineTo(r, -20); p.lineTo(r, 0); p.closePath(); return p; };
  shape(arch(70, -SKY + 0.2), C.gold, 0.3); shape(arch(69.2, -SKY + 1), '#b4545f', 0.2); shape(arch(67.6, -SKY + 2.4), C.gold, 0.2);
  const view = arch(66.6, -SKY + 3.2);
  dull(view); g.save(); g.clip(view);
  const sky = g.createLinearGradient(0, -SKY + 3, 0, -4);
  for (const [k, col] of [[0, '#142a78'], [0.4, '#3a63b4'], [0.72, '#9dbbd8'], [1, '#f1ead2']]) sky.addColorStop(k, col);
  g.fillStyle = sky; g.fillRect(-X, -SKY, X * 2, SKY);
  // Rain clouds moving off, drawn in white strokes.
  for (let i = 0; i < 26; i++) { const x = (rand() - 0.5) * 128, y = -15 - rand() * 18, n = 5 + rand() * 7; for (let k = 0; k < n; k++) { g.beginPath(); g.arc(x + k * 1.5 - n * 0.75, y - Math.sin((k / (n - 1)) * Math.PI) * 1.4, 1.05, Math.PI, TAU); g.lineWidth = 0.22; g.strokeStyle = `rgba(247,243,230,${0.35 + rand() * 0.4})`; g.stroke(); } }
  const hills = (base, amp, freq, top, low) => {
    const p = new Path2D(), y = (x) => base - amp * (0.5 + 0.5 * Math.sin(x * freq + base)) - amp * 0.4 * Math.sin(x * freq * 2.7);
    p.moveTo(-X, 0); for (let x = -X; x <= X; x++) p.lineTo(x, y(x)); p.lineTo(X, 0); p.closePath();
    const f = g.createLinearGradient(0, base - amp * 1.4, 0, 0); f.addColorStop(0, top); f.addColorStop(1, low); g.fillStyle = f; g.fill(p); return y;
  };
  hills(-8.5, 4, 0.06, '#7d9fc4', '#b9cbd2');
  const mid = hills(-5, 3.4, 0.085, '#6f94a6', '#a9bda4');
  // Church towers and roofs of the next villages.
  for (const x of [-47, -20, 12, 39, 57]) { const y = mid(x); shape(box(x, y - 2.6, 1.3, 3.2), C.white, 0.1); shape(poly([[x - 0.3, y - 2.6], [x + 0.65, y - 5.4], [x + 1.6, y - 2.6]]), C.blue, 0.1); shape(poly([[x + 1.3, y + 0.6], [x + 1.3, y - 1], [x + 2.6, y - 2], [x + 4, y - 1], [x + 4, y + 0.6]]), '#c98a74', 0.1); }
  hills(-1.6, 1.8, 0.13, '#7d9c72', '#a9b48a');
  for (let i = 0; i < 150; i++) { const x = (rand() - 0.5) * 134, y = -0.6 - rand() * 2.6; g.beginPath(); g.arc(x, y, 0.55 + rand() * 0.5, 0, TAU); g.fillStyle = mix('#4c7453', '#8fb09a', rand()); g.fill(); }
  g.restore();
  // Gold stars in the deep part of the sky.
  for (let i = 0; i < 46; i++) { const x = (rand() - 0.5) * 100, y = -SKY + 5 + rand() * 11, r = 0.35 + rand() * 0.4; if (Math.abs(x) > 40 && y < -SKY + 9) continue; shape(poly(Array.from({ length: 12 }, (_, k) => { const q = k % 2 ? r * 0.35 : r; return [x + Math.cos((k * TAU) / 12) * q, y + Math.sin((k * TAU) / 12) * q]; })), C.gold, 0); }
  return { colour: c, metal: m };
}

// --- single pieces that stand on the page ------------------------------------------------------------------------
const lily = (g, x, y, r, col) => { g.fillStyle = col; for (const [a, l] of [[0, 1], [-0.85, 0.8], [0.85, 0.8]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, -r * l * 0.6, r * 0.26, r * l * 0.65, 0, 0, TAU); g.fill(); g.restore(); } g.fillRect(x - r * 0.5, y - r * 0.12, r, r * 0.22); g.fillRect(x - r * 0.12, y, r * 0.24, r * 0.55); };
const france = (g, x, y, w, h) => { g.fillStyle = C.blue; g.fillRect(x, y, w, h); const r = Math.min(w, h) * 0.24; for (const [u, v] of [[0.28, 0.32], [0.72, 0.32], [0.5, 0.76]]) lily(g, x + w * u, y + h * v, r, C.gold); };
const lions = (g, x, y, w, h) => { g.fillStyle = C.red; g.fillRect(x, y, w, h); g.strokeStyle = g.fillStyle = C.gold; g.lineWidth = h * 0.07; for (const v of [0.24, 0.53, 0.82]) { const q = y + h * v; g.beginPath(); g.moveTo(x + w * 0.2, q); g.lineTo(x + w * 0.74, q); g.stroke(); g.beginPath(); g.arc(x + w * 0.2, q - h * 0.03, h * 0.065, 0, TAU); g.fill(); for (const u of [0.28, 0.45, 0.7]) { g.beginPath(); g.moveTo(x + w * u, q); g.lineTo(x + w * (u - 0.04), q + h * 0.12); g.stroke(); } g.beginPath(); g.moveTo(x + w * 0.74, q); g.quadraticCurveTo(x + w * 0.9, q, x + w * 0.82, q - h * 0.13); g.stroke(); } };
const label3 = (g, w, col) => { g.fillStyle = col; g.fillRect(0, 7, w, 5); for (const u of [0.12, 0.44, 0.76]) g.fillRect(w * u, 7, w * 0.12, 17); };
// Banners, drawn from the arms of the men who commanded.
const ARMS = {
  england: (g, w, h) => { france(g, 0, 0, w / 2, h / 2); lions(g, w / 2, 0, w / 2, h / 2); lions(g, 0, h / 2, w / 2, h / 2); france(g, w / 2, h / 2, w / 2, h / 2); },
  york: (g, w, h) => { ARMS.england(g, w, h); label3(g, w, C.white); },
  george: (g, w, h) => { g.fillStyle = C.white; g.fillRect(0, 0, w, h); g.fillStyle = C.red; g.fillRect(w * 0.42, 0, w * 0.16, h); g.fillRect(0, h * 0.42, w, h * 0.16); },
  camoys: (g, w, h) => { g.fillStyle = C.gold; g.fillRect(0, 0, w, h); g.fillStyle = C.red; g.fillRect(0, 0, w, h * 0.36); g.fillStyle = C.white; for (const u of [0.2, 0.5, 0.8]) { g.beginPath(); g.arc(w * u, h * 0.18, h * 0.1, 0, TAU); g.fill(); } },
  albret: (g, w, h) => { france(g, 0, 0, w / 2, h / 2); france(g, w / 2, h / 2, w / 2, h / 2); g.fillStyle = C.red; g.fillRect(w / 2, 0, w / 2, h / 2); g.fillRect(0, h / 2, w / 2, h / 2); },
  boucicaut: (g, w, h) => { g.fillStyle = C.white; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = C.red; const x = w / 2; g.beginPath(); g.ellipse(x, h * 0.52, w * 0.1, h * 0.22, 0, 0, TAU); g.fill(); g.lineWidth = 3.4; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + s * 4, h * 0.42); g.quadraticCurveTo(x + s * w * 0.28, h * (0.12 + i * 0.06), x + s * w * (0.4 - i * 0.05), h * (0.42 + i * 0.13)); g.stroke(); } g.beginPath(); g.moveTo(x, h * 0.36); g.quadraticCurveTo(x + s * 3, h * 0.2, x + s * 9, h * 0.17); g.stroke(); g.beginPath(); g.moveTo(x, h * 0.7); g.lineTo(x + s * 8, h * 0.9); g.stroke(); } },
  orleans: (g, w, h) => { france(g, 0, 0, w, h); label3(g, w, C.white); },
  alencon: (g, w, h) => { g.fillStyle = C.red; g.fillRect(0, 0, w, h); g.fillStyle = C.white; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.beginPath(); g.arc(w / 2 + Math.max(-1, Math.min(1, Math.cos(a) * 1.3)) * w * 0.44, h / 2 + Math.max(-1, Math.min(1, Math.sin(a) * 1.3)) * h * 0.44, 2.3, 0, TAU); g.fill(); } france(g, w * 0.13, h * 0.13, w * 0.74, h * 0.74); },
};

const PIECES = {
  tree: { w: 120, h: 170, ox: 60, oy: 158, paint(g, v) {
    const rand = rng(77 + v), dark = ['#234a33', '#2f5636', '#4a5a2c'][v % 3], light = ['#7fa05a', '#a8ad5a', '#c9a24e'][v % 3];
    g.fillStyle = 'rgba(25,35,20,.35)'; g.beginPath(); g.ellipse(60, 157, 28, 8, 0, 0, TAU); g.fill();
    g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(60, 157); g.quadraticCurveTo(57, 120, 61, 90); g.stroke(); g.lineWidth = 4.6; g.strokeStyle = '#8a6a45'; g.stroke();
    const balls = Array.from({ length: 9 }, (_, i) => [60 + Math.cos(i * 2.4) * (8 + i * 2.4), 66 + Math.sin(i * 2.4) * (6 + i * 2.8), 17 + rand() * 6]);
    for (const grow of [1.6, 0]) for (const [x, y, r] of balls) { g.beginPath(); g.arc(x, y, r + grow, 0, TAU); g.fillStyle = grow ? INK : dark; g.fill(); }
    // Leaves stippled on, lighter towards the light at the upper left.
    for (let i = 0; i < 620; i++) { const [x, y, r] = balls[i % 9], a = rand() * TAU, q = Math.sqrt(rand()) * r, px = x + Math.cos(a) * q, py = y + Math.sin(a) * q, k = Math.max(0, Math.min(1, 0.5 - (Math.cos(a) * 0.6 + Math.sin(a)) * (q / r) * 0.42 - (py - 66) / 130)); g.fillStyle = k * rand() > 0.12 ? mix(dark, light, k) : mix(dark, '#0f2018', 0.4); g.beginPath(); g.ellipse(px, py, 2.1, 1.2, a, 0, TAU); g.fill(); }
  } },
  castle: { w: 260, h: 300, ox: 130, oy: 285, paint(g) {
    const wall = (x, y, w, h, col = '#ded3ba') => { g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(60,40,70,.24)'; g.fillRect(x + w * 0.62, y, w * 0.38, h); g.fillStyle = 'rgba(255,250,232,.5)'; g.fillRect(x + 2, y, w * 0.14, h); g.lineWidth = 2; g.strokeStyle = INK; g.strokeRect(x, y, w, h); g.lineWidth = 0.6; g.strokeStyle = 'rgba(43,26,20,.35)'; for (let q = y + 9; q < y + h; q += 9) { g.beginPath(); g.moveTo(x, q); g.lineTo(x + w, q); g.stroke(); } };
    const roof = (x, y, w, h) => { const p = poly([[x - 5, y], [x + w / 2, y - h], [x + w + 5, y]]); g.fillStyle = C.blue; g.fill(p); g.save(); g.clip(p); g.fillStyle = 'rgba(15,15,50,.4)'; g.fillRect(x + w * 0.6, y - h, w, h); g.strokeStyle = 'rgba(200,215,245,.5)'; g.lineWidth = 1; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(x + w / 2, y - h); g.lineTo(x + i * w * 0.22, y); g.stroke(); } g.restore(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(p); g.beginPath(); g.moveTo(x + w / 2, y - h); g.lineTo(x + w / 2, y - h - 15); g.strokeStyle = C.gold; g.lineWidth = 2.4; g.stroke(); };
    const teeth = (x, y, w) => { for (let q = x; q < x + w - 4; q += 12) wall(q, y - 8, 7, 9); };
    const slit = (x, y) => { g.fillStyle = INK; g.fillRect(x, y, 4, 13); };
    wall(100, 90, 58, 130); teeth(97, 90, 66); roof(104, 80, 50, 54); slit(127, 120); slit(114, 150); slit(140, 150);
    wall(40, 185, 180, 90); teeth(40, 185, 180);
    for (const [x, y] of [[22, 150], [198, 150], [72, 165], [150, 165]]) { wall(x, y, 38, 280 - y); teeth(x - 3, y, 46); roof(x + 1, y - 8, 36, 48); slit(x + 17, y + 24); slit(x + 17, y + 62); }
    g.fillStyle = INK; g.beginPath(); g.moveTo(118, 280); g.lineTo(118, 240); g.arc(130, 240, 12, Math.PI, 0); g.lineTo(142, 280); g.fill();
  } },
  church: { w: 170, h: 200, ox: 85, oy: 190, paint(g) {
    const face = (pts, col) => { const p = poly(pts); g.fillStyle = col; g.fill(p); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(p); };
    face([[60, 190], [60, 135], [150, 135], [150, 190]], '#e2d6bb'); face([[52, 137], [68, 98], [145, 98], [158, 137]], '#b9674f');
    face([[25, 190], [25, 90], [62, 90], [62, 190]], '#eee4cb'); face([[48, 190], [48, 90], [62, 90], [62, 190]], '#b8aa96'); face([[20, 92], [43, 22], [67, 92]], C.blue); face([[45, 24], [47, 92], [67, 92]], C.deepBlue);
    g.strokeStyle = C.gold; g.lineWidth = 3; g.beginPath(); g.moveTo(43, 22); g.lineTo(43, 4); g.moveTo(37, 10); g.lineTo(49, 10); g.stroke();
    g.fillStyle = INK; for (const x of [78, 102, 126]) { g.beginPath(); g.arc(x, 156, 4, Math.PI, 0); g.lineTo(x + 4, 172); g.lineTo(x - 4, 172); g.fill(); } g.fillRect(34, 108, 6, 14);
  } },
  house: { w: 130, h: 100, ox: 65, oy: 92, paint(g, v) {
    const face = (pts, col) => { const p = poly(pts); g.fillStyle = col; g.fill(p); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(p); };
    face([[45, 92], [45, 55], [118, 55], [118, 92]], '#e8dcc0'); face([[12, 92], [12, 55], [30, 25], [48, 55], [48, 92]], '#f1e8d0'); face([[30, 23], [100, 23], [124, 57], [48, 57]], ['#c3a15a', '#b9674f'][v % 2]);
    g.strokeStyle = 'rgba(43,26,20,.4)'; g.lineWidth = 1; for (let i = 0; i < 11; i++) { g.beginPath(); g.moveTo(34 + i * 6.2, 24); g.lineTo(52 + i * 6.8, 56); g.stroke(); }
    g.strokeStyle = C.brown; g.lineWidth = 3; for (const [a, b, c_, d] of [[12, 68, 48, 68], [30, 28, 30, 92], [70, 57, 70, 92], [95, 57, 95, 92]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c_, d); g.stroke(); }
  } },
  cart: { w: 130, h: 90, ox: 65, oy: 80, paint(g, v) {
    const o = (p, col) => { g.fillStyle = col; g.fill(p); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke(p); };
    const top = new Path2D(); top.moveTo(22, 52); top.bezierCurveTo(22, 8, 104, 8, 106, 52); top.closePath(); o(top, v ? C.deepRed : C.white);
    g.strokeStyle = 'rgba(43,26,20,.35)'; for (const x of [42, 62, 84]) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 52); g.stroke(); }
    o(box(18, 50, 92, 12), C.brown);
    for (const x of [38, 90]) { g.beginPath(); g.arc(x, 66, 13, 0, TAU); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.6; g.strokeStyle = C.tan; g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + Math.cos(i * 0.785) * 12, 66 + Math.sin(i * 0.785) * 12); g.lineTo(x - Math.cos(i * 0.785) * 12, 66 - Math.sin(i * 0.785) * 12); g.stroke(); } }
  } },
  stake: { w: 40, h: 80, ox: 20, oy: 72, paint(g, v) { const x = [0, 8, -8][v]; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 72); g.lineTo(20 + x, 14); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.8; g.strokeStyle = C.tan; g.stroke(); g.lineWidth = 1; g.strokeStyle = C.cream; g.beginPath(); g.moveTo(19, 68); g.lineTo(19 + x, 18); g.stroke(); } },
  arrow: { w: 64, h: 10, ox: 32, oy: 5, paint(g) { g.lineCap = 'butt'; g.lineWidth = 2.6; g.strokeStyle = INK; g.beginPath(); g.moveTo(4, 5); g.lineTo(60, 5); g.stroke(); g.lineWidth = 4; g.strokeStyle = C.white; g.beginPath(); g.moveTo(4, 5); g.lineTo(15, 5); g.stroke(); } },
  // The name of a village on a scroll that stands beside it, as painters of the time lettered a view.
  scroll: { w: 190, h: 64, ox: 95, oy: 60, paint(g, name) {
    const band = new Path2D(); band.moveTo(16, 20); band.quadraticCurveTo(95, 4, 174, 20); band.lineTo(174, 50); band.quadraticCurveTo(95, 34, 16, 50); band.closePath();
    for (const s of [-1, 1]) { const x = 95 + s * 79, end = poly([[x - s * 10, 26], [x + s * 13, 32], [x + s * 7, 44], [x + s * 13, 58], [x - s * 10, 53]]); g.fillStyle = '#cdb78c'; g.fill(end); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(end); }
    g.fillStyle = '#efe3c6'; g.fill(band); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(band);
    g.font = 'italic 600 27px Literata, serif'; g.textAlign = 'center'; g.fillStyle = '#7c1d13'; g.fillText(name, 95, 38);
  } },
  // A crow: three wing beats, then standing, then with its beak in the ground.
  crow: { w: 90, h: 70, ox: 45, oy: 60, paint(g, v) {
    const ink = '#1d1a22', light = '#5a6080', shape = (pts, col = ink) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[(i + 1) % pts.length]); g.closePath(); g.fillStyle = col; g.fill(); };
    const wing = (x, tipX, tipY) => { shape([[x - 5, 34], [(x + tipX) / 2, (34 + tipY) / 2 - 12], [tipX, tipY], [tipX - 2, tipY + 9], [tipX - 7, tipY + 8], [(x + tipX) / 2, (40 + tipY) / 2 + 6], [x + 7, 38]]); g.strokeStyle = light; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 33); g.quadraticCurveTo((x + tipX) / 2, (34 + tipY) / 2 - 7, tipX - 1, tipY + 2); g.stroke(); };
    g.lineCap = 'round';
    if (v < 3) { const tip = [[8, 10], [28, 30], [60, 54]][v]; wing(44, 20, tip[0]); shape([[24, 38], [36, 30], [58, 32], [66, 34], [58, 39], [44, 46], [24, 38]]); shape([[62, 32], [70, 32], [75, 36], [68, 37], [61, 36]]); wing(42, 74, tip[1]); return; }
    const nod = v === 4 ? 1 : 0; g.strokeStyle = ink; g.lineWidth = 2.2; for (const x of [40, 47]) { g.beginPath(); g.moveTo(x, 48); g.lineTo(x + 1, 60); g.stroke(); }
    shape([[12, 48 - nod * 8], [30, 32], [56, 34 + nod * 4], [60, 46], [44, 52], [28, 52], [12, 48 - nod * 8]]); shape(nod ? [[52, 36], [64, 38], [64, 50], [60, 60], [57, 51], [50, 48], [48, 42]] : [[50, 38], [54, 22], [62, 22], [76, 28], [64, 31], [62, 42], [52, 44]]);
    g.strokeStyle = light; g.lineWidth = 1; g.beginPath(); g.moveTo(24, 43); g.quadraticCurveTo(38, 36, 52, 42); g.stroke();
  } },
  // Mud thrown up by hooves, in three moments of its flight.
  splash: { w: 60, h: 50, ox: 30, oy: 46, paint(g, v) { const rand = rng(5 + v); for (let i = 0; i < 13; i++) { const a = -0.3 - rand() * 2.5, r = 8 + (v + 1) * 9 * rand(), s = 1.3 + rand() * (3.4 - v * 0.7); g.beginPath(); g.ellipse(30 + Math.cos(a) * r, 44 + Math.sin(a) * r * 0.9, s, s * 0.75, a, 0, TAU); g.fillStyle = i % 3 ? '#4d3420' : '#8a6238'; g.fill(); g.lineWidth = 0.7; g.strokeStyle = INK; g.stroke(); } } },
  flag: { w: 100, h: 210, ox: 6, oy: 202, paint(g, v) {
    g.lineCap = 'round'; g.beginPath(); g.moveTo(6, 202); g.lineTo(6, 8); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = C.tan; g.stroke();
    g.fillStyle = C.gold; g.beginPath(); g.arc(6, 7, 4, 0, TAU); g.fill();
    g.save(); g.translate(9, 14); g.beginPath(); g.rect(0, 0, 80, 76); g.clip(); ARMS[v](g, 80, 76);
    g.fillStyle = 'rgba(20,14,40,.16)'; g.fillRect(24, 0, 12, 76); g.fillRect(60, 0, 12, 76); g.fillStyle = 'rgba(255,248,226,.2)'; g.fillRect(8, 0, 10, 76); g.fillRect(44, 0, 9, 76);
    g.restore(); g.lineWidth = 2; g.strokeStyle = INK; g.strokeRect(9, 14, 80, 76);
  } },
};
export const FLAGS = Object.keys(ARMS);
export const VILLAGES = ['Azincourt', 'Tramecourt', 'Maisoncelle'];
export const pieceCell = (name) => PIECES[name];
export const paintPiece = (g, name, v) => { g.save(); g.translate(-PIECES[name].ox, -PIECES[name].oy); PIECES[name].paint(g, v); g.restore(); };
