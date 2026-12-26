// What grows and stands on the ground, painted with brush and pen on one sheet and stood up as cut-outs: bare winter trees,
// firs for the northern hills, vines on their stakes, haycocks, scrub, reeds at the ponds, the crows, and what lies underfoot.
import { rng } from '../engine/timeline.js';

export const CELL = 256, COLS = 4, ROWS = 4;
export const SORT = { bare: 0, fir: 4, vine: 6, hay: 7, scrub: 8, reed: 9, crow: 10, stubble: 12, grass: 13, dock: 14, clod: 15 };

export function paintSheet() {
  const cv = document.createElement('canvas'); cv.width = CELL * COLS; cv.height = CELL * ROWS;
  const c = cv.getContext('2d'), rand = rng(1805), wob = (n = 1) => (rand() - 0.5) * n; c.lineCap = c.lineJoin = 'round';
  const stroke = (pts, colour, w) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = colour; c.lineWidth = w; c.stroke(); };
  const dab = (x, y, rx, ry, fill, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fillStyle = fill; c.fill(); };
  const inCell = (n, draw) => {
    c.save(); c.beginPath(); c.rect((n % COLS) * CELL + 2, Math.floor(n / COLS) * CELL + 2, CELL - 4, CELL - 4); c.clip();
    c.translate((n % COLS) * CELL, Math.floor(n / COLS) * CELL); draw();
    c.globalCompositeOperation = 'source-atop'; // loose washes over the whole, so no colour lies flat
    for (let k = 0; k < 14; k++) dab(rand() * CELL, 40 + rand() * 200, 14 + rand() * 26, 10 + rand() * 20, k % 2 ? 'rgba(255,240,206,.14)' : 'rgba(52,44,84,.13)', rand() * 3);
    c.restore();
  };
  // A bare tree: a trunk that forks and forks again down to twigs, over a pale wash where the finest ones run together.
  for (let n = 0; n < 4; n++) inCell(SORT.bare + n, () => {
    const tips = [], limb = (x, y, a, l, w) => {
      const b = a + wob(0.3), mx = x + Math.cos(a) * l * 0.5, my = y - Math.sin(a) * l * 0.5, x2 = mx + Math.cos(b) * l * 0.5, y2 = my - Math.sin(b) * l * 0.5;
      tips.push([[x, y], [mx, my], [x2, y2], w]); if (w < 0.8) return;
      const forks = w > 5 ? 4 : 3; for (let k = 0; k < forks; k++) limb(x2, y2, (b + (k - (forks - 1) / 2) * (0.46 + rand() * 0.2) + wob(0.3)) * 0.86 + 0.22, l * (k === 1 || forks === 4 && k === 2 ? 0.86 : 0.66) * (0.86 + rand() * 0.2), w * (0.5 + rand() * 0.12));
    };
    limb(128, 250, Math.PI / 2 + wob(0.14), 58 + rand() * 12, 10);
    for (const [, , [x, y], w] of tips) if (w < 1.8 && rand() < 0.4) dab(x + wob(10), y + wob(8), 9 + rand() * 9, 7 + rand() * 6, n % 2 ? `rgba(${164 + wob(40) | 0},${112 + wob(26) | 0},64,.17)` : 'rgba(126,108,112,.11)', rand() * 3);
    for (const [a, b, d, w] of tips) stroke([a, b, d], w > 5 ? '#5b4534' : w > 2 ? 'rgba(84,62,48,.95)' : 'rgba(88,68,60,.72)', Math.max(0.9, w));
    stroke([[124, 250], [125, 206]], 'rgba(214,190,160,.5)', 3);
  });
  for (let n = 0; n < 2; n++) inCell(SORT.fir + n, () => {
    stroke([[128, 252], [128, 210]], '#4c392d', 9);
    for (let k = 0; k < 9; k++) { const y = 222 - k * 23, w = 60 - k * 6.2; for (let q = 0; q < 7; q++) dab(128 + wob(w * 1.7), y + wob(10), w * 0.36, 11, ['rgba(70,100,88,.75)', 'rgba(92,120,102,.6)', 'rgba(52,78,76,.65)'][q % 3], wob(0.5)); }
    for (let k = 0; k < 8; k++) dab(110 + wob(40), 60 + k * 20, 12, 4, 'rgba(240,238,226,.5)', -0.3);
  });
  // A row of vines, each tied to its stake and pruned for the winter.
  inCell(SORT.vine, () => { for (let k = 0; k < 7; k++) { const x = 20 + k * 36 + wob(6), y = 250 + wob(3); stroke([[x, y], [x + wob(5), y - 120 - rand() * 20]], '#9a7a56', 4.5); stroke([[x + 4, y], [x - 5, y - 26], [x + 7, y - 52], [x + wob(8), y - 78]], '#4a3429', 5.5); for (let q = 0; q < 3; q++) stroke([[x, y - 66], [x + wob(34), y - 88 - rand() * 28]], 'rgba(120,76,50,.85)', 2.2); } stroke([[14, 186], [246, 184]], 'rgba(120,96,70,.5)', 1.6); });
  // A stack of hay round its pole, thatched so the strokes run down it.
  inCell(SORT.hay, () => {
    stroke([[128, 120], [130, 74]], '#6d5138', 5); c.beginPath(); c.moveTo(52, 250); c.bezierCurveTo(46, 180, 96, 128, 128, 104); c.bezierCurveTo(162, 128, 210, 182, 204, 250); c.fillStyle = '#b39f78'; c.fill();
    for (let k = 0; k < 90; k++) { const u = rand() * 2 - 1, y = 120 + rand() * 90; stroke([[128 + u * (y - 96) * 0.52, y], [128 + u * (y - 62) * 0.52, Math.min(250, y + 40)]], u > 0.1 ? 'rgba(118,92,66,.32)' : 'rgba(216,202,166,.42)', 2.6); }
    for (let k = 0; k < 26; k++) dab(122 + wob(46) * (0.5 + k * 0.03), 116 + k * 2.2, 15, 5, 'rgba(238,238,234,.34)', 0.5);
  });
  inCell(SORT.scrub, () => { for (let k = 0; k < 46; k++) { const x = 128 + wob(170), y = 250 - rand() * 14; stroke([[x, y], [x + wob(26), y - 26 - rand() * 52]], ['rgba(110,78,56,.8)', 'rgba(150,104,66,.7)', 'rgba(92,82,64,.7)'][k % 3], 2.4); } for (let k = 0; k < 16; k++) dab(128 + wob(150), 214 + wob(40), 15, 10, 'rgba(158,122,82,.2)'); });
  inCell(SORT.reed, () => { for (let k = 0; k < 60; k++) { const x = 128 + wob(210), h = 60 + rand() * 70, b = wob(26) + 8; stroke([[x, 252], [x + b * 0.4, 252 - h * 0.6], [x + b, 252 - h]], ['#b99d64', '#9a8252', '#d2ba86'][k % 3], 2); if (k % 5 === 0) dab(x + b, 252 - h, 3, 9, '#6a4a34', 0.2); } });
  for (let n = 0; n < 2; n++) inCell(SORT.crow + n, () => { const y = 150, up = n ? 34 : -52; c.fillStyle = '#2f2a33'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128, y - 8); c.quadraticCurveTo(128 + s * 50, y + up * 0.9, 128 + s * 108, y + up); c.quadraticCurveTo(128 + s * 56, y + up * 0.4 + 14, 128, y + 14); c.fill(); } dab(128, y + 4, 13, 24, '#2f2a33'); });
  // Underfoot: cut stubble, winter grass with the frost on it, a dead dock, and a clod turned up by the plough.
  inCell(SORT.stubble, () => { for (let k = 0; k < 34; k++) { const x = 24 + rand() * 208, h = 60 + rand() * 90; stroke([[x, 254], [x + wob(26), 254 - h]], ['#c9ab6c', '#a98a54', '#e0c88f'][k % 3], 6); } for (let k = 0; k < 10; k++) { const x = 30 + rand() * 190; stroke([[x, 250], [x + wob(60), 214 + wob(20)]], '#8d7146', 4); } });
  inCell(SORT.grass, () => { for (let k = 0; k < 70; k++) { const x = 128 + wob(120), lean = (x - 128) * 0.9 + wob(50), h = 70 + rand() * 120; stroke([[x, 254], [x + lean * 0.35, 254 - h * 0.6], [x + lean, 254 - h]], ['#8c8a5c', '#a79f6c', '#737750', '#c3b683'][k % 4], 4.5); if (k % 3 === 0) stroke([[x + lean * 0.5, 254 - h * 0.7], [x + lean, 254 - h]], 'rgba(240,242,244,.75)', 4); } });
  inCell(SORT.dock, () => { for (let k = 0; k < 9; k++) { const x = 128 + wob(110), a = wob(90), h = 110 + rand() * 120, at = (u) => [x + a * u * u, 254 - h * u]; stroke([at(0), at(0.5), at(1)], k % 2 ? '#8a6a48' : '#a5865c', 2.6); for (let q = 0; q < 9; q++) { const [px, py] = at(0.72 + q * 0.035); dab(px + wob(7), py, 3.4, 2.4, k % 2 ? '#7a553a' : '#96744c', wob(2)); } } for (let k = 0; k < 26; k++) { const x = 128 + wob(170); stroke([[x, 254], [x + wob(40), 206 + wob(30)]], k % 2 ? '#a79f6c' : '#8c8a5c', 3); } });
  inCell(SORT.clod, () => { for (let k = 0; k < 7; k++) { const x = 60 + rand() * 136, r = 18 + rand() * 26; dab(x, 254 - r * 0.5, r, r * 0.62, '#6f5a48', wob(0.5)); dab(x - r * 0.15, 254 - r * 0.72, r * 0.72, r * 0.3, 'rgba(236,236,236,.7)', wob(0.4)); } });
  return cv;
}
