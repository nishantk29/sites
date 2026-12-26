// The people of the picture: soldiers, rowers and commanders of the end of the Han, carved in parts so that one body can wear any
// cap (engine/anatomy.js has the shapes every battle shares, engine/bones.js bends them). Dress follows Han tomb figures: a coat
// crossed left over right and belted, trousers bound below the knee, a soft cap over the topknot, small plates laced in rows.
// Colours in the carving are names of dyes; LOOKS says what each dye is for each kind of man.
import { BONE as B } from '../engine/bones.js';
import { TRUNK, anatomy, span } from '../engine/anatomy.js';

export const SLOTS = ['coat', 'under', 'trousers', 'bind', 'shoe', 'belt', 'cap', 'plate', 'trim', 'skin', 'hair', 'gold', 'wood', 'steel', 'white', 'red', 'black', 'horse', 'mane', 'reed', 'saddle', 'shield'];
export const MAT = { cloth: 0, plate: 1, face: 2, skin: 3, leather: 4, hair: 5, gold: 6, wood: 7, steel: 8, hide: 9, reed: 10, flame: 11 };
export const TOOL = { none: 0, ji: 1, spear: 2, shield: 3, crossbow: 4, bundle: 5, sticks: 6, torch: 7, jar: 8, sword: 9, pole: 10, slips: 11 };
const { is, of, small, pack, tool, both, trunkRings, skirt, hand, face, framed, horse, shell, shop } = anatomy(SLOTS, MAT), { sin, cos, PI, sqrt, max } = Math, H = B.head, T = B.tool;
const COAT = of('coat', 'cloth'), UNDER = of('under', 'cloth'), LEG = of('trousers', 'cloth'), BIND = of('bind', 'cloth'), SHOE = of('shoe', 'cloth'), BELT = of('belt', 'leather'), CAP = of('cap', 'cloth'), PLATE = of('plate', 'plate'), TRIM = of('trim', 'cloth'), SKIN = of('skin', 'skin'), HAIR = of('hair', 'hair'), GOLD = of('gold', 'gold'), WOOD = of('wood', 'wood'), STEEL = of('steel', 'steel'), WHITE = of('white', 'cloth'), RED = of('red', 'cloth'), BLACK = of('black', 'leather'), REED = of('reed', 'reed');
const chestAt = (y) => { let i = 0; while (i < TRUNK.length - 2 && TRUNK[i + 1][0] < y) i++; const a = TRUNK[i], b = TRUNK[i + 1], u = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }, front = (x, y, out) => { const [w, d] = chestAt(y); return [x, y, 0.8 + (d + out) * sqrt(max(0.05, 1 - (x / (w + out)) ** 2))]; };

