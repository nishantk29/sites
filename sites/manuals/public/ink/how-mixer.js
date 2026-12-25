// A small mixer in layers: knobs and sliders lifted off the panel, the panel with its meters, the circuit board, and the case
// with its sockets. Played, it closes, the crossfader slides over and one meter falls as the other climbs.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[104, 366], [204, 52], [166, 132], [362, 234], [336, 154], [530, 268]];

const TAU = Math.PI * 2, W = 1.72, D = 1.36;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.82, 0.98), shut = 1 - apart;
  const cross = span(t, 0.36, 0.5) - span(t, 0.62, 0.76), beat = 0.12 * Math.sin(t * TAU * 14) * span(t, 0.2, 0.26) * (1 - span(t, 0.76, 0.82));
  const see = eye({ yaw: -0.36, pitch: 0.62, far: 30, scale: 84 + 24 * shut, at: [322, 246 + 4 * shut] });
  const s = sheet({ see, seed: 263, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const flatRing = (x, y, z, r) => arc([x, y, z], X, Z, r);
  const slab = (y, thick, w, d, r, wt = 1.25) => {
    const f = bend([[-w, y, d], [-w, y, -d], [w, y, -d], [w, y, d]], r, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - thick, z])]));
    s.draw(f, { w: wt * 0.8 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };
  // channels left and right: four knobs each, far to near, then a long slider
  const CH = [-1.12, 1.12], KZ = [-1.06, -0.68, -0.3, 0.08];
  const level = [1 - 0.72 * cross, 0.28 + 0.72 * cross];

  // knobs
  const ky = at(0.02, 1.62);
  s.part(1);
  const turn = [[-0.4, 0.1, 0.5, -0.1], [0.2, 0.4, -0.3, 0]];
  for (const i of s.alone ? [3, 2, 1, 0] : [3, 2, 1, 0]) CH.forEach((x, c) => {
    if (s.alone && c) return;
    const a = -Math.PI / 2 + turn[c][i] * 2 + (i === 2 ? cross * (c ? 1 : -1) : 0), z = KZ[i];
    s.draw([[x, ky + 0.2, z], [x + Math.cos(a) * 0.12, ky + 0.2, z + Math.sin(a) * 0.12]], { w: 1.3, sway: 0, land: 1, lift: 1 });
    s.round({ near: [x, ky + 0.2, z], far: [x, ky, z], u: X, v: Z, r: 0.125, r2: 0.15, wall: 1.1, small: true });
  });
  // the channel sliders, and the one that goes across between them
  const cap = (x, z, across, y) => {
    const [a, b] = across ? [0.08, 0.17] : [0.17, 0.08];
    s.draw(across ? [[x, y + 0.16, z - b], [x, y + 0.16, z + b]] : [[x - a, y + 0.16, z], [x + a, y + 0.16, z]], { w: 1, sway: 0 });
    s.box([x - a, y, z - b], [x + a, y + 0.16, z + b], { w: 1.1, edge: 0.6 });
    if (apart > 0.3 || s.alone) s.box([x - 0.025, y - 0.2, z - 0.025], [x + 0.025, y, z + 0.025], { w: 0.8, edge: 0.3 });
  };
  s.part(2);
  CH.forEach((x, c) => { if (!s.alone || !c) cap(x, 0.86 - (c ? 0.1 : 0.2), false, ky); });
  if (s.alone) { const y = ky - 0.24; s.draw([[CH[0], y, 0.42], [CH[0], y, 1.18]], { w: 1.4 }); for (let i = 0; i < 7; i++) s.draw([[CH[0] + 0.2, y, 0.44 + i * 0.12], [CH[0] + 0.3, y, 0.44 + i * 0.12]], { w: 0.8, sway: 0 }); }
  s.part(3);
  const cx = -0.36 + 0.72 * cross;
  cap(cx, 1.04, true, ky);
  if (s.alone) { s.draw([[-0.46, ky - 0.24, 1.04], [0.46, ky - 0.24, 1.04]], { w: 1.4 }); }

  // the panel: slots, holes, and a column of lights for each channel
  const py = at(0, 0.98);
  s.part(4);
  CH.forEach((x, c) => { const mx = x * 0.32; for (let i = 0; i < 9; i++) {
    const z = 0.36 - i * 0.16, on = s.alone ? i < (c ? 4 : 7) : i < (level[c] + beat) * 8;
    const q = [[mx - 0.09, py, z], [mx - 0.09, py, z - 0.08], [mx + 0.09, py, z - 0.08], [mx + 0.09, py, z], [mx - 0.09, py, z]];
    s.draw(q, { w: 0.8, sway: 0 });
    if (on) for (const k of [0.025, 0.055]) s.draw([[mx - 0.07, py, z - k], [mx + 0.07, py, z - k]], { w: 1.4, sway: 0 });
  } });
  if (s.alone) s.draw(bend([[-0.62, py, 0.56], [-0.62, py, -1.16], [0.62, py, -1.16], [0.62, py, 0.56]], 0.08, true), { w: 1 });
  s.part(null);
  if (!s.alone) {
    CH.forEach((x) => {
      s.draw([[x, py, 0.4], [x, py, 1.16]], { w: 1.3 }); for (let i = 0; i < 6; i++) s.draw([[x + 0.24, py, 0.44 + i * 0.13], [x + 0.32, py, 0.44 + i * 0.13]], { w: 0.6, sway: 0 });
      if (apart > 0.2) for (const z of KZ) s.draw(flatRing(x, py, z, 0.06), { w: 0.8, sway: 0 });
      else for (const z of KZ) for (const g of [0.62, 0.88]) s.draw([0.2, 0.25].map((r) => [x + Math.cos(g * TAU) * r, py, z + Math.sin(g * TAU) * r]), { w: 0.7, sway: 0 });
    });
    s.draw([[-0.5, py, 1.04], [0.5, py, 1.04]], { w: 1.3 });
    slab(py, 0.1, W, D, 0.12, 1.35);
  }

  if (s.alone || apart > 0.06) {
    // the board: what each knob and slider moves, and the chips that add the sound together
    s.part(5);
    const by = at(-0.12, -0.06);
    CH.forEach((x) => {
      s.box([x - 0.1, by, 0.4], [x + 0.1, by + 0.12, 1.16], { w: 1, edge: 0.5 });
      for (const z of [...KZ].reverse()) { s.round({ near: [x, by + 0.24, z], far: [x, by + 0.1, z], u: X, v: Z, r: 0.04, wall: 0.8, small: true }); s.box([x - 0.12, by, z - 0.11], [x + 0.12, by + 0.1, z + 0.11], { w: 0.9, edge: 0.4 }); }
    });
    s.box([-0.5, by, 0.94], [0.5, by + 0.12, 1.14], { w: 1, edge: 0.5 });
    for (const [x, z] of [[-0.5, 0.1], [0.14, 0.1], [-0.5, -0.5], [0.14, -0.5]]) s.box([x, by, z], [x + 0.36, by + 0.07, z + 0.24], { w: 0.95, edge: 0.4 });
    s.draw([[-0.3, by, 0.36], [-0.3, by, 0.6], [0, by, 0.7], [0, by, 0.92]], { w: 0.5 }); s.draw([[0.32, by, 0.36], [0.32, by, 0.6], [0.1, by, 0.7], [0.1, by, 0.92]], { w: 0.5 });
    s.draw([[-0.98, by, -0.3], [-0.5, by, -0.36]], { w: 0.5 }); s.draw([[0.98, by, -0.3], [0.5, by, -0.36]], { w: 0.5 });
    slab(by, 0.06, W - 0.14, D - 0.12, 0.06, 1.15);
  }

  // the case, sockets along its near edge so that they can be seen
  s.part(0);
  const cy = at(-0.1, -1.02), deep = 0.5, m = cy - deep / 2;
  for (let i = 0; i < 6; i++) {
    const x = -1.36 + i * 0.44, big = i > 3;
    s.draw(arc([x, m, D], X, Y, big ? 0.14 : 0.07), { w: 0.9, sway: 0 });
    if (big) for (const a of [0.25, 0.58, 0.92]) s.dot([x + Math.cos(a * TAU) * 0.07, m + Math.sin(a * TAU) * 0.07, D], 1.7);
    else s.draw(arc([x, m, D], X, Y, 0.13), { w: 1.1, sway: 0 });
  }
  s.draw(bend([[1.2, m + 0.12, D], [1.2, m - 0.12, D], [1.5, m - 0.12, D], [1.5, m + 0.12, D]], 0.04, true), { w: 1 });
  { const o = [[-W, cy, D], [-W, cy, -D], [W, cy, -D], [W, cy, D]], f = bend(o, 0.08, true), inn = o.map(([x, y, z]) => [x * 0.95, y, z * 0.94]);
    const all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, cy - deep, z])]));
    if (s.alone || apart > 0.06) { const mouth = s.flat(bend(inn, 0.06, true)); s.draw(mouth, { w: 0.7 }); s.draw([[-W * 0.95, cy - 0.3, -D * 0.94], [W * 0.95, cy - 0.3, -D * 0.94]], { w: 0.6, within: mouth }); }
    s.draw(f, { w: 0.9 }); s.behind(f, () => s.draw(all, { w: 1.4, round: 0.5, open: 0 })); s.cover(all); }
  s.part(null);
  return s.pen;
}
