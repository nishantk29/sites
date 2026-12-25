// The people of the picture as small jointed models: foot soldiers, horsemen, guns, flags. Every part names the joint it hangs
// from, and troops.js swings it. A figure stands on y = 0 facing north (-z) and a man is 1 high to the crown. The dress is
// 1805: French in blue with cocked hats, Russians in dark green with tall shakos, Austrians in white with crested helmets.
import { nearMan, nearHorse, nearGun, banner } from './near.js';

export const FLOATS = 10; // place, normal, colour, joint
// Not colours: strokes.js paints a flag's pattern on the first three, and gives each man his company's pompon for the last.
export const CODE = { france: '#ff00f1', russia: '#ff00f2', austria: '#ff00f3', pompon: '#ff00ff' };
// Joints. A man: body, head, thigh and shin of each side, arm and forearm of each side, weapon, flag. A horse: from 20 up.
export const JOINT = { body: 0, head: 1, thigh: 2, shin: 4, arm: 6, fore: 8, weapon: 10, flag: 11, horse: 20, neck: 21, mane: 22, tail: 23, rider: 24, sword: 25, up: 26, low: 30, wheel: 34, kick: 35 };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const mixed = (a, b, k) => { const p = hex(a), q = hex(b); return `#${p.map((v, i) => Math.round((v + (q[i] - v) * k) * 255).toString(16).padStart(2, '0')).join('')}`; };
const SKIN = '#dba886', LEATHER = '#8d6440', WOOD = '#6b452c', STEEL = '#c9d0d6', BLACK = '#2b2728', WHITE = '#f6f1e4', GOLD = '#d2a137', RED = '#b8362a';

function maker() {
  const v = [];
  const corner = (p, n, c, j) => v.push(...p, ...n, ...c, j);
  const tri = (a, b, c, na, nb, nc, col, j) => { corner(a, na, col, j); corner(b, nb, col, j); corner(c, nc, col, j); };
  return {
    v,
    // A limb or trunk: rings [x, y, z, width, depth] joined by `sides` faces, along y or (for a horse's back) along z.
    tube(rings, sides, colour, j, { along = 'y', cap = false, turn = 0 } = {}) {
      const col = hex(colour), at = (r, k) => {
        const a = ((k + turn) / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        return along === 'y' ? [[r[0] + c * r[3], r[1], r[2] + s * r[4]], [c, 0.12, s]] : along === 'z' ? [[r[0] + c * r[3], r[1] + s * r[4], r[2]], [c, s, 0]] : [[r[0], r[1] + s * r[3], r[2] + c * r[4]], [0, s, c]];
      };
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
        const [a, na] = at(rings[i], k), [b, nb] = at(rings[i], k + 1), [c, nc] = at(rings[i + 1], k + 1), [d, nd] = at(rings[i + 1], k);
        tri(a, b, c, na, nb, nc, col, j); tri(a, c, d, na, nc, nd, col, j);
      }
      if (cap) { const r = rings[rings.length - 1], n = along === 'y' ? [0, 1, 0] : along === 'z' ? [0, 0, Math.sign(r[2] - rings[0][2]) || 1] : [1, 0, 0]; for (let k = 1; k < sides - 1; k++) tri(at(r, 0)[0], at(r, k)[0], at(r, k + 1)[0], n, n, n, col, j); }
    },
    quad(a, b, c, d, n, colour, j) { const col = hex(colour); tri(a, b, c, n, n, n, col, j); tri(a, c, d, n, n, n, col, j); },
    tri(a, b, c, n, colour, j) { tri(a, b, c, n, n, n, hex(colour), j); },
  };
}

