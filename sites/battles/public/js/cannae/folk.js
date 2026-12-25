// The men and beasts of the floor, each built once with every limb marked (limbs.js bends them). One unit tall, facing -z.
// A fine drawing for near figures and a plain one, with the same limbs, for far figures and for every shadow.
// The first colour a figure is given (src 1) is its side's colour from the page's key: tunic, shield and crest.
// The second (src 2) is what varies from man to man: a mail shirt or a bronze plate, checked trousers, a horse's coat.
import { ELBOW, HAND, HIP, KNEE, LIMB as L, SHOULDER, WIDE } from './limbs.js';
import { Mesh, rgb } from './stones.js';

export const P = Object.fromEntries(Object.entries({
  red: '#b23420', crimson: '#7d1f17', gold: '#e2ad3e', steel: '#a9b2b4', cream: '#f1e6ca', linen: '#f4ecd8', skin: '#d79e70', dark: '#8f5d3c', tan: '#b98652',
  purple: '#84306f', teal: '#1d8580', sea: '#0f5c63', ochre: '#d39a34', wood: '#7b5232', ink: '#2c2420', lime: '#eadfae', glass: '#2f73b5', bay: '#8a4a2a', brown: '#5c3a26',
  sand: '#d9b77c', grey: '#9a938a', white: '#f6f1e4', leaf: '#5f7d3c', olive: '#8fa05c', pine: '#2f5d3a', bark: '#6a4a33', hide: '#b98d5d', black: '#1f1a18',
}).map(([k, v]) => [k, rgb(v)]));

