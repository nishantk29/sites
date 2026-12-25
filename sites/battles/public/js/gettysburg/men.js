// The people of the print as small jointed models: foot soldiers of both armies, officers, colour bearers, drummers, horses,
// guns, limbers. Every part names the joint it hangs from and strokes.js swings it. A figure stands on y = 0 facing north (-z);
// a man is 1 high to the crown of his head. Dress of 1863: Union in dark blue sack coats, sky-blue trousers and kepis;
// Confederates in grey and butternut with slouch hats and a blanket roll worn across the body.
import { nearMan, nearHorse } from './near.js';

export const VERT = 10; // place, normal, colour, joint
export const JOINT = { body: 0, head: 1, thigh: 2, shin: 4, arm: 6, fore: 8, musket: 10, cloth: 11, rod: 12, horse: 20, neck: 21, tail: 22, rider: 23, leg: 26, wheel: 34, kick: 35 };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const BADGE = '#ff00ff'; // not a colour: strokes.js gives each man his corps badge here
const SKIN = '#dfae8a', WOOD = '#7a5233', STEEL = '#cfd3d2', BLACK = '#2e2826', WHITE = '#f3ecda', BRASS = '#c79a48', RED = '#b23a2c', LEATHER = '#6a4a33';

export function maker() {
  const v = [];
  const corner = (p, n, c, j) => v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], j);
  const tri = (a, b, c, na, nb, nc, col, j) => { corner(a, na, col, j); corner(b, nb, col, j); corner(c, nc, col, j); };
  const m = {
    v,
    // A limb or trunk: rings [x, y, z, half width, half depth] joined by `sides` faces, along y, or along z for a horse or a barrel.
    tube(rings, sides, colour, j, { along = 'y', cap = false } = {}) {
      const col = hex(colour), at = (r, k) => {
        const a = ((k + 0.5) / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        return along === 'y' ? [[r[0] + c * r[3], r[1], r[2] + s * r[4]], [c, 0.1, s]] : along === 'z' ? [[r[0] + c * r[3], r[1] + s * r[4], r[2]], [c, s, 0]] : [[r[0], r[1] + s * r[3], r[2] + c * r[4]], [0, s, c]];
      };
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
        const [a, na] = at(rings[i], k), [b, nb] = at(rings[i], k + 1), [c, nc] = at(rings[i + 1], k + 1), [d, nd] = at(rings[i + 1], k);
        tri(a, b, c, na, nb, nc, col, j); tri(a, c, d, na, nc, nd, col, j);
      }
      if (cap) { const r = rings[rings.length - 1], n = along === 'y' ? [0, 1, 0] : along === 'z' ? [0, 0, Math.sign(r[2] - rings[0][2]) || 1] : [1, 0, 0]; for (let k = 1; k < sides - 1; k++) tri(at(r, 0)[0], at(r, k)[0], at(r, k + 1)[0], n, n, n, col, j); }
      return m;
    },
    quad(a, b, c, d, n, colour, j) { const col = hex(colour); tri(a, b, c, n, n, n, col, j); tri(a, c, d, n, n, n, col, j); return m; },
    tri(a, b, c, n, colour, j) { tri(a, b, c, n, n, n, hex(colour), j); return m; },
    face(a, b, c, na, nb, nc, colour, j) { tri(a, b, c, na, nb, nc, hex(colour), j); return m; }, // a normal to each corner
  };
  return m;
}

export const DRESS = {
  union: { coat: '#2f5788', far: '#2f5fa0', legs: '#8fb0cc', hat: '#27466f', kepi: true, roll: '#8d8778', pack: '#3a3430' },
  confederate: { coat: '#a8a092', far: '#a8382a', legs: '#9c8a6c', hat: '#6b5233', kepi: false, roll: '#b5573f', pack: '#8a7858' },
};
// People of the town and the farms. They carry nothing.
const TOWN = { man: { coat: '#4a4038', legs: '#8a8478', hat: '#3a322c', kepi: false }, woman: { coat: '#7c5a52', legs: '#6f7f8c', hat: '#e9e0cc', kepi: false } };

