// Adwa's sheet of cut-outs, painted once onto a hidden canvas: the pieces of every soldier and beast (puppets.js), and here the
// things that have no joints: huts, tents, trees, smoke, Saint George, the words on the cloth. The manner is that of Ethiopian
// church and history painting: flat colour, a firm black line, six colours and large almond eyes.
import { paintProps } from './props.js';
import { paintPuppets, CAST } from './puppets.js';
import { RIGS, pack } from './rig.js';

export const CELL = { w: 128, h: 192 };
export const SHEET = { w: 2048, h: 2048 };
export const INK = '#1b1512', WHITE = '#f4ecd8', RED = '#b8291f', YELLOW = '#e8b530', GREEN = '#2f7a45', BLUE = '#27508f';
const SKIN = ['#7a4a2e', '#8f5a38', '#693d26'], WOOD = '#6b4423', STEEL = '#9a9a94', THATCH = '#c98a2b';

const NAMES = ['smoke', 'dust', 'flash', 'hut', 'church', 'tent', 'redTent', 'tree', 'tree2', 'euphorbia', 'fire', 'zebu', 'bird', 'track', 'moon', 'sun'];
export const PEAK = { w: 256, h: 384, n: 3 };
const LUNETTE = { w: 512, h: 320 }, CAPTION = { w: 512, h: 64 };
// The men are seen from close by, so they are painted this much larger than the huts and trees.
export const PUPPET = 1.36;

// Where everything lies on the sheet: { name: [x, y, wide, high] }, found once for a list of captions.
let laid = null;
export function layout(captions) {
  if (laid && laid.count === captions.length) return laid.at;
  const list = [...NAMES.map((n) => [n, CELL.w, CELL.h]), ...[0, 1, 2].map((k) => [`peak${k}`, PEAK.w, PEAK.h]), ['lunette', LUNETTE.w, LUNETTE.h], ...captions.map((_, i) => [`caption${i}`, CAPTION.w, CAPTION.h]),
    ...Object.entries(CAST).map(([name, [kind]]) => [name, RIGS[kind].plate.w * PUPPET, RIGS[kind].plate.h * PUPPET])];
  const { spots, deep } = pack(list.map(([, w, h]) => [w, h]), SHEET.w, 4);
  if (deep > SHEET.h + 4) throw new Error(`the sheet is full: ${deep}`);
  laid = { count: captions.length, at: Object.fromEntries(list.map(([n, w, h], i) => [n, [...spots[i], w, h]])) };
  return laid.at;
}
/** The cut-outs with no joints, as [u0, v0, u1, v1]; for everyone else, the corner of his plate. */
export function cells(captions) {
  return Object.fromEntries(Object.entries(layout(captions)).map(([name, [x, y, w, h]]) => [name, CAST[name] ? [x / SHEET.w, y / SHEET.h] : [x / SHEET.w, y / SHEET.h, (x + w) / SHEET.w, (y + h) / SHEET.h]]));
}