function limb(m, x, y0, y1, r0, r1, fine) { m.turned(x, 0, fine ? [[y1, r1], [(y0 + y1) / 2, (r0 + r1) * 0.54], [y0, r0]] : [[y1, r1 * 1.1], [y0, r0 * 1.1]], fine ? 5 : 3); }
// o: tunic, chest, legs, shin and arm are [colour, whose, shine]; skirt is how far down the tunic comes.
function man(fine, { tunic = [P.red, 1], chest = tunic, legs = [P.skin], shin = legs, boot = P.brown, sleeve = tunic, arm = [P.skin], skirt = 0.27, hem = null, belt = P.brown, skin = P.skin, beard = null }) {
  const m = new Mesh(), put = (c, limb_, aux = 0) => m.style(c[0], c[1] || 0, limb_, aux, c[2] || 0);
  for (const [x, a, b] of [[-0.058, L.thighL, L.shinL], [0.058, L.thighR, L.shinR]]) {
    put(legs, a); limb(m, x, HIP + 0.02, KNEE, 0.06, 0.05, fine);
    put(shin, b); limb(m, x, KNEE + 0.02, 0.05, 0.046, 0.034, fine);
    if (fine) m.style(boot, 0, b).bar([x, 0.03, 0.035], [x, 0.03, -0.09], 0.058, 0.06, 0.7);
  }
  if (skirt) { // the cloth from belt to knee opens with the stride
    const n = fine ? 9 : 5, y = HIP + 0.06, ring = (i, r, h) => { const a = (i / n) * 6.2832; return [Math.sin(a) * r, h, Math.cos(a) * r * 0.8]; }, lip = hem ? skirt + 0.055 : skirt;
    for (const [top, low, r0, r1, c] of hem ? [[y, lip, 0.1, 0.15, tunic], [lip, skirt, 0.15, 0.165, hem]] : [[y, skirt, 0.1, 0.165, tunic]]) {
      put(c, L.skirt);
      for (let i = 0; i < n; i++) { const q = [ring(i, r1, low), ring(i + 1, r1, low), ring(i + 1, r0, top), ring(i, r0, top)], s = [[i * 1.6, low / m.stone], [(i + 1) * 1.6, low / m.stone], [(i + 1) * 1.6, top / m.stone], [i * 1.6, top / m.stone]], aux = [1, 1, top < y ? 1 : 0, top < y ? 1 : 0]; for (const j of [0, 1, 2, 0, 2, 3]) { m.aux = aux[j]; m.put(q[j], [q[j][0] * 6, 0.3, q[j][2] * 6].map((v, _, all) => v / Math.hypot(...all)), s[j]); } }
    }
  }
  put(chest, L.body); m.turned(0, 0, fine ? [[0.44, 0.1], [0.54, 0.092], [0.62, 0.108], [0.71, 0.132], [0.78, 0.12], [0.825, 0.05]] : [[0.44, 0.1], [0.71, 0.13], [0.82, 0.05]], fine ? 9 : 5, 0.72);
  if (fine && belt) m.style(belt, 0, L.body).turned(0, 0, [[0.5, 0.102], [0.545, 0.1]], 9, 0.76);
  for (const [s, a, b] of [[-1, L.armL, L.foreL], [1, L.armR, L.foreR]]) {
    put(sleeve, a); limb(m, s * WIDE, SHOULDER + 0.03, ELBOW - 0.01, 0.048, 0.038, fine);
    put(arm, b); limb(m, s * WIDE, ELBOW + 0.01, HAND, 0.034, 0.027, fine);
    if (fine) m.style(skin, 0, b).turned(s * WIDE, 0, [[HAND - 0.045, 0.012], [HAND - 0.02, 0.03], [HAND + 0.01, 0.024]], 5);
  }
  m.style(skin, 0, L.head).turned(0, 0, fine ? [[0.8, 0.036], [0.84, 0.045], [0.875, 0.058], [0.915, 0.06], [0.95, 0.045], [0.965, 0.02]] : [[0.8, 0.04], [0.9, 0.058], [0.96, 0.025]], fine ? 8 : 4);
  if (fine) { // eyes of dark glass, and a beard where one is worn
    for (const s of [-1, 1]) m.style(P.ink, 0, L.head, 0, 1).bar([s * 0.024, 0.905, -0.052], [s * 0.024, 0.915, -0.062], 0.018, 0.012);
    if (beard) m.style(beard, 0, L.head).bar([0, 0.875, -0.04], [0, 0.825, -0.058], 0.07, 0.04, 0.5);
  }
  return m;
}
// What is carried. A shield is built round its grip, a shaft or a blade from the hand up.
const shield = (m, fine, rx, ry, rings, belly = 0.3) => m.style(P.cream, 0, L.shield).plate(0, 0, 0, rx, ry, fine ? rings : [rings[0], [1, ...rings[rings.length - 2].slice(1)]], fine ? 12 : 6, belly);
const scutum = (m, fine) => shield(m, fine, 0.15, 0.31, [[0.2, P.gold, 0, 1], [0.34, P.cream], [0.5, P.red, 1], [0.6, P.gold, 0, 0.8], [0.9, P.red, 1], [1, P.cream]]);
const pilum = (m, fine) => { if (!fine) return m.style(P.wood, 0, L.shaft).bar([0, -0.4, 0], [0, 1.0, 0], 0.03, 0.03, 0.4); m.style(P.wood, 0, L.shaft).bar([0, -0.4, 0], [0, 0.62, 0], 0.028); return m.style(P.steel, 0, L.shaft, 0, 0.7).bar([0, 0.62, 0], [0, 0.95, 0], 0.016).bar([0, 0.95, 0], [0, 1.03, 0], 0.036, 0.02, 0.1); };
const spear = (m, fine, up = 1.1) => { m.style(P.wood, 0, L.shaft).bar([0, -0.45, 0], [0, up, 0], 0.026); if (fine) m.style(P.steel, 0, L.shaft, 0, 0.8).bar([0, up, 0], [0, up + 0.16, 0], 0.06, 0.02, 0.1); };
const sword = (m, fine, long = 0.36, wide = 0.05) => { if (fine) m.style(P.gold, 0, L.blade, 0, 1).bar([0, -0.05, 0], [0, 0.04, 0], 0.035).bar([-0.05, 0.045, 0], [0.05, 0.045, 0], 0.03); m.style(P.white, 0, L.blade, 0, 1).bar([0, 0.05, 0], [0, 0.05 + long, 0], 0.014, wide, 0.3); };
const crest = (m, fine, c, src = 1) => !fine ? m.style(c, src, L.head).bar([0, 1.0, -0.08], [0, 1.0, 0.1], 0.03, 0.14) : m.style(c, src, L.head).bar([0, 0.985, -0.085], [0, 1.075, -0.03], 0.03, 0.05).bar([0, 1.075, -0.03], [0, 1.08, 0.04], 0.03, 0.06).bar([0, 1.08, 0.04], [0, 0.99, 0.1], 0.03, 0.05);
const helm = (m, fine, c = P.gold) => m.style(c, 0, L.head, 0, 0.9).turned(0, 0, fine ? [[0.9, 0.07], [0.93, 0.067], [0.975, 0.058], [1.0, 0.035], [1.012, 0.008]] : [[0.9, 0.07], [0.97, 0.06], [1.01, 0.01]], fine ? 8 : 4);
// A legionary standard: a pole of discs with a hand of gold on top, carried upright.
const signum = (m) => { m.style(P.wood, 0, L.shaft).bar([0, -0.4, 0], [0, 1.12, 0], 0.03); for (const y of [0.74, 0.88, 1.02]) m.style(P.gold, 0, L.shaft, 0, 1).plate(0, y, -0.02, 0.062, 0.062, [[0.45, P.red, 1], [1, P.gold, 0, 1]], 8, 0.2); m.style(P.red, 1, L.shaft).bar([-0.1, 1.13, 0], [0.1, 1.13, 0], 0.035); m.style(P.gold, 0, L.shaft, 0, 1).turned(0, 0, [[1.15, 0.02], [1.2, 0.05], [1.27, 0.03], [1.3, 0.005]], 6, 0.5); };