function hat(m, o, y, few) {
  const J = JOINT.head, n = few ? 4 : 8;
  if (o.kepi) {
    m.tube([[0, y - 0.035, 0, 0.066, 0.07], [0, y + 0.05, -0.022, 0.052, 0.055]], n, o.hat, J, { cap: true });
    m.quad([-0.055, y - 0.03, -0.06], [0.055, y - 0.03, -0.06], [0.04, y - 0.045, -0.135], [-0.04, y - 0.045, -0.135], [0, 1, -0.2], BLACK, J);
  } else {
    m.tube([[0, y - 0.035, 0, 0.125, 0.13], [0, y - 0.015, 0, 0.06, 0.064]], n, o.hat, J);
    m.tube([[0, y - 0.03, 0, 0.062, 0.066], [0, y + 0.065, 0, 0.05, 0.054]], n, o.hat, J, { cap: true });
  }
}

// role: 'rank', 'officer' (sword, sash), 'drum', 'flag'.
function man(o, role) {
  const m = maker(), side = o.kepi ? 'union' : 'confederate', J = JOINT;
  for (const s of [-1, 1]) {
    const L = s < 0 ? 0 : 1;
    m.tube([[s * 0.072, 0.49, 0, 0.066, 0.074], [s * 0.068, 0.26, 0, 0.05, 0.056]], 5, o.legs, J.thigh + L);
    m.tube([[s * 0.068, 0.28, 0, 0.05, 0.055], [s * 0.066, 0.05, 0, 0.038, 0.044]], 5, o.legs, J.shin + L);
    m.tube([[s * 0.066, 0.045, 0.05, 0.04, 0.045], [s * 0.07, 0.03, -0.11, 0.032, 0.026]], 4, BLACK, J.shin + L, { along: 'z', cap: true });
    m.tube([[s * 0.165, 0.8, 0, 0.05, 0.054], [s * 0.185, 0.61, 0.005, 0.04, 0.043]], 5, o.coat, J.arm + L);
    m.tube([[s * 0.185, 0.63, 0.005, 0.04, 0.042], [s * 0.178, 0.46, 0, 0.034, 0.036]], 5, o.coat, J.fore + L);
    m.tube([[s * 0.178, 0.47, 0, 0.03, 0.031], [s * 0.176, 0.405, -0.01, 0.022, 0.022]], 4, SKIN, J.fore + L, { cap: true });
  }
  m.tube([[0, 0.4, 0, 0.14, 0.108], [0, 0.47, 0, 0.135, 0.1], [0, 0.6, 0, 0.118, 0.09], [0, 0.78, 0, 0.152, 0.098], [0, 0.85, 0, 0.055, 0.055]], 7, o.coat, 0);
  m.tube([[0, 0.485, 0, 0.14, 0.105], [0, 0.52, 0, 0.134, 0.1]], 7, role === 'officer' ? (side === 'union' ? '#a23a34' : '#c9a24a') : BLACK, 0);
  if (role === 'rank' || role === 'flag') {
    if (side === 'union') { // knapsack with the blanket rolled on top, and a white haversack strap
      m.tube([[0, 0.56, 0.14, 0.105, 0.05], [0, 0.76, 0.14, 0.105, 0.05]], 4, o.pack, 0, { cap: true });
      m.tube([[-0.12, 0.79, 0.14, 0.045, 0.045], [0.12, 0.79, 0.14, 0.045, 0.045]], 5, o.roll, 0, { along: 'x' });
      m.quad([0.13, 0.77, -0.102], [0.1, 0.8, -0.102], [-0.12, 0.53, -0.11], [-0.09, 0.5, -0.11], [0, 0.2, -1], WHITE, 0);
    } else { // the blanket roll, left shoulder to right hip, front and back
      for (const z of [-1, 1]) m.tube([[-0.14, 0.8, z * 0.06, 0.04, 0.04], [0, 0.66, z * 0.115, 0.045, 0.045], [0.13, 0.5, z * 0.07, 0.04, 0.04]], 4, o.roll, 0);
      m.quad([-0.1, 0.5, 0.11], [0.0, 0.5, 0.12], [0.0, 0.38, 0.13], [-0.1, 0.38, 0.12], [0, 0.2, 1], '#d8cfb8', 0);
    }
    m.tube([[-0.16, 0.5, 0.02, 0.012, 0.045], [-0.16, 0.42, 0.02, 0.012, 0.045]], 5, '#7c8791', 0, { cap: true }); // canteen
  }
  if (role === 'rank') {
    // The musket, upright from the grip; the bayonet is fixed. The ramrod is only seen while he loads.
    m.tube([[0, -0.3, 0.02, 0.022, 0.042], [0, -0.1, 0, 0.02, 0.028], [0, 0.42, 0, 0.013, 0.014]], 4, WOOD, J.musket);
    m.tube([[0, -0.06, -0.016, 0.011, 0.011], [0, 0.62, -0.014, 0.01, 0.01]], 3, '#9aa0a2', J.musket);
    m.tri([-0.012, 0.6, -0.012], [0.012, 0.6, -0.012], [0, 0.86, -0.014], [0, 0.2, -1], '#f1f4f3', J.musket).tri([0, 0.6, -0.024], [0, 0.6, 0], [0, 0.86, -0.014], [1, 0.2, 0], '#f1f4f3', J.musket);
    m.tube([[0, 0, 0, 0.007, 0.007], [0, 0.5, 0, 0.007, 0.007]], 3, STEEL, J.rod);
  }
  if (role === 'officer') m.tube([[0.176, 0.43, -0.02, 0.02, 0.012], [0.176, 0.42, -0.62, 0.008, 0.006]], 3, '#eef1f0', J.fore + 1, { along: 'z' });
  if (role === 'drum') {
    m.tube([[0.02, 0.34, -0.2, 0.125, 0.125], [0.02, 0.54, -0.2, 0.125, 0.125]], 8, side === 'union' ? '#2f5788' : '#8a5a3a', 0);
    m.tube([[0.02, 0.52, -0.2, 0.13, 0.13], [0.02, 0.56, -0.2, 0.13, 0.13]], 8, WHITE, 0, { cap: true });
    for (const s of [-1, 1]) m.tube([[s * 0.176, 0.42, -0.01, 0.01, 0.01], [s * 0.1, 0.43, -0.2, 0.008, 0.008]], 3, WOOD, J.fore + (s < 0 ? 0 : 1), { along: 'z' });
  }
  if (role === 'flag') flag(m, side);
  m.tube([[0, 0.83, 0, 0.04, 0.042], [0, 0.862, -0.006, 0.042, 0.052], [0, 0.89, -0.004, 0.055, 0.066], [0, 0.93, 0, 0.061, 0.069], [0, 0.985, 0, 0.058, 0.066]], 8, SKIN, J.head); // strokes.js draws the face and the hair
  hat(m, o, 1, false);
  if (o.kepi && role !== 'officer') m.quad([-0.03, 1.052, -0.05], [0.03, 1.052, -0.05], [0.03, 1.052, 0.006], [-0.03, 1.052, 0.006], [0, 1, 0], BADGE, J.head); // the corps badge on the crown of the cap
  return m.v;
}