// Hats, with the crown of the head at y, z forward negative. `few` draws the far-off version.
function hat(m, kind, o, y, z, j, few) {
  const n = few ? 4 : 6;
  if (kind === 'cocked') { // worn across, as the French line did for the last time that year
    m.tri([-0.17, y - 0.05, z], [0.17, y - 0.05, z], [0, y + 0.13, z - 0.01], [0, 0.3, -1], BLACK, j); m.tri([-0.17, y - 0.05, z + 0.02], [0.17, y - 0.05, z + 0.02], [0, y + 0.13, z + 0.01], [0, 0.3, 1], BLACK, j);
    if (!few) { m.tube([[0, y - 0.06, z, 0.075, 0.09], [0, y + 0.06, z, 0.05, 0.05]], 5, BLACK, j, { cap: true }); m.quad([0.05, y - 0.01, z - 0.05], [0.09, y - 0.01, z - 0.05], [0.09, y + 0.1, z - 0.02], [0.05, y + 0.1, z - 0.02], [0, 0, -1], o.trim, j); }
  } else if (kind === 'shako') {
    m.tube([[0, y - 0.05, z, 0.07, 0.075], [0, y + 0.13, z, 0.078, 0.083]], n, BLACK, j, { cap: true });
    m.tube([[0, y + 0.13, z - 0.06, 0.016, 0.016], [0, y + 0.29, z - 0.06, 0.024, 0.024]], 3, o.plume ?? o.trim, j);
    if (!few) m.quad([-0.03, y, z - 0.09], [0.03, y, z - 0.09], [0.03, y + 0.07, z - 0.095], [-0.03, y + 0.07, z - 0.095], [0, 0, -1], GOLD, j);
  } else if (kind === 'bearskin') {
    m.tube([[0, y - 0.06, z, 0.075, 0.08], [0, y + 0.08, z, 0.1, 0.105], [0, y + 0.2, z + 0.01, 0.05, 0.05]], n, '#33261f', j, { cap: true });
    m.tube([[-0.08, y + 0.05, z, 0.018, 0.018], [-0.09, y + 0.26, z, 0.024, 0.024]], 3, RED, j);
  } else if (kind === 'mitre') {
    m.tube([[0, y - 0.06, z, 0.075, 0.075], [0, y + 0.26, z - 0.02, 0.012, 0.012]], n, GOLD, j); if (!few) m.tube([[0, y + 0.24, z - 0.02, 0.03, 0.03], [0, y + 0.29, z - 0.02, 0.01, 0.01]], 4, RED, j);
  } else { // a helmet with a comb: Austrian felt, or French and Russian brass and steel with a mane down the back
    const metal = kind === 'steel' ? STEEL : kind === 'brass' ? GOLD : BLACK;
    m.tube([[0, y - 0.06, z, 0.07, 0.078], [0, y + 0.06, z, 0.045, 0.055]], n, metal, j, { cap: true });
    const comb = kind === 'crest' ? (o.comb ?? GOLD) : BLACK;
    m.quad([0, y + 0.03, z - 0.1], [0, y + 0.03, z + 0.1], [0, y + 0.13, z + 0.1], [0, y + 0.15, z - 0.07], [1, 0.4, 0], comb, j);
    if (kind !== 'crest') m.quad([0.025, y + 0.11, z + 0.07], [-0.025, y + 0.11, z + 0.07], [-0.03, y - 0.2, z + 0.14], [0.03, y - 0.2, z + 0.14], [0, 0.3, 1], BLACK, j);
  }
}

