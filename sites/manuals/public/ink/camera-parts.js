// The front page's drawing: a camera taken apart along the axis of its lens.
import { Pen, eye, arc, bend, hull, line, span } from './pen.js';

const X = [1, 0, 0], Y = [0, 1, 0];
const ring = (r, z, from, to) => arc([0, 0, z], X, Y, r, from, to, 56);

// pose.apart: 0 is put together, 1 is laid out. pose.iris: 1 open, 0 shut. pose.press: the shutter button, 0 to 1.
export function cameraParts({ apart = 1, iris = 0.55, press = 0 } = {}, take = 0) {
  const pen = new Pen({ seed: 4, take, weight: 3.3, loose: 1.1 });
  const see = eye({ yaw: -0.8, pitch: 0.34, far: 24, scale: 81, at: [478, 180] });
  const at = (rest, out) => rest + out * apart;
  const loop = (r, z, o = {}) => pen.draw(see.all(ring(r, z, 0.33, 1.35)), { round: 0.8, open: 0.06, lift: 26, ...o });
  // Lines cut along a barrel. Angles are in turns: 0 is the right, 0.75 the underside.
  const along = (r, z0, z1, from, to, n, o = {}) => {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), a = (from + (to - from) * k) * Math.PI * 2, c = [Math.cos(a) * r, Math.sin(a) * r];
      pen.draw(line(see([...c, z0]), see([...c, z1])), { w: 0.45 + 0.4 * Math.sin(k * Math.PI), land: 3, lift: 6, sway: 0.4, ...o });
    }
  };
  // A short tube: its rim, what shows through its bore, then the wall behind.
  const tube = (r, z, deep, bore, { rim = 0.8, wall = 1.2, marks } = {}) => {
    const front = see.all(ring(r, z)), hole = see.all(ring(bore, z)), all = hull([...front, ...see.all(ring(r, z - deep))]);
    loop(r, z, { w: rim });
    loop(bore, z, { w: rim * 0.8 });
    pen.draw(see.all(ring(bore, z - deep, 0.55, 1.1)), { w: 0.5, within: hole });
    if (marks) { const open = pen.covers.length; pen.cover(front); marks(); pen.covers.length = open; }
    pen.cover(front, 2.4);
    pen.draw(all, { round: 0.95, w: wall, open: 0.12, lift: 12 });
    pen.covers.pop();
    pen.cover(all, 2.4, hole);
  };
  // A lens: its edge, the swell of the glass, two strokes of reflected light.
  const glass = (r, z, bulge, dark = 0) => {
    const edge = see.all(ring(r, z)), dome = hull([...edge, ...see.all(ring(r * 0.86, z + bulge * 0.5)), ...see.all(ring(r * 0.6, z + bulge))]);
    pen.draw(dome, { round: 0.85, w: 0.95, open: 0.1, lift: 20 });
    pen.draw(see.all(ring(r * 0.74, z + bulge * 0.7, 0.3, 0.47)), { w: 0.7, p: [0.3, 1, 0.3] });
    pen.draw(see.all(ring(r * 0.58, z + bulge * 0.85, 0.33, 0.42)), { w: 0.5, p: [0.3, 1, 0.3] });
    pen.draw(see.all(ring(r * 0.8, z + bulge * 0.6, 0.76, 0.98)), { w: 1.1 + dark, p: [0.2, 1, 0.3] });
    pen.cover(dome);
  };

  // front ring
  tube(0.94, at(1.7, 4.05), 0.24, 0.78);
  glass(0.72, at(1.46, 3.25), 0.2, 1.1);
  // focus barrel, cut for the fingers
  const c = at(1.44, 2.52);
  tube(0.92, c, 0.64, 0.74, { wall: 1.35, marks: () => { along(0.92, c - 0.13, c - 0.5, 0.76, 1.06, 17); } });
  // iris
  const e = at(0.76, 1.5), inner = 0.1 + 0.46 * iris, rim = 0.76, blades = 7;
  const plate = see.all(ring(rim, e));
  for (let i = 0; i < blades; i++) {
    const t0 = (i / blades + 0.05 - iris * 0.06) * Math.PI * 2, t1 = t0 + 1.5;
    const from = [Math.cos(t0) * inner, Math.sin(t0) * inner], to = [Math.cos(t1) * rim * 0.97, Math.sin(t1) * rim * 0.97];
    const m = [(from[0] + to[0]) / 2 + Math.cos(t0 + 0.7) * 0.12, (from[1] + to[1]) / 2 + Math.sin(t0 + 0.7) * 0.12];
    pen.draw(see.all([0, 0.25, 0.5, 0.75, 1].map((t) => [0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * m[k] + t * t * to[k]).concat(e))), { w: 0.75, p: [1.2, 0.9, 0.5], land: 2 });
  }
  loop(rim, e, { w: 0.6 });
  pen.cover(plate, 2);
  tube(0.88, e, 0.1, rim, { rim: 0.75, wall: 1.1 });
  glass(0.52, at(0.6, 0.92), 0.14);
  // mount
  tube(0.88, at(0.54, 0.16), 0.12, 0.66);

  // body
  const W = 1.62, H = 1.02, D = 0.42;
  const slab = (z) => bend([[-W, H, z], [-W, -H, z], [W, -H, z], [W, H, z]], 0.24, true);
  const face = see.all(slab(D));
  loop(0.98, D, { w: 0.85 });
  loop(0.76, D, { w: 1.1 });
  // the back of the throat
  pen.draw(see.all(ring(0.6, 0, 0.55, 1.12)), { w: 0.6, within: see.all(ring(0.76, D)) });
  pen.cover(see.all(ring(0.98, D)));
  // grip, on the side nearer the viewer
  pen.draw(see.all(bend([[-W + 0.5, H - 0.08, D], [-W + 0.56, 0, D], [-W + 0.5, -H + 0.06, D]], 0.6)), { w: 0.8 });
  for (let i = 0; i < 6; i++) pen.draw(see.all([[-W + 0.12, H - 0.42 - i * 0.13, D], [-W + 0.4 - i * 0.02, H - 0.46 - i * 0.13, D]]), { w: 0.6, lift: 8 });
  // focus lamp
  pen.draw(see.all(arc([W - 0.36, H - 0.34, D], X, Y, 0.12)), { w: 0.8 });
  // the finder's hump and what sits on top
  const hump = (z) => bend([[-0.52, H, z], [-0.36, H + 0.42, z], [0.36, H + 0.42, z], [0.52, H, z]], 0.12);
  const front = see.all(hump(D - 0.02)), block = hull([...front, ...see.all(hump(-D * 0.8))]);
  pen.draw(front, { w: 1.05, over: 3 });
  pen.cover([...front, front[0]]);
  pen.draw(block, { round: 0.6, w: 1.1, open: 0.05 });
  pen.cover(block);
  const knob = (x, z, r, tall) => {
    const top = arc([x, H + tall, z], X, [0, 0, 1], r), foot = arc([x, H, z], X, [0, 0, 1], r), side = hull(see.all([...top, ...foot]));
    pen.draw(see.all(top), { w: 0.85, round: 0.5, open: 0 });
    pen.cover(see.all(top));
    pen.draw(side, { round: 0.6, w: 1.1, open: 0 });
    pen.cover(side);
  };
  knob(-1.2, 0.1, 0.17, 0.2 - 0.13 * press);
  knob(1.1, 0, 0.3, 0.2);
  // the front face is one long line, then the box behind it
  pen.draw(face, { round: 0.55, w: 1.25, open: 0.02 });
  pen.draw(see.all([[-W + 0.62, H * 0.52, D], [-1.06, H * 0.52, D]]), { w: 0.6 });
  pen.cover(face, 3);
  const box = hull([...face, ...see.all(slab(-D))]);
  pen.draw(box, { round: 0.7, w: 1.25, open: 0.04 });
  pen.cover(box);
  return pen;
}

export const CAMERA_SECONDS = 5.2;
// Laid out, put together from the back, one picture taken, laid out again.
export function cameraFrame(t, take) {
  return cameraParts({
    apart: 1 - span(t, 0.05, 0.36) + span(t, 0.66, 0.97),
    press: span(t, 0.44, 0.48) - span(t, 0.54, 0.6),
    iris: 0.55 - 0.5 * (span(t, 0.36, 0.5) - span(t, 0.52, 0.62)),
  }, take);
}
