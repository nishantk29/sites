// The men and horses nearest the reader, carved round. They hang from the same joints as figures.js, so they march, load and fall
// the same way. Faces, lapels, buttons and the folds of the cloth are painted on by strokes.js, not built.
// Dress of December 1805: the French line still in the hat worn across and the long blue coat cut open over a white waistcoat;
// Russians in dark green, closed to the waist, with a tall shako; Austrians in white with a crested helmet.
import { shaper as carver } from '../engine/shaper.js';
import { JOINT, CODE, mixed } from './figures.js';

const SKIN = '#dba886', WOOD = '#74492c', STEEL = '#aab6c0', PLATE = '#8796a4', BLACK = '#2b2728', WHITE = '#f6f1e4', GOLD = '#d2a137', RED = '#b8362a', HIDE = '#8d6440', BELT = '#e6dabd', FUR = '#33261f';
// Rings round the trunk, foot to neck: height, half width, half depth. The belts are laid on these too.
const COAT = [[0.45, 0.13, 0.104], [0.5, 0.121, 0.092], [0.58, 0.122, 0.093], [0.68, 0.142, 0.101], [0.75, 0.152, 0.1], [0.795, 0.139, 0.088], [0.825, 0.092, 0.068], [0.845, 0.05, 0.05]];
export const SEAT = [0.5, 0.045]; // how far up and back a mounted man sits from where he would stand; strokes.js knows it too

const shaper = () => {
  const m = carver(COAT);
  // A sheet of cloth or leather over a grid of points, its corners sharing their normals.
  m.sheet = (grid, colour, j, out = 1) => {
    const at = (r, k) => grid[Math.min(grid.length - 1, Math.max(0, r))][Math.min(grid[0].length - 1, Math.max(0, k))];
    const N = grid.map((row, r) => row.map((_, k) => { const a = at(r, k - 1), b = at(r, k + 1), c = at(r - 1, k), d = at(r + 1, k), u = b.map((q, i) => q - a[i]), v = d.map((q, i) => q - c[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = out * (Math.hypot(...n) || 1); return n.map((q) => q / l); }));
    for (let r = 0; r < grid.length - 1; r++) for (let k = 0; k < grid[0].length - 1; k++) m.face(at(r, k), at(r, k + 1), at(r + 1, k + 1), N[r][k], N[r][k + 1], N[r + 1][k + 1], colour, j).face(at(r, k), at(r + 1, k + 1), at(r + 1, k), N[r][k], N[r + 1][k + 1], N[r + 1][k], colour, j);
    return m;
  };
  return m;
};
const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));