// A foot soldier. role: 'rank', 'officer' (sword, sash, no pack), 'drum', 'flag', 'gunner'.
function man(o, role = 'rank', m = maker()) {
  const { coat, legs, trim } = o, boots = o.boots ?? BLACK, dark = mixed(coat, '#1c1830', 0.25);
  for (const s of [-1, 1]) {
    const L = s < 0 ? 0 : 1;
    m.tube([[s * 0.07, 0.49, 0, 0.066, 0.075], [s * 0.066, 0.25, 0, 0.048, 0.055]], 4, legs, JOINT.thigh + L);
    m.tube([[s * 0.066, 0.27, 0, 0.05, 0.055], [s * 0.064, 0.04, 0, 0.036, 0.042]], 4, boots, JOINT.shin + L);
    m.tube([[s * 0.066, 0.035, 0.05, 0.036, 0.034], [s * 0.07, 0.025, -0.1, 0.03, 0.022]], 3, BLACK, JOINT.shin + L, { along: 'z' });
    m.tube([[s * 0.16, 0.8, 0, 0.05, 0.055], [s * 0.185, 0.61, 0.01, 0.038, 0.042]], 4, coat, JOINT.arm + L);
    m.tube([[s * 0.185, 0.63, 0.01, 0.038, 0.04], [s * 0.175, 0.46, 0, 0.034, 0.036]], 4, mixed(coat, trim, 0.35), JOINT.fore + L);
    m.tube([[s * 0.175, 0.47, 0, 0.03, 0.03], [s * 0.172, 0.41, -0.01, 0.02, 0.02]], 3, SKIN, JOINT.fore + L);
  }
  m.tube([[0, 0.43, 0, 0.13, 0.1], [0, 0.58, 0, 0.115, 0.088], [0, 0.78, 0, 0.15, 0.095], [0, 0.85, 0, 0.055, 0.055]], 6, coat, 0);
  for (const s of [-1, 1]) m.quad([s * 0.02, 0.5, 0.09], [s * 0.12, 0.5, 0.075], [s * 0.1, 0.27, 0.13], [s * 0.03, 0.27, 0.14], [0, 0.2, 1], dark, 0); // the tails of the coat
  m.quad([-0.055, 0.56, -0.098], [0.055, 0.56, -0.098], [0.075, 0.79, -0.1], [-0.075, 0.79, -0.1], [0, 0.2, -1], o.lapel ?? coat, 0);
  if (o.plate) m.tube([[0, 0.54, 0, 0.125, 0.1], [0, 0.78, 0, 0.155, 0.108]], 6, STEEL, 0);
  m.tube([[0, 0.79, 0, 0.068, 0.068], [0, 0.84, 0, 0.055, 0.055]], 5, trim, 0);
  if (role === 'rank' || role === 'gunner') {
    m.quad([-0.13, 0.76, -0.1], [-0.1, 0.8, -0.1], [0.12, 0.52, -0.107], [0.09, 0.49, -0.107], [0, 0.2, -1], WHITE, 0);
    m.quad([0.13, 0.76, -0.103], [0.1, 0.8, -0.103], [-0.12, 0.52, -0.11], [-0.09, 0.49, -0.11], [0, 0.2, -1], WHITE, 0);
  }
  if (role === 'rank') {
    m.tube([[0, 0.55, 0.14, 0.105, 0.062], [0, 0.75, 0.14, 0.105, 0.062]], 4, LEATHER, 0, { turn: 0.5, cap: true });
    m.tube([[-0.12, 0.79, 0.14, 0.04, 0.04], [0.12, 0.79, 0.14, 0.04, 0.04]], 4, o.roll ?? '#b9ad98', 0, { along: 'x' });
    // The musket, upright from the hand; the bayonet is fixed.
    m.tube([[0, -0.12, 0.02, 0.024, 0.04], [0, 0.12, 0, 0.02, 0.026], [0, 0.6, 0, 0.012, 0.012]], 3, WOOD, JOINT.weapon);
    m.tube([[0, 0.1, -0.014, 0.011, 0.011], [0, 0.78, -0.014, 0.01, 0.01]], 3, '#8f979e', JOINT.weapon); m.tri([-0.012, 0.76, -0.01], [0.012, 0.76, -0.01], [0, 1.06, -0.012], [0, 0.2, -1], '#f3f6f8', JOINT.weapon);
  }
  if (role === 'officer') { m.tube([[0, 0.49, 0, 0.136, 0.108], [0, 0.54, 0, 0.128, 0.1]], 6, o.sash ?? GOLD, 0); m.tube([[0.172, 0.44, -0.02, 0.02, 0.02], [0.172, 0.42, -0.62, 0.008, 0.008]], 3, '#eef2f5', JOINT.fore + 1, { along: 'z' }); }
  if (role === 'drum') { m.tube([[0.03, 0.36, -0.2, 0.12, 0.12], [0.03, 0.56, -0.2, 0.12, 0.12]], 7, o.drum ?? GOLD, 0); m.tube([[0.03, 0.53, -0.2, 0.125, 0.125], [0.03, 0.57, -0.2, 0.125, 0.125]], 7, WHITE, 0, { cap: true }); for (const s of [-1, 1]) m.tube([[s * 0.17, 0.42, -0.01, 0.01, 0.01], [s * 0.1, 0.42, -0.2, 0.008, 0.008]], 3, WHITE, JOINT.fore + (s < 0 ? 0 : 1), { along: 'z' }); }
  if (role === 'flag') flag(m, o.flag);
  m.tube([[0, 0.83, 0, 0.05, 0.05], [0, 0.9, -0.005, 0.062, 0.068], [0, 0.99, 0, 0.055, 0.06]], 5, SKIN, JOINT.head);
  m.quad([-0.055, 0.86, 0.06], [0.055, 0.86, 0.06], [0.05, 0.98, 0.065], [-0.05, 0.98, 0.065], [0, 0, 1], '#5a4032', JOINT.head);
  hat(m, role === 'officer' && o.hat !== 'crest' ? 'cocked' : o.hat, o, 0.99, 0, JOINT.head, false);
  return m.v;
}

