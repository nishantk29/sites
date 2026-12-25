// Adwa's figures, painted once onto a hidden canvas and then used as a sheet of cut-outs. The manner is that of
// Ethiopian church and history painting: flat colour, a firm black line, six colours (black, white, red, yellow,
// green, blue), and large almond eyes. By that tradition's rule the Ethiopians face you with both eyes and the
// enemy is shown side-on with one. These are our own figures, not copies of any one painting.
import { paintProps } from './props.js';

export const CELL = { w: 128, h: 192 };
export const SHEET = { w: 2048, h: 2048 };
export const INK = '#1b1512', WHITE = '#f4ecd8', RED = '#b8291f', YELLOW = '#e8b530', GREEN = '#2f7a45', BLUE = '#27508f';
const SKIN = ['#7a4a2e', '#8f5a38', '#693d26'], PALE = '#e6b796', KHAKI = '#cdb98a', WOOD = '#6b4423', STEEL = '#9a9a94';
const HIDE = '#5a3a22', THATCH = '#c98a2b', BAY = '#8a4b2a', DARK = '#3a2a22';

// Every soldier who can move is painted three times: standing, in mid-step (`_s`) and using his weapon (`_a`).
const POSED = ['rifle0', 'rifle1', 'rifle2', 'stripe0', 'stripe1', 'stripe2', 'spear0', 'spear1', 'spear2', 'band0', 'band1',
  'chief0', 'chief1', 'chief2', 'pennant', 'italian', 'askari', 'askari2'];
const POSES = ['', '_s', '_a'];
const NAMES = [
  ...POSED.flatMap((name) => POSES.map((pose) => name + pose)),
  'horse0', 'horse0_s', 'horse1', 'horse1_s', 'horse2', 'horse2_s', 'officer', 'tricolore', 'menelik', 'taytu', 'priest', 'tabot',
  'gun', 'smoke', 'dust', 'flash', 'hut', 'church', 'tent', 'redTent', 'tree', 'tree2', 'euphorbia', 'fire', 'woman', 'mule',
  'zebu', 'bird', 'track', 'moon', 'sun',
];
// Three rows of cells above the lunette and the captions, three below them, and the tall mountains at the foot.
const slot = (i) => [(i % 16) * CELL.w, Math.floor(i / 16) < 3 ? Math.floor(i / 16) * CELL.h : 960 + (Math.floor(i / 16) - 3) * CELL.h];
export const PEAK = { y: 1536, w: 256, h: 384, n: 3 };
export const LUNETTE = { x: 0, y: 576, w: 512, h: 320 };
const CAPTION = { x: 512, y: 576, w: 512, h: 64, cols: 3 };

// Where each cut-out sits on the sheet, as [u0, v0, u1, v1].
export function cells(captions) {
  const out = {};
  NAMES.forEach((name, i) => {
    const [x, y] = slot(i);
    out[name] = [x / SHEET.w, y / SHEET.h, (x + CELL.w) / SHEET.w, (y + CELL.h) / SHEET.h];
  });
  for (let k = 0; k < PEAK.n; k++) out[`peak${k}`] = [(k * PEAK.w) / SHEET.w, PEAK.y / SHEET.h, ((k + 1) * PEAK.w) / SHEET.w, (PEAK.y + PEAK.h) / SHEET.h];
  out.lunette = [0, LUNETTE.y / SHEET.h, LUNETTE.w / SHEET.w, (LUNETTE.y + LUNETTE.h) / SHEET.h];
  captions.forEach((_, i) => {
    const x = CAPTION.x + (i % CAPTION.cols) * CAPTION.w, y = CAPTION.y + Math.floor(i / CAPTION.cols) * CAPTION.h;
    out[`caption${i}`] = [x / SHEET.w, y / SHEET.h, (x + CAPTION.w) / SHEET.w, (y + CAPTION.h) / SHEET.h];
  });
  return out;
}