const shoe = (m, i, bare) => m.pipe([[0, 0.4, -5, 2.6, 2.6], [0, -0.6, -2, 3.4, 3.8], [0, -1.7, 3, 3.7, 3.0], [0, -2.8, 9, 3.3, 1.9], [0, bare ? -3.4 : -1.6, 13, 2.0, 1.2]], 9, bare ? SKIN : SHOE, B.footL + i, { cap: true, foot: true });
const arm = (m, i, colour) => m.round([[0, -5.4, 0, 2.0, 2.8], [0, -3.6, 0, 4.3, 4.8], [0, 0, 0, 5.6, 6.0], [0, 9, 0, 5.5, 5.8], [0, 17, 0, 5.2, 5.4], [0, 21.5, 0, 4.9, 5.2]], 12, colour, B.armL + i, { foot: true });
/** Trunk, arms and legs. `bare`: a rower stripped to his trousers. `robe`: a commander's long gown with wide sleeves. */
function body({ bare, robe }) {
  const m = tool(TRUNK);
  both((s, i) => {
    const N = B.shinL + i, F = B.foreL + i;
    m.round([[0, -4, 0, 7.8, 8.8], [0, 6, 0, 8.4, 9.2], [0, 15, 0.2, 7.9, 8.6], [0, 22, 0.4, 7.2, 8.0], [0, 24.5, 0, 6.2, 6.8]], 12, LEG, B.thighL + i);
    if (bare) { m.round([[0, -3, 0.4, 6.4, 7.0], [0, 0, 0.8, 6.8, 7.4], [0, 4.6, 0, 7.0, 7.6], [0, 5.0, 0, 5.0, 5.4]], 12, LEG, N); m.round([[0, 3, 0, 4.4, 5.0], [0, 8, -0.9, 4.5, 5.5], [0, 14, -0.5, 3.4, 4.2], [0, 20, 0, 2.7, 3.2]], 11, SKIN, N, { cap: true }); }
    else { m.round([[0, -3, 0.4, 6.4, 7.0], [0, 0, 0.8, 6.9, 7.6], [0, 4, 0, 6.8, 7.4], [0, 6.4, 0, 4.9, 5.5]], 12, LEG, N); m.round([[0, 5.6, 0, 5.0, 5.8], [0, 6.4, -0.2, 5.4, 6.1], [0, 11, -0.6, 4.9, 5.6], [0, 17, 0, 3.8, 4.4], [0, 20.4, 0, 3.6, 4.2]], 12, BIND, N, { cap: true }); small(() => { for (let k = 0; k < 5; k++) { const y = 7.4 + k * 2.7, r = 5.7 - k * 0.42; m.pipe(span(8, (u) => { const a = u * PI * 2; return [cos(a) * r, y + 1.3 * sin(a) * 0.7, -0.3 + sin(a) * (r + 0.6), 0.45]; }), 4, BIND, N); } }); }
    shoe(m, i, bare); arm(m, i, bare ? SKIN : COAT);
    if (bare) m.round([[0, -4, 0, 4.4, 4.6], [0, 0, 0.4, 4.5, 4.9], [0, 6, 0, 4.2, 4.5], [0, 13, 0, 3.1, 3.4], [0, 19, 0, 2.3, 2.7]], 11, SKIN, F);
    else if (robe) { m.round([[0, -3, 0, 4.8, 5.2], [0, 2, 1.5, 5.0, 7.6], [0, 8, 5.0, 4.8, 12.0], [0, 15, 8.0, 4.4, 16.4], [0, 17.4, 8.4, 4.2, 16.8], [0, 17.2, 8.4, 3.2, 15.4], [0, 12, 6.0, 2.8, 11.0]], 14, COAT, F); m.round([[0, 15.4, 8.1, 4.8, 17.0], [0, 17.8, 8.5, 4.7, 17.2]], 14, TRIM, F); }
    else m.round([[0, -3, 0, 4.8, 5.0], [0, 0, 0.6, 5.2, 5.6], [0, 6, 0.4, 5.2, 5.6], [0, 12, 0.6, 5.0, 5.6], [0, 15.6, 0.8, 5.2, 6.0], [0, 15.8, 0.8, 4.0, 4.6]], 11, COAT, F, { cap: true });
    hand(m, F, SKIN); small(() => { if (!bare && !robe) m.round([[0, 14.2, 0.8, 5.5, 6.3], [0, 16.0, 0.8, 5.5, 6.3]], 11, TRIM, F); });
  });
  m.round([[0, -7, 0, 9.6, 8.4], [0, -2, 0, 12.0, 10.0], [0, 3.6, 0, 11.6, 9.6]], 18, LEG, B.hip, { foot: true });
  if (bare) {
    m.round(trunkRings(0, 0), 20, SKIN, B.chest, { cap: true }); m.round([[0, 1.0, 0, 11.4, 9.4], [0, 1.4, 0, 12.6, 10.6], [0, 4.4, 0, 12.4, 10.4], [0, 4.8, 0, 11.0, 9.0]], 16, UNDER, B.chest);
    small(() => { for (const s of [-1, 1]) { m.pipe([[...front(s * 10.4, 24.5, 0), 1.0], [...front(s * 6, 20.6, 0.2), 1.6, 1.0], [...front(s * 1.2, 21.4, 0), 0.8]], 6, SKIN, B.chest, { cap: true, foot: true }); m.pipe([[s * 12, 32, 2, 1.0], [...front(s * 5, 31.6, -0.4), 1.0], [...front(s * 1, 30.6, -0.2), 0.8]], 6, SKIN, B.chest, { cap: true, foot: true }); } });
    return pack(m);
  }
  m.round(trunkRings(1.0, 0), 20, COAT, B.chest, { cap: true });
  if (robe) { skirt(m, 45, 20, COAT, { pleats: 7, top: 12.4 }); skirt(m, 47, 18.6, UNDER, { pleats: 5, top: 12 }); m.round([[0, 0.8, 0, 12.0, 10.0], [0, 1.0, 0, 13.4, 11.2], [0, 6.6, 0, 13.4, 11.4], [0, 6.8, 0, 12.0, 10.0]], 18, TRIM, B.chest); } else skirt(m, 23, 17, COAT, { pleats: 8, top: 12.4 });
  small(() => { // the collar: left over right, crossing to the belt, with the white of the shirt inside it
    m.round([[0, 31.4, -0.8, 9.2, 7.8], [0, 34.0, -1.4, 7.6, 7.2], [0, 36.4, -2, 6.2, 6.2]], 14, TRIM, B.chest); m.round([[0, 33.6, -0.6, 7.0, 6.8], [0, 36.8, -1.6, 5.4, 5.4]], 12, WHITE, B.chest);
    const lap = (from, to, w, out, dye) => m.pipe(span(7, (u) => { const x = from + (to - from) * u ** 0.8, y = 33.4 - 26.4 * u; return [...front(x, y, out), w, 0.6]; }), 6, dye, B.chest, { cap: true, foot: true }); lap(-6.4, 4, 1.8, 1.1, TRIM); lap(6.4, -8.4, 2.2, 1.7, TRIM);
    if (robe) { m.pipe([[-5, 1, 11.4, 1.1, 0.5], [-5.4, -10, 14, 1.3, 0.5], [-5.4, -24, 16.4, 1.4, 0.5]], 6, TRIM, B.hip, { cap: true, foot: true }); m.pipe([[-5.3, -9, 14.6, 2.0, 0.7], [-5.3, -13, 15.4, 2.0, 0.7]], 9, of('white', 'steel'), B.hip, { cap: true, foot: true }); m.pipe([[-1.8, 3.8, 12.2, 1.8], [1.8, 3.8, 12.2, 1.8]], 8, GOLD, B.chest, { cap: true, foot: true }); }
  });
  if (!robe) { m.round([[0, 1.6, 0, 12.2, 10.2], [0, 1.8, 0, 13.2, 11.2], [0, 4.6, 0, 13.2, 11.2], [0, 4.8, 0, 12.0, 10.0]], 18, BELT, B.chest); small(() => { m.pipe([[-1.4, 3.2, 11.7, 1.4], [1.6, 3.2, 11.7, 1.0]], 7, GOLD, B.chest, { cap: true, foot: true }); }); }
  return pack(m);
}
/** Armour: small plates over the trunk, flaps below the belt, a cape of them on each shoulder. */
const plates = () => {
  const m = tool(TRUNK); m.round([[0, 1, 0, 12.6, 10.6], [0, 1.2, 0, 14.0, 12.0], [0, 8, 0.4, 13.6, 11.8], [0, 14, 0.8, 14.8, 13.0], [0, 20, 0.8, 16.2, 13.8], [0, 26, 0.4, 16.4, 13.0], [0, 30, 0, 14.4, 11.0], [0, 32.2, -0.6, 11.0, 9.2], [0, 32.4, -0.6, 9.2, 8.0]], 20, PLATE, B.chest, { foot: true });
  skirt(m, 17, 17.4, PLATE, { pleats: 0, top: 13.6 }); both((s, i) => m.round([[0, -7.0, 0, 3.0, 3.8], [0, -5.0, 0, 6.0, 6.6], [0, -1, 0, 7.4, 7.8], [0, 5, 0, 7.6, 7.8], [0, 12, 0, 7.4, 7.6], [0, 12.2, 0, 5.4, 5.6]], 13, PLATE, B.armL + i, { foot: true }));
  small(() => { m.round([[0, 1.4, 0, 13.6, 11.6], [0, 1.6, 0, 14.6, 12.6], [0, 4.2, 0, 14.6, 12.6], [0, 4.4, 0, 13.4, 11.4]], 18, BELT, B.chest); for (const s of [-1, 1]) m.pipe([[s * 9.4, 33, -5, 1.8, 0.7], [s * 9.6, 33.6, 1, 1.8, 0.7], [s * 8.8, 30, 9.6, 1.8, 0.7], [s * 8.4, 25, 13.0, 1.6, 0.7]], 6, TRIM, B.chest, { cap: true, foot: true }); both((s, i) => m.round([[0, 11.0, 0, 7.9, 8.1], [0, 12.6, 0, 7.8, 8.0]], 13, TRIM, B.armL + i)); m.round([[0, 31.8, -0.6, 10.6, 9.0], [0, 33.6, -1.2, 8.8, 8.2]], 14, TRIM, B.chest); });
  return pack(m);
};