// The same man for far away and for the shadows: the same joints, far fewer faces, and the coat laid on in his army's own colour.
function farMan(o, m = maker()) {
  for (const s of [-1, 1]) m.tube([[s * 0.07, 0.48, 0, 0.075, 0.08], [s * 0.066, 0, 0, 0.05, 0.07]], 3, mixed(o.legs, o.coat, 0.12), JOINT.thigh + (s < 0 ? 0 : 1));
  m.tube([[0, 0.38, 0, 0.16, 0.13], [0, 0.8, 0, 0.19, 0.12]], 4, o.far, 0, { cap: true, turn: 0.5 });
  m.tube([[0, 0.8, 0, 0.07, 0.07], [0, 0.98, 0, 0.07, 0.07]], 3, SKIN, JOINT.head);
  hat(m, o.hat, o, 0.99, 0, JOINT.head, true);
  m.tri([-0.018, 0, 0], [0.018, 0, 0], [0, 1.02, 0], [0, 0.3, -1], '#8d8f92', JOINT.weapon); m.tri([0, 0, -0.018], [0, 0, 0.018], [0, 1.02, 0], [1, 0.3, 0], '#8d8f92', JOINT.weapon);
  return m.v;
}

// The flag: a pole and a cloth of small squares. The pattern is painted on by strokes.js.
function flag(m, side, y = 0.95) {
  m.tube([[0.1, 0.35, -0.2, 0.016, 0.016], [0.1, y + 0.86, -0.2, 0.013, 0.013]], 3, '#2f4a86', 0);
  m.tube([[0.1, y + 0.84, -0.2, 0.04, 0.02], [0.1, y + 0.98, -0.2, 0.02, 0.01]], 4, GOLD, 0);
  banner(m, { side }, 8, 3, y);
}