// The same man for far away and for shadows: the same joints, a handful of faces, the coat in the colour of the page's key.
function farMan(o) {
  const m = maker();
  for (const s of [-1, 1]) m.tube([[s * 0.075, 0.48, 0, 0.078, 0.085], [s * 0.07, 0, 0, 0.055, 0.075]], 3, o.legs, JOINT.thigh + (s < 0 ? 0 : 1));
  m.tube([[0, 0.4, 0, 0.17, 0.13], [0, 0.82, 0, 0.19, 0.125]], 4, o.far, 0, { cap: true });
  m.tube([[0, 0.82, 0, 0.07, 0.07], [0, 0.98, 0, 0.07, 0.07]], 3, SKIN, JOINT.head); hat(m, o, 1, true);
  m.tri([-0.02, -0.3, 0], [0.02, -0.3, 0], [0, 0.86, 0], [0, 0.3, -1], '#6d6a66', JOINT.musket).tri([0, -0.3, -0.02], [0, -0.3, 0.02], [0, 0.86, 0], [1, 0.3, 0], '#6d6a66', JOINT.musket);
  return m.v;
}

// The colours: a staff and a cloth of small squares. The Union flag has its stripes and blue corner; the Confederate one is plain red cloth.
function flag(m, side) {
  m.tube([[0.1, 0.36, -0.18, 0.016, 0.016], [0.1, 1.95, -0.18, 0.012, 0.012]], 4, WOOD, 0);
  m.tube([[0.1, 1.94, -0.18, 0.03, 0.018], [0.1, 2.04, -0.18, 0.006, 0.006]], 4, BRASS, 0);
  const W = 9, H = 7, w = 0.92, h = 0.7, at = (i, k) => [0.1, 1.22 + (k / H) * h, -0.17 + (i / W) * w];
  const dye = (i, k) => (side !== 'union' ? (k % 3 === 1 ? '#a93628' : RED) : i < 4 && k > 2 ? '#2f4f86' : k % 2 ? '#f1e8d2' : RED);
  for (let i = 0; i < W; i++) for (let k = 0; k < H; k++) m.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), [1, 0, 0], dye(i, k), JOINT.cloth);
}