const kinds = {
  // Rome and its allies: bronze helmet with a crest, mail or a bronze plate on the chest, the tall curved shield.
  legion(fine, carry = pilum) {
    const m = man(fine, { chest: [P.steel, 2, 0.55], skirt: 0.25, shin: [P.gold, 0, 0.7], boot: P.brown });
    helm(m, fine); crest(m, fine, P.red); scutum(m, fine); carry(m, fine); sword(m, fine); return m;
  },
  signifer(fine) { return kinds.legion(fine, signum); },
  // The light men in front: no armour, a wolfskin on the cap, a round shield and javelins.
  velite(fine) {
    const m = man(fine, { tunic: [P.cream], sleeve: [P.skin], skirt: 0.27, hem: [P.red, 1], belt: P.red });
    m.style(P.hide, 0, L.head).turned(0, 0, [[0.9, 0.066], [0.96, 0.07], [1.01, 0.03]], fine ? 7 : 4);
    shield(m, fine, 0.15, 0.15, [[0.25, P.gold, 0, 1], [0.75, P.red, 1], [1, P.cream]]); pilum(m, fine); sword(m, fine, 0.3); return m;
  },
  // Gauls bare to the waist (Polybius 3.114), in checked trousers, hair limed stiff, a gold ring at the neck, the long sword.
  gaul(fine) {
    const m = man(fine, { tunic: [P.skin], chest: [P.skin], sleeve: [P.skin], legs: [P.ochre, 2], shin: [P.ochre, 2], skirt: 0, belt: P.gold, beard: P.lime });
    m.style(P.lime, 0, L.head).turned(0, 0, fine ? [[0.905, 0.064], [0.96, 0.078], [1.01, 0.06], [1.04, 0.02]] : [[0.9, 0.066], [0.97, 0.078], [1.04, 0.02]], fine ? 8 : 4);
    if (fine) m.style(P.gold, 0, L.body, 0, 1).turned(0, 0, [[0.8, 0.052], [0.826, 0.056]], 8);
    shield(m, fine, 0.14, 0.29, [[0.22, P.gold, 0, 1], [0.5, P.purple, 1], [0.6, P.cream], [0.9, P.purple, 1], [1, P.gold, 0, 0.6]], 0.1); spear(m, fine, 0.95); sword(m, fine, 0.5, 0.045); return m;
  },
  // Spaniards in white linen tunics bordered with purple (the same passage), a sinew cap, the curved sword.
  spaniard(fine) {
    const m = man(fine, { tunic: [P.linen], sleeve: [P.linen], skirt: 0.26, hem: [P.purple, 1], belt: P.purple, shin: [P.skin], boot: P.brown });
    m.style(P.brown, 0, L.head).turned(0, 0, [[0.9, 0.066], [0.965, 0.064], [1.0, 0.02]], fine ? 7 : 4);
    if (fine) m.style(P.purple, 1, L.body).turned(0, 0, [[0.76, 0.126], [0.795, 0.11]], 9, 0.72);
    shield(m, fine, 0.15, 0.28, [[0.22, P.gold, 0, 1], [0.42, P.linen], [0.86, P.purple, 1], [1, P.linen]], 0.1); spear(m, fine, 0.9); sword(m, fine, 0.34, 0.07); return m;
  },
  // Africans in Roman arms taken at the Trebia and Trasimene: the same mail and shield, without the crest.
  african(fine) {
    const m = man(fine, { chest: [P.steel, 2, 0.55], skirt: 0.25, skin: P.dark, arm: [P.dark], legs: [P.dark], shin: [P.gold, 0, 0.7] });
    helm(m, fine, P.steel); scutum(m, fine); spear(m, fine, 1.05); sword(m, fine); return m;
  },
  slinger(fine) {
    const m = man(fine, { tunic: [P.tan], sleeve: [P.skin], skirt: 0.25, hem: [P.teal, 1], belt: P.teal, skin: P.dark, arm: [P.dark], legs: [P.dark] });
    m.style(P.teal, 1, L.head).turned(0, 0, [[0.925, 0.063], [0.955, 0.063]], fine ? 7 : 4);
    m.style(P.ink, 0, L.shaft).bar([0, 0, 0], [0, 0.3, 0], 0.012); m.style(P.grey, 0, L.shaft).bar([0, 0.3, 0], [0, 0.35, 0], 0.035); return m;
  },
  // A man of the camp: a tunic and nothing else.
  hand(fine) { return man(fine, { tunic: [P.linen, 1], sleeve: [P.skin], skirt: 0.24 }); },
};