// A horse, with a rider unless it draws a gun.
function horse(o, ridden = true, m = maker()) {
  const hide = o.mount, dark = mixed(hide, '#17121a', 0.5), H = JOINT.horse;
  m.tube([[0, 0.76, 0.56, 0.06, 0.08], [0, 0.76, 0.44, 0.17, 0.18], [0, 0.73, 0.1, 0.175, 0.17], [0, 0.75, -0.3, 0.16, 0.19], [0, 0.78, -0.47, 0.07, 0.1]], 6, hide, H, { along: 'z' });
  m.tube([[0, 0.76, -0.34, 0.1, 0.15], [0, 1.06, -0.6, 0.06, 0.09], [0, 1.2, -0.68, 0.055, 0.075]], 5, hide, JOINT.neck);
  m.tube([[0, 1.17, -0.62, 0.062, 0.075], [0, 1.1, -0.8, 0.05, 0.055], [0, 1.02, -0.93, 0.035, 0.038]], 4, hide, JOINT.neck, { along: 'z', cap: true });
  for (const s of [-1, 1]) m.tri([s * 0.02, 1.22, -0.66], [s * 0.055, 1.22, -0.64], [s * 0.04, 1.32, -0.66], [0, 0.4, -1], hide, JOINT.neck);
  for (let i = 0; i < 4; i++) { const y = 0.9 + i * 0.09, z = -0.4 - i * 0.065; m.tri([0, y, z], [0, y + 0.1, z - 0.07], [0, y + 0.02 - i * 0.01, z + 0.17], [1, 0.4, 0], dark, JOINT.mane); }
  for (let i = 0; i < 3; i++) { const y = [0.84, 0.72, 0.52, 0.3], z = [0.54, 0.64, 0.7, 0.74], w = [0.03, 0.05, 0.055, 0.01]; m.quad([-w[i], y[i], z[i]], [w[i], y[i], z[i]], [w[i + 1], y[i + 1], z[i + 1]], [-w[i + 1], y[i + 1], z[i + 1]], [0, 0.3, 1], dark, JOINT.tail); m.quad([0, y[i], z[i] - w[i]], [0, y[i], z[i] + w[i]], [0, y[i + 1], z[i + 1] + w[i + 1]], [0, y[i + 1], z[i + 1] - w[i + 1]], [1, 0.2, 0], dark, JOINT.tail); }
  [[-1, -0.33], [1, -0.33], [-1, 0.42], [1, 0.42]].forEach(([s, z], i) => {
    m.tube([[s * 0.1, 0.72, z, 0.06, i > 1 ? 0.12 : 0.09], [s * 0.1, 0.36, z + (i > 1 ? 0.03 : 0), 0.034, 0.042]], 4, hide, JOINT.up + i);
    m.tube([[s * 0.1, 0.38, z + (i > 1 ? 0.03 : 0), 0.034, 0.04], [s * 0.1, 0.02, z, 0.026, 0.032]], 3, i % 3 ? dark : (o.sock ?? dark), JOINT.low + i);
  });
  if (!ridden) { m.tube([[0, 0.78, -0.36, 0.12, 0.2], [0, 0.78, -0.43, 0.11, 0.19]], 6, LEATHER, H, { along: 'z' }); return m.v; }
  const R = JOINT.rider;
  for (const s of [-1, 1]) {
    m.quad([s * 0.185, 0.62, 0.3], [s * 0.185, 0.62, -0.16], [s * 0.1, 0.93, -0.12], [s * 0.1, 0.93, 0.3], [s, 0.4, 0], o.cloth ?? o.trim, H);
    m.tube([[s * 0.1, 0.98, 0.06, 0.06, 0.07], [s * 0.2, 0.76, -0.1, 0.05, 0.055]], 4, o.legs, R); m.tube([[s * 0.2, 0.79, -0.1, 0.05, 0.055], [s * 0.2, 0.5, -0.03, 0.036, 0.05]], 4, BLACK, R);
  }
  m.tube([[0, 0.92, 0.06, 0.115, 0.1], [0, 1.08, 0.05, 0.11, 0.085], [0, 1.27, 0.03, 0.145, 0.095], [0, 1.33, 0.03, 0.055, 0.055]], 6, o.plate ? STEEL : o.coat, R);
  if (!o.plate) { m.quad([-0.13, 1.25, -0.07], [-0.1, 1.29, -0.07], [0.12, 1.02, -0.05], [0.09, 0.99, -0.05], [0, 0.2, -1], WHITE, R); }
  m.tube([[0, 0.99, 0.19, 0.1, 0.06], [0, 1.08, 0.19, 0.1, 0.06]], 4, o.roll ?? o.coat, R, { cap: true });
  m.tube([[-0.15, 1.27, 0.03, 0.05, 0.05], [-0.18, 1.1, -0.02, 0.04, 0.04], [-0.06, 1.04, -0.22, 0.03, 0.03]], 4, o.coat, R);
  m.tube([[0.15, 1.27, 0.03, 0.05, 0.05], [0.2, 1.1, 0, 0.042, 0.042]], 4, o.coat, JOINT.sword); m.tube([[0.2, 1.12, 0, 0.04, 0.04], [0.19, 1.05, -0.17, 0.03, 0.03]], 4, mixed(o.coat, o.trim, 0.4), JOINT.sword);
  if (o.lance) { m.tube([[0.19, 0.6, -0.17, 0.012, 0.012], [0.19, 2.2, -0.3, 0.01, 0.01]], 3, WOOD, JOINT.sword); m.tri([0.19, 2.1, -0.29], [0.19, 1.94, -0.27], [0.19, 1.98, 0.02], [1, 0, 0], RED, JOINT.sword); } else { m.quad([0.185, 1.03, -0.17], [0.2, 1.03, -0.21], [0.19, 1.74, -0.3], [0.185, 1.7, -0.27], [1, 0, -0.3], '#f3f7fa', JOINT.sword); }
  m.tube([[0, 1.32, 0.03, 0.05, 0.05], [0, 1.39, 0.02, 0.062, 0.068], [0, 1.47, 0.03, 0.055, 0.06]], 5, SKIN, R);
  hat(m, o.hat, o, 1.48, 0.03, R, false);
  return m.v;
}
function farHorse(o, ridden = true, m = maker()) {
  const hide = o.mount, dark = mixed(hide, '#17121a', 0.5);
  m.tube([[0, 0.75, 0.52, 0.15, 0.17], [0, 0.75, -0.44, 0.14, 0.17]], 4, hide, JOINT.horse, { along: 'z', turn: 0.5 });
  m.tube([[0, 0.8, -0.36, 0.08, 0.14], [0, 1.2, -0.68, 0.05, 0.08]], 3, hide, JOINT.neck); m.tube([[0, 1.18, -0.62, 0.05, 0.07], [0, 1.02, -0.93, 0.03, 0.03]], 3, hide, JOINT.neck, { along: 'z' });
  m.tri([0, 0.86, 0.5], [0, 0.72, 0.52], [0, 0.35, 0.76], [1, 0.2, 0], dark, JOINT.tail); m.tri([-0.05, 0.8, 0.54], [0.05, 0.8, 0.54], [0, 0.35, 0.76], [0, 0.2, 1], dark, JOINT.tail);
  [[-1, -0.33], [1, -0.33], [-1, 0.42], [1, 0.42]].forEach(([s, z], i) => m.tube([[s * 0.1, 0.7, z, 0.05, 0.08], [s * 0.1, 0, z, 0.025, 0.035]], 3, i % 2 ? dark : hide, JOINT.up + i));
  if (!ridden) return m.v;
  const R = JOINT.rider;
  m.tube([[0, 0.72, 0.04, 0.22, 0.16], [0, 0.98, 0.05, 0.13, 0.11]], 4, o.cloth ?? o.trim, R, { turn: 0.5 }); m.tube([[0, 0.96, 0.05, 0.13, 0.11], [0, 1.3, 0.03, 0.17, 0.11]], 4, o.plate ? mixed(o.far, STEEL, 0.35) : o.far, R, { cap: true, turn: 0.5 });
  m.tube([[0, 1.3, 0.03, 0.065, 0.065], [0, 1.47, 0.03, 0.065, 0.065]], 3, SKIN, R); hat(m, o.hat, o, 1.48, 0.03, R, true);
  m.tri([0.17, 1.03, -0.17], [0.21, 1.03, -0.19], [0.19, o.lance ? 2.2 : 1.74, -0.3], [0, 0.2, -1], '#e6ebef', JOINT.sword);
  return m.v;
}

