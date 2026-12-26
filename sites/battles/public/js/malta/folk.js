// The people and beasts of the siege, each built from a few flat faces with every limb marked (limbs.js bends them).
// Men are one unit tall and face -z. A fine drawing for near figures and a plain one, with the same limbs, for far
// figures and for shadows.
import { ELBOW, HAND, HIP, KNEE, LIMB as L, SHOULDER, WIDE } from './limbs.js';
import { BRONZE, CREAM, DARK, GOLD, HORSE, LINEN, Mesh, RED, SKIN, STEEL, WOOD, hex } from './shapes.js';

const OCHRE = hex('#d8a64a'), BOOT = hex('#b8472e'), TAN = hex('#a9754f'), INK = hex('#3a2b26'), SAND = hex('#c9a06a'), OX = hex('#8c6a4b');

// The cloth from belt to knee opens with the stride: aux is how much of it goes along with the leg.
function skirt(m, top, low, r0, r1, sides, colour, mat) {
  m.style(colour, mat, L.skirt);
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * 6.2832, b = ((i + 1) / sides) * 6.2832, p = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r * 0.78];
    m.quad(p(a, r1, low), p(b, r1, low), p(b, r0, top), p(a, r0, top), [1, 1, 0, 0]);
  }
}
function limb(m, x, y0, y1, r0, r1, fine) {
  m.turned(x, 0, [[y1, r1], [y0, r0]], fine ? 5 : 3);
}
function man(fine, { coat = RED, coatMat = 1, robe = 0.27, flare = 0.16, legs = LINEN, legMat = 0, shin = legs, shinMat = legMat, boot = DARK, sleeve = coat, sleeveMat = coatMat, arm = SKIN, armMat = 0, chest = coat, chestMat = coatMat, belt = GOLD, skin = SKIN, beard = INK }) {
  const m = new Mesh();
  for (const [x, a, b] of [[-0.058, L.thighL, L.shinL], [0.058, L.thighR, L.shinR]]) {
    m.style(legs, legMat, a); limb(m, x, HIP + 0.02, KNEE, 0.058, 0.05, fine);
    m.style(shin, shinMat, b); limb(m, x, KNEE + 0.02, 0.05, 0.045, 0.032, fine);
    if (fine) m.style(boot, 0, b).bar([x, 0.03, 0.035], [x, 0.03, -0.085], 0.055, 0.06, 0.7);
  }
  if (robe) skirt(m, HIP + 0.06, robe, 0.098, flare, fine ? 8 : 5, coat, coatMat);
  m.style(chest, chestMat, L.body).turned(0, 0, fine ? [[0.44, 0.102], [0.54, 0.09], [0.7, 0.13], [0.79, 0.115], [0.83, 0.045]] : [[0.44, 0.1], [0.72, 0.13], [0.82, 0.05]], fine ? 8 : 5, 0.72);
  if (fine) m.style(belt, belt === GOLD ? 0 : 0, L.body).turned(0, 0, [[0.5, 0.104], [0.55, 0.101]], 8, 0.76);
  for (const [s, a, b] of [[-1, L.armL, L.foreL], [1, L.armR, L.foreR]]) {
    m.style(sleeve, sleeveMat, a); limb(m, s * WIDE, SHOULDER + 0.03, ELBOW - 0.01, 0.046, 0.036, fine);
    m.style(arm, armMat, b); limb(m, s * WIDE, ELBOW + 0.01, HAND, 0.033, 0.026, fine);
    if (fine) m.style(skin, 0, b).bar([s * WIDE, HAND + 0.01, 0], [s * WIDE, HAND - 0.05, 0], 0.045, 0.045, 0.7);
  }
  m.style(skin, 0, L.head).turned(0, 0, fine ? [[0.81, 0.036], [0.85, 0.05], [0.9, 0.056], [0.95, 0.045]] : [[0.81, 0.04], [0.9, 0.055], [0.95, 0.03]], fine ? 7 : 4);
  if (fine && beard) m.style(beard, 0, L.head).bar([0, 0.875, -0.045], [0, 0.82, -0.055], 0.062, 0.035, 0.45);
  return m;
}
const turban = (m, fine, wrap = CREAM, mat = 0, cap = RED) => {
  m.style(wrap, mat, L.head).turned(0, 0, [[0.9, 0.06], [0.935, 0.1], [0.985, 0.1], [1.02, 0.05]], fine ? 8 : 5);
  m.style(cap, 0, L.head).turned(0, 0, [[1.01, 0.045], [1.07, 0.01]], fine ? 5 : 3);
};
const musket = (m) => { m.style(WOOD, 0, L.weapon).bar([0, -0.22, 0.03], [0, 0.1, 0], 0.05, 0.075, 0.55).bar([0, 0.1, 0], [0, 0.78, 0], 0.034, 0.04, 0.8); m.style(STEEL, 0, L.weapon).bar([0, 0.12, -0.025], [0, 0.86, -0.02], 0.02, 0.02); };
const sabre = (m) => { m.style(GOLD, 0, L.weapon).bar([0, -0.05, 0], [0, 0.05, 0], 0.05, 0.05); m.style(STEEL, 0, L.weapon).bar([0, 0.05, 0], [0, 0.28, -0.02], 0.016, 0.055).bar([0, 0.28, -0.02], [0, 0.5, 0.06], 0.016, 0.055, 0.25); };
const spear = (m, up, down = 0.45) => { m.style(WOOD, 0, L.weapon).bar([0, -down, 0], [0, up, 0], 0.026); m.style(STEEL, 0, L.weapon).bar([0, up, 0], [0, up + 0.17, 0], 0.055, 0.02, 0.1); };
const shield = (m, r, colour, mat, fine) => { // on the left forearm
  m.style(colour, mat, L.foreL); const n = fine ? 9 : 5, x = -WIDE - 0.035, y = 0.52, p = (a, k) => [x - (1 - k) * 0.05, y + Math.cos(a) * r * k, Math.sin(a) * r * k];
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283; m.tri([x - 0.06, y, 0], p(a, 1), p(b, 1)); }
  if (fine) { m.style(GOLD, 0, L.foreL); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, b = ((i + 1) / 6) * 6.283; m.tri([x - 0.075, y, 0], [x - 0.058, y + Math.cos(a) * 0.035, Math.sin(a) * 0.035], [x - 0.058, y + Math.cos(b) * 0.035, Math.sin(b) * 0.035]); } }
};
const cross = (m, z, y0 = 0.36, y1 = 0.78) => { for (const s of [-1, 1]) m.style(CREAM, 0, L.body).bar([0, 0.5, s * z], [0, y1, s * z * 1.1], 0.045, 0.02).bar([-0.1, 0.68, s * z], [0.1, 0.68, s * z], 0.045, 0.02); };
const morion = (m, fine) => { m.style(STEEL, 0, L.head).turned(0, 0, [[0.915, 0.1], [0.93, 0.066], [0.985, 0.062], [1.03, 0.02]], fine ? 8 : 5, 1.3); if (fine) m.bar([0, 1.0, 0.05], [0, 1.05, -0.03], 0.012, 0.07); };