// A horse, saddled; with a trooper on it when `o` is given.
function horse(hide, o) {
  const m = maker(), dark = '#2c2420', H = JOINT.horse;
  // Rump, round quarters, belly, deep girth, shoulder, breast.
  m.tube([[0, 0.82, 0.58, 0.05, 0.07], [0, 0.81, 0.5, 0.15, 0.165], [0, 0.79, 0.32, 0.19, 0.2], [0, 0.75, 0.06, 0.18, 0.18], [0, 0.75, -0.2, 0.178, 0.205], [0, 0.8, -0.4, 0.15, 0.2], [0, 0.84, -0.52, 0.07, 0.12]], 6, hide, H, { along: 'z' });
  // The neck rises in an arch to the poll; the head hangs from it, long, down to the muzzle.
  m.tube([[0, 0.82, -0.38, 0.1, 0.17], [0, 1.0, -0.5, 0.075, 0.13], [0, 1.15, -0.59, 0.06, 0.1], [0, 1.27, -0.68, 0.055, 0.08]], 5, hide, JOINT.neck);
  m.tube([[0, 1.27, -0.64, 0.058, 0.075], [0, 1.21, -0.77, 0.06, 0.08], [0, 1.1, -0.9, 0.043, 0.052], [0, 1.03, -0.97, 0.04, 0.042]], 4, hide, JOINT.neck, { along: 'z' });
  m.tube([[0, 1.03, -0.97, 0.04, 0.042], [0, 1.0, -1.0, 0.034, 0.036]], 4, dark, JOINT.neck, { along: 'z', cap: true });
  for (const s of [-1, 1]) m.tri([s * 0.02, 1.3, -0.66], [s * 0.06, 1.3, -0.63], [s * 0.045, 1.4, -0.66], [0, 0.4, -1], hide, JOINT.neck);
  m.tube([[0, 0.95, -0.33, 0.02, 0.05], [0, 1.13, -0.46, 0.028, 0.06], [0, 1.31, -0.6, 0.026, 0.05]], 3, dark, JOINT.neck); // mane
  m.tube([[0, 0.86, 0.57, 0.03, 0.03], [0, 0.6, 0.68, 0.05, 0.05], [0, 0.26, 0.7, 0.018, 0.02]], 3, dark, JOINT.tail);
  // Legs with their joints: forearm, knee, cannon and hoof in front; gaskin, hock set back, cannon and hoof behind. Black points.
  [[-1, -0.33], [1, -0.33], [-1, 0.42], [1, 0.42]].forEach(([s, z], i) => {
    const x = s * 0.1, hind = i > 1;
    m.tube(hind ? [[x, 0.78, z - 0.02, 0.075, 0.15], [x, 0.54, z - 0.02, 0.05, 0.075], [x, 0.4, z + 0.07, 0.038, 0.048]] : [[x, 0.76, z, 0.065, 0.1], [x, 0.52, z - 0.01, 0.042, 0.055], [x, 0.4, z - 0.02, 0.044, 0.048]], 4, hide, JOINT.leg + i);
    m.tube(hind ? [[x, 0.4, z + 0.07, 0.038, 0.048], [x, 0.12, z + 0.04, 0.027, 0.03], [x, 0, z + 0.01, 0.042, 0.05]] : [[x, 0.4, z - 0.02, 0.044, 0.048], [x, 0.12, z, 0.027, 0.03], [x, 0, z - 0.03, 0.042, 0.05]], 3, dark, JOINT.leg + i);
  });
  m.tube([[0, 0.79, 0.22, 0.197, 0.2], [0, 0.77, -0.14, 0.19, 0.2]], 6, o ? '#27466f' : '#8f8a80', H, { along: 'z' }); // blanket and girth
  m.tube([[0, 0.96, 0.2, 0.09, 0.05], [0, 0.91, 0.04, 0.11, 0.05], [0, 0.95, -0.12, 0.06, 0.05]], 4, LEATHER, H, { along: 'z', cap: true }); // saddle
  if (!o) return m.v;
  for (const s of [-1, 1]) { m.tube([[s * 0.1, 1.0, 0.08, 0.065, 0.07], [s * 0.215, 0.86, -0.13, 0.05, 0.055]], 4, o.legs, H); m.tube([[s * 0.215, 0.87, -0.13, 0.05, 0.055], [s * 0.225, 0.58, -0.06, 0.036, 0.05], [s * 0.225, 0.54, -0.12, 0.03, 0.03]], 4, BLACK, H); }
  m.tube([[0, 0.94, 0.06, 0.115, 0.1], [0, 1.1, 0.05, 0.11, 0.085], [0, 1.29, 0.03, 0.148, 0.095], [0, 1.35, 0.03, 0.055, 0.055]], 6, o.coat, H);
  for (const s of [-1, 1]) m.tube([[s * 0.15, 1.29, 0.03, 0.05, 0.05], [s * 0.18, 1.12, -0.02, 0.04, 0.04], [s * 0.07, 1.06, -0.22, 0.03, 0.03]], 4, o.coat, H);
  m.tube([[0, 1.34, 0.03, 0.05, 0.05], [0, 1.41, 0.02, 0.062, 0.068], [0, 1.49, 0.03, 0.055, 0.06]], 5, SKIN, H, { cap: true });
  const head = maker(); hat(head, o, 1.5, false);
  for (let i = 0; i < head.v.length; i += VERT) { head.v[i + 2] += 0.03; head.v[i + 9] = H; } m.v.push(...head.v);
  return m.v;
}