function wheel(m, x, r, colour, z = 0, y = r) {
  const n = 10, col = colour; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, p = (q, k) => [x, y + Math.sin(q) * k, z + Math.cos(q) * k]; m.quad(p(a, r), p(b, r), p(b, r * 0.82), p(a, r * 0.82), [Math.sign(x), 0.2, 0], col, JOINT.wheel); if (i % 2) m.quad(p(a - 0.07, r * 0.85), p(a + 0.07, r * 0.85), p(a + 0.5, r * 0.08), p(a - 0.5, r * 0.08), [Math.sign(x), 0.2, 0], col, JOINT.wheel); }
}
// A field gun with its muzzle to the front: brass barrel, and a carriage in the army's paint.
function gun(o, m = maker()) {
  m.tube([[0, 0.5, 0.34, 0.075, 0.075], [0, 0.54, -0.1, 0.066, 0.066], [0, 0.58, -0.6, 0.048, 0.048], [0, 0.585, -0.66, 0.062, 0.062]], 6, '#c39a45', JOINT.kick, { along: 'z', cap: true });
  for (const s of [-1, 1]) { m.quad([s * 0.08, 0.5, -0.2], [s * 0.08, 0.36, -0.2], [s * 0.05, 0.03, 0.95], [s * 0.05, 0.14, 0.95], [s, 0.3, 0], o.carriage, JOINT.kick); wheel(m, s * 0.27, 0.35, o.carriage); }
  m.tube([[-0.27, 0.35, 0, 0.03, 0.03], [0.27, 0.35, 0, 0.03, 0.03]], 4, WOOD, JOINT.kick, { along: 'x' });
  return m.v;
}
// A peasant's cart and its load, for the roads behind the armies.
function cart(m = maker()) {
  for (const s of [-1, 1]) for (const z of [-0.4, 0.4]) wheel(m, s * 0.32, 0.24, '#6f5138', z);
  m.tube([[0, 0.45, 0.62, 0.3, 0.12], [0, 0.45, -0.62, 0.3, 0.12]], 4, '#8a6a4a', JOINT.kick, { along: 'z', turn: 0.5, cap: true });
  m.tube([[0, 0.56, 0.6, 0.24, 0.2], [0, 0.6, 0, 0.3, 0.36], [0, 0.56, -0.6, 0.24, 0.2]], 6, '#e9dfc6', JOINT.kick, { along: 'z', cap: true });
  return m.v;
}