const kinds = {
  janissary(fine) { // blue coat, its tails tucked in the belt to march; white breeches; the tall felt cap folded back
    const m = man(fine, { robe: 0.3, flare: 0.15, legs: LINEN, shin: OCHRE, boot: OCHRE, arm: RED });
    m.style(CREAM, 0, L.head).turned(0, 0, [[0.91, 0.06], [1.0, 0.062], [1.15, 0.052]], fine ? 7 : 4);
    m.bar([0, 1.15, 0.0], [0, 1.08, 0.1], 0.09, 0.035).bar([0, 1.09, 0.095], [0, 0.84, 0.125], 0.085, 0.022, 0.7);
    m.style(GOLD, 0, L.head).turned(0, 0, [[0.905, 0.066], [0.95, 0.067]], fine ? 7 : 4);
    musket(m); return m;
  },
  swimmer(fine) { const m = man(fine, { robe: 0.3, flare: 0.15, legs: LINEN, arm: SKIN }); turban(m, fine); return m; },
  sipahi(fine) { const m = man(fine, { robe: 0.2, flare: 0.18, legs: RED, shin: OCHRE, boot: BOOT, belt: RED }); turban(m, fine); shield(m, 0.17, GOLD, 2, fine); spear(m, 1.0); return m; },
  volunteer(fine) { const m = man(fine, { robe: 0.16, flare: 0.17, legs: LINEN, shin: SKIN, boot: SKIN, belt: RED, arm: SKIN }); turban(m, fine, RED, 2, CREAM); sabre(m); return m; },
  corsair(fine) { const m = man(fine, { robe: 0.36, flare: 0.13, legs: CREAM, shin: SKIN, boot: BOOT, belt: OCHRE, sleeve: CREAM, sleeveMat: 0 }); turban(m, fine, CREAM, 0, RED); shield(m, 0.13, WOOD, 0, fine); sabre(m); return m; },
  garrison(fine) { // the Order's soldiers: a red war coat with a white cross over steel, a morion and a pike
    const m = man(fine, { robe: 0.33, flare: 0.14, legs: STEEL, legMat: 2, boot: DARK, sleeve: STEEL, sleeveMat: 2, arm: STEEL, armMat: 2, belt: DARK }); cross(m, 0.098); morion(m, fine); spear(m, 1.35); return m;
  },
  shooter(fine) { const m = man(fine, { robe: 0.33, flare: 0.14, legs: DARK, shin: LINEN, boot: DARK, belt: DARK }); cross(m, 0.098); morion(m, fine); musket(m); return m; },
  knight(fine) { // in the black habit with the great white cross, white beard, plume
    const m = man(fine, { coat: INK, coatMat: 0, robe: 0.14, flare: 0.17, legs: STEEL, boot: DARK, sleeve: STEEL, sleeveMat: 0, arm: STEEL, chest: INK, chestMat: 0, belt: GOLD, beard: CREAM }); cross(m, 0.1);
    m.style(STEEL, 0, L.head).turned(0, 0, [[0.9, 0.066], [0.98, 0.064], [1.03, 0.02]], 7); m.style(RED, 0, L.head).bar([0, 1.02, 0], [0, 1.12, 0.09], 0.04, 0.07).bar([0, 1.12, 0.09], [0, 1.0, 0.2], 0.05, 0.07, 0.3); spear(m, 0.95); return m;
  },
  militia(fine) { const m = man(fine, { coat: LINEN, robe: 0.34, flare: 0.13, legs: TAN, shin: SKIN, boot: SKIN, belt: RED, arm: SKIN }); m.style(RED, 2, L.head).turned(0, 0, [[0.91, 0.064], [0.96, 0.066], [1.04, 0.015]], fine ? 6 : 4); spear(m, 0.6, 0.35); return m; },
  hand(fine) { const m = man(fine, { coat: TAN, robe: 0.3, flare: 0.13, legs: LINEN, shin: SKIN, boot: SKIN, chest: TAN, chestMat: 0, sleeve: TAN, sleeveMat: 0, arm: TAN, belt: RED, skin: TAN }); m.style(CREAM, 1, L.head).turned(0, 0, [[0.91, 0.062], [0.97, 0.07], [1.0, 0.03]], fine ? 6 : 4); return m; }, // sailors and labourers, bare to the waist
  digger(fine) { const m = kinds.hand(fine); m.style(WOOD, 0, L.weapon).bar([0, -0.15, 0], [0, 0.55, 0], 0.03); m.style(STEEL, 0, L.weapon).bar([0, 0.53, 0.09], [0, 0.55, -0.17], 0.035, 0.035, 0.4); return m; },
  woman(fine) { const m = man(fine, { coat: LINEN, robe: 0.05, flare: 0.17, legs: LINEN, shin: SKIN, boot: SKIN, belt: DARK, beard: null, chest: CREAM, chestMat: 2, sleeve: CREAM, sleeveMat: 0 }); m.style(CREAM, 0, L.head).turned(0, 0.012, [[0.79, 0.09], [0.9, 0.07], [0.975, 0.05]], fine ? 7 : 4); return m; },
};
// What people carry on their heads: a basket of stone, a jar of water.
function load(m, jar) { if (jar) m.style(hex('#b8683f'), 0, L.load).turned(0, 0, [[0.98, 0.04], [1.08, 0.1], [1.2, 0.08], [1.27, 0.035], [1.3, 0.05]], 7); else { m.style(hex('#a98550'), 0, L.load).turned(0, 0, [[0.99, 0.09], [1.08, 0.14]], 7); m.style(hex('#e2cda0'), 0, L.load).bar([-0.1, 1.1, 0.03], [0.09, 1.12, -0.02], 0.12, 0.12); } return m; }

