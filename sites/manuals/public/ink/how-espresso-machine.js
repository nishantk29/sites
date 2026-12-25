// A home espresso machine with its near side taken off, so the water's whole way shows: tank, pump, relief valve,
// heating coil, coffee, cup, and the steam wand. Drawn with the site's pen on a 640 by 480 sheet. Everything that moves
// goes round a whole number of times, so t = 0 and t = 1 are the same picture.
import { Pen, eye, arc, bend, curve, hull, line } from './pen.js';

export const SIZE = [640, 480];
export const SECONDS = 6;

const see = eye({ yaw: -0.3, pitch: 0.2, far: 14, scale: 156, at: [318, 250] });
const at = (z) => (list) => list.map(([x, y]) => see([x, y, z]));
const P = at(0), NEAR = at(0.46), FAR = at(-0.46);
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

// Where each number sits, in sheet units, in the order of the steps on the page.
export const MARKS = [[-1.06, 0.2], [-0.2, -0.84], [-0.46, 0.08], [-0.6, 0.68], [0.66, 0.36], [0.68, -0.66], [1.62, 0.12]].map(([x, y]) => see([x, y, 0]).map(Math.round));

// The water's way, stretch by stretch.
const TO_PUMP = [[-1.06, -0.66], [-1.06, -0.8], [-0.66, -0.8], [-0.66, -0.46], [-0.46, -0.46]];
const TO_HEAT = [[0.06, -0.46], [0.3, -0.46], [0.3, 0.2], [-0.34, 0.2], [-0.34, 0.5]];
const BACK = [[0.3, -0.12], [-0.8, -0.12]];
const TO_GROUP = [[0.36, 0.5], [0.36, 0.82], [0.94, 0.82], [0.94, 0.52]];
const STEAM = [[0.6, 0.82], [0.6, 0.96], [1.3, 0.96], [1.3, 0.36]];
const COIL = Array.from({ length: 241 }, (_, i) => { const s = i / 240, a = s * 5 * Math.PI * 2; return [-0.34 + 0.7 * s - 0.055 * Math.sin(a), 0.5 - 0.17 * (1 - Math.cos(a)) / 2 + 0.085]; });

