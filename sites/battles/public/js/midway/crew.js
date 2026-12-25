// The people of the picture: deck hands, gunners and flyers of both navies and the Marines on the island, carved in parts so that
// one body can wear any hat (engine/anatomy.js has the shapes every battle shares, engine/bones.js bends them). Colours in the
// carving are names of dyes; LOOKS says what each dye is for each kind of man.
import { BONE as B } from '../engine/bones.js';
import { TRUNK, anatomy, span } from '../engine/anatomy.js';

export const SLOTS = ['shirt', 'trousers', 'shoe', 'belt', 'hat', 'band', 'vest', 'skin', 'hair', 'steel', 'white', 'black', 'brass', 'gaiter', 'wood', 'red', 'trim'];
export const MAT = { cloth: 0, steel: 1, face: 2, skin: 3, leather: 4, hair: 5, vest: 6, wood: 7, plain: 8 };
export const TOOL = { none: 0, flag: 1, hose: 2, shell: 3, cap: 4, glass: 5, broom: 6, spanner: 7 };
const { is, of, small, pack, tool, both, trunkRings, hand, face, framed, shop } = anatomy(SLOTS, MAT), { sin, cos, PI } = Math, H = B.head;
const SHIRT = of('shirt', 'cloth'), LEG = of('trousers', 'cloth'), SHOE = of('shoe', 'leather'), BELT = of('belt', 'leather'), HAT = of('hat', 'cloth'), HELM = of('hat', 'steel'), BAND = of('band', 'cloth'), VEST = of('vest', 'vest'), SKIN = of('skin', 'skin'), HAIR = of('hair', 'hair'), WHITE = of('white', 'cloth'), BLACK = of('black', 'leather'), BRASS = of('brass', 'steel'), TRIM = of('trim', 'cloth');

