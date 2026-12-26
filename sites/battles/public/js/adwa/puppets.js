// The people and beasts of Adwa, painted piece by piece on their plates (rig.js says which pieces and where they hang). The manner is
// that of Ethiopian church and history painting: flat colour, a firm black line, patterned borders, large almond eyes. By that
// tradition's rule the Ethiopians face you with both eyes and the enemy is shown side-on with one. These are our own figures.
import { RIGS, ARM, LEG, SOLE } from './rig.js';

const INK = '#1b1512', WHITE = '#f4ecd8', LINEN = '#e6dbc0', RED = '#b8291f', YELLOW = '#e8b530', GREEN = '#2f7a45', BLUE = '#27508f';
const SKIN = ['#7a4a2e', '#8f5a38', '#693d26'], PALE = '#e6b796', KHAKI = '#cdb98a', WOOD = '#6b4423', STEEL = '#a7a7a0', BRASS = '#d9a441';
const HIDE = '#5a3a22', THATCH = '#c98a2b', BAY = '#8a4b2a', DARK = '#3a2a22', DUN = '#b08a5a', CORK = '#efe6cc';

/** Who wears which rig: name, rig, and what tells him from the others of that rig. */
export const CAST = {
  ...Object.fromEntries([0, 1, 2].flatMap((i) => [[`rifle${i}`, ['rifle', { skin: i, head: i }]], [`stripe${i}`, ['rifle', { skin: i, head: (i + 1) % 3, border: [RED, GREEN, RED][i] }]],
    [`spear${i}`, ['spear', { skin: i, head: (i + 2) % 3, border: [null, YELLOW, GREEN][i] }]], [`chief${i}`, ['chief', { skin: i, cape: [RED, GREEN, BLUE][i] }]], [`horse${i}`, ['horse', { skin: i, coat: [BAY, WHITE, DARK][i], cloth: [RED, GREEN, YELLOW][i] }]]])),
  band0: ['rifle', { skin: 1, head: 3 }], band1: ['rifle', { skin: 2, head: 3, border: GREEN }], pennant: ['pennant', { skin: 0, head: 3, border: RED }],
  italian: ['side', {}], askari: ['side', { skin: 2, sash: RED }], askari2: ['side', { skin: 1, sash: BLUE }], officer: ['sabre', { coat: BLUE }], tricolore: ['flag', {}],
  menelik: ['court', { skin: 1, who: 'menelik' }], taytu: ['court', { skin: 1, who: 'taytu' }], priest: ['court', { skin: 2, who: 'priest' }], tabot: ['tablet', { skin: 2 }], woman: ['tablet', { skin: 0, who: 'woman' }], captive: ['side', { bare: true }],
  mule: ['horse', { coat: DUN, pack: true }], gun: ['gun', {}],
};