function horse(m, fine, { coat = [P.bay, 2], mane = P.ink, small = 1 } = {}) {
  const n = fine ? 7 : 3, c = (limb_, aux = 0) => m.style(coat[0], coat[1], limb_, aux), k = small;
  c(L.body).pipe([[0, 0.66 * k, -0.37, 0.1 * k], [0, 0.68 * k, -0.26, 0.17 * k], [0, 0.665 * k, 0, 0.16 * k], [0, 0.68 * k, 0.26, 0.175 * k], [0, 0.65 * k, 0.41, 0.1 * k]], n);
  for (const [x, z, g] of [[-1, -0.29, L.legA], [1, -0.29, L.legB], [-1, 0.31, L.legB], [1, 0.31, L.legA]]) {
    c(g, 0.6 * k).pipe([[x * 0.085, 0.62 * k, z, 0.062 * k], [x * 0.085, 0.33 * k, z + 0.015, 0.034], [x * 0.085, 0.05, z, 0.028]], fine ? 5 : 3);
    if (fine) m.style(P.ink, 0, g, 0.6 * k).pipe([[x * 0.085, 0.06, z, 0.036], [x * 0.085, 0, z - 0.01, 0.042]], 5);
  }
  c(L.neck, 0.7 * k).pipe([[0, 0.7 * k, -0.3, 0.115 * k], [0, 0.93 * k, -0.45, 0.078 * k], [0, 1.09 * k, -0.53, 0.06 * k]], n).pipe([[0, 1.1 * k, -0.5, 0.062 * k], [0, 1.03 * k, -0.66, 0.052 * k], [0, 0.95 * k, -0.79, 0.036 * k]], n);
  m.style(mane, 0, L.neck, 0.7 * k).bar([0, 0.82 * k, -0.3], [0, 1.17 * k, -0.5], 0.035, 0.1);
  if (fine) { for (const s of [-1, 1]) m.style(coat[0], coat[1], L.neck, 0.7 * k).bar([s * 0.04, 1.13 * k, -0.5], [s * 0.05, 1.22 * k, -0.5], 0.035, 0.03, 0.2); for (const s of [-1, 1]) m.style(P.ink, 0, L.neck, 0.7 * k, 1).bar([s * 0.05, 1.07 * k, -0.6], [s * 0.058, 1.07 * k, -0.62], 0.02); }
  m.style(mane, 0, L.body).pipe(fine ? [[0, 0.72 * k, 0.4, 0.03], [0, 0.55 * k, 0.5, 0.045], [0, 0.3 * k, 0.53, 0.012]] : [[0, 0.72 * k, 0.4, 0.04], [0, 0.3 * k, 0.53, 0.02]], 3);
  return m;
}
// A horseman. bridle: gold bit, reins and a cloth to sit on. Numidians rode without either (Polybius; Livy 35.11).
function rider(fine, { coat, small = 1, cloak = [P.teal, 1], head = 'helm', bridle = true, round = true, skin = P.skin, crested = null }) {
  const m = horse(new Mesh(), fine, { coat, small }), up = (small - 1) * 0.66, n = fine ? 7 : 4, B = L.body;
  if (bridle) { m.style(cloak[0], cloak[1], B).pipe([[0, 0.672, -0.13, 0.178], [0, 0.672, 0.15, 0.185]], n); if (fine) for (const s of [-1, 1]) m.style(P.gold, 0, L.neck, 0.7, 1).bar([s * 0.04, 1.0, -0.72], [s * 0.1, 0.98, -0.12], 0.016); }
  for (const s of [-1, 1]) m.style(skin, 0, B).pipe([[s * 0.09, 0.85 + up, 0.02, 0.06], [s * 0.185, 0.67 + up, -0.13, 0.048], [s * 0.19, 0.42 + up, -0.03, 0.034]], fine ? 5 : 3);
  m.style(cloak[0], cloak[1], B).turned(0, 0.03, fine ? [[0.8 + up, 0.11], [0.9 + up, 0.098], [1.07 + up, 0.132], [1.15 + up, 0.115], [1.19 + up, 0.05]] : [[0.8 + up, 0.11], [1.08 + up, 0.13], [1.19 + up, 0.05]], n, 0.74);
  m.style(skin, 0, B).turned(0, 0.03, [[1.17 + up, 0.036], [1.24 + up, 0.058], [1.3 + up, 0.05], [1.325 + up, 0.02]], fine ? 7 : 4);
  if (head === 'helm') { m.style(P.gold, 0, B, 0, 0.9).turned(0, 0.03, [[1.265 + up, 0.069], [1.33 + up, 0.058], [1.37 + up, 0.01]], n); if (crested && fine) m.style(crested[0], crested[1], B).bar([0, 1.35 + up, -0.05], [0, 1.44 + up, 0.03], 0.03, 0.06).bar([0, 1.44 + up, 0.03], [0, 1.36 + up, 0.12], 0.03, 0.05); }
  else m.style(P.ink, 0, B).turned(0, 0.03, [[1.27 + up, 0.064], [1.33 + up, 0.05], [1.345 + up, 0.01]], n);
  if (fine) m.style(skin, 0, B).pipe([[-0.14, 1.1 + up, 0.03, 0.042], [-0.2, 0.96 + up, -0.1, 0.03]], 4).pipe([[0.14, 1.1 + up, 0.03, 0.042], [0.23, 1.0 + up, -0.1, 0.03]], 4);
  m.style(P.cream, 0, B).plate(-0.24, 0.98 + up, -0.14, round ? 0.15 : 0.13, round ? 0.15 : 0.24, [[0.25, P.gold, 0, 1], [0.8, cloak[0], cloak[1]], [1, P.cream]], fine ? 10 : 6, 0.25);
  if (bridle) { m.style(P.wood, 0, B).bar([0.25, 0.93 + up, 0.5], [0.25, 1.05 + up, -0.85], 0.026); if (fine) m.style(P.steel, 0, B, 0, 0.8).bar([0.25, 1.05 + up, -0.85], [0.25, 1.064 + up, -1.0], 0.055, 0.02, 0.1); }
  else for (const s of fine ? [0, 1] : [0]) { m.style(P.wood, 0, B).bar([0.24 + s * 0.03, 0.75 + up, 0.12], [0.24 + s * 0.03, 1.5 + up, -0.12 - s * 0.1], 0.02); }
  return m;
}
function dog(fine) {
  const m = new Mesh(), c = (l, aux = 0) => m.style(P.ink, 0, l, aux);
  c(L.body).pipe([[0, 0.4, -0.28, 0.07], [0, 0.42, -0.15, 0.11], [0, 0.4, 0.2, 0.09], [0, 0.4, 0.3, 0.06]], 6);
  for (const [x, z, g] of [[-1, -0.2, L.legA], [1, -0.2, L.legB], [-1, 0.24, L.legB], [1, 0.24, L.legA]]) c(g, 0.38).pipe([[x * 0.06, 0.38, z, 0.04], [x * 0.06, 0, z, 0.022]], 4);
  c(L.neck, 0.42).pipe([[0, 0.44, -0.24, 0.07], [0, 0.6, -0.36, 0.06], [0, 0.56, -0.52, 0.03]], 6); for (const s of [-1, 1]) m.bar([s * 0.04, 0.63, -0.33], [s * 0.05, 0.71, -0.32], 0.035, 0.02, 0.2);
  m.style(P.red, 0, L.neck, 0.42).pipe([[0, 0.48, -0.26, 0.075], [0, 0.51, -0.29, 0.072]], 6);
  m.style(P.ink, 0, L.tail, 0.3).pipe([[0, 0.44, 0.3, 0.03], [0, 0.62, 0.46, 0.012]], 4);
  return m;
}
function bird() {
  const m = new Mesh(); m.style(P.ink).pipe([[0, 0, -0.5, 0.02], [0, 0, -0.2, 0.14], [0, 0, 0.3, 0.1], [0, 0.02, 0.6, 0.02]], 5);
  for (const s of [-1, 1]) { m.style(P.ink, 0, L.wing, 0); m.tri([0, 0, -0.2], [s * 1.1, 0.05, 0], [0, 0, 0.25], [0, 0], [9, 0], [0, 4]); }
  return m;
}

const pair = (make) => [make(true), make(false)];
export const FOLK = {
  ...Object.fromEntries(Object.keys(kinds).map((k) => [k, pair((fine) => kinds[k](fine))])),
  romanHorse: pair((f) => rider(f, { coat: [P.bay, 2], cloak: [P.red, 1], crested: [P.red, 1] })),
  heavyHorse: pair((f) => rider(f, { coat: [P.brown, 2], cloak: [P.teal, 1], round: false, crested: [P.teal, 1] })),
  numidian: pair((f) => rider(f, { coat: [P.sand, 2], small: 0.92, cloak: [P.teal, 1], head: 'bare', bridle: false, skin: P.dark })),
  general: pair((f) => rider(f, { coat: [P.white, 2], cloak: [P.purple, 1], crested: [P.white] })),
  pony: pair((f) => horse(new Mesh(), f)),
  dog: [dog()], bird: [bird()],
};