const sleeve = (m, i, colour, rolled) => {
  const R = B.armL + i, F = B.foreL + i;
  m.round([[0, -5.4, 0, 2.0, 2.8], [0, -3.6, 0, 4.3, 4.7], [0, 0, 0, 5.3, 5.7], [0, 9, 0, 5.0, 5.3], [0, 17, 0, 4.7, 4.9], [0, 21.5, 0, 4.5, 4.7]], 12, colour, R, { foot: true });
  if (rolled) { m.round([[0, -4, 0, 4.4, 4.6], [0, -1, 0.4, 5.0, 5.3], [0, 2.4, 0, 4.8, 5.0], [0, 2.8, 0, 3.6, 3.8]], 11, colour, F); m.round([[0, 1.6, 0, 3.8, 4.0], [0, 7, 0, 3.7, 3.9], [0, 13, 0, 2.9, 3.1], [0, 19, 0, 2.2, 2.6]], 10, SKIN, F); }
  else m.round([[0, -3, 0, 4.4, 4.6], [0, 0, 0.6, 4.7, 5.1], [0, 6, 0, 4.4, 4.7], [0, 12, 0, 3.9, 4.2], [0, 15.6, 0, 3.6, 3.9], [0, 16, 0, 4.0, 4.3], [0, 18.8, 0, 3.8, 4.1]], 11, colour, F, { cap: true });
  hand(m, F, SKIN);
};
const shoe = (m, i, high) => {
  const N = B.shinL + i, foot = B.footL + i; if (high) m.round([[0, 6, 0, 5.4, 6.0], [0, 6.8, 0, 5.0, 5.6], [0, 14, -0.4, 4.2, 4.8], [0, 20, 0, 3.7, 4.3]], 12, SHOE, N);
  m.pipe([[0, 0.4, -5, 2.6, 2.6], [0, -0.6, -2, 3.5, 3.9], [0, -1.7, 3, 3.7, 3.1], [0, -2.7, 9, 3.3, 2.1], [0, -3.2, 12.6, 2.2, 1.4]], 9, SHOE, foot, { cap: true, foot: true });
};
/** A shirt and trousers with a belt. `rolled`: sleeves turned up. `gaiter`: canvas leggings. `suit`: a loose flying suit, in one piece, over boots. `tunic`: a buttoned officer's coat. */
function body({ rolled, gaiter, suit, tunic }) {
  const m = tool(TRUNK), LOW = suit ? SHIRT : LEG, full = suit ? 0.7 : 0;
  both((s, i) => {
    m.round([[0, -4, 0, 7.4, 8.4], [0, 6, 0, 7.6 + full, 8.4 + full], [0, 15, 0.2, 6.7 + full, 7.5 + full], [0, 22, 0.4, 6.1 + full, 6.9 + full], [0, 24.5, 0, 5.4 + full, 6.0 + full]], 12, LOW, B.thighL + i);
    m.round([[0, -3, 0.4, 5.4 + full, 6.0 + full], [0, 0, 0.8, 5.8 + full, 6.6 + full], [0, 6, 0, 5.5 + full, 6.1 + full], [0, gaiter ? 7 : suit ? 8 : 18.4, 0, suit ? 5.4 : 5.3, suit ? 5.8 : 6.0]], 12, LOW, B.shinL + i, { cap: !suit && !gaiter });
    if (gaiter) { m.round([[0, 5.6, 0, 5.0, 5.8], [0, 6.2, 0, 5.6, 6.2], [0, 11, -0.4, 5.0, 5.6], [0, 17, 0, 4.2, 4.8], [0, 20.6, 0.8, 4.6, 5.6]], 12, of('gaiter', 'cloth'), B.shinL + i); small(() => { for (const y of [8, 11, 14, 17]) m.pipe([[(i ? -1 : 1) * 5.2, y, -0.4, 0.5], [(i ? -1 : 1) * 5.9, y, -0.4, 0.4]], 5, BRASS, B.shinL + i, { cap: true }); }); }
    shoe(m, i, suit); sleeve(m, i, SHIRT, rolled);
  });
  m.round([[0, -7, 0, 9.4, 8.2], [0, -2, 0, 11.6 + full, 9.6 + full], [0, 3.6, 0, 11.3 + full, 9.3 + full]], 18, tunic ? SHIRT : LOW, B.hip, { foot: true });
  m.round(trunkRings(0.7 + full, 0), 20, SHIRT, B.chest, { cap: true }); m.round([[0, 2.0, 0, 11.4, 9.3], [0, 2.2, 0, 12.0 + full, 9.9 + full], [0, 5.0, 0, 12.0 + full, 9.9 + full], [0, 5.2, 0, 11.2, 9.2]], 18, BELT, B.chest);
  small(() => {
    m.pipe([[-1.5, 3.6, 10.4 + full, 1.3], [1.5, 3.6, 10.4 + full, 1.3]], 6, BRASS, B.chest, { cap: true, foot: true }); m.round([[0, 32.4, 0, 8.6, 7.2], [0, 34.6, 0, 7.0, 6.6], [0, 35.8, 0, 6.2, 6.0]], 14, suit ? WHITE : SHIRT, B.chest);
    for (const s of [-1, 1]) { m.pipe([[s * 6.6 - 2.6, 23.4, 10.7, 0.5], [s * 6.6 + 2.6, 23.4, 10.7, 0.5]], 5, SHIRT, B.chest, { cap: true, foot: true }).pipe([[s * 6.4, 23.0, 10.4, 2.7, 0.5], [s * 6.4, 18.0, 10.9, 2.7, 0.5]], 6, SHIRT, B.chest, { cap: true, foot: true }); }
    m.pipe(span(5, (u) => [0, 31 - 25 * u, 9.0 + 2.9 * sin(u * PI * 0.7) + full, 0.8, 0.4]), 5, tunic ? TRIM : SHIRT, B.chest); if (tunic) for (let k = 0; k < 5; k++) m.pipe([[0, 29 - k * 5, 10.8, 0.7], [0, 29 - k * 5, 12.1, 0.6]], 6, BRASS, B.chest, { cap: true });
    if (suit) { for (const s of [-1, 1]) m.pipe([[s * 6.4, 34, 1, 1.2, 0.5], [s * 7.0, 29, 9.6, 1.2, 0.5], [s * 5, 16, 12.2, 1.2, 0.5], [s * 9, 6, 9.8, 1.2, 0.5]], 5, BELT, B.chest); m.pipe([[-5, -9, 9.4, 2.6, 0.7], [-5, -17, 9.8, 2.6, 0.7]], 6, WHITE, B.hip, { cap: true, foot: true }); }
  });
  return pack(m);
}
const vest = () => { // a life jacket: thick quilted pads front and back, tied with tapes
  const m = tool(TRUNK); m.round([[0, 6, 0, 11.6, 9.8], [0, 7, 0, 14.6, 13.4], [0, 14, 0.8, 15.8, 14.6], [0, 22, 0.8, 16.4, 14.8], [0, 28, 0, 14.6, 12.6], [0, 32, -0.6, 10.2, 9.4], [0, 34.6, -1.6, 7.6, 8.0], [0, 35, -1.6, 6.2, 6.4]], 20, VEST, B.chest, { foot: true });
  small(() => { for (const y of [11, 18, 25]) m.pipe(span(6, (u) => [-9 + 18 * u, y, 15.6 - 7 * (u - 0.5) ** 2 * 4 * 0.55, 0.5]), 5, TRIM, B.chest); m.pipe([[-1.4, 18, 15.6, 1.2], [1.4, 18, 15.6, 1.2]], 6, TRIM, B.chest, { cap: true, foot: true }); }); return pack(m);
};
const crown = (m, rows, colour, n = 16) => m.round(rows, n, colour, H, { cap: true });
const nape = (m) => m.round([[0, 0.865, 0.022, 0.050, 0.048], [0, 0.90, 0.016, 0.0625, 0.060], [0, 0.935, 0.012, 0.0645, 0.064], [0, 0.96, 0.010, 0.0645, 0.064]], 14, HAIR, H);
const HEADS = {
  bare(m) { nape(m); crown(m, [[0, 0.935, 0.006, 0.0645, 0.071], [0, 0.965, 0.004, 0.0655, 0.073], [0, 0.992, 0.004, 0.052, 0.060], [0, 1.0, 0.004, 0.02, 0.024]], HAIR); },
  cap(m) { // a soft cap with a short peak and a dark band
    nape(m); m.round([[0, 0.938, 0.002, 0.066, 0.0745], [0, 0.940, 0.002, 0.069, 0.0775], [0, 0.957, 0.002, 0.069, 0.0775]], 16, BAND, H); crown(m, [[0, 0.956, 0.002, 0.069, 0.0775], [0, 0.985, 0.004, 0.072, 0.079], [0, 1.004, 0.006, 0.062, 0.068], [0, 1.010, 0.006, 0.03, 0.034]], HAT);
    small(() => { m.quad([-0.050, 0.940, -0.052], [0.050, 0.940, -0.052], [0.030, 0.930, -0.116], [-0.030, 0.930, -0.116], [0, 1, -0.2], BLACK, H).tri([0.050, 0.940, -0.052], [0.060, 0.938, -0.03], [0.030, 0.930, -0.116], [0, 1, 0], BLACK, H).tri([-0.050, 0.940, -0.052], [-0.030, 0.930, -0.116], [-0.060, 0.938, -0.03], [0, 1, 0], BLACK, H); m.pipe([[0, 0.968, -0.076, 0.010], [0, 0.968, -0.083, 0.007]], 6, BRASS, H, { cap: true }); });
  },
  peaked(m) { nape(m); m.round([[0, 0.940, 0.002, 0.068, 0.076], [0, 0.942, 0.002, 0.070, 0.078], [0, 0.966, 0, 0.072, 0.081]], 16, BLACK, H); crown(m, [[0, 0.966, 0, 0.074, 0.083], [0, 0.988, -0.004, 0.094, 0.103], [0, 0.998, -0.002, 0.092, 0.101], [0, 1.004, 0, 0.05, 0.056]], HAT, 18); small(() => { m.quad([-0.052, 0.944, -0.054], [0.052, 0.944, -0.054], [0.034, 0.928, -0.114], [-0.034, 0.928, -0.114], [0, 1, -0.3], BLACK, H); m.pipe([[0, 0.968, -0.080, 0.013], [0, 0.972, -0.089, 0.009]], 6, BRASS, H, { cap: true }); }); },
  steel(m) { nape(m); crown(m, [[0, 0.915, 0.006, 0.083, 0.092], [0, 0.920, 0.006, 0.080, 0.089], [0, 0.950, 0.005, 0.076, 0.085], [0, 0.985, 0.004, 0.066, 0.074], [0, 1.008, 0.004, 0.040, 0.045], [0, 1.014, 0.004, 0.012, 0.014]], HELM, 18); straps(m); },
  dish(m) { nape(m); m.round([[0, 0.941, 0.004, 0.066, 0.074], [0, 0.940, 0.004, 0.112, 0.124], [0, 0.946, 0.004, 0.110, 0.122], [0, 0.962, 0.004, 0.080, 0.090]], 20, HELM, H); crown(m, [[0, 0.960, 0.004, 0.081, 0.091], [0, 0.984, 0.004, 0.070, 0.079], [0, 1.002, 0.004, 0.044, 0.050], [0, 1.008, 0.004, 0.012, 0.014]], HELM, 18); straps(m); },
  dixie(m) { nape(m); crown(m, [[0, 0.950, 0.004, 0.067, 0.074], [0, 0.985, 0.005, 0.066, 0.072], [0, 1.004, 0.006, 0.050, 0.055], [0, 1.008, 0.006, 0.02, 0.02]], HAT); m.round([[0, 0.948, 0.004, 0.068, 0.076], [0, 0.950, 0.004, 0.078, 0.087], [0, 0.980, 0.004, 0.086, 0.095], [0, 0.980, 0.004, 0.078, 0.086], [0, 0.952, 0.004, 0.070, 0.078]], 18, HAT, H); },
  hood(m) { // a flyer's or a deck hand's helmet, close about the ears, goggles pushed up
    framed(m, [[0.852, 0.052, 0.058, 0.006, 0.75], [0.875, 0.063, 0.069, 0.004, 0.70], [0.905, 0.070, 0.076, 0.004, 0.60], [0.935, 0.071, 0.079, 0.004, 0.62], [0.952, 0.071, 0.080, 0.004, 0.5]], HAT); crown(m, [[0, 0.950, 0.004, 0.071, 0.080], [0, 0.980, 0.004, 0.064, 0.072], [0, 1.000, 0.004, 0.040, 0.046], [0, 1.006, 0.004, 0.012, 0.014]], HAT);
    small(() => { m.round([[0, 0.956, -0.003, 0.074, 0.083], [0, 0.968, -0.003, 0.073, 0.082]], 16, BLACK, H); for (const s of [-1, 1]) m.pipe([[s * 0.026, 0.964, -0.076, 0.021, 0.016], [s * 0.026, 0.966, -0.092, 0.019, 0.014]], 8, of('steel', 'steel'), H, { cap: true }); });
  },
};
const straps = (m) => small(() => { for (const s of [-1, 1]) m.pipe([[s * 0.066, 0.935, -0.004, 0.0035], [s * 0.060, 0.895, -0.022, 0.0035], [s * 0.030, 0.856, -0.056, 0.0035]], 5, BELT, H); });
const headed = (f) => () => { const m = tool(); face(m); f(m); return pack(m); };