const crown = (m, rows, colour, n = 16) => m.round(rows, n, colour, H, { cap: true });
const locks = (m) => { m.round([[0, 0.872, 0.024, 0.046, 0.044], [0, 0.90, 0.016, 0.0625, 0.060], [0, 0.935, 0.012, 0.0650, 0.065], [0, 0.96, 0.010, 0.0650, 0.065]], 14, HAIR, H); crown(m, [[0, 0.944, 0.006, 0.0645, 0.071], [0, 0.968, 0.004, 0.0655, 0.073], [0, 0.992, 0.006, 0.052, 0.060], [0, 1.002, 0.008, 0.02, 0.024]], HAIR); };
const knot = (m) => m.round([[0, 0.985, 0.014, 0.016, 0.016], [0, 1.000, 0.016, 0.024, 0.026], [0, 1.022, 0.018, 0.027, 0.029], [0, 1.040, 0.020, 0.016, 0.018]], 9, HAIR, H, { cap: true });
const HEADS = {
  knot(m) { locks(m); knot(m); m.round([[0, 0.992, 0.015, 0.024, 0.026], [0, 1.004, 0.016, 0.026, 0.028]], 9, RED, H); },
  band(m) { locks(m); knot(m); m.round([[0, 0.948, 0.004, 0.067, 0.0755], [0, 0.968, 0.004, 0.068, 0.0760]], 16, CAP, H); small(() => { m.pipe([[0.012, 0.955, 0.078, 0.010, 0.004], [0.020, 0.930, 0.094, 0.011, 0.004], [0.026, 0.895, 0.098, 0.009, 0.004]], 5, CAP, H, { cap: true }); m.pipe([[-0.010, 0.955, 0.078, 0.010, 0.004], [-0.016, 0.925, 0.090, 0.010, 0.004]], 5, CAP, H, { cap: true }); }); },
  cap(m) { // the soft cloth cap of the ranks: a band about the brow, a low peak that falls back over the topknot
    locks(m); m.round([[0, 0.944, 0.004, 0.066, 0.074], [0, 0.946, 0.004, 0.0700, 0.0785], [0, 0.970, 0.005, 0.0710, 0.0795]], 16, TRIM, H); crown(m, [[0, 0.968, 0.005, 0.070, 0.078], [0, 0.994, 0.012, 0.066, 0.072], [0, 1.020, 0.024, 0.048, 0.050], [0, 1.036, 0.036, 0.026, 0.028], [0, 1.038, 0.042, 0.008, 0.008]], CAP); small(() => { for (const s of [-1, 1]) m.pipe([[s * 0.012, 0.955, 0.080, 0.009, 0.004], [s * 0.020, 0.920, 0.094, 0.009, 0.004]], 5, TRIM, H, { cap: true }); });
  },
  helm(m) { // plates laced into a round helmet, with a curtain of them about the neck and a tuft on top
    framed(m, [[0.846, 0.074, 0.076, 0.020, 0.95], [0.880, 0.074, 0.076, 0.014, 0.90], [0.915, 0.073, 0.079, 0.008, 0.80], [0.950, 0.072, 0.081, 0.004, 0.55]], PLATE); crown(m, [[0, 0.944, 0.004, 0.073, 0.082], [0, 0.972, 0.004, 0.071, 0.079], [0, 0.998, 0.005, 0.055, 0.061], [0, 1.014, 0.006, 0.030, 0.033], [0, 1.020, 0.006, 0.010, 0.010]], PLATE);
    small(() => { m.round([[0, 0.942, 0.003, 0.0745, 0.0835], [0, 0.953, 0.003, 0.0750, 0.0840]], 16, BELT, H); m.pipe([[0, 1.016, 0.006, 0.009], [0, 1.034, 0.006, 0.006]], 6, GOLD, H).pipe([[0, 1.030, 0.006, 0.006], [0, 1.062, 0.014, 0.020], [0, 1.070, 0.044, 0.018], [0, 1.040, 0.078, 0.006]], 7, RED, H, { cap: true }); });
  },
  guan(m) { // an officer's cap of lacquered gauze: a stiff ridge over the topknot, tied under the chin
    locks(m); m.round([[0, 0.950, 0.004, 0.066, 0.074], [0, 0.952, 0.004, 0.0690, 0.0775], [0, 0.976, 0.005, 0.0690, 0.0775]], 16, BLACK, H); crown(m, [[0, 0.974, 0.010, 0.050, 0.066], [0, 1.005, 0.016, 0.042, 0.060], [0, 1.045, 0.024, 0.036, 0.052], [0, 1.060, 0.026, 0.034, 0.050]], BLACK, 12);
    small(() => { m.pipe([[-0.074, 1.030, 0.020, 0.0045], [0.074, 1.030, 0.020, 0.0045]], 6, GOLD, H, { cap: true, foot: true }); m.quad([-0.034, 0.985, -0.056], [0.034, 0.985, -0.056], [0.026, 1.050, -0.030], [-0.026, 1.050, -0.030], [0, 0.3, -1], GOLD, H); for (const s of [-1, 1]) m.pipe([[s * 0.069, 0.955, -0.004, 0.003], [s * 0.060, 0.895, -0.026, 0.003], [s * 0.010, 0.846, -0.052, 0.003], [s * 0.006, 0.800, -0.070, 0.003]], 4, RED, H); });
  },
};
/** A long beard, for the older commanders. */
const beard = (m) => small(() => { m.round([[0, 0.878, -0.045, 0.030, 0.018], [0, 0.860, -0.054, 0.032, 0.016], [0, 0.820, -0.062, 0.024, 0.012], [0, 0.780, -0.062, 0.012, 0.007], [0, 0.756, -0.060, 0.002, 0.002]], 9, HAIR, H, { foot: true }); });
const headed = (f, more) => () => { const m = tool(); face(m); f(m); more?.(m); return pack(m); };