function beast({ body, tall, long, thick, legs, neck, head, horn, hump, tail = true, mat = 0 }) {
  const m = new Mesh(), z = long / 2;
  m.style(body, mat, L.body).bar([0, tall, -z], [0, tall + 0.02, 0], thick, thick * 1.15, 1.05).bar([0, tall + 0.02, 0], [0, tall, z], thick * 1.05, thick * 1.2, 0.8);
  if (hump) m.turned(0, 0.02, [[tall + 0.1, 0.2], [tall + 0.32, 0.12], [tall + 0.4, 0.03]], 6, 1.4);
  for (const [x, w, g] of [[-1, -1, L.legA], [1, -1, L.legB], [-1, 1, L.legB], [1, 1, L.legA]]) m.style(body, mat, g, tall - 0.05).bar([x * thick * 0.34, tall - 0.02, w * (z - 0.07)], [x * thick * 0.34, 0, w * (z - 0.07)], legs * 1.7, legs * 1.9, 0.5);
  m.style(body, mat, L.neck, tall).bar([0, tall + 0.03, -z + 0.06], neck, thick * 0.62, thick * 0.8, 0.6).bar([0, neck[1] + 0.05, neck[2] + 0.04], head, thick * 0.5, thick * 0.55, 0.6);
  if (horn) for (const s of [-1, 1]) m.style(CREAM, 0, L.neck, tall).bar([s * 0.05, neck[1] + 0.08, neck[2]], [s * 0.2, neck[1] + 0.2, neck[2] - 0.05], 0.035, 0.035, 0.2);
  else for (const s of [-1, 1]) m.style(body, mat, L.neck, tall).bar([s * 0.04, neck[1] + 0.05, neck[2]], [s * 0.055, neck[1] + 0.17, neck[2]], 0.04, 0.03, 0.2);
  if (tail) m.style(DARK, 0, L.body).bar([0, tall + 0.05, z], [0, tall - 0.3, z + 0.12], 0.05, 0.05, 0.6);
  return m;
}
const horse = () => { const m = beast({ body: HORSE, mat: 2, tall: 0.66, long: 0.84, thick: 0.24, legs: 0.045, neck: [0, 1.08, -0.62], head: [0, 0.93, -0.86] }); m.style(DARK, 0, L.neck, 0.66).bar([0, 0.8, -0.34], [0, 1.16, -0.58], 0.04, 0.12); return m; };
function rider(cloth, hat, brand = false) {
  const m = horse();
  m.style(RED, 2, L.body).turned(0, 0.02, [[0.76, 0.17], [0.82, 0.13]], 6);
  for (const s of [-1, 1]) m.style(LINEN, 0, L.body).bar([s * 0.09, 0.86, 0], [s * 0.17, 0.66, -0.14], 0.1).bar([s * 0.17, 0.66, -0.14], [s * 0.17, 0.42, -0.02], 0.075);
  m.style(cloth, 1, L.body).turned(0, 0.02, [[0.8, 0.13], [0.95, 0.1], [1.12, 0.14], [1.2, 0.05]], 7, 0.75); m.style(CREAM, 0, L.body).bar([0, 0.88, -0.08], [0, 1.15, -0.1], 0.04, 0.02).bar([-0.09, 1.05, -0.09], [0.09, 1.05, -0.09], 0.04, 0.02);
  m.style(SKIN, 0, L.body).turned(0, 0.02, [[1.19, 0.035], [1.26, 0.055], [1.33, 0.035]], 6); m.style(hat, 0, L.body).turned(0, 0.02, [[1.29, 0.1], [1.32, 0.064], [1.42, 0.02]], 7, 1.2);
  m.style(cloth, 1, L.body).bar([-0.14, 1.12, 0], [-0.1, 0.9, -0.24], 0.07).bar([0.14, 1.12, 0], brand ? [0.13, 1.36, -0.19] : [0.24, 0.98, -0.12], 0.07);
  if (brand) { m.style(WOOD, 0, L.body).bar([0.12, 1.2, -0.155], [0.165, 1.64, -0.285], 0.035, 0.06); return m; }
  m.style(WOOD, 0, L.body).bar([0.24, 0.92, 0.5], [0.24, 1.06, -1.0], 0.03); m.style(STEEL, 0, L.body).bar([0.24, 1.06, -1.0], [0.24, 1.075, -1.16], 0.055, 0.02, 0.1);
  return m;
}
const camel = () => { const m = beast({ body: SAND, tall: 0.95, long: 0.95, thick: 0.28, legs: 0.045, neck: [0, 1.5, -0.86], head: [0, 1.46, -1.1], hump: true }); m.style(RED, 1, L.body).bar([-0.2, 1.0, -0.2], [-0.2, 1.0, 0.24], 0.16, 0.3).bar([0.2, 1.0, -0.2], [0.2, 1.0, 0.24], 0.16, 0.3); return m; };