// What each kind wears. `far` is the coat seen from a long way off: each army in the colour the page's key gives it, so all the
// French horse are in blue here, though its dragoons wore green.
const FRANCE = { coat: '#3c62b0', far: '#3c68c6', legs: '#f4eee0', trim: RED, lapel: WHITE, hat: 'cocked', flag: 'france', side: 'france', queue: true, carriage: '#6f7f5c', roll: '#c9bda6', mount: '#7d4c2e' };
const RUSSIA = { coat: '#4a7b49', far: '#4d8a47', legs: '#f1ebdc', trim: RED, hat: 'shako', plume: '#e9e0c8', flag: 'russia', side: 'russia', queue: true, pack: '#3a3230', hoop: '#3f7a45', carriage: '#58783f', roll: '#a59a84', mount: '#8a5a37', sash: '#e0c27a' };
const AUSTRIA = { coat: '#f3eddd', far: '#fbf4e2', legs: '#ece4d2', trim: RED, lapel: '#f3eddd', hat: 'crest', flag: 'austria', side: 'austria', queue: true, hoop: '#c9a13b', carriage: '#c9a13b', roll: '#8d867a', mount: '#6d452b', sash: '#e8bd3e' };
export const KINDS = {
  'france-foot': FRANCE, 'france-light': { ...FRANCE, legs: '#3a5da6', lapel: '#3c62b0', hat: 'shako', plume: '#4f8a3f' }, 'france-guardFoot': { ...FRANCE, hat: 'bearskin', epaulettes: RED },
  'france-horse': { ...FRANCE, hat: 'brass', cloth: '#3c62b0', roll: WHITE }, 'france-heavy': { ...FRANCE, hat: 'steel', plate: true, epaulettes: RED, gloves: '#e9dcc0', mount: '#352a28', cloth: '#3c62b0', lace: WHITE }, 'france-guardHorse': { ...FRANCE, hat: 'bearskin', cloth: '#27478f', mount: '#2e2524', roll: WHITE },
  'france-staff': { ...FRANCE, hat: 'cocked', feathered: true, epaulettes: GOLD, unarmed: true, cloth: RED, roll: GOLD, mount: '#6b4129' }, 'france-chief': { ...FRANCE, coat: '#9b978c', far: '#9b978c', hat: 'cocked', cloth: RED, mount: '#f1ece1', sock: '#cfc6b6', roll: '#9b978c', cuff: '#9b978c', plain: true, unarmed: true },
  'russia-foot': RUSSIA, 'russia-guardFoot': { ...RUSSIA, hat: 'mitre' }, 'russia-horse': { ...RUSSIA, lance: true, cloth: '#3e7040', lace: '#e9e0c8' }, 'russia-guardHorse': { ...RUSSIA, coat: '#f3eee2', far: '#cfe0bf', hat: 'crest', comb: '#241f1f', cloth: '#3e7040', mount: '#4a3022' },
  'austria-foot': AUSTRIA, 'austria-horse': { ...AUSTRIA, hat: 'shako', cloth: '#b4463a' }, 'austria-heavy': { ...AUSTRIA, cloth: '#b4463a', mount: '#3b2e26' },
  // Country people, who belong to no army.
  'village-foot': { ...AUSTRIA, coat: '#8a6b52', far: '#8a6b52', legs: '#6d6255', trim: '#7a4a3a', lapel: '#8a6b52', hat: 'cocked', boots: '#4c3a2f' },
};
export const mounted = (kind) => /horse|heavy|staff|chief/i.test(kind);