// What a man has in his right hand: it runs along y, up from his grip. The bow's bone carries what is in his left.
const held = (f) => () => { const m = tool(); f(m); return pack(m); }, shaft = (m, from, to, r = 1.1) => m.pipe([[0, from, 0, r], [0, (from + to) / 2, 0, r * 1.05], [0, to, 0, r * 0.85]], 7, WOOD, T, { cap: true, foot: true }), blade = (m, y, long, w) => m.pipe([[0, y - 5, 0, 1.6, 1.6], [0, y, 0, 1.3, 1.3], [0, y + long * 0.25, 0, w, 0.6], [0, y + long, 0, 0.15, 0.15]], 6, STEEL, T);
const HIDE_ = of('shield', 'cloth');
const make = {
  coat: () => body({}), bare: () => body({ bare: true }), robe: () => body({ robe: true }), plates, ...Object.fromEntries(Object.entries(HEADS).map(([k, f]) => [`${k}Head`, headed(f)])), elderHead: headed(HEADS.guan, beard), veteranHead: headed(HEADS.helm, beard),
  ji: held((m) => { shaft(m, -52, 84); blade(m, 86, 17, 2.4); m.pipe([[0, 78, 1, 1.0, 2.6], [0, 78.6, 9, 0.7, 2.2], [0, 77.4, 17, 0.5, 1.4], [0, 76, 22, 0.1, 0.1]], 6, STEEL, T, { foot: true }); small(() => { m.pipe([[0, 78, -1, 1.0, 1.6], [0, 78, -6, 0.5, 1.4]], 6, STEEL, T, { cap: true }); m.pipe([[0, 70, 0, 1.5], [0, 80, 0, 1.7]], 7, of('red', 'hair'), T, { cap: true, foot: true }); }); }),
  spear: held((m) => { shaft(m, -52, 88); blade(m, 90, 19, 2.6); small(() => m.pipe([[0, 78, 0, 1.4], [0, 82, 0, 3.6], [0, 87, 0, 1.4]], 9, of('red', 'hair'), T)); }),
  // The tall Han shield, hide on wood, with its scalloped shoulders and a ridge down the middle; and a ring-hilted sword.
  shield: held((m) => {
    const half = [[0, 34], [5, 32.4], [8, 27], [10.4, 22.6], [15, 21], [15.6, 14], [13.6, 0], [15.6, -14], [15, -21], [10.4, -22.6], [8, -27], [5, -32.4], [0, -34]], N = half.length - 1, J = B.bow, P = (s, i, lift, k = 1) => [s * half[i][0] * k, half[i][1] * (k * 0.5 + 0.5), 5 + lift - 0.012 * half[i][0] ** 2 * k * k];
    for (const s of [-1, 1]) for (let i = 0; i < N; i++) { m.quad([0, half[i][1], 7.2], P(s, i, 0), P(s, i + 1, 0), [0, half[i + 1][1], 7.2], [s * 0.25, 0, 1], HIDE_, J); m.quad([0, half[i][1], 5.6], P(s, i, -1), P(s, i + 1, -1), [0, half[i + 1][1], 5.6], [0, 0, -1], WOOD, J); m.pipe([[...P(s, i, -0.2), 0.8], [...P(s, i + 1, -0.2), 0.8]], 5, BLACK, J, { cap: true }); }
    small(() => { m.pipe([[0, 33, 7.4, 1.0], [0, 12, 8.2, 1.3], [0, 0, 9.6, 3.4], [0, -12, 8.2, 1.3], [0, -33, 7.4, 1.0]], 8, GOLD, J, { cap: true, foot: true }); for (const s of [-1, 1]) for (const v of [-1, 1]) m.pipe(span(9, (u) => { const a = u * 5.2, r = 4.6 * (1 - u * 0.78); return [s * (7 + cos(a) * r), v * (12 + sin(a) * r), 7.1 - 0.004 * 49, 0.42]; }), 4, GOLD, J); });
    ringSword(m);
  }),
  sword: held((m) => ringSword(m)),
  // The crossbow: a wooden stock with its bronze lock, a short stiff bow across the end of it.
  crossbow: held((m) => { m.pipe([[0, -14, -0.6, 1.5, 2.2], [0, 0, 0, 1.5, 1.8], [0, 32, 0.6, 1.4, 1.6]], 8, WOOD, T, { cap: true, foot: true }); m.pipe([[0, -9, 1.6, 1.4, 1.6], [0, -4, 1.8, 1.4, 1.6]], 6, GOLD, T, { cap: true, foot: true }).pipe([[0, -7, -1, 0.6], [0, -8, -5, 0.5]], 5, GOLD, T, { cap: true }); m.pipe(span(is.plain ? 4 : 10, (u) => { const x = (u * 2 - 1) * 24; return [x, 31 - 0.013 * x * x, 1.2, 1.5 - 0.02 * Math.abs(x), 1.1]; }), 6, BLACK, T, { cap: true, foot: true }); small(() => { for (const s of [-1, 1]) m.pipe([[s * 23.4, 23.6, 1.8, 0.28], [0, -4, 2.8, 0.28]], 4, WHITE, T); m.pipe([[0, -3, 2.8, 0.4], [0, 33, 2.8, 0.4], [0, 37, 2.8, 0.05]], 5, STEEL, T); }); }),
  bundle: held((m) => { const at = [[-30, 9], [-20, 10.4], [-11, 8.6], [2, 10.8], [15, 8.6], [24, 10.4], [34, 9]]; m.pipe(at.map(([y, r]) => [0, y + 7, 9, r, r]), 12, REED, T, { cap: true, foot: true }); small(() => { for (const y of [-11, 15]) m.pipe([[0, y + 6, 9, 9.2], [0, y + 8, 9, 9.2]], 11, WOOD, T); for (let i = 0; i < 14; i++) { const a = i * 2.4, e = i % 2 ? -23 : 41, d = i % 2 ? -1 : 1, x = cos(a) * 6.5, z = 9 + sin(a) * 6.5; m.pipe([[x, e, z, 0.8], [x * 1.3, e + d * (6 + (i % 5)), 9 + (z - 9) * 1.3, 0.2]], 4, REED, T); } }); }),
  sticks: held((m) => { for (const J of [T, B.bow]) { m.pipe([[0, -6, 0, 0.9], [0, 22, 0, 0.8]], 6, WOOD, J, { foot: true }); m.pipe([[0, 20, 0, 0.8], [0, 23, 0, 2.6], [0, 27, 0, 2.6], [0, 29, 0, 0.6]], 8, RED, J, { cap: true }); } }),
  torch: held((m) => { m.pipe([[0, -16, 0, 1.2], [0, 26, 0, 1.6]], 6, WOOD, T, { foot: true }); m.pipe([[0, 24, 0, 1.8], [0, 28, 0, 3.4], [0, 36, 0, 3.4], [0, 38, 0, 2.0]], 8, REED, T, { cap: true }); }),
  jar: held((m) => { const x = 9, C = of('shield', 'leather'); m.pipe([[x, -14, 4, 7.6], [x, -8, 4, 12], [x, 4, 4, 15.4], [x, 13, 4, 13], [x, 18, 4, 7.4], [x, 21, 4, 7.4], [x, 23, 4, 9.0], [x, 22.6, 4, 6.4]], 14, C, T, { cap: true, foot: true }); small(() => m.pipe([[x, 8, 4, 15.2], [x, 9.6, 4, 14.8]], 13, WOOD, T)); }),
  pole: held((m) => { m.pipe([[0, -70, 0, 1.3], [0, 40, 0, 1.6], [0, 130, 0, 1.2]], 7, WOOD, T, { cap: true, foot: true }); }),
  // A letter: ink on slips of bamboo, tied side by side and rolled.
  slips: held((m) => { for (let k = 0; k < 15; k++) { const x = -10.5 + k * 1.5, z = 1.6 + 2.0 * cos(k * 0.45); m.pipe([[x, -9, z, 0.62, 0.22], [x, 12, z + 1.5, 0.62, 0.22]], 4, REED, T, { cap: true, foot: true }); } for (const y of [-4, 7]) m.pipe(Array.from({ length: 6 }, (_, k) => [-11 + k * 4.4, y, 1.6 + 2.0 * cos(((-11 + k * 4.4 + 10.5) / 1.5) * 0.45) + (y + 9) / 14 + 0.1, 0.45, 0.45]), 4, WOOD, T); }), // a letter on slips of bamboo, tied side by side
  horse() { const m = horse(); return pack(m); },
  tack() { // a cloth, a low saddle and its straps: no stirrups yet, in 208
    const m = tool(), J = B.body, C = of('saddle', 'cloth'), S = of('saddle', 'leather'); shell(m, [[24, 85, 17.4, 7, 58, 2.4], [8, 84, 18.4, 6, 54, 3], [-12, 84, 18.6, 6, 54, 3.2], [-28, 85.6, 18.4, 7.4, 58, 2.6]], C, J); shell(m, [[14, 91, 11, 5, 80, 6], [0, 88.6, 12, 4, 74, 6.6], [-14, 91, 12, 5, 80, 6]], S, J);
    small(() => { for (const s of [-1, 1]) { m.pipe([[s * 16.6, 76, 27, 0.7, 1.5], [s * 16.4, 70, 42, 0.7, 1.5], [s * 9, 66, 54, 0.8, 1.5], [0, 64, 57, 0.8, 1.5]], 5, RED, J).pipe([[s * 17.2, 80, -32, 0.7, 1.3], [s * 15.6, 77, -48, 0.7, 1.3], [0.1 * s, 80, -61, 0.7, 1.3]], 5, RED, J); for (const [x, y, z] of [[17.2, 72, 37], [11.6, 67.4, 52.4]]) m.pipe([[s * x, y, z, 2.2], [s * (x + 1.4), y, z + 0.4, 1.4]], 8, GOLD, J, { cap: true }); } }); return pack(m);
  },
};
function ringSword(m) { m.pipe([[0, -5, 0, 1.0, 1.3], [0, 4, 0, 1.0, 1.3]], 6, BLACK, T, { cap: true, foot: true }); m.pipe([[0, 4, 0, 0.45, 1.7], [0, 40, 0, 0.45, 1.6], [0, 45, -0.8, 0.1, 0.1]], 6, STEEL, T, { foot: true }); small(() => m.pipe(span(9, (u) => { const a = u * PI * 2; return [0, -8 + cos(a) * 2.6, sin(a) * 2.6, 0.6]; }), 5, GOLD, T)); }
export const { CARVED, carve } = shop(make);