function wheel(m, x, r, colour, z, j) {
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, p = (q, k) => [x, r + Math.sin(q) * k, z + Math.cos(q) * k], side = [Math.sign(x) || 1, 0.2, 0];
    m.quad(p(a, r), p(b, r), p(b, r * 0.8), p(a, r * 0.8), side, colour, j);
    if (i % 2) m.quad(p(a - 0.08, r * 0.84), p(a + 0.08, r * 0.84), p(a + 0.5, r * 0.08), p(a - 0.5, r * 0.08), side, colour, j);
  }
}
// A twelve-pounder with its muzzle to the front: bronze barrel, olive carriage.
function gun() {
  const m = maker(), paint = '#6f7a4c', K = JOINT.kick;
  m.tube([[0, 0.52, 0.36, 0.04, 0.04], [0, 0.52, 0.32, 0.08, 0.08], [0, 0.56, -0.1, 0.07, 0.07], [0, 0.6, -0.62, 0.052, 0.052], [0, 0.605, -0.68, 0.066, 0.066]], 7, BRASS, K, { along: 'z', cap: true });
  for (const s of [-1, 1]) { m.quad([s * 0.08, 0.52, -0.2], [s * 0.08, 0.38, -0.2], [s * 0.05, 0.03, 0.98], [s * 0.05, 0.15, 0.98], [s, 0.3, 0], paint, K); wheel(m, s * 0.28, 0.36, paint, 0, K); }
  m.quad([-0.08, 0.52, -0.2], [0.08, 0.52, -0.2], [0.05, 0.15, 0.98], [-0.05, 0.15, 0.98], [0, 1, 0.3], '#5f6a40', K);
  m.tube([[-0.28, 0.36, 0, 0.03, 0.03], [0.28, 0.36, 0, 0.03, 0.03]], 4, WOOD, K, { along: 'x' });
  return m.v;
}
// The limber that pulls it: two wheels, an ammunition chest and a pole.
function limber() {
  const m = maker(), paint = '#6f7a4c', K = JOINT.kick;
  for (const s of [-1, 1]) wheel(m, s * 0.28, 0.36, paint, 0, K);
  m.tube([[0, 0.5, 0.2, 0.24, 0.13], [0, 0.5, -0.2, 0.24, 0.13]], 4, paint, K, { along: 'z', cap: true }).quad([-0.24, 0.63, 0.2], [0.24, 0.63, 0.2], [0.24, 0.63, -0.2], [-0.24, 0.63, -0.2], [0, 1, 0], '#8b5a3c', K);
  m.tube([[0, 0.4, -0.2, 0.02, 0.02], [0, 0.55, -1.5, 0.018, 0.018]], 3, WOOD, K, { along: 'z' });
  return m.v;
}
// A covered wagon or ambulance for the roads behind the lines.
function wagon() {
  const m = maker(), K = JOINT.kick;
  for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) wheel(m, s * 0.34, 0.27, '#6f5138', z, K);
  m.tube([[0, 0.5, 0.75, 0.3, 0.13], [0, 0.5, -0.75, 0.3, 0.13]], 4, '#7f8f9c', K, { along: 'z', cap: true });
  m.tube([[0, 0.72, 0.78, 0.3, 0.26], [0, 0.78, 0, 0.32, 0.34], [0, 0.72, -0.78, 0.3, 0.26]], 7, '#f2ead6', K, { along: 'z', cap: true });
  return m.v;
}