const HATS = {
  // The hat of the French line, its two flaps turned up before and behind and its points out over the shoulders, with the three-coloured cockade.
  cocked(m, o, J) {
    const S = 12, x = (u) => u * 0.178, round = (u) => Math.sqrt(Math.max(0, 1 - u * u)), low = (u) => 0.94 + 0.02 * round(u);
    const flap = (side, high, lean) => span(3, (v) => span(S, (k) => { const u = k * 2 - 1; return [x(u), low(u) + v * (high * (1 - Math.abs(u) ** 2.3) + 0.012), side * ((0.078 + 0.012 * v) * round(u) + 0.004 - lean * v * v * round(u))]; }));
    m.sheet(flap(-1, 0.12, 0.014), BLACK, J).sheet(flap(1, 0.155, 0.012), BLACK, J, -1);
    m.round([[0, 0.95, 0, 0.07, 0.078], [0, 1.0, 0, 0.064, 0.07], [0, 1.045, 0, 0.04, 0.045]], 12, BLACK, J, { cap: true });
    const cx = -0.058, cz = -0.088; for (const [r, c, d] of [[0.021, WHITE, 0], [0.015, RED, 0.002], [0.0085, '#2c4fa0', 0.004]]) m.pipe([[cx, 1.022, cz + 0.006 - d, r], [cx, 1.022, cz - d, r]], 10, c, J, { cap: true });
    m.pipe([[cx, 1.018, cz - 0.006, 0.004], [cx - 0.004, 0.966, cz + 0.004, 0.004]], 4, GOLD, J);
    if (o.plain) return;
    if (o.feathered) { m.sheet(span(1, (v) => span(S, (k) => { const u = k * 2 - 1; return [x(u), low(u) + (0.12 + 0.012 * v) * (1 - Math.abs(u) ** 2.3) + 0.012, -0.085 * round(u) - 0.004]; })), GOLD, J); return; }
    m.round([[cx, 1.054, cz + 0.02, 0.01, 0.01], [cx, 1.068, cz + 0.02, 0.021, 0.021], [cx, 1.086, cz + 0.02, 0.021, 0.021], [cx, 1.1, cz + 0.02, 0.008, 0.008]], 8, CODE.pompon, J, { cap: true });
  },
  shako(m, o, J) {
    m.round([[0, 0.944, 0.002, 0.066, 0.0745], [0, 0.962, 0.002, 0.0675, 0.076], [0, 1.09, 0.002, 0.0745, 0.0825], [0, 1.128, 0.002, 0.0775, 0.0855], [0, 1.134, 0.002, 0.072, 0.08]], 16, BLACK, J, { cap: true });
    m.round([[0, 1.118, 0.002, 0.0785, 0.0865], [0, 1.132, 0.002, 0.079, 0.087]], 16, o.side === 'france' ? '#4a4340' : '#4b4035', J);
    visor(m, J);
    if (o.side === 'france') { // cords, a brass lozenge and the green plume of the light infantry
      for (const [y, d] of [[1.105, 0.05], [1.1, 0.035]]) m.pipe(span(10, (k) => { const a = (k - 0.5) * 2.9; return [Math.sin(a) * 0.078, y - d * Math.sin(k * Math.PI), -Math.cos(a) * 0.0865 + 0.002, 0.004]; }), 5, WHITE, J);
      m.sheet([[[-0.024, 1.03, -0.082], [0, 1.0, -0.0845]], [[0, 1.062, -0.0855], [0.024, 1.03, -0.082]]], GOLD, J).pipe([[-0.075, 1.12, -0.01, 0.01], [-0.08, 1.17, -0.012, 0.018], [-0.084, 1.27, -0.012, 0.02], [-0.086, 1.32, -0.012, 0.006]], 7, o.plume, J, { cap: true });
    } else {
      for (const [r, c, d] of [[0.02, WHITE, 0], [0.0155, '#e08a2c', 0.002], [0.009, BLACK, 0.004]]) m.pipe([[0, 1.094, -0.078 - d, r], [0, 1.094, -0.084 - d, r]], 10, c, J, { cap: true });
      m.pipe([[0, 1.03, -0.075, 0.016], [0, 1.03, -0.084, 0.014]], 9, GOLD, J, { cap: true }).pipe([[0, 1.072, -0.087, 0.003], [0, 1.044, -0.085, 0.003]], 4, GOLD, J);
      m.pipe([[0, 1.12, -0.072, 0.009], [0, 1.15, -0.072, 0.02], [0, 1.2, -0.072, 0.022], [0, 1.245, -0.07, 0.008]], 8, o.plume ?? BLACK, J, { cap: true });
    }
    strap(m, o.side === 'france' ? GOLD : BLACK, J);
  },
  bearskin(m, o, J) {
    const n = 18, ring = (y, w, d, z, s) => span(n - 1, (_, k) => { const a = (k / n) * Math.PI * 2, r = 1 + 0.05 * Math.sin(k * 5.3 + s * 2.1) + 0.03 * Math.sin(k * 2.7 + s); return [Math.cos(a) * w * r, y + 0.006 * Math.sin(k * 4.1 + s), z + Math.sin(a) * d * r]; });
    m.skin([ring(0.93, 0.068, 0.076, 0.004, 0), ring(0.955, 0.082, 0.09, 0.002, 1), ring(1.02, 0.092, 0.1, 0, 2), ring(1.09, 0.1, 0.108, 0, 3), ring(1.15, 0.096, 0.1, 0.002, 4), ring(1.2, 0.074, 0.078, 0.004, 5), ring(1.222, 0.04, 0.042, 0.004, 6)], FUR, J, { cap: true });
    if (!o.mounted) m.sheet([[[-0.05, 0.972, -0.087], [0, 0.972, -0.103], [0.05, 0.972, -0.087]], [[-0.044, 1.02, -0.096], [0, 1.02, -0.112], [0.044, 1.02, -0.096]], [[-0.012, 1.066, -0.111], [0, 1.072, -0.114], [0.012, 1.066, -0.111]]], '#cfa04a', J);
    m.pipe(span(10, (k) => { const a = (k - 0.5) * 2.6; return [Math.sin(a) * 0.104, 1.135 - 0.05 * Math.sin(k * Math.PI), -Math.cos(a) * 0.112, 0.0045]; }), 5, WHITE, J);
    m.pipe([[-0.09, 1.06, -0.03, 0.01], [-0.105, 1.12, -0.03, 0.019], [-0.112, 1.24, -0.028, 0.021], [-0.114, 1.3, -0.028, 0.006]], 7, RED, J, { cap: true }); strap(m, GOLD, J);
  },
  mitre(m, o, J) {
    m.round([[0, 0.942, 0.004, 0.066, 0.074], [0, 0.985, 0.004, 0.069, 0.077], [0, 1.06, 0.002, 0.055, 0.058], [0, 1.15, -0.012, 0.026, 0.028], [0, 1.215, -0.03, 0.006, 0.006]], 14, RED, J).round([[0, 0.94, 0.004, 0.068, 0.076], [0, 0.985, 0.004, 0.0715, 0.0795]], 14, WHITE, J);
    m.sheet(span(6, (v) => span(8, (k) => { const u = k * 2 - 1, w = 0.074 * (1 - v ** 1.8) + 0.004; return [u * w, 0.95 + v * 0.29, -0.078 * Math.sqrt(1 - 0.55 * u * u) + v * v * 0.036]; })), GOLD, J);
    m.round([[0, 1.225, -0.036, 0.008, 0.008], [0, 1.245, -0.036, 0.021, 0.021], [0, 1.262, -0.036, 0.008, 0.008]], 8, WHITE, J, { cap: true }); strap(m, GOLD, J);
  },
  // Helmets: Austrian black leather with a brass front and a woollen crest; French brass or steel with a turban and a horse's mane.
  helmet(m, o, J) {
    const metal = o.hat === 'steel' ? STEEL : o.hat === 'brass' ? '#cda047' : BLACK, austrian = o.hat === 'crest';
    m.round([[0, 0.944, 0.002, 0.066, 0.075], [0, 0.985, 0.002, 0.0665, 0.076], [0, 1.03, 0.004, 0.056, 0.065], [0, 1.06, 0.006, 0.036, 0.045], [0, 1.072, 0.008, 0.012, 0.02]], 16, metal, J, { cap: true }); visor(m, J);
    if (!austrian) m.round([[0, 0.943, 0.002, 0.069, 0.078], [0, 0.962, 0.002, 0.0735, 0.083], [0, 0.985, 0.002, 0.07, 0.079]], 14, '#5a4030', J);
    else m.sheet(span(3, (v) => span(6, (k) => { const u = k * 2 - 1; return [u * 0.058 * (1 - v * 0.75), 0.962 + v * 0.105, -0.08 * Math.sqrt(1 - 0.4 * u * u) + v * v * 0.02]; })), GOLD, J);
    const ridge = (r, lift) => span(9, (k) => { const a = -0.9 + k * 3.3; return [0, 1.0 + Math.cos(a) * (0.085 + lift), -Math.sin(-a) * (0.08 + lift) * (a < 0 ? 1 : 1.12), 0.006 + r * Math.sin(Math.min(1, k * 1.6 + 0.2) * Math.PI * 0.5), 0.02 + r]; });
    m.pipe(ridge(0.002, 0.004), 6, austrian ? BLACK : GOLD, J, { cap: true, foot: true });
    m.pipe(ridge(austrian ? 0.012 : 0.01, austrian ? 0.028 : 0.022).slice(0, austrian ? 10 : 8), 7, austrian ? (o.comb ?? '#d8b44a') : BLACK, J, { cap: true, foot: true });
    if (!austrian) m.pipe([[0, 1.06, 0.085, 0.014, 0.02], [0, 0.98, 0.115, 0.026, 0.022], [0, 0.86, 0.12, 0.034, 0.022], [0, 0.72, 0.125, 0.028, 0.018], [0, 0.63, 0.128, 0.006]], 8, BLACK, J, { cap: true }).pipe([[-0.07, 1.0, -0.02, 0.008], [-0.082, 1.07, -0.022, 0.016], [-0.09, 1.18, -0.022, 0.017], [-0.092, 1.24, -0.022, 0.005]], 7, RED, J, { cap: true });
    strap(m, austrian ? BLACK : GOLD, J);
  },
};
function visor(m, J) {
  const rim = (r, y) => (k) => { const a = (k - 0.5) * 2.3; return [Math.sin(a) * r * 0.92, y - 0.018 * Math.cos(a) * (r > 0.08 ? 1 : 0), -Math.cos(a) * r]; };
  m.sheet([span(8, rim(0.074, 0.958)), span(8, rim(0.112, 0.952))], BLACK, J, -1);
}
function strap(m, colour, J) { m.pipe(span(8, (k) => { const a = (k - 0.5) * 3; return [Math.sin(a) * 0.063, 0.95 - 0.093 * Math.cos(a) ** 0.7, -0.006 - Math.cos(a) * 0.052, 0.0035]; }), 4, colour, J); }