// ---- Who wears what. Indigo for Cao Cao's men, ochre for the men of the south ----
const SKINS = ['#d49b72', '#c78c62', '#b97c50', '#d0986e'], INDIGO = '#2f4a80', DEEP = '#22345e', TEAL = '#33607a', OCHRE = '#c8792a', BURNT = '#a9521f', HEMP = '#a8946c', IRON = '#4b515e', LACQUER = '#5a2a1e';
const cao = (k, more) => ({ coat: [INDIGO, DEEP, TEAL][k % 3], under: '#8d8671', trousers: ['#4c4a4e', '#5d564b', '#3c4358'][k % 3], bind: ['#8b8573', '#6e6a62'][k % 2], cap: [INDIGO, '#27345a'][k % 2], trim: '#8fa6c8', plate: IRON, skin: SKINS[k % 4], shield: '#27406e', body: 'coat', head: 'cap', ...more });
const south = (k, more) => ({ coat: [OCHRE, BURNT, '#b98a35'][k % 3], under: '#cbb68c', trousers: ['#6b5136', '#54443a', '#7a6240'][k % 3], bind: ['#c2ab7c', '#9d8558'][k % 2], cap: ['#8f2a1a', BURNT][k % 2], trim: '#e9c77c', plate: LACQUER, skin: SKINS[(k + 1) % 4], shield: '#8f2a1a', body: 'coat', head: 'cap', ...more });
export const LOOKS = {
  guardC: [cao(0, { over: 'plates', head: 'helm' }), cao(1, { over: 'plates', head: 'helm' }), cao(2, { over: 'plates', head: 'cap' })], soldierC: [cao(0), cao(1), cao(2), cao(0, { head: 'band' })], rowerC: [cao(0, { body: 'bare', head: 'knot' }), cao(1, { body: 'bare', head: 'band' }), cao(2, { head: 'knot' })],
  sickC: [cao(0, { coat: '#5c6786', head: 'knot', skin: '#b7a27c' }), cao(2, { coat: '#6f6b62', head: 'band', skin: '#b39f7e' })], officerC: [cao(1, { body: 'robe', head: 'guan', coat: '#27345a', trim: '#7a5a30' }), cao(2, { body: 'robe', head: 'guan', coat: '#3a3350', trim: '#8fa6c8' })],
  caocao: [cao(0, { body: 'robe', head: 'elder', coat: '#18182c', under: '#a5281c', trim: '#7d5f28', hair: '#17120f' })], riderC: [cao(0, { over: 'plates', head: 'helm', horse: '#5a3a26', mane: '#1d1512', saddle: '#7a2b1e' }), cao(1, { over: 'plates', head: 'cap', horse: '#8a7a68', mane: '#4a4038', saddle: '#33466e' }), cao(2, { head: 'cap', horse: '#33241d', mane: '#14100f', saddle: '#6a5a40' })],
  guardS: [south(0, { over: 'plates', head: 'helm' }), south(1, { over: 'plates', head: 'cap' }), south(2, { over: 'plates', head: 'helm' })], soldierS: [south(0), south(1), south(2), south(0, { head: 'band' })], rowerS: [south(0, { body: 'bare', head: 'band', trousers: '#b9a27a' }), south(1, { body: 'bare', head: 'knot', trousers: '#a08a66' }), south(2, { body: 'bare', head: 'band', trousers: '#c4b189' }), south(1, { head: 'band' })],
  officerS: [south(0, { body: 'robe', head: 'guan', coat: '#8a4a1e', trim: '#e9c77c' })], zhouyu: [south(0, { over: 'plates', head: 'guan', coat: '#b3241a', plate: '#8a6a2c', trim: '#f0cf86' })], huanggai: [south(1, { over: 'plates', head: 'veteran', coat: '#8f2a1a', hair: '#8d8680', plate: '#4a2a20' })],
  liubei: [south(2, { coat: '#4f7a4a', cap: '#3c6040' }), south(2, { coat: '#3f6a55', cap: '#3c6040', over: 'plates' })],
};
export const ROW = {};
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function dyeTable() {
  const rows = []; for (const kind in LOOKS) { ROW[kind] = rows.length; rows.push(...LOOKS[kind]); }
  const wide = SLOTS.length, data = new Uint8Array(rows.length * wide * 4), usual = { shoe: '#3a302b', belt: '#33251e', hair: '#0f0c0e', gold: '#c9953c', wood: '#a37a48', steel: '#a5abb0', white: '#e9dfc8', red: '#b3241a', black: '#110e10', horse: '#5a3a26', mane: '#1d1512', reed: '#b8954f', saddle: '#7a2b1e' };
  rows.forEach((l, r) => SLOTS.forEach((s, i) => data.set([...channels({ ...usual, ...l }[s]), 255], (r * wide + i) * 4))); return { data, wide, tall: rows.length };
}