/** The models carved for close to, each built the first time it is wanted: near(name) gives its numbers, or null if there is none. */
export const near = (name) => {
  if (/-gun$/.test(name)) return nearGun(name.startsWith('france') ? FRANCE : RUSSIA);
  if (name === 'team') return nearHorse({ ...FRANCE, mount: '#70462c' }, false);
  const [kind, role] = name.split(':'), o = KINDS[kind]; if (!o || kind.startsWith('village') || role === 'far') return null;
  return mounted(kind) ? nearHorse(o) : nearMan(o, role);
};

/** Every model, end to end in one list of numbers, and where each begins: { data, parts: { name: [first, count] } }. */
export function buildModels() {
  const parts = {}, all = []; let n = 0;
  const add = (name, v) => { parts[name] = [n, v.length / FLOATS]; n += v.length / FLOATS; all.push(v); };
  for (const name in KINDS) {
    const o = KINDS[name];
    if (mounted(name)) { add(name, horse(o)); add(`${name}:far`, farHorse(o)); continue; }
    add(name, man(o)); add(`${name}:far`, farMan(o));
    if (name.startsWith('village')) continue;
    for (const role of ['officer', 'drum', 'flag', 'gunner']) if (role !== 'gunner' || /-foot/.test(name)) add(`${name}:${role}`, man(o, role));
  }
  for (const [side, o] of [['france', FRANCE], ['russia', RUSSIA]]) add(`${side}-gun`, gun(o));
  add('team', horse({ ...FRANCE, mount: '#70462c' }, false)); add('team:far', farHorse({ ...FRANCE, mount: '#70462c' }, false)); add('cart', cart());
  const data = new Float32Array(n * FLOATS); let k = 0; for (const v of all) { data.set(v, k); k += v.length; }
  return { data, parts };
}