function head(m, o) {
  const J = JOINT.head;
  m.round([[0, 0.82, 0.006, 0.036, 0.038], [0, 0.85, 0.004, 0.036, 0.04], [0, 0.856, -0.008, 0.036, 0.046], [0, 0.868, -0.008, 0.046, 0.058], [0, 0.888, -0.005, 0.054, 0.065], [0, 0.91, -0.002, 0.0585, 0.068], [0, 0.935, 0, 0.061, 0.069], [0, 0.965, 0, 0.061, 0.069]], 14, SKIN, J);
  const tip = [0, 0.9035, -0.089], top = [0, 0.929, -0.067];
  for (const s of [-1, 1]) {
    m.tri(top, tip, [s * 0.0125, 0.9, -0.066], [s * 0.8, 0.25, -0.6], SKIN, J).tri(tip, [0, 0.8975, -0.066], [s * 0.0125, 0.9, -0.066], [0, -1, -0.3], SKIN, J);
    m.round([[s * 0.062, 0.898, 0.008, 0.004, 0.006], [s * 0.066, 0.908, 0.01, 0.006, 0.011], [s * 0.067, 0.922, 0.012, 0.006, 0.013], [s * 0.063, 0.931, 0.012, 0.004, 0.008]], 6, SKIN, J, { cap: true });
  }
  // Hair still tied behind in a short queue, as most of these armies wore it.
  if (o.queue) m.pipe([[0, 0.9, 0.062, 0.012], [0, 0.865, 0.08, 0.013], [0, 0.8, 0.105, 0.01], [0, 0.755, 0.112, 0.003]], 6, '#6a4a32', J).pipe([[0, 0.878, 0.074, 0.0145], [0, 0.862, 0.082, 0.0145]], 6, BLACK, J);
  (HATS[o.hat] ?? HATS.helmet)(m, o, J);
}

function musket(m) {
  const J = JOINT.weapon;
  m.pipe([[0, -0.2, 0.034, 0.012, 0.04], [0, -0.188, 0.032, 0.0145, 0.04], [0, -0.09, 0.016, 0.0135, 0.028], [0, -0.02, 0.002, 0.012, 0.017], [0, 0.05, 0, 0.0145, 0.018], [0, 0.17, 0, 0.012, 0.014], [0, 0.66, 0, 0.0095, 0.011]], 6, WOOD, J, { cap: true, foot: true });
  m.pipe([[0, 0.02, -0.014, 0.011], [0, 0.25, -0.013, 0.0095], [0, 0.79, -0.012, 0.0085]], 6, STEEL, J, { cap: true });
  for (const y of [0.26, 0.44, 0.62]) m.pipe([[0, y, -0.004, 0.0145, 0.019], [0, y + 0.02, -0.004, 0.014, 0.0185]], 6, STEEL, J);
  m.pipe([[0.014, 0.01, -0.002, 0.004, 0.011], [0.014, 0.085, -0.004, 0.004, 0.01]], 6, '#9aa0a2', J, { cap: true, foot: true }).pipe([[0.018, 0.045, -0.006, 0.004], [0.02, 0.06, -0.028, 0.006], [0.018, 0.072, -0.034, 0.004]], 4, '#8a8f90', J); // the lock and its flint
  m.pipe([[0, -0.02, 0.018, 0.003], [0, 0, 0.036, 0.003], [0, 0.03, 0.036, 0.003], [0, 0.05, 0.018, 0.003]], 4, GOLD, J);
  m.pipe([[0, 0.755, -0.012, 0.0125], [0, 0.79, -0.012, 0.0125]], 6, STEEL, J).pipe([[0.012, 0.775, -0.012, 0.005], [0.018, 0.81, -0.012, 0.0085, 0.005], [0.017, 0.96, -0.012, 0.0065, 0.004], [0.016, 1.055, -0.012, 0.001]], 4, '#f3f6f8', J);
}
/** The cloth of a flag as a sheet of squares; its pattern is painted by strokes.js from the side it belongs to. */
export function banner(m, o, W, H, y = 0.95) {
  const at = (i, k) => [0.1, y + 0.12 + (k / H) * 0.66, -0.19 + (i / W) * 0.8];
  for (let i = 0; i < W; i++) for (let k = 0; k < H; k++) m.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), [1, 0, 0], CODE[o.side], JOINT.flag);
}
function colours(m, o, y = 0.95) {
  m.pipe([[0.1, 0.35, -0.2, 0.014], [0.1, y + 0.86, -0.2, 0.012]], 8, o.side === 'france' ? '#2f4a86' : WOOD, 0); banner(m, o, 18, 6);
  if (o.side === 'france') { // the eagle on its block, wings half open, looking to its right
    m.box(0.1, y + 0.885, -0.2, 0.075, 0.035, 0.03, GOLD, 0).pipe([[0.1, y + 0.9, -0.2, 0.012], [0.1, y + 0.94, -0.203, 0.022], [0.1, y + 0.99, -0.206, 0.024], [0.1, y + 1.03, -0.2, 0.014], [0.106, y + 1.05, -0.2, 0.012], [0.126, y + 1.05, -0.2, 0.004]], 7, GOLD, 0, { cap: true });
    for (const s of [-1, 1]) m.sheet([[[0.1 + s * 0.012, y + 1.015, -0.2], [0.1 + s * 0.07, y + 1.05, -0.196], [0.1 + s * 0.1, y + 1.02, -0.192]], [[0.1 + s * 0.012, y + 0.94, -0.2], [0.1 + s * 0.05, y + 0.95, -0.196], [0.1 + s * 0.085, y + 0.93, -0.192]]], GOLD, 0);
  } else m.pipe([[0.1, y + 0.85, -0.2, 0.018], [0.1, y + 0.88, -0.2, 0.022, 0.01], [0.1, y + 0.97, -0.2, 0.002]], 6, GOLD, 0);
}