// What a man has in his right hand: it runs along y, up from his grip.
const held = (f) => () => { const m = tool(); f(m); return pack(m); }, T = B.tool, WOOD = of('wood', 'wood');
const make = {
  work: () => body({}), rolled: () => body({ rolled: true }), gaiters: () => body({ gaiter: true }), rolledGaiters: () => body({ rolled: true, gaiter: true }), suit: () => body({ suit: true }), tunic: () => body({ tunic: true }), vest,
  ...Object.fromEntries(Object.entries(HEADS).map(([k, f]) => [`${k}Head`, headed(f)])),
  flag: held((m) => { m.pipe([[0, -12, 0, 1.0], [0, 48, 0, 0.8]], 6, WOOD, T, { cap: true, foot: true }); const n = is.plain ? 2 : 6, at = (u, v) => [2.4 * sin(u * 5 + v), 18 + v * 28, 1 + u * 30]; for (let k = 0; k < n; k++) for (const [v0, v1, c] of [[0, 0.5, 'white'], [0.5, 1, 'red']]) m.quad(at(k / n, v0), at((k + 1) / n, v0), at((k + 1) / n, v1), at(k / n, v1), [1, 0, 0.2 * cos((k / n) * 5)], of(c, 'cloth'), T); }),
  hose: held((m) => { m.pipe([[0, -52, -6, 2.4], [0, -20, 0, 2.6], [0, 14, 0, 2.6]], 8, of('trim', 'cloth'), T, { foot: true }); m.pipe([[0, 12, 0, 3.2], [0, 18, 0, 3.4], [0, 40, 0, 1.6], [0, 44, 0, 1.9]], 8, BRASS, T, { cap: true, foot: true }); }),
  shell: held((m) => { m.pipe([[0, -22, 0, 4.6], [0, 14, 0, 4.4]], 10, BRASS, T, { foot: true, cap: true }); m.pipe([[0, 14, 0, 4.0], [0, 24, 0, 3.4], [0, 32, 0, 1.4], [0, 34, 0, 0.4]], 10, of('steel', 'steel'), T, { cap: true }); }),
  cap: held((m) => m.pipe([[0, 0, 0, 7.2, 6.4], [0, 1, 0, 7.6, 6.8], [0, 6, 0, 7.8, 7.0], [0, 9, 0, 5.6, 5.0]], 12, HAT, T, { cap: true, foot: true })),
  glass: held((m) => { for (const s of [-1, 1]) m.pipe([[s * 3, 0, -2, 1.8], [s * 3, 0, 5, 2.2], [s * 3, 0, 9, 3.0]], 8, BLACK, T, { cap: true, foot: true }); }),
  broom: held((m) => { m.pipe([[0, -40, 0, 1.2], [0, 44, 0, 1.1]], 6, WOOD, T, { cap: true }); m.pipe([[-8, -44, 0, 3.0], [8, -44, 0, 3.0]], 6, TRIM, T, { cap: true, foot: true }); }),
  spanner: held((m) => { m.pipe([[0, -4, 0, 1.1], [0, 18, 0, 1.0]], 6, of('steel', 'steel'), T, { cap: true, foot: true }); m.pipe([[-2.6, 20, 0, 1.1], [-1.6, 17.6, 0, 1.3], [1.6, 17.6, 0, 1.3], [2.6, 20, 0, 1.1]], 6, of('steel', 'steel'), T, { cap: true, foot: true }); }),
};
export const { CARVED, carve } = shop(make);