const pair = (k) => [kinds[k](true), kinds[k](false)];
export const FOLK = {
  ...Object.fromEntries(Object.keys(kinds).map((k) => [k, pair(k)])),
  mason: [load(kinds.hand(true), false), load(kinds.hand(false), false)], water: [load(kinds.woman(true), true), load(kinds.woman(false), true)],
  rider: [rider(RED, STEEL)], bearer: [rider(RED, STEEL, true)], horse: [horse()], camel: [camel()],
  ox: [beast({ body: OX, mat: 1, tall: 0.6, long: 0.95, thick: 0.34, legs: 0.05, neck: [0, 0.78, -0.62], head: [0, 0.6, -0.86], horn: true })],
  mule: [(() => { const m = beast({ body: hex('#8b7a68'), tall: 0.5, long: 0.66, thick: 0.22, legs: 0.036, neck: [0, 0.82, -0.48], head: [0, 0.68, -0.68] }); m.style(LINEN, 1, L.body).bar([-0.17, 0.56, -0.16], [-0.17, 0.56, 0.18], 0.17, 0.26).bar([0.17, 0.56, -0.16], [0.17, 0.56, 0.18], 0.17, 0.26); return m; })()],
  goat: [beast({ body: CREAM, tall: 0.28, long: 0.42, thick: 0.15, legs: 0.024, neck: [0, 0.46, -0.28], head: [0, 0.4, -0.4], tail: false })],
};
export { BRONZE };