/** One man of the front ranks. role: 'rank', 'officer', 'drum', 'flag', 'gunner', or 'rider' for the upper half of a man in the saddle. */
export function nearMan(o, role = 'rank') {
  const m = shaper(), J = JOINT, officer = role === 'officer', dark = mixed(o.coat, '#1c1830', 0.22), high = o.side === 'russia' ? 0.215 : 0.3, cuff = o.cuff ?? RED;
  for (const s of [-1, 1]) {
    const L = s < 0 ? 0 : 1;
    if (role !== 'rider') {
      m.round([[s * 0.058, 0.5, 0, 0.054, 0.062], [s * 0.066, 0.42, 0, 0.062, 0.071], [s * 0.068, 0.34, -0.002, 0.056, 0.064], [s * 0.068, 0.275, -0.004, 0.049, 0.054], [s * 0.068, 0.245, -0.002, 0.034, 0.04]], 10, o.legs, J.thigh + L);
      // Long black gaiters buttoned over the knee, or the Russians' boots.
      m.round([[s * 0.068, 0.305, -0.002, 0.037, 0.042], [s * 0.068, 0.275, -0.004, 0.0505, 0.055], [s * 0.068, 0.215, 0.003, 0.043, 0.049]], 10, high > 0.25 ? BLACK : o.legs, J.shin + L).round([[s * 0.068, 0.225, 0.003, 0.046, 0.053], [s * 0.067, 0.18, 0.009, 0.0465, 0.054], [s * 0.066, 0.1, 0.004, 0.037, 0.043], [s * 0.066, 0.045, 0, 0.041, 0.05]], 10, BLACK, J.shin + L);
      m.pipe([[s * 0.066, 0.026, 0.056, 0.024, 0.022], [s * 0.066, 0.036, 0.034, 0.034, 0.034], [s * 0.067, 0.036, -0.02, 0.036, 0.036], [s * 0.069, 0.026, -0.075, 0.037, 0.026], [s * 0.071, 0.019, -0.112, 0.025, 0.018]], 8, BLACK, J.shin + L, { cap: true, foot: true });
    }
    m.round([[s * 0.135, 0.815, 0, 0.018, 0.03], [s * 0.15, 0.803, 0, 0.042, 0.052], [s * 0.163, 0.775, 0, 0.048, 0.055], [s * 0.174, 0.7, 0, 0.043, 0.048], [s * 0.184, 0.625, 0.004, 0.039, 0.043], [s * 0.185, 0.6, 0.004, 0.026, 0.03]], 9, o.coat, J.arm + L);
    m.round([[s * 0.185, 0.65, 0.004, 0.026, 0.03], [s * 0.185, 0.625, 0.004, 0.039, 0.043], [s * 0.182, 0.55, 0.002, 0.036, 0.04], [s * 0.179, 0.475, 0, 0.032, 0.036], [s * 0.179, 0.462, 0, 0.025, 0.029]], 9, o.coat, J.fore + L).round([[s * 0.179, 0.468, 0, 0.034, 0.038], [s * 0.18, 0.512, 0, 0.0365, 0.0405]], 9, cuff, J.fore + L);
    m.round([[s * 0.178, 0.468, 0, 0.018, 0.022], [s * 0.178, 0.445, -0.003, 0.02, 0.028], [s * 0.176, 0.415, -0.006, 0.019, 0.029], [s * 0.174, 0.395, -0.008, 0.014, 0.022]], 7, o.gloves ?? SKIN, J.fore + L, { cap: true }).pipe([[s * 0.172, 0.45, -0.024, 0.008], [s * 0.168, 0.425, -0.036, 0.0075], [s * 0.166, 0.41, -0.036, 0.005]], 5, o.gloves ?? SKIN, J.fore + L, { cap: true });
    if (officer || o.epaulettes) m.round([[s * 0.15, 0.79, 0, 0.056, 0.058], [s * 0.148, 0.818, 0, 0.05, 0.052], [s * 0.138, 0.828, 0, 0.022, 0.03]], 10, officer ? GOLD : o.epaulettes, 0, { cap: true });
    // The tails of the coat, turned back to show the lining.
    if (role !== 'rider') {
      const tail = (x0, x1, lift) => span(3, (v) => span(2, (k) => [s * (x0 + (x1 - x0) * k) * (1 - v * 0.25), 0.5 - v * (0.24 + (o.side === 'russia' ? -0.06 : 0)), Math.sqrt(Math.max(0, 1 - ((x0 + (x1 - x0) * k) / 0.15) ** 2)) * 0.1 + 0.012 + v * 0.035 + lift]));
      m.sheet(tail(0.006, 0.132, 0), dark, 0, -s).sheet(tail(0.07, 0.125, 0.004).map((row, r) => row.map(([x, y, z]) => [x + s * r * 0.004, y + 0.012, z])), o.lining ?? RED, 0, -s);
    }
  }
  if (role !== 'rider') m.round([[0, 0.4, 0, 0.122, 0.098], [0, 0.49, 0, 0.12, 0.09]], 14, o.legs, 0);
  m.round(COAT.map(([y, w, d]) => [0, y, 0, w, d]), 16, o.plate ? PLATE : o.coat, 0);
  if (o.plate) m.round([[0, 0.5, 0, 0.126, 0.099], [0, 0.55, 0, 0.127, 0.099], [0, 0.68, 0, 0.147, 0.108], [0, 0.76, 0, 0.15, 0.105], [0, 0.8, 0, 0.128, 0.088]], 16, PLATE, 0).round([[0, 0.488, 0, 0.13, 0.102], [0, 0.505, 0, 0.13, 0.102]], 14, RED, 0);
  m.round([[0, 0.828, 0.002, 0.058, 0.058], [0, 0.862, 0.002, 0.048, 0.051]], 12, o.collar ?? cuff, 0).round([[0, 0.85, 0.001, 0.044, 0.047], [0, 0.872, 0, 0.041, 0.046]], 10, BLACK, 0); // collar and stock
  if (officer) {
    m.round([[0, 0.478, 0, 0.134, 0.106], [0, 0.5, 0, 0.128, 0.1], [0, 0.535, 0, 0.127, 0.099]], 14, o.sash ?? GOLD, 0).pipe([[-0.1, 0.5, -0.07, 0.02, 0.012], [-0.115, 0.42, -0.085, 0.018, 0.012], [-0.115, 0.33, -0.095, 0.026, 0.012]], 6, o.sash ?? GOLD, 0, { cap: true });
    m.sheet(span(1, (v) => span(6, (k) => { const a = (k - 0.5) * 1.9; return [Math.sin(a) * (0.045 - 0.006 * v), 0.812 - 0.04 * Math.cos(a) * (0.5 + v * 0.8), -0.09 - 0.012 * v]; })), GOLD, 0); // the gorget
    m.pipe([[-0.15, 0.48, 0.02, 0.012], [-0.17, 0.3, 0.09, 0.012], [-0.18, 0.1, 0.2, 0.009]], 6, BLACK, 0, { cap: true });
    m.pipe([[0.176, 0.425, 0.03, 0.009], [0.176, 0.42, -0.05, 0.009]], 6, BLACK, J.fore + 1).pipe([[0.176, 0.42, -0.05, 0.004, 0.01], [0.176, 0.418, -0.62, 0.003, 0.007], [0.176, 0.418, -0.68, 0.001]], 6, '#eef2f5', J.fore + 1).pipe([[0.176, 0.42, -0.052, 0.006], [0.176, 0.385, -0.04, 0.005], [0.176, 0.38, 0, 0.005], [0.176, 0.41, 0.03, 0.005]], 5, GOLD, J.fore + 1);
  } else if (role === 'rider') m.strap([0.1, 0.8], [-0.12, 0.52], 0.03, BELT, -1, 0.012).strap([0.1, 0.8], [-0.12, 0.52], 0.03, BELT, 1, 0.012);
  else {
    m.strap([-0.1, 0.8], [0.115, 0.5], 0.028, BELT, -1).strap([-0.1, 0.8], [0.115, 0.5], 0.028, BELT, 1, 0.004);
    m.box(0.12, 0.44, 0.075, 0.062, 0.085, 0.085, BLACK, 0);                                                                     // cartridge box
  }
  if (role === 'rank' || role === 'flag' || role === 'gunner') {
    m.strap([0.1, 0.8], [-0.115, 0.5], 0.028, BELT, -1, 0.009).strap([0.1, 0.8], [-0.115, 0.5], 0.028, BELT, 1, 0.006).box(0.002, 0.658, -0.112, 0.026, 0.03, 0.008, GOLD, 0);
    m.pipe([[-0.125, 0.5, 0.06, 0.013], [-0.14, 0.3, 0.09, 0.007]], 6, BLACK, 0, { cap: true });                                 // the bayonet's scabbard
  }
  if (role === 'rank' || role === 'flag') {
    // A calfskin pack with the hair on, white straps, and the greatcoat rolled on top.
    m.box(0, 0.662, 0.146, 0.215, 0.19, 0.092, o.pack ?? HIDE, 0).pipe([[-0.132, 0.795, 0.142, 0.043], [0.132, 0.795, 0.142, 0.043]], 10, o.roll ?? '#b9ad98', 0, { cap: true, foot: true });
    for (const s of [-1, 1]) m.pipe([[s * 0.072, 0.795, 0.142, 0.0445], [s * 0.09, 0.795, 0.142, 0.0445]], 10, WHITE, 0).pipe([[s * 0.081, 0.75, 0.194, 0.009, 0.004], [s * 0.081, 0.575, 0.194, 0.009, 0.004]], 4, WHITE, 0).strap([s * 0.092, 0.808], [s * 0.112, 0.64], 0.022, BELT, -1, 0.004);
  }
  if (role === 'rank') musket(m);
  if (role === 'drum') {
    const x = 0.02, z = -0.215;
    m.round([[x, 0.345, z, 0.122, 0.122], [x, 0.535, z, 0.122, 0.122]], 18, GOLD, 0).round([[x, 0.33, z, 0.128, 0.128], [x, 0.355, z, 0.128, 0.128]], 18, o.hoop ?? '#2d55b0', 0).round([[x, 0.525, z, 0.128, 0.128], [x, 0.55, z, 0.128, 0.128]], 18, o.hoop ?? '#2d55b0', 0).round([[x, 0.54, z, 0.12, 0.12], [x, 0.546, z, 0.12, 0.12]], 18, WHITE, 0, { cap: true });
    for (let k = 0; k < 12; k++) { const p = (q, y) => { const a = (q / 12) * 6.2832; return [x + Math.cos(a) * 0.126, y, z + Math.sin(a) * 0.126, 0.0035]; }; m.pipe([p(k, k % 2 ? 0.35 : 0.53), p(k + 1, k % 2 ? 0.53 : 0.35)], 4, WHITE, 0); }
    for (const s of [-1, 1]) m.pipe([[s * 0.176, 0.42, 0.03, 0.007], [s * 0.1, 0.43, -0.21, 0.005], [s * 0.098, 0.43, -0.222, 0.008]], 6, WOOD, J.fore + (s < 0 ? 0 : 1), { cap: true });
  }
  if (role === 'flag') colours(m, o);
  head(m, officer && o.hat !== 'crest' ? { ...o, hat: 'cocked', feathered: true } : o);
  return m.v;
}