/** Paints the sheet. `fine` is how many pixels one unit of the drawing gets: the men are seen from close by. */
export function paintSheet(canvas, captions, font, fine = 1) {
  canvas.width = SHEET.w * fine; canvas.height = SHEET.h * fine;
  const c = canvas.getContext('2d'); c.scale(fine, fine);
  c.clearRect(0, 0, SHEET.w, SHEET.h);
  c.lineJoin = 'round'; c.lineCap = 'round';

  // --- small tools ---------------------------------------------------------------------------------------------
  const place = layout(captions);
  const line = (w = 3, colour = INK) => { c.lineWidth = w; c.strokeStyle = colour; c.stroke(); };
  const fill = (colour, w = 3) => { c.fillStyle = colour; c.fill(); if (w) line(w); };
  const poly = (pts, colour, w = 3) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); fill(colour, w); };
  const path = (pts, w = 3, colour = INK) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); line(w, colour); };
  const oval = (x, y, rx, ry, colour, w = 3, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); fill(colour, w); };
  const stick = (a, b, colour, w) => { path([a, b], w + 3.4); path([a, b], w, colour); };

  // An eye in the old manner: a white almond with a large dark pupil.
  const eye = (x, y, s = 1, look = 0) => {
    c.beginPath(); c.moveTo(x - 6 * s, y); c.quadraticCurveTo(x, y - 5.4 * s, x + 6 * s, y); c.quadraticCurveTo(x, y + 4.6 * s, x - 6 * s, y); c.closePath();
    fill('#fbf6e8', 1.8 * s);
    c.beginPath(); c.arc(x + look * s, y - 0.2 * s, 2.7 * s, 0, Math.PI * 2); c.fillStyle = INK; c.fill();
  };
  // A face looking straight at you.
  const face = (x, y, s, skin, { hair = true, band = null } = {}) => {
    poly([[x - 5 * s, y + 12 * s], [x + 5 * s, y + 12 * s], [x + 6 * s, y + 24 * s], [x - 6 * s, y + 24 * s]], skin, 2.4);
    if (hair) oval(x, y - 5 * s, 18.5 * s, 17 * s, INK, 0);
    oval(x, y + 2 * s, 14 * s, 16.5 * s, skin, 2.6);
    if (band) { c.beginPath(); c.rect(x - 15 * s, y - 13 * s, 30 * s, 5.5 * s); fill(band, 2); }
    eye(x - 6.4 * s, y + 0.5 * s, s); eye(x + 6.4 * s, y + 0.5 * s, s);
    // Brows that run down into the nose, as in the icons.
    c.beginPath(); c.moveTo(x - 12 * s, y - 5.5 * s); c.quadraticCurveTo(x - 6 * s, y - 9.5 * s, x - 1.2 * s, y - 4.5 * s); c.lineTo(x - 1.2 * s, y + 8 * s); c.lineTo(x + 2.4 * s, y + 8.6 * s);
    c.moveTo(x + 12 * s, y - 5.5 * s); c.quadraticCurveTo(x + 6 * s, y - 9.5 * s, x + 1.4 * s, y - 5.5 * s); line(1.9 * s);
    path([[x - 4 * s, y + 12.6 * s], [x + 4 * s, y + 12.6 * s]], 2 * s);
  };
  const hand = (x, y, skin) => oval(x, y, 5, 5, skin, 2.2);
  const at = (name, draw) => {
    const [sx, sy] = place[name];
    c.save(); c.translate(sx, sy);
    c.beginPath(); c.rect(2, 2, CELL.w - 4, CELL.h - 4); c.clip(); draw(); c.restore();
  };

  const X = 64;
  // --- horses, shown side-on as the painters showed them, facing left --------------------------------------------
  const horse = (coat, cloth) => {
    const dark = coat === WHITE ? '#cfc6b0' : INK;
    for (const [a, b] of [[[44, 132], [30, 180]], [[84, 132], [96, 180]]]) { poly([[a[0] - 5, a[1]], [a[0] + 5, a[1]], [b[0] + 4, b[1]], [b[0] - 4, b[1]]], coat, 2.6); oval(b[0], b[1] + 2, 5.5, 3.6, INK, 0); }
    c.beginPath(); c.moveTo(104, 116); c.quadraticCurveTo(124, 120, 118, 158); c.quadraticCurveTo(110, 136, 100, 126); c.closePath(); fill(dark === INK ? INK : '#e6dcc4', 2.4);
    oval(66, 124, 40, 17, coat);
    for (const [a, b] of [[[36, 132], [16, 172]], [[92, 132], [108, 176]]]) { poly([[a[0] - 5, a[1]], [a[0] + 6, a[1]], [b[0] + 4, b[1]], [b[0] - 4, b[1]]], coat, 2.6); oval(b[0], b[1] + 2, 5.5, 3.6, INK, 0); }
    poly([[30, 122], [22, 84], [38, 76], [54, 112]], coat);
    c.beginPath(); c.moveTo(38, 76); c.quadraticCurveTo(54, 86, 56, 112); c.lineTo(48, 110); c.quadraticCurveTo(46, 92, 34, 84); c.closePath(); fill(dark, 2);
    poly([[34, 72], [24, 70], [4, 96], [10, 104], [34, 92]], coat);
    poly([[30, 72], [32, 60], [38, 72]], coat, 2.4);
    eye(22, 82, 0.74); oval(8, 98, 1.6, 1.6, INK, 0);
    path([[12, 98], [40, 106], [60, 108]], 1.8, RED);
    poly([[48, 106], [84, 106], [86, 132], [46, 132]], cloth, 2.6);
    c.beginPath(); c.rect(51, 110, 30, 18); line(1.8, YELLOW);
  };
  at('smoke', () => {
    c.translate(0, 60);
    for (const [x, y, r] of [[40, 74, 22], [70, 60, 28], [94, 80, 20], [62, 90, 24]]) oval(x, y, r, r * 0.86, WHITE, 2.6);
    for (const [x, y, r] of [[40, 74, 20], [70, 60, 26], [94, 80, 18], [62, 90, 22]]) oval(x, y, r, r * 0.86, WHITE, 0);
    c.beginPath(); c.arc(66, 70, 12, 0.4, 3.6); line(2); c.beginPath(); c.arc(86, 82, 8, 3.4, 6.4); line(2);
  });

  // --- the town and the camps ---------------------------------------------------------------------------------
  const thatch = (apex, left, right, base) => {
    poly([[left, base], [X, apex], [right, base]], THATCH);
    for (let k = 1; k < 6; k++) { const u = k / 6; path([[left + (X - left) * u, base - (base - apex) * u], [left + (right - left) * u, base]], 1.5); }
  };
  at('hut', () => {
    poly([[34, 130], [94, 130], [92, 182], [36, 182]], '#d9b98a');
    poly([[56, 148], [72, 148], [72, 182], [56, 182]], INK, 0);
    thatch(70, 20, 108, 132); oval(X, 68, 3.4, 5, INK, 0);
  });
  at('church', () => {
    poly([[22, 124], [106, 124], [104, 182], [24, 182]], WHITE);
    for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(32 + k * 18, 182); c.lineTo(32 + k * 18, 150); c.quadraticCurveTo(39 + k * 18, 138, 46 + k * 18, 150); c.lineTo(46 + k * 18, 182); fill(k % 2 ? RED : BLUE, 2.2); }
    thatch(52, 8, 120, 126);
    path([[X, 52], [X, 20]], 3); poly([[X, 8], [X + 9, 22], [X, 36], [X - 9, 22]], YELLOW, 2.4); oval(X - 13, 22, 3, 4, WHITE, 1.6); oval(X + 13, 22, 3, 4, WHITE, 1.6);
  });
  [['tent', WHITE], ['redTent', RED]].forEach(([name, colour]) => at(name, () => {
    poly([[14, 182], [X, 92], [114, 182]], colour);
    poly([[X - 9, 182], [X, 128], [X + 9, 182]], INK, 0);
    path([[X, 92], [X, 78]], 2.6); if (name === 'redTent') oval(X, 74, 4, 4, YELLOW, 1.6);
    path([[38, 138], [X, 92], [90, 138]], 1.6);
  }));
  at('tree', () => {
    stick([X, 182], [X, 120], WOOD, 6); path([[X, 140], [X - 18, 116]], 6); path([[X, 140], [X - 18, 116]], 3, WOOD); path([[X, 134], [X + 20, 112]], 6); path([[X, 134], [X + 20, 112]], 3, WOOD);
    oval(X, 98, 52, 24, GREEN);
    for (const [x, y] of [[-30, 96], [-12, 88], [8, 100], [26, 90], [-2, 106], [36, 102]]) oval(X + x, y, 5, 3.4, '#5aa368', 0);
  });
  at('tree2', () => {
    stick([X, 182], [X, 110], WOOD, 5);
    oval(X, 84, 30, 40, '#246b3c');
    for (const [x, y] of [[-12, 70], [10, 62], [4, 92], [-8, 102], [14, 84]]) oval(X + x, y, 4, 5, '#4f9a5f', 0);
  });

  paintProps(c, { at, poly, path, oval, stick, fill, line, face, X, eye, peaks: [0, 1, 2].map((k) => place[`peak${k}`]) });
  paintPuppets(c, { poly, path, oval, stick, fill, line, eye, face }, place, PUPPET);

  // --- Saint George, as he rides at the top of the Adwa paintings (the battle fell on his feast day) -----------
  c.save(); c.translate(place.lunette[0], place.lunette[1]); c.beginPath(); c.rect(0, 0, LUNETTE.w, LUNETTE.h); c.clip();
  const arc = (r, colour) => { c.beginPath(); c.ellipse(256, 316, r, r * 1.2, 0, Math.PI, 0); c.closePath(); fill(colour, 4); };
  arc(250, RED); arc(228, YELLOW); arc(206, GREEN); arc(184, '#f2e6c4');
  c.save(); c.beginPath(); c.ellipse(256, 316, 182, 218, 0, Math.PI, 0); c.clip();
  c.translate(334, 88); c.scale(-1.23, 1.23);
  // Halo, flying cloak, then the white horse and its rider, facing east.
  oval(65, 42, 27, 27, YELLOW, 3); c.beginPath(); c.arc(65, 42, 21, 0, Math.PI * 2); line(1.6, RED);
  c.beginPath(); c.moveTo(80, 70); c.quadraticCurveTo(118, 56, 138, 84); c.quadraticCurveTo(112, 84, 100, 104); c.lineTo(84, 110); c.closePath(); fill(RED);
  horse(WHITE, RED);
  poly([[58, 126], [72, 126], [70, 158], [60, 158]], GREEN, 2.6); oval(64, 162, 8, 4.2, SKIN[1], 2.4);
  poly([[46, 66], [84, 66], [86, 120], [44, 120]], BLUE); path([[57, 66], [65, 77], [73, 66]], 2.2);
  for (let k = 0; k < 4; k++) oval(65, 84 + k * 9, 2, 2, YELLOW, 0);
  stick([104, 34], [-4, 150], WOOD, 3); poly([[-4, 150], [-2, 134], [-14, 162], [8, 146]], STEEL, 2.2);
  hand(78, 62, SKIN[1]); face(65, 42, 0.92, SKIN[1]);
  c.restore(); c.restore();

  // --- words on the cloth --------------------------------------------------------------------------------------
  captions.forEach(([text], i) => {
    const [x, y] = place[`caption${i}`];
    c.font = `44px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK;
    const wide = c.measureText(text).width;
    c.save(); c.translate(x + CAPTION.w / 2, y + CAPTION.h / 2 + 2); if (wide > CAPTION.w - 16) c.scale((CAPTION.w - 16) / wide, 1);
    c.fillText(text, 0, 0); c.restore();
  });
  return canvas;
}