/** Paints the sheet. `fine` is how many pixels one unit of the drawing gets: the men are seen from close by. */
export function paintSheet(canvas, captions, font, fine = 1) {
  canvas.width = SHEET.w * fine; canvas.height = SHEET.h * fine;
  const c = canvas.getContext('2d'); c.scale(fine, fine);
  c.clearRect(0, 0, SHEET.w, SHEET.h);
  c.lineJoin = 'round'; c.lineCap = 'round';

  // --- small tools ---------------------------------------------------------------------------------------------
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
  // Legs for the three poses: standing, one knee lifted in mid-step, and braced wide to shoot or strike.
  const feet = (x, skin, pose = 0) => { const up = pose === 1 ? 13 : 0, wide = pose === 2 ? 8 : 0; oval(x - 9 - wide, 181 - up, 8, 4.2, skin, 2.4); oval(x + 9 + wide, 181, 8, 4.2, skin, 2.4); };
  const trousers = (x, pose = 0) => {
    const up = pose === 1 ? 13 : 0, wide = pose === 2 ? 7 : 0;
    poly([[x - 15, 136], [x - 2, 136], [x - 4 - wide, 178 - up], [x - 13 - wide, 178 - up]], WHITE, 2.6); poly([[x + 2, 136], [x + 15, 136], [x + 13 + wide, 178], [x + 4 + wide, 178]], WHITE, 2.6);
  };
  // The shamma, a white cotton wrap, with the fold that crosses the chest.
  const shamma = (x, border) => {
    poly([[x - 22, 74], [x + 22, 74], [x + 27, 144], [x - 27, 144]], WHITE);
    if (border) { poly([[x - 26.4, 134], [x + 26.4, 134], [x + 27, 144], [x - 27, 144]], border, 2.4); }
    path([[x - 21, 77], [x + 16, 133]], 2.2); path([[x - 8, 74], [x, 86], [x + 8, 74]], 2.2);
    path([[x - 15, 100], [x + 2, 133]], 1.6);
  };
  const shield = (x, y, r = 17) => { oval(x, y, r, r, HIDE); oval(x, y, r * 0.6, r * 0.6, HIDE, 0); c.beginPath(); c.arc(x, y, r * 0.62, 0, Math.PI * 2); line(2.2, YELLOW); oval(x, y, 3.2, 3.2, YELLOW, 1.4); };
  const rifle = (x) => { stick([x - 2, 152], [x + 2, 58], WOOD, 4.4); stick([x + 2, 60], [x + 4, 26], STEEL, 2.6); };
  const spear = (x, top = 14) => { stick([x, 180], [x, top + 22], WOOD, 3); poly([[x, top], [x + 6, top + 16], [x, top + 26], [x - 6, top + 16]], STEEL, 2.2); };
  const hand = (x, y, skin) => oval(x, y, 5, 5, skin, 2.2);
  // Weapons in use, all pointing to the left of the cell; the painter turns the cut-out to face the enemy.
  const aimed = (x, skin) => { stick([x + 24, 97], [x - 30, 85], WOOD, 4.4); stick([x - 28, 85], [x - 58, 79], STEEL, 2.6); hand(x - 12, 89, skin); hand(x + 16, 96, skin); };
  const thrust = (x, skin) => { stick([x + 42, 66], [x - 36, 30], WOOD, 3); poly([[x - 58, 18], [x - 40, 20], [x - 32, 32], [x - 44, 34]], STEEL, 2.2); hand(x + 14, 53, skin); };
  const shotel = (x, skin) => { c.beginPath(); c.arc(x - 30, 44, 30, -2.5, 0.2); line(7); c.beginPath(); c.arc(x - 30, 44, 30, -2.5, 0.2); line(3.4, STEEL); hand(x - 2, 52, skin); };
  const at = (name, draw) => {
    const [sx, sy] = slot(NAMES.indexOf(name));
    c.save(); c.translate(sx, sy);
    c.beginPath(); c.rect(2, 2, CELL.w - 4, CELL.h - 4); c.clip(); draw(); c.restore();
  };

  // --- Menelik's soldiers --------------------------------------------------------------------------------------
  const X = 64;
  POSES.forEach((suffix, pose) => {
    const act = pose === 2;
    SKIN.forEach((skin, i) => {
      at(`rifle${i}${suffix}`, () => { trousers(X, pose); feet(X, skin, pose); shamma(X); shield(X + 27, 112); if (act) aimed(X, skin); else { rifle(X - 28); hand(X - 27, 104, skin); } face(X, 48, 1, skin); });
      at(`stripe${i}${suffix}`, () => { trousers(X, pose); feet(X, skin, pose); shamma(X, [RED, GREEN, RED][i]); if (act) aimed(X, skin); else { rifle(X + 28); hand(X + 28, 104, skin); hand(X - 24, 110, skin); } face(X, 48, 1, skin); });
      at(`spear${i}${suffix}`, () => { trousers(X, pose); feet(X, skin, pose); if (!act) spear(X - 30); shamma(X); shield(X + 24, 110, 20); if (act) thrust(X, skin); else hand(X - 30, 100, skin); face(X, 48, 1, skin); });
      // A lord: a headdress of lion's mane and a cape of coloured silk over the shamma.
      at(`chief${i}${suffix}`, () => {
        trousers(X, pose); feet(X, skin, pose); shamma(X, YELLOW);
        const cape = [RED, GREEN, BLUE][i];
        poly([[X - 25, 72], [X + 25, 72], [X + 32, 122], [X + 12, 114], [X, 126], [X - 12, 114], [X - 32, 122]], cape);
        for (let k = -3; k <= 3; k++) oval(X + k * 8, 80 + Math.abs(k) * 1.5, 2.2, 2.2, YELLOW, 0);
        path([[X - 25, 72], [X, 92], [X + 25, 72]], 2.2);
        if (act) shotel(X, skin); else { rifle(X - 31); hand(X - 30, 106, skin); }
        shield(X + 30, 120, 18);
        const mane = [];
        for (let k = 0; k < 26; k++) { const a = Math.PI + ((k / 25) * Math.PI), r = k % 2 ? 30 : 21; mane.push([X + Math.cos(a) * r, 46 + Math.sin(a) * r * 1.05]); }
        poly([[X - 20, 50], ...mane, [X + 20, 50]], THATCH, 2.4);
        face(X, 48, 1, skin, { band: cape });
      });
    });
    [0, 1].forEach((i) => at(`band${i}${suffix}`, () => { const skin = SKIN[i + 1]; trousers(X, pose); feet(X, skin, pose); shamma(X, i ? GREEN : null); if (act) aimed(X, skin); else { rifle(X - 28); hand(X - 27, 104, skin); hand(X + 24, 110, skin); } face(X, 48, 1, skin, { band: WHITE }); }));
    // Three pennants on one staff. The single tricolour flag was only made in 1897, the year after the battle.
    at(`pennant${suffix}`, () => {
      const skin = SKIN[0];
      trousers(X, pose); feet(X, skin, pose); stick([X - 30, 180], [X - 30, 8], WOOD, 3);
      [RED, YELLOW, GREEN].forEach((colour, k) => poly([[X - 28, 10 + k * 17], [X + 22, 17 + k * 17 + (act ? 5 : 0)], [X - 28, 25 + k * 17]], colour, 2.4));
      shamma(X, RED); hand(X - 30, 104, skin); face(X, 54, 0.96, skin);
    });
  });

  // --- the court -----------------------------------------------------------------------------------------------
  const umbrella = (x, colour, trim) => {
    stick([x + 38, 182], [x + 38, 26], WOOD, 3);
    c.beginPath(); c.moveTo(x - 46, 34); c.quadraticCurveTo(x, -14, x + 46, 34); c.closePath(); fill(colour);
    for (let k = -4; k <= 4; k++) { path([[x + k * 10.2, 34], [x + k * 7, 12]], 1.6); oval(x + k * 10.2, 37, 3.2, 3.6, trim, 1.6); }
    path([[x + 38, 34], [x + 20, 8]], 2);
  };
  at('menelik', () => {
    const skin = SKIN[1];
    umbrella(X, RED, YELLOW); trousers(X); feet(X, skin);
    poly([[X - 20, 132], [X + 20, 132], [X + 24, 150], [X - 24, 150]], WHITE);
    // The black silk cape with gold work that the emperor wore.
    poly([[X - 26, 84], [X + 26, 84], [X + 34, 140], [X + 12, 134], [X, 142], [X - 12, 134], [X - 34, 140]], INK, 0);
    c.beginPath(); c.moveTo(X - 26, 84); c.lineTo(X + 26, 84); c.lineTo(X + 34, 140); c.lineTo(X + 12, 134); c.lineTo(X, 142); c.lineTo(X - 12, 134); c.lineTo(X - 34, 140); c.closePath(); line(3.4, YELLOW);
    for (let k = -2; k <= 2; k++) oval(X + k * 9, 96 + Math.abs(k) * 2, 2.6, 2.6, YELLOW, 0);
    path([[X, 100], [X, 138]], 2.4, YELLOW);
    face(X, 62, 1, skin, { hair: false });
    // Beard and crown.
    c.beginPath(); c.moveTo(X - 13, 68); c.quadraticCurveTo(X, 92, X + 13, 68); c.quadraticCurveTo(X, 80, X - 13, 68); c.fillStyle = INK; c.fill();
    poly([[X - 17, 52], [X - 19, 34], [X - 9, 42], [X, 30], [X + 9, 42], [X + 19, 34], [X + 17, 52]], YELLOW, 2.6);
    oval(X, 46, 3, 3, RED, 1.4); oval(X - 10, 47, 2.2, 2.2, GREEN, 1.2); oval(X + 10, 47, 2.2, 2.2, GREEN, 1.2);
    path([[X, 30], [X, 22]], 2.4); path([[X - 4, 25], [X + 4, 25]], 2.4);
  });
  at('taytu', () => {
    const skin = SKIN[1];
    umbrella(X, GREEN, YELLOW); feet(X, skin);
    poly([[X - 20, 86], [X + 20, 86], [X + 28, 178], [X - 28, 178]], WHITE);
    poly([[X - 27, 166], [X + 27, 166], [X + 28, 178], [X - 28, 178]], RED, 2.4);
    path([[X, 96], [X, 166]], 2, YELLOW);
    poly([[X - 24, 84], [X + 24, 84], [X + 30, 132], [X + 10, 124], [X, 132], [X - 10, 124], [X - 30, 132]], BLUE);
    for (let k = -2; k <= 2; k++) oval(X + k * 9, 94 + Math.abs(k) * 2, 2.4, 2.4, YELLOW, 0);
    face(X, 62, 1, skin);
    for (let k = -3; k <= 3; k++) path([[X + k * 4.4, 44], [X + k * 6.4, 58 - Math.abs(k) * 1.5]], 1.2, '#5a4a40');
    path([[X - 15, 52], [X + 15, 52]], 3, YELLOW);
  });
  const priest = (tabot) => {
    const skin = SKIN[2];
    feet(X, skin);
    poly([[X - 21, 84], [X + 21, 84], [X + 27, 178], [X - 27, 178]], tabot ? RED : BLUE);
    poly([[X - 9, 84], [X + 9, 84], [X + 11, 178], [X - 11, 178]], tabot ? YELLOW : WHITE, 2.4);
    for (let k = 0; k < 5; k++) oval(X, 98 + k * 17, 2.6, 2.6, tabot ? RED : YELLOW, 1.2);
    face(X, 60, 1, skin, { hair: false });
    c.beginPath(); c.moveTo(X - 12, 68); c.quadraticCurveTo(X, 88, X + 12, 68); c.quadraticCurveTo(X, 78, X - 12, 68); c.fillStyle = '#efe9da'; c.fill(); line(1.6);
    if (tabot) {
      // The tabot, the altar tablet, carried on the head under rich cloth.
      poly([[X - 17, 50], [X + 17, 50], [X + 15, 42], [X - 15, 42]], WHITE, 2.4);
      poly([[X - 30, 42], [X + 30, 42], [X + 34, 22], [X - 34, 22]], RED);
      poly([[X - 24, 22], [X + 24, 22], [X + 22, 12], [X - 22, 12]], YELLOW, 2.4);
      for (let k = -2; k <= 2; k++) oval(X + k * 12, 32, 3, 3, YELLOW, 1.4);
      hand(X - 30, 44, skin); hand(X + 30, 44, skin);
    } else {
      c.beginPath(); c.ellipse(X, 46, 19, 12, 0, 0, Math.PI * 2); fill(WHITE, 2.6);
      path([[X - 14, 42], [X + 12, 52]], 1.6); path([[X - 16, 48], [X + 6, 56]], 1.6);
      // A processional cross.
      stick([X - 32, 180], [X - 32, 44], WOOD, 3);
      poly([[X - 32, 6], [X - 18, 26], [X - 32, 46], [X - 46, 26]], YELLOW, 2.6);
      path([[X - 32, 12], [X - 32, 40]], 2); path([[X - 41, 26], [X - 23, 26]], 2);
      hand(X - 32, 108, skin);
    }
  };
  at('priest', () => priest(false));
  at('tabot', () => priest(true));

  // --- horses, shown side-on as the painters showed them, facing left --------------------------------------------
  const horse = (coat, cloth, y = 0, gathered = false) => {
    const dark = coat === WHITE ? '#cfc6b0' : INK;
    c.save(); c.translate(0, y);
    for (const [a, b] of gathered ? [[[44, 132], [54, 176]], [[84, 132], [74, 178]]] : [[[44, 132], [30, 180]], [[84, 132], [96, 180]]]) { poly([[a[0] - 5, a[1]], [a[0] + 5, a[1]], [b[0] + 4, b[1]], [b[0] - 4, b[1]]], coat, 2.6); oval(b[0], b[1] + 2, 5.5, 3.6, INK, 0); }
    c.beginPath(); c.moveTo(104, 116); c.quadraticCurveTo(124, 120, 118, 158); c.quadraticCurveTo(110, 136, 100, 126); c.closePath(); fill(dark === INK ? INK : '#e6dcc4', 2.4);
    oval(66, 124, 40, 17, coat);
    for (const [a, b] of gathered ? [[[36, 132], [42, 174]], [[92, 132], [86, 176]]] : [[[36, 132], [16, 172]], [[92, 132], [108, 176]]]) { poly([[a[0] - 5, a[1]], [a[0] + 6, a[1]], [b[0] + 4, b[1]], [b[0] - 4, b[1]]], coat, 2.6); oval(b[0], b[1] + 2, 5.5, 3.6, INK, 0); }
    poly([[30, 122], [22, 84], [38, 76], [54, 112]], coat);
    c.beginPath(); c.moveTo(38, 76); c.quadraticCurveTo(54, 86, 56, 112); c.lineTo(48, 110); c.quadraticCurveTo(46, 92, 34, 84); c.closePath(); fill(dark, 2);
    poly([[34, 72], [24, 70], [4, 96], [10, 104], [34, 92]], coat);
    poly([[30, 72], [32, 60], [38, 72]], coat, 2.4);
    eye(22, 82, 0.74); oval(8, 98, 1.6, 1.6, INK, 0);
    path([[12, 98], [40, 106], [60, 108]], 1.8, RED);
    poly([[48, 106], [84, 106], [86, 132], [46, 132]], cloth, 2.6);
    c.beginPath(); c.rect(51, 110, 30, 18); line(1.8, YELLOW);
    c.restore();
  };
  const rider = (skin, mount) => {
    spear(92, 8);
    poly([[58, 126], [72, 126], [70, 158], [60, 158]], WHITE, 2.6); oval(64, 162, 8, 4.2, skin, 2.4);
    poly([[46, 66], [84, 66], [86, 120], [44, 120]], WHITE); path([[47, 69], [80, 116]], 2.2); path([[57, 66], [65, 77], [73, 66]], 2.2);
    shield(42, 98, 15); hand(92, 96, skin); face(65, 42, 0.92, skin);
    void mount;
  };
  [[BAY, RED], [WHITE, GREEN], [DARK, YELLOW]].forEach(([coat, cloth], i) => ['', '_s'].forEach((suffix, g) => at(`horse${i}${suffix}`, () => { horse(coat, cloth, g ? -5 : 0, !!g); rider(SKIN[i]); })));

  // --- Baratieri's soldiers, side-on, facing left -----------------------------------------------------------------
  // A head seen from the side: one eye.
  const profile = (x, y, skin, moustache) => {
    poly([[x + 2, y + 10], [x + 12, y + 10], [x + 13, y + 22], [x, y + 22]], skin, 2.4);
    c.beginPath(); c.moveTo(x + 14, y - 14); c.quadraticCurveTo(x - 10, y - 16, x - 11, y - 2); c.lineTo(x - 17, y + 5); c.lineTo(x - 11, y + 7); c.lineTo(x - 10, y + 13);
    c.quadraticCurveTo(x - 4, y + 18, x + 8, y + 14); c.quadraticCurveTo(x + 20, y + 6, x + 14, y - 14); c.closePath(); fill(skin, 2.6);
    eye(x - 4, y - 1, 0.9, -1.2);
    path([[x - 11, y - 7], [x - 1, y - 8]], 1.9);
    if (moustache) { c.beginPath(); c.moveTo(x - 13, y + 8.5); c.quadraticCurveTo(x - 6, y + 5, x - 1, y + 10); c.quadraticCurveTo(x - 7, y + 9, x - 13, y + 8.5); c.fillStyle = INK; c.fill(); line(1.6); }
    else path([[x - 10, y + 10], [x - 5, y + 10]], 1.8);
  };
  const levelled = () => { stick([78, 104], [22, 92], WOOD, 4.2); stick([24, 92], [4, 88], STEEL, 2); };
  const sloped = () => { stick([56, 120], [76, 52], WOOD, 4.2); stick([75, 54], [82, 24], STEEL, 2); };
  // Two legs seen from the side: together when he stands or shoots, apart in mid-step.
  const sideLegs = (pose, cloth, shin, shoe) => {
    for (const [hip, foot] of pose === 1 ? [[[70, 128], [80, 172]], [[59, 128], [46, 172]]] : [[[68, 128], [69, 172]], [[60, 128], [57, 172]]]) {
      stick(hip, foot, cloth, 11);
      if (shin) stick([(hip[0] + foot[0]) / 2, 152], foot, shin, 8);
      oval(foot[0] - 4, 179, 10, 4.6, shoe, shoe === INK ? 0 : 2.4);
    }
  };
  const italian = (kind, pose = 0) => {
    const coat = kind === 'officer' ? BLUE : KHAKI;
    sideLegs(pose, KHAKI, null, INK);
    poly([[50, 74], [78, 72], [80, 130], [50, 130]], coat);
    c.beginPath(); c.rect(50, 116, 30, 6); fill(WOOD, 2);
    if (kind !== 'officer') stick([75, 76], [54, 122], BLUE, 6);
    if (kind === 'tricolore') {
      stick([40, 180], [40, 6], WOOD, 3);
      [GREEN, WHITE, RED].forEach((colour, k) => poly([[42 + k * 24, 8 + k * 2], [66 + k * 24, 10 + k * 2], [66 + k * 24, 48 + k * 2], [42 + k * 24, 46 + k * 2]], colour, 2.4));
      stick([62, 86], [42, 100], coat, 8); oval(40, 100, 5, 5, PALE, 2.2);
    } else if (kind === 'officer') {
      stick([60, 86], [36, 70], coat, 8); oval(34, 68, 5, 5, PALE, 2.2); stick([34, 68], [16, 22], STEEL, 2.4);
      for (let k = 0; k < 4; k++) oval(56, 82 + k * 9, 1.8, 1.8, YELLOW, 0);
    } else if (pose === 2) { levelled(); stick([62, 86], [40, 96], coat, 8); oval(38, 96, 5, 5, PALE, 2.2); }
    else { sloped(); stick([64, 86], [58, 114], coat, 8); oval(57, 117, 5, 5, PALE, 2.2); }
    profile(64, 54, PALE, true);
    // The white cork helmet of the Africa service, with a feather at the side.
    c.beginPath(); c.moveTo(42, 50); c.lineTo(48, 46); c.quadraticCurveTo(50, 24, 66, 24); c.quadraticCurveTo(84, 26, 84, 48); c.lineTo(92, 56); c.lineTo(82, 54); c.lineTo(48, 50); c.closePath(); fill('#efe6cc', 2.6);
    path([[49, 47], [83, 49]], 1.8); oval(66, 22, 3, 3, '#efe6cc', 2); oval(76, 40, 3, 3, RED, 1.2);
    c.beginPath(); c.moveTo(78, 40); c.quadraticCurveTo(96, 30, 94, 10); c.quadraticCurveTo(86, 22, 76, 36); c.closePath(); fill(INK, 0);
  };
  POSES.forEach((suffix, pose) => at(`italian${suffix}`, () => italian('italian', pose)));
  ['officer', 'tricolore'].forEach((kind) => at(kind, () => italian(kind)));
  // An askari, an Eritrean soldier in Italian service: white uniform, red tarbush, a sash in his battalion's colour.
  ['askari', 'askari2'].forEach((name, i) => POSES.forEach((suffix, pose) => at(name + suffix, () => {
    const skin = SKIN[2 - i];
    sideLegs(pose, WHITE, skin, skin);
    poly([[50, 74], [78, 72], [80, 130], [50, 130]], WHITE);
    c.beginPath(); c.rect(50, 110, 30, 11); fill(i ? BLUE : RED, 2.2);
    if (pose === 2) { levelled(); stick([62, 86], [40, 96], WHITE, 8); oval(38, 96, 5, 5, skin, 2.2); }
    else { sloped(); stick([64, 86], [58, 114], WHITE, 8); oval(57, 117, 5, 5, skin, 2.2); }
    profile(64, 54, skin, false);
    poly([[52, 42], [56, 18], [78, 18], [80, 44]], RED, 2.6);
    path([[68, 18], [84, 24], [86, 40]], 2, BLUE); oval(86, 42, 3, 4, BLUE, 1.4);
  })));
  // A mountain gun, seen from the side.
  at('gun', () => {
    poly([[62, 150], [118, 176], [116, 182], [58, 158]], WOOD, 2.6);
    stick([14, 128], [78, 146], '#4c4c4a', 9); oval(14, 128, 4, 5.5, INK, 0);
    oval(66, 156, 23, 23, '#00000000'); c.beginPath(); c.arc(66, 156, 23, 0, Math.PI * 2); line(5); c.beginPath(); c.arc(66, 156, 23, 0, Math.PI * 2); line(2, WOOD);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; path([[66, 156], [66 + Math.cos(a) * 22, 156 + Math.sin(a) * 22]], 2.2); }
    oval(66, 156, 5, 5, WOOD, 2.2);
  });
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

  paintProps(c, { at, poly, path, oval, stick, fill, line, face, eye, horse, X });

  // --- Saint George, as he rides at the top of the Adwa paintings (the battle fell on his feast day) -----------
  c.save(); c.translate(LUNETTE.x, LUNETTE.y);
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
    const x = CAPTION.x + (i % CAPTION.cols) * CAPTION.w, y = CAPTION.y + Math.floor(i / CAPTION.cols) * CAPTION.h;
    c.font = `44px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK;
    const wide = c.measureText(text).width;
    c.save(); c.translate(x + CAPTION.w / 2, y + CAPTION.h / 2 + 2); if (wide > CAPTION.w - 16) c.scale((CAPTION.w - 16) / wide, 1);
    c.fillText(text, 0, 0); c.restore();
  });
  return canvas;
}