/** A horse near the reader, saddled and with its rider up unless it draws a gun. */
export function nearHorse(o, ridden = true) {
  const m = shaper(), hide = o.mount, dark = mixed(hide, '#17121a', 0.55), H = JOINT.horse, N = JOINT.neck, leather = '#3a2c24', DROP = -0.03;
  const ribs = (rings, sides, colour, j, opts) => m.skin(rings.map(([x, y, z, w, h]) => Array.from({ length: sides }, (_, k) => { const a = ((k + 0.5) / sides) * Math.PI * 2, s = Math.sin(a); return [x + Math.cos(a) * w * (s < 0 ? 1 : 1 - 0.18 * s), y + DROP + s * h, z]; })), colour, j, opts);
  const pipe = (pts, ...rest) => m.pipe(pts.map(([x, y, z, ...r]) => [x, y + DROP, z, ...r]), ...rest);
  ribs([[0, 0.83, 0.6, 0.03, 0.04], [0, 0.82, 0.57, 0.1, 0.11], [0, 0.815, 0.48, 0.155, 0.165], [0, 0.805, 0.34, 0.178, 0.18], [0, 0.785, 0.16, 0.168, 0.168], [0, 0.765, -0.04, 0.17, 0.182], [0, 0.765, -0.22, 0.165, 0.2], [0, 0.79, -0.36, 0.148, 0.195], [0, 0.82, -0.46, 0.11, 0.155], [0, 0.84, -0.52, 0.05, 0.08]], 14, hide, H, { cap: true, foot: true });
  pipe([[0, 0.84, -0.34, 0.1, 0.17], [0, 0.96, -0.46, 0.08, 0.145], [0, 1.09, -0.555, 0.064, 0.115], [0, 1.2, -0.62, 0.055, 0.09], [0, 1.27, -0.66, 0.045, 0.07]], 12, hide, N, { cap: true });
  pipe([[0, 1.29, -0.635, 0.035, 0.04], [0, 1.265, -0.69, 0.054, 0.075], [0, 1.215, -0.76, 0.053, 0.078], [0, 1.15, -0.835, 0.041, 0.058], [0, 1.085, -0.905, 0.035, 0.045]], 12, hide, N, { foot: true });
  pipe([[0, 1.09, -0.9, 0.035, 0.045], [0, 1.045, -0.95, 0.038, 0.043], [0, 1.015, -0.975, 0.032, 0.034]], 10, dark, N, { cap: true });
  for (const s of [-1, 1]) {
    pipe([[s * 0.032, 1.29, -0.655, 0.018, 0.012], [s * 0.04, 1.33, -0.662, 0.019, 0.01], [s * 0.042, 1.385, -0.672, 0.002]], 6, hide, N);
    pipe([[s * 0.046, 1.235, -0.765, 0.013, 0.011], [s * 0.054, 1.235, -0.767, 0.009, 0.008]], 7, '#171210', N, { cap: true });
    pipe([[s * 0.05, 1.31, -0.645, 0.006], [s * 0.058, 1.23, -0.72, 0.006], [s * 0.044, 1.085, -0.88, 0.006]], 4, leather, N);
    if (ridden) pipe([[s * 0.044, 1.085, -0.885, 0.0055], [s * 0.1, 1.03, -0.62, 0.005], [s * 0.05, 1.08, -0.25, 0.005]], 4, leather, N);
  }
  pipe([[0, 1.15, -0.885, 0.006], [0.043, 1.125, -0.86, 0.006], [0, 1.07, -0.835, 0.006], [-0.043, 1.125, -0.86, 0.006], [0, 1.15, -0.885, 0.006]], 4, leather, N);
  pipe([[0, 1.0, -0.3, 0.014, 0.04], [0, 1.12, -0.42, 0.02, 0.055], [0, 1.25, -0.525, 0.02, 0.05], [0, 1.335, -0.61, 0.018, 0.036], [0, 1.3, -0.69, 0.016, 0.018], [0, 1.24, -0.735, 0.006]], 7, dark, N, { cap: true, foot: true });
  pipe(span(5, (k) => [0.05, 1.27 - k * 0.27, -0.57 + k * 0.23, 0.012, 0.055]), 6, dark, JOINT.mane, { cap: true, foot: true }); // the mane, falling to one side
  pipe([[0, 0.9, 0.55, 0.025], [0, 0.84, 0.62, 0.038], [0, 0.62, 0.675, 0.05], [0, 0.4, 0.69, 0.042], [0, 0.24, 0.7, 0.01]], 8, dark, JOINT.tail);
  [[-1, -0.33], [1, -0.33], [-1, 0.42], [1, 0.42]].forEach(([s, z], i) => {
    const x = s * 0.098, back = i > 1;
    m.round(back ? [[x, 0.83, z, 0.055, 0.12], [x, 0.72, z, 0.074, 0.138], [x, 0.58, z + 0.005, 0.056, 0.094], [x, 0.47, z + 0.03, 0.037, 0.055], [x, 0.39, z + 0.045, 0.035, 0.049], [x, 0.345, z + 0.04, 0.027, 0.036]]
      : [[x, 0.81, z, 0.055, 0.1], [x, 0.7, z, 0.065, 0.097], [x, 0.56, z - 0.004, 0.047, 0.062], [x, 0.45, z - 0.006, 0.036, 0.043], [x, 0.385, z - 0.008, 0.038, 0.043], [x, 0.345, z - 0.004, 0.028, 0.032]], 10, hide, JOINT.up + i);
    const top = back ? z + 0.04 : z - 0.004, foot = back ? z + 0.02 : z - 0.01;
    m.round([[x, 0.38, top, 0.03, 0.035], [x, 0.34, top, 0.028, 0.034], [x, 0.2, foot + 0.012, 0.022, 0.026], [x, 0.12, foot + 0.008, 0.029, 0.034]], 8, o.sock ? hide : dark, JOINT.low + i).round([[x, 0.125, foot + 0.008, 0.0295, 0.0345], [x, 0.07, foot - 0.008, 0.026, 0.029], [x, 0.055, foot - 0.012, 0.034, 0.04], [x, 0, foot - 0.024, 0.043, 0.052]], 8, i % 3 ? dark : (o.sock ?? dark), JOINT.low + i, { cap: true });
  });
  if (!ridden) { m.pipe([[0, 0.79, -0.33, 0.165, 0.215], [0, 0.8, -0.385, 0.155, 0.208], [0, 0.81, -0.42, 0.14, 0.19]], 14, leather, H); for (const s of [-1, 1]) m.pipe([[s * 0.165, 0.72, -0.36, 0.008], [s * 0.19, 0.66, 0.1, 0.008], [s * 0.17, 0.6, 0.72, 0.008]], 5, leather, H); return m.v; }
  // The saddle cloth in the regiment's colour with its border, the valise behind, holsters before.
  const cloth = o.cloth ?? o.trim, drape = (grow, y0) => (s) => span(4, (v) => span(6, (k) => { const z = -0.2 - grow + k * (0.6 + grow * 2) + v * 0.05, a = v * 1.25; return [s * Math.sin(a) * (0.205 + grow * 0.1), 0.985 + grow * 0.05 - (1 - Math.cos(a)) * 0.2 - v * v * (y0 + k * k * 0.07 + grow), z]; }));
  for (const s of [-1, 1]) m.sheet(drape(0.022, 0.05)(s), o.lace ?? GOLD, H, s).sheet(drape(0, 0.045)(s).map((row) => row.map(([x, y, z]) => [x * 1.03, y + 0.004, z])), cloth, H, s);
  ribs([[0, 0.785, -0.02, 0.186, 0.196], [0, 0.782, -0.06, 0.186, 0.2]], 14, leather, H);
  m.pipe([[0, 1.0, 0.2, 0.075, 0.022], [0, 0.97, 0.12, 0.1, 0.03], [0, 0.955, 0.02, 0.095, 0.03], [0, 0.985, -0.08, 0.05, 0.03], [0, 1.02, -0.13, 0.02, 0.02]], 10, '#6a4a33', H, { cap: true, foot: true });
  m.pipe([[-0.17, 1.0, 0.27, 0.052], [0.17, 1.0, 0.27, 0.052]], 10, o.roll ?? o.coat, H, { cap: true, foot: true });
  for (const s of [-1, 1]) {
    m.pipe([[s * 0.06, 0.985, 0.075, 0.07, 0.07], [s * 0.15, 0.955, -0.01, 0.065, 0.068], [s * 0.216, 0.87, -0.14, 0.052, 0.054], [s * 0.222, 0.835, -0.13, 0.04, 0.04]], 10, o.legs, JOINT.rider, { cap: true });
    m.round([[s * 0.222, 0.895, -0.125, 0.05, 0.055], [s * 0.226, 0.77, -0.095, 0.044, 0.05], [s * 0.23, 0.62, -0.07, 0.034, 0.038], [s * 0.23, 0.565, -0.07, 0.034, 0.042]], 10, BLACK, JOINT.rider).pipe([[s * 0.23, 0.555, -0.03, 0.026, 0.024], [s * 0.23, 0.548, -0.1, 0.03, 0.022], [s * 0.232, 0.54, -0.17, 0.018, 0.014]], 8, BLACK, JOINT.rider, { cap: true, foot: true });
    m.pipe([[s * 0.236, 0.93, -0.07, 0.004, 0.009], [s * 0.24, 0.59, -0.09, 0.004, 0.009]], 4, leather, JOINT.rider).pipe([[s * 0.2, 0.535, -0.09, 0.008, 0.02], [s * 0.266, 0.535, -0.09, 0.008, 0.02]], 5, STEEL, JOINT.rider);
    m.pipe([[s * 0.1, 0.99, -0.2, 0.035], [s * 0.15, 0.86, -0.27, 0.028]], 7, leather, H, { cap: true, foot: true });
  }
  // The man himself: the foot soldier from the hips up, his left hand at the reins and his right with the sword.
  const up = nearMan({ ...o, mounted: true }, 'rider'), bend = (i, y0, a) => { for (const k of [1, 4]) { const base = k === 1 ? y0 : 0, y = up[i + k] - base, z = up[i + k + 1]; up[i + k] = y * Math.cos(a) - z * Math.sin(a) + base; up[i + k + 1] = y * Math.sin(a) + z * Math.cos(a); } };
  for (let i = 0; i < up.length; i += 10) {
    const j = up[i + 9], right = j === JOINT.arm + 1 || j === JOINT.fore + 1;
    if (j === JOINT.fore || j === JOINT.fore + 1) bend(i, 0.62, right ? 1.2 : 1.35); if (j >= JOINT.arm && j < JOINT.fore + 2) { up[i] *= right ? 1 : 0.86; bend(i, 0.79, right ? 0.05 : 0.3); }
    up[i + 1] += SEAT[0]; up[i + 2] += SEAT[1]; up[i + 9] = right ? JOINT.sword : JOINT.rider; for (let k = 0; k < 10; k++) m.v.push(up[i + k]);
  }
  const S = JOINT.sword, hx = 0.178, hy = 1.045, hz = -0.165;
  if (o.lance) { m.pipe([[hx, 0.62, hz + 0.06, 0.011], [hx, 2.18, hz - 0.14, 0.009]], 6, WOOD, S).pipe([[hx, 2.18, hz - 0.14, 0.008], [hx, 2.22, hz - 0.145, 0.013, 0.006], [hx, 2.32, hz - 0.158, 0.001]], 5, STEEL, S).sheet([[[hx, 2.14, hz - 0.13], [hx, 2.08, hz + 0.02], [hx, 2.1, hz + 0.15]], [[hx, 1.98, hz - 0.11], [hx, 2.0, hz + 0.03], [hx, 2.05, hz + 0.15]]], RED, S); return m.v; }
  if (o.unarmed) return m.v;
  m.pipe([[hx, hy - 0.05, hz + 0.01, 0.01], [hx, hy + 0.045, hz - 0.012, 0.01]], 6, BLACK, S).pipe([[hx, hy + 0.05, hz - 0.03, 0.006], [hx, hy + 0.02, hz - 0.055, 0.005], [hx, hy - 0.03, hz - 0.035, 0.005], [hx, hy - 0.052, hz + 0.005, 0.005]], 5, GOLD, S);
  m.pipe([[hx, hy + 0.05, hz - 0.012, 0.004, 0.013], [hx, hy + 0.35, hz - (o.plate ? 0.085 : 0.12), 0.004, 0.012], [hx, hy + 0.58, hz - (o.plate ? 0.145 : 0.13), 0.003, 0.01], [hx, hy + 0.7, hz - (o.plate ? 0.175 : 0.1), 0.001]], 6, '#f3f7fa', S);
  return m.v;
}