/** Every model end to end in one list of numbers, and where each begins: { data, parts: { name: [first, count] } }. */
export function buildModels() {
  const parts = {}, all = []; let n = 0;
  const add = (name, v) => { parts[name] = [n, v.length / VERT]; n += v.length / VERT; all.push(v); };
  for (const side of ['union', 'confederate']) {
    const o = DRESS[side];
    for (const role of ['rank', 'officer', 'drum', 'flag']) { add(`${side}-${role}`, man(o, role)); add(`${side}-${role}-near`, nearMan(o, role)); }
    add(`${side}-far`, farMan(o)); add(`${side}-rider`, horse(side === 'union' ? '#a36a3c' : '#8e7350', o)); add(`${side}-rider-near`, nearHorse(side === 'union' ? '#a36a3c' : '#8e7350', o));
  }
  // A cow is the horse's frame with the head carried low and a pale hide.
  const cow = horse('#e6dcc6'); for (let i = 0; i < cow.length; i += VERT) { if (cow[i + 9] === JOINT.neck) { cow[i + 1] = 0.8 + (cow[i + 1] - 0.8) * 0.25; cow[i + 2] *= 1.02; } if (cow[i + 9] === JOINT.horse && cow[i + 1] > 0.6) cow[i] *= 1.25; }
  add('cow', cow); add('townsman', nearMan(TOWN.man, 'town')); add('townswoman', nearMan(TOWN.woman, 'woman'));
  add('horse', horse('#9c7248')); add('horse-near', nearHorse('#9c7248')); add('gun', gun()); add('limber', limber()); add('wagon', wagon());
  const data = new Float32Array(n * VERT); let at = 0;
  for (const v of all) { data.set(v, at); at += v.length; }
  return { data, parts };
}
