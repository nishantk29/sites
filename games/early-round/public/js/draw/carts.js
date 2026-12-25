// The six carts, their loads and the people on them. Forward is x, up is y, and everything is rounded so it catches the
// light like something you could pick up. Each cart is one still piece, four wheels, six things to carry and a driver.
import { Shape, MADE as M, hex, tone, mat } from './shape.js';

const IRON = hex('#2E3440'), BRASS = hex('#DDA842'), CREAM = hex('#EFE4CC'), WOOD = hex('#8A5C3B'), RUBBER = hex('#26262C');
// paint: what the cart, the map and the results all use for this driver
export const PAINT = { milk: '#2F7F86', flowers: '#C8486A', ice: '#6FA9CF', papers: '#D9A036', coffee: '#7A4A33', oranges: '#E0702E' };
const LOOKS = {
  milk: { coat: '#EDE6D6', legs: '#2C3A4B', skin: '#8A5A3C', hair: '#241A18', hat: 'flat', cap: '#2F7F86' },
  flowers: { coat: '#4E7B5A', legs: '#3A2E44', skin: '#D9A07A', hair: '#7A3B22', hat: 'bun', cap: '#C8486A' },
  ice: { coat: '#2F4E7A', legs: '#23262F', skin: '#E3B796', hair: '#C9B48A', hat: 'wool', cap: '#C9483A' },
  papers: { coat: '#9C3F36', legs: '#4B4038', skin: '#C58B66', hair: '#2B2023', hat: 'flat', cap: '#4B4038' },
  coffee: { coat: '#D8B26A', legs: '#2B2A33', skin: '#5F3B28', hair: '#17120F', hat: 'wrap', cap: '#B5452F' },
  oranges: { coat: '#5A6E7E', legs: '#3B3F33', skin: '#B87950', hair: '#3A3230', hat: 'straw', cap: '#D9BE85' },
};
const wheel = (r, w, c) => { const s = new Shape(2000); s.with(mat.move(0, 0, -w / 2)); s.with(mat.turnX(Math.PI / 2)); s.lathe([[r * 0.76, 0], [r * 0.94, 0], [r, -w * 0.25], [r, -w * 0.75], [r * 0.94, -w], [r * 0.76, -w]].map(([a, b]) => [a, b]), RUBBER, 0, { sides: 26, gloss: 30 }); s.done(); s.done(); for (const k of [-1, 1]) { s.with(mat.turnY(k > 0 ? 0 : Math.PI)); s.disc(r * 0.8, w * 0.36, c, 0, { sides: 26, gloss: 70 }); s.disc(r * 0.24, w * 0.5, BRASS, M.metal, { sides: 14, gloss: 110 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; s.at(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0).disc(r * 0.13, w * 0.375, tone(c, 0.55), 0, { sides: 10 }).done(); } s.done(); } return s; };

// somebody sitting: knees up, hands on the bar
function sitting(q, at) {
  const s = new Shape(6000), skin = hex(q.skin), coat = hex(q.coat), legs = hex(q.legs), hair = hex(q.hair), cap = hex(q.cap), [x, y] = at; s.at(x, y, 0);
  for (const z of [-0.13, 0.13]) { s.tube([[0, 0.06, z, 0.115], [0.24, 0.12, z * 1.15, 0.1], [0.42, 0.1, z * 1.2, 0.085], [0.46, -0.08, z * 1.2, 0.075], [0.5, -0.26, z * 1.2, 0.068]], legs, 0, { sides: 10 }); s.tube([[0.5, -0.29, z * 1.2, 0.068], [0.64, -0.31, z * 1.2, 0.056]], RUBBER, 0, { sides: 8, gloss: 70 }); }
  s.tube([[0, 0.0, 0, 0.18], [0.01, 0.2, 0, 0.185], [0.05, 0.42, 0, 0.205], [0.07, 0.56, 0, 0.14]], coat, 0, { sides: 18, gloss: 22 });
  for (const z of [-0.21, 0.21]) { s.tube([[0.06, 0.5, z * 0.9, 0.085], [0.16, 0.32, z * 1.15, 0.075], [0.34, 0.3, z * 1.05, 0.06], [0.44, 0.33, z * 0.95, 0.052]], tone(coat, 0.92), 0, { sides: 10, gloss: 22 }); s.at(0.48, 0.34, z * 0.93).ball(0.056, skin, 0, { sides: 10, rows: 7 }).done(); }
  s.at(0.1, 0.77, 0); s.tube([[-0.02, -0.2, 0, 0.066], [0, -0.06, 0, 0.066]], skin, 0, { sides: 10 }); s.ball(0.155, skin, 0, { sides: 20, rows: 14, y: 1.08 }); s.at(-0.035, 0.022, 0).ball(0.157, hair, 0, { sides: 18, rows: 12, gloss: 45 }).done(); s.at(0.15, -0.02, 0).ball(0.03, tone(skin, 0.94), 0, { sides: 8, rows: 6 }).done(); for (const z of [-0.058, 0.058]) s.at(0.139, 0.028, z).ball(0.017, hex('#17151C'), 0, { sides: 8, rows: 6, gloss: 120 }).done();
  if (q.hat === 'flat') { s.with(mat.turnZ(-0.1)); s.at(-0.01, 0.08, 0).lathe([[0.17, -0.02], [0.2, 0.02], [0.195, 0.07], [0.13, 0.115], [0.01, 0.13]], cap, 0, { sides: 20, gloss: 20 }).done(); s.with(mat.chain(mat.move(0.13, 0.075, 0), mat.size(0.12, 0.02, 0.13))).ball(1, tone(cap, 0.85), 0, { sides: 14, rows: 8 }).done(); s.done(); }
  if (q.hat === 'bun') { s.at(-0.13, 0.13, 0).ball(0.085, hair, 0, { sides: 12, rows: 8 }).done(); s.at(0, 0.075, 0).lathe([[0.162, -0.03], [0.17, 0], [0.16, 0.04]], cap, 0, { sides: 20 }).done(); }
  if (q.hat === 'wool') { s.at(-0.01, 0.05, 0).lathe([[0.17, -0.02], [0.185, 0.02], [0.17, 0.05], [0.165, 0.1], [0.11, 0.17], [0.01, 0.2]], cap, 0, { sides: 20, gloss: 10 }).done(); s.at(-0.01, 0.27, 0).ball(0.05, CREAM, 0, { sides: 10, rows: 8 }).done(); }
  if (q.hat === 'wrap') { s.at(-0.02, 0.05, 0).lathe([[0.166, -0.03], [0.19, 0.01], [0.2, 0.08], [0.15, 0.16], [0.01, 0.19]], cap, 0, { sides: 20, gloss: 18 }).done(); s.at(-0.17, 0.1, 0).ball(0.07, tone(cap, 0.85), 0, { sides: 10, rows: 8 }).done(); }
  if (q.hat === 'straw') s.at(0, 0.075, 0).lathe([[0.29, -0.03], [0.28, -0.005], [0.17, 0.015], [0.16, 0.04], [0.16, 0.09], [0.12, 0.12], [0.01, 0.125]], cap, 0, { sides: 24, gloss: 15 }).done();
  s.done(); s.with(mat.chain(mat.move(0.08, 0.57, 0))).lathe([[0.1, -0.05], [0.13, -0.02], [0.13, 0.03], [0.09, 0.05]], cap, 0, { sides: 14 }).done(); s.done(); return s;
}
const lampFront = (s, x, y, z) => { s.with(mat.chain(mat.move(x, y, z), mat.turnZ(-Math.PI / 2))); s.lathe([[0.05, -0.14], [0.12, -0.08], [0.13, 0.02], [0.13, 0.02], [0.1, 0.03]], BRASS, M.metal, { sides: 14, gloss: 100 }); s.lathe([[0.1, 0.03], [0.001, 0.045]], hex('#FFF0C8'), M.glow, { sides: 14 }); s.done(); };
const canopy = (s, x0, x1, w, y, c, posts = true) => { if (posts) for (const x of [x0 + 0.08, x1 - 0.08]) for (const z of [-w + 0.08, w - 0.08]) s.tube([[x, y - 1.05, z, 0.024], [x, y, z, 0.024]], BRASS, M.metal, { sides: 7 }); const n = 8; for (let i = 0; i < n; i++) { const a = -w + w * 2 * i / n, b = a + w * 2 / n, h = (z) => y + 0.2 * (1 - (z / w) ** 2), k = i % 2 ? CREAM : c; s.quad([x0, h(a), a], [x0, h(b), b], [x1, h(b), b], [x1, h(a), a], k, 0, null, 25); s.quad([x0, h(b) - 0.03, b], [x0, h(a) - 0.03, a], [x1, h(a) - 0.03, a], [x1, h(b) - 0.03, b], tone(k, 0.6), 0, null, 10); for (const [x, q] of [[x0, -1], [x1, 1]]) { const f = [[x, h(a) - 0.14, a], [x, h(b) - 0.14, b], [x, h(b), b], [x, h(a), a]]; s.quad(...(q < 0 ? f : [f[1], f[0], f[3], f[2]]), k, 0, null, 25); s.quad(...(q < 0 ? [f[1], f[0], f[3], f[2]] : f), tone(k, 0.7), 0, null, 25); } } };

// every cart: body, wheels at [x, z, radius, turns with the steering], where each of six things sits, and one of those things
const BUILD = {
  milk(s, c) {
    s.round(-1.15, 0.28, -0.72, 1.12, 0.56, 0.72, 0.12, c); s.round(0.42, 0.5, -0.66, 1.16, 1.0, 0.66, 0.2, c, 0, { top: tone(c, 1.15) }); s.round(-1.12, 0.52, -0.7, -0.02, 0.62, 0.7, 0.05, CREAM); s.round(1.06, 0.3, -0.5, 1.24, 0.42, 0.5, 0.06, BRASS, M.metal); s.round(0.02, 0.52, -0.6, 0.4, 0.68, 0.6, 0.06, WOOD); canopy(s, -1.16, 0.62, 0.74, 1.92, c); lampFront(s, 1.2, 0.78, -0.42); lampFront(s, 1.2, 0.78, 0.42); s.tube([[0.52, 0.95, 0, 0.03], [0.42, 1.16, 0, 0.03]], IRON, 0, { sides: 6 });
    return { wheels: [[0.72, 0.68, 0.3, 1], [0.72, -0.68, 0.3, 1], [-0.72, 0.68, 0.3], [-0.72, -0.68, 0.3]], w: 0.2, seat: [0.14, 0.72], slots: [[-0.84, 0.62, -0.44], [-0.84, 0.62, 0], [-0.84, 0.62, 0.44], [-0.36, 0.62, -0.44], [-0.36, 0.62, 0], [-0.36, 0.62, 0.44]] };
  },
  flowers(s, c) {
    s.round(-1.05, 0.42, -0.62, 0.36, 0.86, 0.62, 0.2, tone(hex('#4E7B5A'), 1.1)); s.round(-1.1, 0.8, -0.68, 0.4, 0.92, 0.68, 0.06, CREAM); s.round(0.3, 0.34, -0.42, 1.2, 0.56, 0.42, 0.11, c); s.round(0.86, 0.46, -0.44, 1.2, 0.98, 0.44, 0.16, c); s.tube([[0.98, 0.92, 0, 0.03], [0.86, 1.16, 0, 0.03]], IRON, 0, { sides: 6 }); lampFront(s, 1.24, 0.74, 0);
    return { wheels: [[0.86, 0.52, 0.28, 1], [0.86, -0.52, 0.28, 1], [-0.42, 0.72, 0.46], [-0.42, -0.72, 0.46]], w: 0.14, seat: [0.52, 0.62], slots: [[-0.8, 0.92, -0.36], [-0.8, 0.92, 0.02], [-0.8, 0.92, 0.4], [-0.28, 0.92, -0.36], [-0.28, 0.92, 0.02], [-0.28, 0.92, 0.4]] };
  },
  ice(s, c) {
    s.round(-1.16, 0.3, -0.74, 0.52, 1.36, 0.74, 0.24, hex('#E9EFEF'), 0, { gloss: 80 }); s.round(-1.18, 0.66, -0.76, 0.54, 0.84, 0.76, 0.08, c, 0, { gloss: 80 }); s.round(0.3, 0.3, -0.7, 1.22, 0.92, 0.7, 0.24, c, 0, { gloss: 80 }); s.round(1.12, 0.3, -0.56, 1.28, 0.42, 0.56, 0.06, BRASS, M.metal); lampFront(s, 1.24, 0.68, -0.44); lampFront(s, 1.24, 0.68, 0.44); s.quad([0.78, 0.9, 0.52], [0.78, 0.9, -0.52], [0.66, 1.4, -0.52], [0.66, 1.4, 0.52], hex('#A9C7D2'), M.metal, null, 120); s.quad([0.77, 0.9, -0.52], [0.77, 0.9, 0.52], [0.65, 1.4, 0.52], [0.65, 1.4, -0.52], hex('#7FA0AC'), M.metal, null, 120);
    return { wheels: [[0.78, 0.68, 0.32, 1], [0.78, -0.68, 0.32, 1], [-0.7, 0.7, 0.32], [-0.7, -0.7, 0.32]], w: 0.22, seat: [0.26, 0.86], slots: [[-0.88, 1.36, -0.36], [-0.88, 1.36, 0.08], [-0.44, 1.36, -0.36], [-0.44, 1.36, 0.08], [-0.02, 1.36, -0.36], [-0.02, 1.36, 0.36]] };
  },
  papers(s, c) {
    s.round(0.2, 0.46, -0.62, 1.16, 1.0, 0.62, 0.14, c); s.round(0.16, 0.94, -0.66, 1.2, 1.04, 0.66, 0.05, tone(c, 0.7)); s.tube([[0.3, 0.5, 0, 0.06], [-0.4, 0.42, 0, 0.055], [-0.9, 0.36, 0, 0.05]], IRON, M.metal, { sides: 9 }); s.tube([[-0.46, 0.4, 0, 0.045], [-0.52, 0.84, 0, 0.045]], IRON, M.metal, { sides: 8 }); s.round(-0.74, 0.82, -0.16, -0.32, 0.92, 0.16, 0.05, WOOD); s.tube([[0.16, 1.02, -0.5, 0.032], [-0.02, 1.2, -0.42, 0.032], [-0.02, 1.2, 0.42, 0.032], [0.16, 1.02, 0.5, 0.032]], BRASS, M.metal, { sides: 8 }); lampFront(s, 1.18, 0.74, 0);
    return { wheels: [[0.68, 0.7, 0.42, 1], [0.68, -0.7, 0.42, 1], [-0.88, 0, 0.42]], w: 0.1, seat: [-0.52, 0.92], slots: [[0.42, 1.02, -0.38], [0.42, 1.02, 0], [0.42, 1.02, 0.38], [0.9, 1.02, -0.38], [0.9, 1.02, 0], [0.9, 1.02, 0.38]] };
  },
  coffee(s, c) {
    s.round(-1.12, 0.36, -0.66, 0.36, 0.7, 0.66, 0.16, c); s.round(-1.14, 0.66, -0.7, 0.4, 0.76, 0.7, 0.05, WOOD); s.at(-0.66, 0.76, 0).lathe([[0.36, 0], [0.38, 0.06], [0.38, 0.06], [0.37, 0.7], [0.37, 0.7], [0.4, 0.74], [0.3, 0.92], [0.12, 1.0], [0.1, 1.0], [0.1, 1.28], [0.14, 1.32], [0.1, 1.34]], hex('#D08B4C'), M.metal, { sides: 28, gloss: 110 }).done(); s.with(mat.chain(mat.move(-0.28, 1.2, 0), mat.turnY(Math.PI / 2))).disc(0.13, 0.02, CREAM, 0, { sides: 18 }).ring(0.12, 0.15, 0, 0.04, BRASS, M.metal, { steps: 18 }).done(); s.round(0.3, 0.34, -0.5, 1.18, 0.56, 0.5, 0.11, hex('#B5452F')); s.round(0.84, 0.46, -0.52, 1.18, 0.98, 0.52, 0.16, hex('#B5452F')); s.tube([[0.96, 0.92, 0, 0.03], [0.84, 1.16, 0, 0.03]], IRON, 0, { sides: 6 }); lampFront(s, 1.2, 0.74, -0.32); lampFront(s, 1.2, 0.74, 0.32);
    return { wheels: [[0.84, 0.6, 0.29, 1], [0.84, -0.6, 0.29, 1], [-0.62, 0.72, 0.4], [-0.62, -0.72, 0.4]], w: 0.16, seat: [0.5, 0.62], slots: [[-0.12, 0.76, -0.5], [-0.12, 0.76, -0.25], [-0.12, 0.76, 0.25], [-0.12, 0.76, 0.5], [0.16, 0.76, -0.45], [0.16, 0.76, 0.45]] };
  },
  oranges(s, c) {
    s.round(-1.1, 0.4, -0.68, 0.34, 0.66, 0.68, 0.12, hex('#3F6C57')); for (const [a, b, d, e] of [[-1.14, -0.72, 0.38, -0.6], [-1.14, 0.6, 0.38, 0.72], [-1.14, -0.72, -1.02, 0.72], [0.26, -0.72, 0.38, 0.72]]) s.round(a, 0.6, b, d, 0.86, e, 0.05, WOOD); s.round(0.3, 0.34, -0.46, 1.2, 0.56, 0.46, 0.11, c); s.round(0.86, 0.46, -0.48, 1.2, 0.96, 0.48, 0.16, c); s.tube([[0.98, 0.9, 0, 0.03], [0.86, 1.16, 0, 0.03]], IRON, 0, { sides: 6 }); lampFront(s, 1.23, 0.74, 0); canopy(s, -1.2, 0.3, 0.76, 2.0, c);
    return { wheels: [[0.86, 0.56, 0.28, 1], [0.86, -0.56, 0.28, 1], [-0.5, 0.74, 0.4], [-0.5, -0.74, 0.4]], w: 0.15, seat: [0.52, 0.62], slots: [[-0.74, 0.74, -0.36], [-0.74, 0.74, 0.02], [-0.74, 0.74, 0.4], [-0.18, 0.74, -0.36], [-0.18, 0.74, 0.02], [-0.18, 0.74, 0.4]] };
  },
};
const ORANGE = hex('#F08A24');
export const orange = (s, x, y, z, r = 0.13) => { s.at(x, y, z).ball(r, ORANGE, 0, { sides: 12, rows: 8, gloss: 55 }).done(); s.at(x, y + r * 0.97, z).ball(r * 0.18, hex('#3F6C3A'), 0, { sides: 6, rows: 4 }).done(); };
export const roll = (s) => { s.with(mat.turnZ(Math.PI / 2)).lathe([[0.001, -0.3], [0.1, -0.3], [0.1, -0.3], [0.1, 0.3], [0.1, 0.3], [0.001, 0.3]], hex('#E9E2D0'), 0, { sides: 14 }).lathe([[0.105, -0.05], [0.105, 0.05]], hex('#B5452F'), 0, { sides: 14 }).done(); return s; };
const ITEM = {
  milk(s) { s.round(-0.21, 0, -0.2, 0.21, 0.13, 0.2, 0.03, WOOD); for (const x of [-0.1, 0.1]) for (const z of [-0.1, 0.1]) s.at(x, 0.05, z).lathe([[0.07, 0], [0.075, 0.04], [0.075, 0.2], [0.035, 0.29], [0.035, 0.34], [0.045, 0.35]], hex('#F6F3EA'), 0, { sides: 12, gloss: 110 }).lathe([[0.046, 0.34], [0.046, 0.375], [0.001, 0.385]], hex('#C9483A'), M.metal, { sides: 10, gloss: 90 }).done(); },
  flowers(s) { s.lathe([[0.13, 0], [0.17, 0.2], [0.17, 0.2], [0.15, 0.2]], hex('#8FA3A8'), M.metal, { sides: 14 }); const C = ['#E86A8A', '#F4C0CC', '#F2B53C', '#FFFFFF', '#D8405C'].map(hex); for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 0.05 + (i / 11) * 0.17; s.at(Math.cos(a) * d, 0.42 - d * 0.5 + (i % 3) * 0.03, Math.sin(a) * d).ball(0.075, C[i % 5], 0, { sides: 9, rows: 6 }).done(); } for (let i = 0; i < 5; i++) { const a = i * 1.26; s.at(Math.cos(a) * 0.17, 0.25, Math.sin(a) * 0.17).ball(0.09, hex('#4E8A4C'), M.leaf, { sides: 8, rows: 5 }).done(); } },
  ice(s) { s.round(-0.19, 0.01, -0.19, 0.19, 0.33, 0.19, 0.045, hex('#BFE4F0'), 0, { gloss: 124 }); },
  papers(s) { for (let i = 0; i < 3; i++) s.round(-0.2, i * 0.08, -0.16, 0.2, i * 0.08 + 0.075, 0.16, 0.02, tone(hex('#EDE6D4'), 1 - i * 0.03)); s.box(-0.205, 0, -0.02, 0.205, 0.245, 0.02, hex('#B5452F')); },
  coffee(s) { s.lathe([[0.075, 0], [0.1, 0.18], [0.1, 0.18], [0.085, 0.18]], CREAM, 0, { sides: 14, gloss: 60 }); s.lathe([[0.088, 0.165], [0.001, 0.166]], hex('#3A2118'), 0, { sides: 14, gloss: 110 }); s.with(mat.move(0, 0, 0)).lathe([[0.092, 0.08], [0.099, 0.14]], hex('#B5452F'), 0, { sides: 14 }).done(); },
  oranges(s) { for (const [x, y, z] of [[-0.13, 0.12, -0.12], [0.13, 0.12, -0.12], [-0.13, 0.12, 0.12], [0.13, 0.12, 0.12], [0, 0.31, 0]]) orange(s, x, y, z, 0.145); },
};
export function makeCarts(gfx) {
  const out = {};
  for (const id of Object.keys(BUILD)) { const body = new Shape(8000), q = BUILD[id](body, hex(PAINT[id])), item = new Shape(3000); ITEM[id](item); const radii = [...new Set(q.wheels.map((w) => w[2]))], tyres = new Map(radii.map((r) => [r, gfx.keep(wheel(r, q.w, id === 'ice' ? CREAM : id === 'milk' ? CREAM : tone(hex(PAINT[id]), 1.1)))])); out[id] = { ...q, body: gfx.keep(body), item: gfx.keep(item), tyres, driver: gfx.keep(sitting(LOOKS[id], [0, 0])) }; }
  return out;
}