// ---- Who wears what ----
const CREAM = '#f0e8d4', KHAKI = '#b9a873', TAN = '#cbbd90', OLIVE = '#767550', NAVY = '#2b3558', DUNGAREE = '#33507a', CHAMBRAY = '#8fb0cc', LEATHER = '#5b3c28', BROWN = '#8a6440', JSKIN = '#d9a77c', SKINS = ['#e0ae88', '#d39a72', '#c98d66'];
const jack = (shirt, more) => ({ shirt, trousers: shirt, hat: shirt, band: NAVY, shoe: '#4a3b34', belt: '#6e5a42', skin: JSKIN, body: 'work', head: 'cap', ...more }), deckhand = (jersey, k) => ({ shirt: jersey, trousers: DUNGAREE, hat: jersey, shoe: '#2f2a2c', belt: '#2f2a2c', skin: SKINS[k % 3], body: k % 2 ? 'rolled' : 'work', head: 'hood' });
export const LOOKS = {
  mechanic: [jack(CREAM), jack(CREAM, { body: 'rolled' }), jack(TAN), jack('#e4dcc0', { body: 'rolled', head: 'bare' }), jack('#b9c1a4')],
  gunnerJ: [jack(KHAKI, { body: 'gaiters', head: 'steel', hat: OLIVE, gaiter: CREAM }), jack(TAN, { body: 'rolledGaiters', head: 'steel', hat: '#6a6b4c', gaiter: CREAM }), jack(CREAM, { body: 'gaiters', head: 'steel', hat: OLIVE, gaiter: CREAM })],
  flyerJ: [jack(BROWN, { body: 'suit', head: 'hood', hat: LEATHER, vest: '#7d8a5a', trim: CREAM, shoe: '#3b2a22' }), jack('#7a5836', { body: 'suit', head: 'hood', hat: '#4a3022', vest: '#8b8756', trim: CREAM, shoe: '#3b2a22' })],
  officerJ: [jack('#f6f1e4', { body: 'tunic', head: 'peaked', hat: '#f6f1e4', trim: '#d9cfb4' }), jack(NAVY, { body: 'tunic', head: 'peaked', hat: NAVY, trim: '#1c2340' })],
  marine: [0, 1, 2].map((k) => ({ shirt: [KHAKI, TAN, '#a99a68'][k], trousers: [TAN, KHAKI, '#a99a68'][k], hat: '#70714d', gaiter: '#d6caa0', shoe: '#7a5236', belt: '#8d8355', skin: SKINS[k], body: k === 1 ? 'rolledGaiters' : 'gaiters', head: 'dish' })),
  sailor: [0, 1, 2].map((k) => ({ shirt: [CHAMBRAY, '#7f9fbe', '#f3eee0'][k], trousers: k === 2 ? '#f3eee0' : DUNGAREE, hat: '#f6f1e4', shoe: '#2f2a2c', belt: '#2f2a2c', skin: SKINS[k], body: 'rolled', head: 'dixie' })),
  gunnerU: [0, 1, 2].map((k) => ({ shirt: [CHAMBRAY, '#7f9fbe', '#6d8fb0'][k], trousers: DUNGAREE, hat: '#4d6a88', vest: ['#a7aca4', '#8e9aa2', '#b4b09c'][k], trim: '#e8e2cf', shoe: '#2f2a2c', belt: '#2f2a2c', skin: SKINS[k], body: k ? 'rolled' : 'work', head: 'dish' })),
  deckU: [deckhand('#e6b534', 0), deckhand('#bf3a2c', 1), deckhand('#3f8553', 2), deckhand('#3767a8', 3), deckhand('#8a5f3c', 4)],
  flyerU: [0, 1].map((k) => ({ shirt: ['#a8935f', '#94835a'][k], trousers: '#a8935f', hat: LEATHER, vest: '#ecc03a', trim: '#b98f1e', shoe: '#6a452c', belt: '#5c4a34', skin: SKINS[k], body: 'suit', head: 'hood' })),
  officerU: [{ shirt: KHAKI, trousers: KHAKI, hat: '#d8cba0', trim: '#8f8154', shoe: '#6a452c', belt: '#8f8154', skin: SKINS[0], body: 'tunic', head: 'peaked' }],
};
export const ROW = {};
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function dyeTable() {
  const rows = []; for (const kind in LOOKS) { ROW[kind] = rows.length; rows.push(...LOOKS[kind]); }
  const wide = SLOTS.length, data = new Uint8Array(rows.length * wide * 4), usual = { band: '#2b3558', vest: '#a7aca4', hair: '#221c20', steel: '#99a3ab', white: '#f6f1e4', black: '#25252c', brass: '#c99a3c', gaiter: '#e9e2ca', wood: '#b98a56', red: '#c5281e', trim: '#e9dcc0' };
  rows.forEach((l, r) => SLOTS.forEach((s, i) => data.set([...channels({ ...usual, ...l }[s]), 255], (r * wide + i) * 4))); return { data, wide, tall: rows.length };
}