function along(path, s) {
  const lens = path.slice(1).map((b, i) => Math.hypot(b[0] - path[i][0], b[1] - path[i][1]));
  let d = s * lens.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
  const k = d / (lens[i] || 1), a = path[i], b = path[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
const part = (s) => ((s % 1) + 1) % 1;

// The pipe ends shown on a part seen by itself: [path, half width, pen weight].
const STUBS = {
  0: [[[[-1.06, -0.66], [-1.06, -0.8], [-0.82, -0.8]]]],
  1: [[[[-0.66, -0.46], [-0.46, -0.46]]], [[[0.06, -0.46], [0.26, -0.46]]]],
  2: [[[[-0.5, -0.12], [-0.3, -0.12]]], [[[-0.04, -0.12], [0.16, -0.12]]]],
};

// With `only`, one step's part is drawn by itself (0 is the tank), with a short length of the pipes that reach it,
// for the close looks beside the words.
export function espresso(when, take, only = null) {
  const t = when % 1;
  const pen = new Pen({ seed: 41, take, weight: 3, loose: 0.7 });
  let on = true;
  const section = (i) => { on = only === null || only === i; };
  const draw = (p, o) => { if (on) pen.draw(p, o); };
  const dot = (p, r) => { if (on) pen.dot(p, r); };
  const cover = (p, r) => { if (on) pen.cover(p, r); };
  const tau = Math.PI * 2;

  // The portafilter's handle comes toward us.
  section(4);
  const handle = P(bend([[0.76, 0.14], [0.5, 0.09], [0.18, 0.03], [0.08, -0.05], [0.17, -0.14], [0.52, -0.06], [0.76, 0.02]], 0.06));
  draw(handle, { w: 1.5, round: 0.35, open: 0 });
  draw(P([[0.5, 0.09], [0.52, -0.06]]), { w: 0.9 });
  for (let i = 0; i < 4; i++) draw(P([[0.22 + i * 0.065, 0.015 + i * 0.012], [0.23 + i * 0.065, -0.095 + i * 0.012]]), { w: 0.55, sway: 0.2 });
  cover([...handle, handle[0]], 2);

  // cup, the coffee in it and its crema
  section(5);
  const cupTop = -0.56, cupX = 0.95;
  draw(P([[0.72, cupTop], [0.77, -0.86], [0.84, -0.9], [1.06, -0.9], [1.13, -0.86], [1.18, cupTop]]), { w: 1.4 });
  draw(see.all(arc([cupX, cupTop, 0], X, Z, 0.23)), { w: 0.9 });
  draw(see.all(curve([1.16, -0.63, 0], [1.3, -0.64, 0], [1.29, -0.77, 0], [1.13, -0.8, 0])), { w: 1.1 });
  draw(see.all(arc([cupX, -0.66, 0], X, Z, 0.2)), { w: 0.8 });
  for (let i = 0; i < 9; i++) dot(see([cupX + 0.13 * Math.cos(i * 2.4), -0.66, 0.11 * Math.sin(i * 2.4)]), 1.3 + 0.7 * Math.sin(tau * (t * 3 + i / 9)) ** 2);
  cover(P([[0.72, cupTop], [0.77, -0.9], [1.13, -0.9], [1.18, cupTop], [0.72, cupTop]]), 1.6);

  // two thin streams from the spouts
  for (const [i, x] of [0.87, 1.03].entries()) {
    const w = 0.012 * Math.sin(tau * (t * 5 + i / 2));
    draw(P(curve([x, -0.2], [x + w, -0.36], [x - w, -0.52], [x, -0.66])), { w: 0.9, p: [1.2, 0.8, 1.1], sway: 0.3, lift: 3 });
  }

  section(4);
  // portafilter: a basket of packed coffee over two spouts
  const basket = P([[0.72, 0.18], [0.76, -0.04], [0.84, -0.1], [1.06, -0.1], [1.14, -0.04], [1.18, 0.18]]);
  draw(basket, { w: 1.5 });
  draw(see.all(arc([cupX, 0.18, 0], X, Z, 0.23, 0, 0.5)), { w: 0.8 });
  draw(P([[0.76, 0.1], [1.14, 0.1]]), { w: 0.8 });
  for (let i = 0; i < 46; i++) dot(see([0.78 + 0.34 * part(i * 0.618), -0.05 + 0.13 * part(i * 0.311), 0]), 1.5);
  for (const x of [0.87, 1.03]) draw(P([[x - 0.035, -0.1], [x - 0.02, -0.19], [x + 0.02, -0.19], [x + 0.035, -0.1]]), { w: 0.9 });
  cover([...basket, basket[0]], 1.6);

  // group head
  const head = P(bend([[0.7, 0.54], [1.2, 0.54], [1.2, 0.34], [1.16, 0.22], [0.74, 0.22], [0.7, 0.34]], 0.04, true));
  draw(head, { w: 1.3, round: 0.3, open: 0 });
  draw(P([[0.72, 0.34], [1.18, 0.34]]), { w: 0.8 });
  for (let i = 0; i < 5; i++) draw(P([[0.8 + i * 0.075, 0.34], [0.8 + i * 0.075, 0.24]]), { w: 0.55, sway: 0.2 });
  cover(head, 1.6);

  // steam wand, outside the case, with its puffs
  section(6);
  draw(P(curve([1.27, 0.36], [1.32, 0.14], [1.47, -0.12], [1.56, -0.42])), { w: 1.3 });
  draw(P(curve([1.34, 0.36], [1.39, 0.16], [1.54, -0.1], [1.63, -0.4])), { w: 1.3 });
  draw(P([[1.54, -0.42], [1.65, -0.4], [1.63, -0.49], [1.56, -0.5], [1.54, -0.42]]), { w: 0.9 });
  for (let i = 0; i < 3; i++) {
    const s = part(t * 3 + i / 3), x = 1.5 + 0.11 * i, y = -0.56 - 0.24 * s;
    draw(P(curve([x, y], [x + 0.05, y - 0.05], [x - 0.01, y - 0.1], [x + 0.04, y - 0.15])), { w: 0.75 * (1 - s) + 0.2, p: [0.3, 1, 0.3], sway: 0.3 });
  }

  // drops of water moving along the pipes
  section(null);
  for (const [path, n, turns] of [[TO_PUMP, 6, 1], [TO_HEAT, 9, 1], [BACK, 5, 1], [TO_GROUP, 6, 1]]) {
    for (let i = 0; i < n; i++) dot(P([along(path, part((i + t * turns * 6) / n))])[0], 3.4);
  }
  section(3);
  for (let i = 0; i < 9; i++) dot(P([along(COIL, part((i + t * 6) / 9))])[0], 3);

  // pipes: two walls each
  const pipe = (path, r = 0.045, w = 0.7) => {
    for (const side of [1, -1]) {
      const pts = path.map((p, i) => {
        const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
        const n = ([ux, uy]) => { const l = Math.hypot(ux, uy) || 1; return [-uy / l, ux / l]; };
        const n1 = i ? n([p[0] - a[0], p[1] - a[1]]) : n([b[0] - p[0], b[1] - p[1]]);
        const n2 = i < path.length - 1 ? n([b[0] - p[0], b[1] - p[1]]) : n1;
        const k = 1 + n1[0] * n2[0] + n1[1] * n2[1] || 1;
        return [p[0] + side * r * (n1[0] + n2[0]) / k, p[1] + side * r * (n1[1] + n2[1]) / k];
      });
      draw(P(bend(pts, 0.03)), { w, sway: 0.3, land: 2, lift: 4 });
    }
  };
  section(2);
  // relief valve: a spring holding a plug, on the way back to the tank
  const valve = P(bend([[-0.3, -0.03], [-0.04, -0.03], [-0.04, -0.21], [-0.3, -0.21]], 0.02, true));
  draw(valve, { w: 1.1 });
  draw(P([[-0.28, -0.12], [-0.24, -0.06], [-0.2, -0.18], [-0.16, -0.06], [-0.12, -0.18], [-0.08, -0.12]]), { w: 0.7, sway: 0.2 });
  cover(valve, 1);

  section(1);
  // pump: a coil of wire round a piston that it flicks to and fro
  const shake = 0.018 * Math.sin(tau * t * 24);
  for (let i = 0; i < 6; i++) draw(see.all(arc([-0.36 + i * 0.06, -0.46, 0], Y, Z, 0.17, -0.25, 0.25)), { w: 1.2, sway: 0.3 });
  draw(P([[-0.46 + shake, -0.42], [-0.02 + shake, -0.42], [-0.02 + shake, -0.5], [-0.46 + shake, -0.5], [-0.46 + shake, -0.42]]), { w: 0.6, sway: 0.2 });
  const pump = P(bend([[-0.46, -0.27], [0.06, -0.27], [0.06, -0.65], [-0.46, -0.65]], 0.07, true));
  draw(pump, { w: 1.25, round: 0.3, open: 0 });
  cover(pump, 1);

  section(3);
  // heating coil, with the heat coming off it
  draw(P(COIL), { w: 1, sway: 0.2 });
  draw(P(COIL.map(([x, y]) => [x + 0.02, y - 0.05])), { w: 0.7, sway: 0.2 });
  for (let i = 0; i < 4; i++) {
    const x = -0.22 + i * 0.15, y = 0.64 + 0.015 * Math.sin(tau * (t * 2 + i / 4));
    draw(P(curve([x, y], [x + 0.035, y + 0.05], [x - 0.02, y + 0.1], [x + 0.02, y + 0.15])), { w: 0.6, p: [0.3, 1, 0.3] });
  }

  section(null);
  pipe(TO_PUMP); pipe(TO_HEAT); pipe(BACK); pipe(TO_GROUP); pipe(STEAM, 0.03, 0.55);
  if (only !== null) { on = true; for (const [path, r, w] of STUBS[only] || []) pipe(path, r, w); }

  section(0);
  // water tank, its lid and the water in it
  draw(P(bend([[-1.34, 0.98], [-1.34, -0.66], [-0.8, -0.66], [-0.8, 0.98]], 0.07)), { w: 1.3 });
  draw(P([[-1.38, 1.0], [-0.76, 1.0]]), { w: 1.6 });
  draw(P(curve(...Array.from({ length: 7 }, (_, i) => [-1.33 + i * 0.087, 0.62 + 0.018 * Math.sin(tau * (t * 2 + i / 3))]))), { w: 0.9 });
  for (const [x, y] of [[-1.22, 0.45], [-0.98, -0.2], [-1.16, -0.45]]) draw(P([[x, y], [x + 0.14, y]]), { w: 0.6, p: [0.3, 1, 0.3] });

  section(null);
  // the case, cut open: its near edge is heavy and hatched, the far side shows the depth
  const shell = [[-1.46, -1.16], [1.46, -1.16], [1.46, -0.92], [0.52, -0.92], [0.52, 0.34], [1.42, 0.34], [1.42, 1.16], [-1.46, 1.16]];
  draw(NEAR(bend(shell, 0.07, true)), { w: 1.6, sway: 0.5 });
  draw(NEAR(bend([[0.44, -0.92], [0.44, 0.42], [0.62, 0.42]], 0.05)), { w: 0.6 });
  for (let i = 0; i < 12; i++) draw(NEAR([[0.445, -0.86 + i * 0.105], [0.515, -0.8 + i * 0.105]]), { w: 0.5, sway: 0.2 });
  for (let i = 0; i < 22; i++) draw(NEAR([[-1.4 + i * 0.066, -1.13], [-1.34 + i * 0.066, -0.99]]), { w: 0.5, sway: 0.2 });
  draw(FAR([[-1.46, 1.16], [1.42, 1.16]]), { w: 0.8 });
  for (const [x, y] of [[-1.46, 1.16], [1.42, 1.16], [1.42, 0.34], [1.46, -0.92]]) draw(see.all([[x, y, 0.46], [x, y, -0.46]]), { w: 0.8 });
  draw(FAR([[1.42, 1.16], [1.42, 0.55]]), { w: 0.6 });
  // drip tray grille
  for (let i = 0; i < 7; i++) draw(see.all([[0.62 + i * 0.12, -0.92, 0.4], [0.62 + i * 0.12, -0.92, -0.4]]), { w: 0.55, sway: 0.2 });
  draw(see.all([[0.52, -0.92, -0.46], [1.46, -0.92, -0.46]]), { w: 0.7 });
  return pen;
}
export { espresso as draw };