export function paintPuppets(c, brush, plates, scale) {
  const { poly, path, oval, stick, fill, line, eye, face } = brush;
  const skinOf = (o) => (o.skin === undefined ? PALE : SKIN[o.skin]);
  // A limb hangs from (x, y): its sides and its round end have a line, its top has none, so that it grows out of what it hangs from.
  const limb = (x, y, long, a, b, colour, w = 2.8) => {
    c.beginPath(); c.arc(x, y, a / 2 - w / 2 + 0.3, 0, Math.PI * 2); c.fillStyle = colour; c.fill();
    c.beginPath(); c.moveTo(x - a / 2, y); c.lineTo(x - b / 2, y + long); c.arc(x, y + long, b / 2, Math.PI, 0, true); c.lineTo(x + a / 2, y); c.fillStyle = colour; c.fill(); line(w);
  };
  // A border woven in the old way: a band of colour with a row of small diamonds.
  const woven = (x0, y0, x1, y1, deep, colour) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7)), dx = (x1 - x0) / n, dy = (y1 - y0) / n;
    poly([[x0, y0], [x1, y1], [x1, y1 + deep], [x0, y0 + deep]], colour, 1.8);
    for (let k = 0; k < n; k++) { const x = x0 + dx * (k + 0.5), y = y0 + dy * (k + 0.5) + deep / 2, r = deep * 0.27; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.closePath(); c.fillStyle = colour === YELLOW ? RED : YELLOW; c.fill(); }
  };
  const shape = (draw, colour, w = 3) => { c.beginPath(); draw(); c.closePath(); fill(colour, w); };

  // --- arms, legs and weapons ----------------------------------------------------------------------------------
  const upperArm = (p, cloth) => limb(p.at[0], p.at[1], ARM, 13, 11, cloth);
  const forearm = (p, skin, cuff) => {
    const [x, y] = p.at; limb(x, y, ARM - 3, 9.4, 8, skin);
    if (cuff) { c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fillStyle = cuff; c.fill(); poly([[x - 5.6, y], [x + 5.6, y], [x + 5, y + 8], [x - 5, y + 8]], cuff, 0); path([[x - 5.8, y], [x - 5, y + 8], [x + 5, y + 8], [x + 5.8, y]], 2.6); }
    oval(x, y + ARM, 5.6, 5.2, skin, 2.4); path([[x - 4, y + ARM + 1], [x + 1, y + ARM + 2.4]], 1.4);
  };
  const thigh = (p, cloth) => limb(p.at[0], p.at[1], LEG, 16, 13, cloth);
  // The foot points the way he faces, bare or shod.
  const shin = (p, cloth, { skin = null, shoe = null, wrap = null }) => {
    const [x, y] = p.at, foot = SOLE - y;
    if (skin) limb(x + 1, y + 4, foot - 5, 8.5, 7, skin, 2.6);
    shape(() => { c.moveTo(x + 5, y + foot - 5); c.quadraticCurveTo(x + 8, y + foot + 5.4, x + 2, y + foot + 5.4); c.lineTo(x - 12, y + foot + 5.4); c.quadraticCurveTo(x - 17, y + foot + 4, x - 13, y + foot + 0.6); c.quadraticCurveTo(x - 6, y + foot - 0.6, x - 4, y + foot - 6); }, shoe || skin, 2.4);
    if (skin) for (const k of [0, 1]) path([[x - 12 + k * 3.4, y + foot + 1.6], [x - 11.4 + k * 3.4, y + foot + 4.6]], 1.1);
    const down = skin && !wrap ? 15 : foot - 6;
    limb(x, y, down, 13, skin && !wrap ? 14 : 10, cloth); if (wrap) { poly([[x - 6, y + 9], [x + 6, y + 9], [x + 5, y + foot - 3], [x - 5, y + foot - 3]], wrap, 2.4); for (let k = 0; k < 3; k++) path([[x - 5.4, y + 12 + k * 4], [x + 5.2, y + 9.6 + k * 4]], 1.2); }
  };
  // A rifle standing on its butt; the trigger side is on the left, which is underneath once it is levelled.
  const rifle = (p, bayonet) => {
    const [x, y] = p.at;
    if (bayonet) poly([[x - 2.6, y - 78], [x - 1.4, y - 108], [x + 0.2, y - 78]], STEEL, 1.8);
    stick([x + 0.6, y - 26], [x + 0.6, y - 92], STEEL, 2.6);
    shape(() => { c.moveTo(x - 3.4, y - 66); c.lineTo(x + 3.4, y - 66); c.lineTo(x + 3.8, y - 4); c.quadraticCurveTo(x + 4.6, y + 10, x + 5.6, y + 34); c.lineTo(x - 6.6, y + 35); c.quadraticCurveTo(x - 5, y + 8, x - 4, y - 8); }, WOOD, 2.4);
    for (const d of [-60, -40]) path([[x - 3.4, y + d], [x + 3.4, y + d]], 2.6, BRASS);
    poly([[x - 1.6, y - 20], [x + 4.4, y - 20], [x + 4.6, y - 6], [x - 1.4, y - 6]], STEEL, 1.8); path([[x + 4, y - 11], [x + 9, y - 8]], 2.4);
    c.beginPath(); c.moveTo(x - 4, y - 8); c.quadraticCurveTo(x - 10, y - 2, x - 4.4, y + 3); line(1.8);
  };
  const spear = (p) => {
    const [x, y] = p.at; stick([x, y + 72], [x, y - 76], WOOD, 3.2);
    poly([[x, y - 102], [x + 6.4, y - 84], [x + 1.6, y - 70], [x - 1.6, y - 70], [x - 6.4, y - 84]], STEEL, 2.2); path([[x, y - 98], [x, y - 74]], 1.2);
    for (const d of [-68, -63]) path([[x - 2.4, y + d], [x + 2.4, y + d]], 2, BRASS); poly([[x - 2, y + 66], [x + 2, y + 66], [x, y + 75]], STEEL, 1.6);
  };
  // The shotel, the sickle-shaped sword of the highlands.
  const shotel = (p) => {
    const [x, y] = p.at;
    shape(() => { c.moveTo(x - 2.4, y - 8); c.bezierCurveTo(x + 6, y - 44, x - 18, y - 66, x - 53, y - 48); c.bezierCurveTo(x - 24, y - 56, x - 4, y - 38, x - 8, y - 6); }, STEEL, 2.4);
    c.beginPath(); c.moveTo(x - 4, y - 14); c.bezierCurveTo(x + 1, y - 42, x - 18, y - 58, x - 40, y - 54); line(1.1);
    stick([x, y + 10], [x - 4, y - 8], WOOD, 4.4); oval(x + 0.6, y + 11, 3.4, 3, BRASS, 1.8); stick([x - 10, y - 7], [x + 2.6, y - 8.6], BRASS, 2.4);
  };
  const shield = (x, y, r) => {
    oval(x, y, r, r, HIDE, 2.8); oval(x, y, r * 0.74, r * 0.74, '#6d4a2c', 0); c.beginPath(); c.arc(x, y, r * 0.74, 0, Math.PI * 2); line(1.8, BRASS); c.beginPath(); c.arc(x, y, r * 0.42, 0, Math.PI * 2); line(1.8, BRASS);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; oval(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, 1.6, 1.6, BRASS, 0.8); }
    oval(x, y, r * 0.2, r * 0.2, YELLOW, 1.6);
  };

  // --- bodies and heads ----------------------------------------------------------------------------------------
  // The shamma, a white cotton wrap thrown over the left shoulder, over a tunic held by a belt of cartridges.
  const wrapped = (o) => {
    shape(() => { c.moveTo(44, 80); c.quadraticCurveTo(64, 73, 84, 80); c.quadraticCurveTo(90, 104, 93, 142); c.quadraticCurveTo(64, 150, 34, 142); c.quadraticCurveTo(37, 104, 44, 80); }, WHITE);
    for (const [a, b] of [[44, 42], [56, 55], [72, 74], [84, 87]]) path([[a, 122], [b, 140]], 1.4);
    poly([[39.6, 111], [89, 109], [89.6, 116], [39, 118.6]], WOOD, 2); for (let k = 0; k < 9; k++) path([[43.4 + k * 5.3, 112.2 - k * 0.2], [43.4 + k * 5.3, 117 - k * 0.24]], 2, BRASS);
    shape(() => { c.moveTo(84, 80); c.quadraticCurveTo(74, 75, 62, 76); c.quadraticCurveTo(52, 98, 35.4, 122); c.lineTo(34.4, 141); c.quadraticCurveTo(66, 122, 87, 92); }, WHITE, 2.4);
    path([[76, 78], [42, 128]], 1.5); path([[69, 77], [38, 124]], 1.2); path([[83, 88], [56, 121]], 1.2);
    if (o.border) woven(34.4, 134.6, 93, 134.6, 8.4, o.border);
    path([[56, 76], [64, 88], [72, 76]], 2);
  };
  const caped = (o) => {
    wrapped({ border: YELLOW });
    shape(() => { c.moveTo(40, 78); c.quadraticCurveTo(64, 70, 88, 78); c.lineTo(99, 122); c.lineTo(88, 116); c.lineTo(78, 128); c.lineTo(64, 118); c.lineTo(50, 128); c.lineTo(40, 116); c.lineTo(29, 122); }, o.cape);
    path([[31, 116], [40, 110], [50, 121.6], [64, 112], [78, 121.6], [88, 110], [97, 116]], 2, YELLOW);
    for (let row = 0; row < 2; row++) for (let k = -3; k <= 3; k++) { const x = 64 + k * (8 + row * 1.6), y = 86 + row * 13 + Math.abs(k) * 1.6; poly([[x - 2.6, y], [x, y - 3], [x + 2.6, y], [x, y + 3]], YELLOW, 0); }
    path([[42, 78], [64, 94], [86, 78]], 2.4); oval(64, 95, 4, 4, YELLOW, 1.8);
  };
  const HAIR = [() => oval(64, 41, 19, 17.6, INK, 0), () => oval(64, 42, 17, 15, INK, 0), () => { for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; oval(64 + Math.cos(a) * 15, 43 + Math.sin(a) * 13, 5.4, 5.4, INK, 0); } }, () => oval(64, 41.4, 18, 17, INK, 0)];
  const headFront = (o) => {
    const skin = skinOf(o), style = o.head || 0; HAIR[style]();
    for (const k of [-1, 1]) oval(64 + k * 14, 50, 2.8, 4, skin, 2);
    face(64, 47, 1, skin, { hair: false, band: style === 3 ? WHITE : null });
    if (style === 1) { c.beginPath(); c.moveTo(52, 53); c.quadraticCurveTo(64, 74, 76, 53); c.quadraticCurveTo(64, 63, 52, 53); c.fillStyle = INK; c.fill(); }
    if (style === 2) { path([[58, 57], [64, 55.6], [70, 57]], 2.4); }
    if (style !== 3) { c.beginPath(); c.moveTo(50.4, 41); c.quadraticCurveTo(64, 27, 77.6, 41); c.quadraticCurveTo(64, 34, 50.4, 41); c.fillStyle = INK; c.fill(); }
    path([[58, 73], [70, 73]], 1.8, YELLOW); // the baptismal cord, the mateb
  };
  const headChief = (o) => {
    const mane = [];
    for (let k = 0; k < 30; k++) { const a = Math.PI * 0.94 + (k / 29) * Math.PI * 1.12, r = k % 2 ? 31 : 21; mane.push([64 + Math.cos(a) * r, 46 + Math.sin(a) * r * 1.1]); }
    poly([[44, 52], ...mane, [84, 52]], THATCH, 2.4);
    for (let k = 1; k < 30; k += 3) { const a = Math.PI + (k / 30) * Math.PI; path([[64 + Math.cos(a) * 18, 46 + Math.sin(a) * 19], [64 + Math.cos(a) * 26, 46 + Math.sin(a) * 28]], 1.2); }
    face(64, 47, 1, skinOf(o), { hair: false, band: o.cape }); c.beginPath(); c.moveTo(53, 54); c.quadraticCurveTo(64, 72, 75, 54); c.quadraticCurveTo(64, 62, 53, 54); c.fillStyle = INK; c.fill();
    oval(64, 36.6, 2.6, 2.6, YELLOW, 1.4);
  };
  // A head seen from the side: one eye.
  const profile = (skin, moustache) => {
    const x = 58, y = 54;
    poly([[x + 1, y + 10], [x + 12, y + 10], [x + 13, y + 24], [x - 1, y + 24]], skin, 2.4);
    shape(() => { c.moveTo(x + 14, y - 14); c.quadraticCurveTo(x - 10, y - 16, x - 11, y - 2); c.lineTo(x - 17, y + 5); c.lineTo(x - 11, y + 7); c.lineTo(x - 10, y + 13); c.quadraticCurveTo(x - 4, y + 18, x + 8, y + 14); c.quadraticCurveTo(x + 20, y + 6, x + 14, y - 14); }, skin, 2.6);
    eye(x - 4, y - 1, 0.95, -1.2); path([[x - 11, y - 7], [x - 1, y - 8.4]], 2.1); oval(x + 9, y + 2, 2.6, 4, skin, 1.8);
    if (moustache) { shape(() => { c.moveTo(x - 15, y + 8.5); c.quadraticCurveTo(x - 6, y + 4.6, x + 1, y + 10.6); c.quadraticCurveTo(x - 7, y + 10, x - 15, y + 8.5); }, INK, 1.4); } else path([[x - 10, y + 10], [x - 5, y + 10]], 1.8);
  };
  const headSide = (o) => {
    profile(skinOf(o), !o.sash);
    if (o.sash) { poly([[45, 43], [49, 17], [73, 17], [75, 45]], RED, 2.6); path([[46, 40], [75, 42]], 1.4); path([[48.6, 19.6], [73, 19.6]], 1.2); return; }
    // The white cork helmet of the Africa service.
    shape(() => { c.moveTo(34, 51); c.lineTo(42, 46); c.quadraticCurveTo(44, 24, 60, 24); c.quadraticCurveTo(78, 26, 78, 48); c.lineTo(88, 58); c.lineTo(76, 54.6); c.lineTo(42, 50.6); }, CORK, 2.6);
    path([[43, 46.6], [77.6, 49]], 2.2); path([[60, 25], [59, 46]], 1.2); oval(60, 22, 3, 3, CORK, 2); oval(70, 40, 3.2, 3.2, RED, 1.2); oval(70, 40, 1.2, 1.2, WHITE, 0); path([[46, 50], [46, 66], [52, 69]], 1.2);
  };
  const jacket = (o) => {
    const coat = o.coat || (o.sash ? WHITE : KHAKI);
    shape(() => { c.moveTo(52, 80); c.quadraticCurveTo(66, 73, 79, 80); c.quadraticCurveTo(83, 104, 81, 138); c.lineTo(48, 138); c.quadraticCurveTo(44, 104, 52, 80); }, coat);
    path([[50, 84], [48.6, 112]], 1.4); for (let k = 0; k < 4; k++) oval(52.6 - k * 0.8, 87 + k * 8, 1.7, 1.7, BRASS, 0.8);
    if (o.sash) { poly([[46.4, 107], [82, 107], [82, 119], [46.6, 119]], o.sash, 2.2); path([[47, 111], [82, 111]], 1.1); path([[47, 115], [82, 115]], 1.1); path([[74, 80], [47, 108]], 4.6); path([[74, 80], [47, 108]], 2.2, WOOD); return; }
    path([[56, 86], [64, 86], [64, 95], [56, 95], [56, 86]], 1.3); poly([[46.4, 113], [82, 113], [82, 120], [46.6, 120]], WOOD, 2); poly([[50, 110.6], [58, 110.6], [58, 122], [50, 122]], HIDE, 1.8);
    if (!o.coat) stick([76, 80], [49, 116], BLUE, 6); else { path([[54, 84], [76, 84]], 2.4, YELLOW); oval(76, 81, 5, 2.6, YELLOW, 1.6); }
  };
  const robe = (colour, trim, o = {}) => {
    shape(() => { c.moveTo(45, 86); c.quadraticCurveTo(64, 80, 83, 86); c.lineTo(o.wide ? 94 : 91, 180); c.quadraticCurveTo(64, 185, o.wide ? 34 : 37, 180); }, colour);
    for (const k of [-1, 1]) path([[64 + k * 12, 130], [64 + k * 17, 172]], 1.4); woven(o.wide ? 34.6 : 37.6, 169, o.wide ? 93.4 : 90.4, 169, 9.6, trim);
  };
  const cross = (p) => {
    const [x, y] = p.at; stick([x, y + 72], [x, y - 60], WOOD, 3.2);
    poly([[x, y - 102], [x + 15, y - 80], [x, y - 58], [x - 15, y - 80]], YELLOW, 2.4); poly([[x, y - 92], [x + 7, y - 80], [x, y - 68], [x - 7, y - 80]], RED, 1.6); path([[x, y - 100], [x, y - 60]], 1.8); path([[x - 13, y - 80], [x + 13, y - 80]], 1.8);

  };
  const umbrella = (colour) => {
    stick([102, 184], [102, 34], WOOD, 3.2);
    shape(() => { c.moveTo(12, 44); c.quadraticCurveTo(62, -34, 112, 44); }, colour);
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(62 + k * 14, 44); c.quadraticCurveTo(62 + k * 11, 20, 62 + k * 1.5, 6); line(1.5); }
    c.beginPath(); c.moveTo(18, 35); c.quadraticCurveTo(62, 22, 106, 35); line(3.2, YELLOW);
    for (let k = -4; k <= 4; k++) oval(62 + k * 11.4, 48, 3.6, 4, YELLOW, 1.6); oval(62, 4, 4, 4, YELLOW, 1.8);
  };
  // A cape of black silk with gold work for the emperor, blue for the empress, a stole for a priest.
  const cape = (o) => {
    const colour = o.who === 'menelik' ? INK : o.who === 'taytu' ? BLUE : RED;
    if (o.who === 'priest') { for (const k of [-1, 1]) { poly([[64 + k * 5, 86], [64 + k * 15, 85], [64 + k * 19, 146], [64 + k * 8, 146]], YELLOW, 2); for (let n = 0; n < 5; n++) oval(64 + k * (10.6 + n * 0.6), 95 + n * 11, 2.2, 2.2, RED, 0.8); } return; }
    shape(() => { c.moveTo(41, 85); c.quadraticCurveTo(64, 77, 87, 85); c.lineTo(100, 142); c.lineTo(80, 134); c.lineTo(72, 146); c.lineTo(64, 104); c.lineTo(56, 146); c.lineTo(48, 134); c.lineTo(28, 142); }, colour, 3);
    c.beginPath(); c.moveTo(43.4, 87); c.lineTo(32, 136); c.lineTo(48, 129); c.lineTo(54.6, 139); c.lineTo(63, 98); c.moveTo(84.6, 87); c.lineTo(96, 136); c.lineTo(80, 129); c.lineTo(73.4, 139); c.lineTo(65, 98); line(2, YELLOW);
    for (const k of [-1, 1]) for (let n = 0; n < 4; n++) { const x = 64 + k * (13 + n * 4), y = 94 + n * 11; poly([[x - 3, y], [x, y - 3.6], [x + 3, y], [x, y + 3.6]], YELLOW, 0); }
    oval(64, 89, 4.6, 4.6, YELLOW, 1.8); oval(64, 89, 1.8, 1.8, RED, 0);
  };
  const headCourt = (o) => {
    const skin = skinOf(o);
    if (o.who === 'taytu') {
      oval(64, 46, 18, 18, INK, 0); face(64, 51, 1, skin, { hair: false });
      c.beginPath(); c.moveTo(50, 46); c.quadraticCurveTo(64, 28, 78, 46); c.quadraticCurveTo(64, 38, 50, 46); c.fillStyle = INK; c.fill(); for (let k = -3; k <= 3; k++) path([[64 + k * 4.2, 31 + Math.abs(k)], [64 + k * 5, 40 + Math.abs(k)]], 1.1, '#6a584c');
      poly([[47, 41], [49, 30], [56, 35], [64, 25], [72, 35], [79, 30], [81, 41], [64, 36.4]], YELLOW, 2.2); oval(64, 33, 2.2, 2.2, RED, 1); for (const k of [-1, 1]) oval(64 + k * 14.6, 62, 2.6, 3.4, YELLOW, 1.4); return;
    }
    face(64, 51, 1, skin, { hair: false }); c.beginPath(); c.moveTo(51, 57); c.quadraticCurveTo(64, 82, 77, 57); c.quadraticCurveTo(64, 68.6, 51, 57);
    if (o.who === 'menelik') {
      c.fillStyle = INK; c.fill(); poly([[46, 42], [44, 23], [54, 31], [64, 18], [74, 31], [84, 23], [82, 42]], YELLOW, 2.6); path([[46, 38], [82, 38]], 1.4);
      oval(64, 34, 3, 3, RED, 1.4); for (const k of [-1, 1]) oval(64 + k * 10.6, 35, 2.4, 2.4, GREEN, 1.2); path([[64, 18], [64, 9]], 2.6); path([[59.6, 12.6], [68.4, 12.6]], 2.6);
    } else { c.fillStyle = '#efe9da'; c.fill(); line(1.6); c.beginPath(); c.ellipse(64, 34, 20, 12.6, 0, 0, Math.PI * 2); fill(WHITE, 2.6); path([[48, 30], [78, 40]], 1.6); path([[46, 36], [70, 44]], 1.6); path([[56, 23.6], [82, 32]], 1.4); }
  };

  // --- horses, shown side-on, facing left ----------------------------------------------------------------------
  const beast = {
    body(o) {
      const dark = o.coat === WHITE ? LINEN : INK; oval(68, 122, 41, 17.4, o.coat); path([[36, 128], [60, 137], [90, 134]], 1.3);
      if (o.pack) return;
      poly([[46, 106], [88, 106], [91, 136], [44, 136]], o.cloth, 2.6); woven(45, 126, 90, 126, 8, o.cloth === YELLOW ? RED : BLUE); poly([[52, 101], [80, 101], [84, 109], [48, 109]], HIDE, 2.2);
    },
    neck(o) {
      const dark = o.coat === WHITE ? LINEN : INK;
      shape(() => { c.moveTo(28, 124); c.quadraticCurveTo(20, 100, 22, 82); c.lineTo(38, 74); c.quadraticCurveTo(50, 90, 58, 112); c.quadraticCurveTo(44, 134, 28, 124); }, o.coat);
      if (!o.pack) { shape(() => { c.moveTo(36, 72); c.quadraticCurveTo(54, 82, 60, 112); c.lineTo(50, 108); c.lineTo(50, 98); c.lineTo(44, 98); c.lineTo(44, 88); c.lineTo(37, 88); }, dark, 2); }
      shape(() => { c.moveTo(35, 70); c.lineTo(24, 68); c.quadraticCurveTo(10, 82, 3, 95); c.quadraticCurveTo(3, 104, 10, 104); c.quadraticCurveTo(24, 98, 35, 92); }, o.coat);
      poly(o.pack ? [[30, 70], [26, 54], [36, 70]] : [[29, 70], [31, 57], [37, 71]], o.coat, 2.4); eye(22, 80, 0.8); oval(7.4, 97, 1.7, 1.7, INK, 0); path([[7, 101], [14, 99]], 1.4);
      path([[12, 92], [18, 100]], 2.6, RED); path([[12, 92], [30, 74]], 2.2, RED); path([[15, 98], [40, 110], [57, 112]], 1.8, RED); for (const k of [0, 1, 2]) oval(33 + k * 4, 116 - k * 1.4 + (k === 1 ? 3 : 0), 2.4, 2.8, YELLOW, 1.2);
    },
    hindA(o, p) { limb(p.at[0], p.at[1], LEG, 18, 9, o.coat); },
    shankA(o, p) { const [x, y] = p.at; limb(x, y, 20, 8.6, 7.4, o.coat); poly([[x - 4.4, y + 19], [x + 4.4, y + 19], [x + 5, y + 27], [x - 7, y + 27]], INK, 1.6); },
    tail(o, p) { const [x, y] = p.at; shape(() => { c.moveTo(x - 4, y - 2); c.quadraticCurveTo(x + 16, y, x + 14, y + 48); c.quadraticCurveTo(x + 2, y + 30, x - 5, y + 6); }, o.coat === WHITE ? LINEN : INK, 2.2); },
    rider(o) {
      if (o.pack) { poly([[42, 84], [68, 76], [92, 84], [96, 120], [40, 120]], WHITE); path([[56, 80], [56, 120]], 3, WOOD); path([[79, 80], [79, 120]], 3, WOOD); poly([[46, 70], [88, 70], [86, 82], [48, 82]], WOOD, 2.4); return; }
      const skin = skinOf(o); poly([[57, 118], [74, 118], [70, 152], [59, 152]], WHITE, 2.6); limb(65, 150, 9, 7, 6.6, skin, 2.4); oval(61, 163, 8.4, 4, skin, 2.4);
      shape(() => { c.moveTo(47, 70); c.quadraticCurveTo(65, 63, 84, 70); c.quadraticCurveTo(89, 98, 88, 122); c.lineTo(43, 122); c.quadraticCurveTo(42, 96, 47, 70); }, WHITE); path([[49, 72], [82, 118]], 2); path([[56, 72], [85, 108]], 1.3); woven(43, 113, 88, 113, 8, o.cloth === YELLOW ? GREEN : RED);
      path([[57, 67], [65, 78], [73, 67]], 2); shield(48, 97, 15.6);
    },
    face(o) { if (o.pack) return; const skin = skinOf(o); oval(65, 36, 17.6, 16, INK, 0); face(65, 42, 0.92, skin, { hair: false, band: o.skin === 1 ? WHITE : null }); if (o.skin !== 1) { c.beginPath(); c.moveTo(52, 36); c.quadraticCurveTo(65, 23, 78, 36); c.quadraticCurveTo(65, 30, 52, 36); c.fillStyle = INK; c.fill(); } },
    spear(o) { if (o.pack) return; const skin = skinOf(o); stick([92, 178], [92, 24], WOOD, 3.2); poly([[92, 0], [98.4, 16], [93.6, 30], [90.4, 30], [85.6, 16]], STEEL, 2.2); limb(82, 76, 18, 11, 9.6, WHITE); stick([83.6, 95], [91, 98], skin, 6); oval(92, 98, 5.4, 5, skin, 2.2); },
  };
  const cannon = {
    body() {
      poly([[60, 152], [70, 150], [118, 181], [112, 186], [58, 164]], WOOD, 2.6); path([[74, 158], [112, 182]], 1.3);
      shape(() => { c.moveTo(8, 126); c.lineTo(70, 143); c.quadraticCurveTo(82, 148, 78, 154); c.quadraticCurveTo(72, 158, 64, 153); c.lineTo(5, 135); }, '#55544f', 2.6);
      oval(6.8, 130.4, 3.2, 5, INK, 0); for (const u of [0.2, 0.55, 0.85]) path([[8 + 60 * u, 126 + 17 * u], [5 + 58 * u, 135 + 18 * u]], 2, BRASS);
    },
    neck() {
      c.beginPath(); c.arc(66, 158, 24, 0, Math.PI * 2); line(6.4); c.beginPath(); c.arc(66, 158, 24, 0, Math.PI * 2); line(3, WOOD);
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; stick([66, 158], [66 + Math.cos(a) * 22.6, 158 + Math.sin(a) * 22.6], WOOD, 1.8); } oval(66, 158, 6, 6, WOOD, 2.4); oval(66, 158, 2, 2, STEEL, 1);
    },
  };

  // --- which picture each rig's pieces get ---------------------------------------------------------------------
  const front = {
    body: wrapped, head: headFront, armR: (o, p) => upperArm(p, WHITE), foreR: (o, p) => forearm(p, skinOf(o)), thighA: (o, p) => thigh(p, WHITE), shinA: (o, p) => shin(p, WHITE, { skin: skinOf(o) }), tool: (o, p) => rifle(p),
    x1: (o, p) => shield(p.at[0], p.at[1] + 6, 17), x2: (o, p) => { const [x, y] = p.at; shape(() => { c.moveTo(x - 8, y - 3); c.lineTo(x + 6, y); c.quadraticCurveTo(x + 15, y + 28, x + 14, y + 56); c.lineTo(x - 7, y + 56); }, LINEN, 2.6); woven(x - 7, y + 48, x + 13.6, y + 48, 8, o.border || o.cape || BLUE); path([[x + 1, y + 6], [x + 5, y + 46]], 1.3); },
  };
  const side = {
    body: jacket, head: headSide, armR: (o, p) => upperArm(p, o.coat || (o.sash ? WHITE : KHAKI)), foreR: (o, p) => forearm(p, skinOf(o), o.coat || (o.sash ? WHITE : KHAKI)), thighA: (o, p) => thigh(p, o.sash ? WHITE : KHAKI),
    shinA: (o, p) => (o.sash ? shin(p, WHITE, { skin: skinOf(o) }) : shin(p, KHAKI, { shoe: INK, wrap: o.coat ? INK : CORK })), tool: (o, p) => { if (!o.bare) rifle(p, true); },
    x2: (o, p) => { const [x, y] = p.at; if (o.bare) return; if (o.coat) { stick([x - 4, y], [x + 8, y + 22], INK, 3.4); return; } poly([[x - 10, y - 2], [x + 9, y - 2], [x + 8, y + 18], [x - 8, y + 18]], o.sash ? HIDE : LINEN, 2.2); path([[x - 9.4, y + 6], [x + 8.6, y + 6]], 1.4); },
    x3: (o, p) => {
      const [x, y] = p.at; if (o.sash) { c.beginPath(); c.moveTo(x - 9, y - 10); c.quadraticCurveTo(x + 8, y - 10, x + 9, y + 12); line(2.6, INK); c.beginPath(); c.moveTo(x - 9, y - 10); c.quadraticCurveTo(x + 8, y - 10, x + 9, y + 12); line(1.4, BLUE); poly([[x + 6.4, y + 10], [x + 11.6, y + 10], [x + 13, y + 24], [x + 5, y + 24]], BLUE, 1.6); return; }
      for (const [dx, dy, w] of [[20, -14, 9], [14, -22, 8], [21, -3, 8]]) shape(() => { c.moveTo(x - 2, y + 11); c.quadraticCurveTo(x + dx - w, y + dy + 14, x + dx, y + dy); c.quadraticCurveTo(x + dx + 2, y + dy + 14, x + 3, y + 13); }, INK, 1);
    },
  };
  const band = (colour, k) => (o, p) => { const [x, y] = p.at; shape(() => { c.moveTo(x - 1, y - 20); c.lineTo(x + 24, y - 20); c.lineTo(x + 24, y + 20); c.lineTo(x - 1, y + 20); }, colour, 0); path([[x - 1, y - 20], [x + 24, y - 20]], 2.6); path([[x - 1, y + 20], [x + 24, y + 20]], 2.6); if (k === 2) path([[x + 24, y - 20], [x + 24, y + 20]], 2.6); if (!k) path([[x - 1, y - 20], [x - 1, y + 20]], 2.6); };
  const staff = (p, up, down) => { const [x, y] = p.at; stick([x, y + down], [x, y - up], WOOD, 3.2); poly([[x, y - up - 9], [x + 4, y - up], [x, y - up + 5], [x - 4, y - up]], YELLOW, 1.8); };
  const flutter = (colour) => (o, p) => { const [x, y] = p.at; poly([[x - 1, y - 8.4], [x + 54, y], [x - 1, y + 8.4]], colour, 2.4); };
  const gown = { ...front, head: headCourt, x2: cape, body: (o) => robe(o.who === 'priest' ? BLUE : WHITE, o.who === 'taytu' ? RED : o.who === 'priest' ? WHITE : GREEN, { wide: o.who === 'taytu' }), armR: (o, p) => upperArm(p, o.who === 'priest' ? BLUE : WHITE), foreR: (o, p) => forearm(p, skinOf(o), o.who === 'priest' ? BLUE : WHITE), tool: (o, p) => { if (o.who === 'priest') cross(p); }, x1: (o) => { if (o.who !== 'priest') umbrella(o.who === 'taytu' ? GREEN : RED); } };
  const PIECES = {
    rifle: front, spear: { ...front, tool: (o, p) => spear(p), x1: (o, p) => shield(p.at[0], p.at[1], 20.6) }, chief: { ...front, body: caped, head: headChief, tool: (o, p) => shotel(p), x1: (o, p) => shield(p.at[0], p.at[1], 20.6) },
    pennant: { ...front, tool: (o, p) => staff(p, 100, 58), x1: flutter(RED), x2: flutter(YELLOW), x3: flutter(GREEN) },
    side, sabre: { ...side, tool: (o, p) => { const [x, y] = p.at; shape(() => { c.moveTo(x - 2, y - 8); c.quadraticCurveTo(x + 4, y - 44, x - 8, y - 72); c.quadraticCurveTo(x - 4, y - 40, x - 6, y - 8); }, STEEL, 2); stick([x, y + 8], [x - 3, y - 7], WOOD, 4); c.beginPath(); c.arc(x - 2, y, 9, 1.2, 4.4); line(4); c.beginPath(); c.arc(x - 2, y, 9, 1.2, 4.4); line(2, YELLOW); } },
    flag: { ...side, tool: (o, p) => staff(p, 110, 57), x1: band(GREEN, 0), x2: band(WHITE, 1), x3: band(RED, 2) },
    court: gown, tablet: { ...front, body: (o) => { if (!o.who) { robe(RED, YELLOW); return; } robe(WHITE, GREEN); path([[52, 88], [80, 150]], 2); path([[60, 86], [87, 132]], 1.4); }, armR: (o, p) => upperArm(p, o.who ? WHITE : RED), foreR: (o, p) => forearm(p, skinOf(o), o.who ? null : RED), head: (o) => { if (o.who) { headFront({ ...o, head: 0 }); return; } face(64, 51, 1, skinOf(o), { hair: false }); c.beginPath(); c.moveTo(51, 57); c.quadraticCurveTo(64, 80, 77, 57); c.quadraticCurveTo(64, 68, 51, 57); c.fillStyle = '#efe9da'; c.fill(); line(1.6); poly([[47, 42], [81, 42], [79, 34], [49, 34]], WHITE, 2.4); },
      // The altar tablet, carried on the head under rich cloth; or a woman's water jar.
      x1: (o) => { if (o.who) { oval(64, 24, 15.6, 15, '#8a3b22'); oval(64, 8.6, 8, 3.6, '#8a3b22', 2.4); path([[50, 20], [78, 20]], 2.2, YELLOW); path([[49.4, 27], [78.6, 27]], 2.2, YELLOW); for (let k = -2; k <= 2; k++) oval(64 + k * 5.4, 23.6, 1.4, 1.4, WHITE, 0); return; } poly([[32, 40], [96, 40], [100, 22], [28, 22]], RED); poly([[38, 22], [90, 22], [87, 11], [41, 11]], YELLOW, 2.4); for (let k = -2; k <= 2; k++) oval(64 + k * 13, 31, 3.2, 3.2, YELLOW, 1.4); path([[44, 16.6], [84, 16.6]], 1.6, RED); } },
    horse: beast, gun: cannon,
  };


  for (const [name, [kind, o]] of Object.entries(CAST)) {
    const [px, py] = plates[name], rig = RIGS[kind];
    for (const [part, p] of Object.entries(rig.parts)) {
      if (p.like || !PIECES[kind][part]) continue;
      c.save(); c.translate(px, py); c.scale(scale, scale); c.translate(p.spot[0], p.spot[1]);
      c.beginPath(); c.rect(0.5, 0.5, p.box[2] - 1, p.box[3] - 1); c.clip(); c.translate(-(p.at[0] + p.box[0]), -(p.at[1] + p.box[1]));
      PIECES[kind][part](o, p); c.restore();
    }
  }
}