/** A field gun close to: a bronze barrel on two cheeks and a single trail, with spoked wheels that turn on the road. */
export function nearGun(o) {
  const m = shaper(), K = JOINT.kick, W = JOINT.wheel, paint = o.carriage, dark = mixed(paint, '#1c1830', 0.18), iron = '#3a3633', R = 0.35;
  for (const s of [-1, 1]) {
    const x = s * 0.29, round = (r, n) => span(n, (k) => [x, R + Math.sin(k * Math.PI * 2) * r, Math.cos(k * Math.PI * 2) * r]);
    m.pipe(round(R - 0.018, 16).map((p) => [...p, 0.018]), 5, paint, W).pipe(round(R - 0.004, 16).map((p) => [...p, 0.02, 0.006]), 4, iron, W).pipe([[x - 0.045, R, 0, 0.03], [x - 0.02, R, 0, 0.042], [x + 0.02, R, 0, 0.042], [x + 0.045, R, 0, 0.03]], 8, paint, W, { cap: true, foot: true });
    for (let k = 0; k < 12; k++) { const c = Math.cos((k / 12) * Math.PI * 2), q = Math.sin((k / 12) * Math.PI * 2); m.pipe([[x, R + q * 0.035, c * 0.035, 0.0105], [x, R + q * (R - 0.025), c * (R - 0.025), 0.009]], 4, paint, W); }
    m.skin([0.1, 0.128].map((q) => [[0.4, -0.17], [0.52, -0.15], [0.56, -0.05], [0.56, 0.06], [0.47, 0.22], [0.35, 0.42], [0.27, 0.4], [0.33, 0.1]].map(([y, z]) => [s * q, y, z])), paint, K, { cap: true, foot: true });
  }
  m.pipe([[-0.29, R, 0, 0.026], [0.29, R, 0, 0.026]], 6, iron, K).box(0, 0.355, 0, 0.46, 0.075, 0.09, paint, K);
  m.pipe([[0, 0.548, 0.43, 0.012], [0, 0.548, 0.415, 0.03], [0, 0.549, 0.385, 0.03], [0, 0.55, 0.365, 0.018], [0, 0.551, 0.345, 0.05], [0, 0.552, 0.32, 0.084], [0, 0.553, 0.29, 0.088], [0, 0.554, 0.28, 0.08], [0, 0.562, 0.08, 0.077], [0, 0.573, -0.2, 0.066], [0, 0.586, -0.56, 0.055], [0, 0.589, -0.63, 0.058], [0, 0.591, -0.68, 0.07], [0, 0.592, -0.705, 0.066], [0, 0.592, -0.71, 0.04]], 14, '#c39a45', K);
  m.pipe([[0, 0.592, -0.708, 0.041], [0, 0.592, -0.66, 0.036]], 12, BLACK, K, { cap: true }).pipe([[-0.14, 0.555, 0, 0.026], [0.14, 0.555, 0, 0.026]], 8, '#c39a45', K, { cap: true, foot: true });
  for (const z of [0.12, 0.02]) m.pipe(span(6, (k) => { const a = Math.PI * k; return [Math.cos(a) * 0.03, 0.635 + Math.sin(a) * 0.035, z, 0.007]; }), 5, '#c39a45', K);                                      // the two handles
  m.pipe([[0, 0.375, 0.04, 0.085, 0.06], [0, 0.29, 0.4, 0.08, 0.06], [0, 0.14, 0.86, 0.062, 0.055], [0, 0.05, 1.08, 0.055, 0.045]], 8, dark, K, { cap: true, foot: true }).pipe([[0.02, 0.36, 0.5, 0.012], [0.02, 0.3, 1.1, 0.012]], 5, WOOD, K, { cap: true });
  return m.v;
}
