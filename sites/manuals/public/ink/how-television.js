// A television taken apart into the sheets that light goes through: board and back, lights, diffuser, first filter,
// liquid crystal, colour, second filter. Played, it goes together, shows a picture and comes apart again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[384, 105], [319, 112], [253, 119], [188, 126], [122, 133], [62, 384], [570, 120]];

const TAU = Math.PI * 2, W = 2.05, H = 1.2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.26) + span(t, 0.76, 0.98), shut = 1 - apart;
  const on = span(t, 0.27, 0.32) - span(t, 0.72, 0.76);
  const see = eye({ yaw: -0.98 + 0.42 * shut, pitch: 0.2, far: 30, scale: 70 + 14 * shut, at: [300 + 10 * shut, 236] });
  const s = sheet({ see, seed: 31, take, only, weight: 2.8, loose: 0.6 });
  // where each layer stands, front first
  const z = (i) => (3 - i) * (0.05 + 1.13 * apart);
  const rect = (d, x = W, y = H) => s.pane(x, y, d);
  // a sheet: its edge, what is on it, then it hides what is behind
  const layer = (d, thick, inside, w = 1.05) => {
    const face = s.flat(rect(d));
    s.draw([[W, -H, d], [W, H, d], [-W, H, d], [-W, -H, d], [W, -H, d]], { w });
    if (inside) inside(face);
    s.cover(face);
    if (thick) {
      const back = rect(d - thick);
      s.draw([[-W, H, d - thick], [W, H, d - thick], [W, -H, d - thick], [-W, -H, d - thick]], { w: w * 0.8 });
      for (const [x, y] of [[-W, H], [W, H], [W, -H]]) s.draw([[x, y, d], [x, y, d - thick]], { w: 0.7 });
      s.cover(s.flat([...rect(d).slice(0, 1), [-W, H, d - thick], [W, H, d - thick], [W, -H, d - thick], [W, -H, d], [-W, -H, d], [-W, H, d]]));
      s.cover(back);
    }
  };
  // only the part to the right of the sheet in front shows, so what a sheet does is drawn right across it

  // 6: the second filter, where the picture appears
  s.part(5);
  const f = z(0);
  layer(f, 0.04, (face) => {
    const o = { within: face }, drift = 0.25 * Math.sin(TAU * t * 2) * on;
    // hills, a sun and a lake: the sun rises while it is on
    const sun = [0.75, 0.28 + 0.42 * on, f];
    const near = sweep([-W, -0.35, f], [-1.3, 0.12, f], [-0.7, -0.2, f], [0.1, -0.42, f]);
    s.draw(near, { w: 1.1, ...o });
    s.cover([...near, [0.1, -H, f], [-W, -H, f], near[0]], 1.5);
    const far = sweep([-1.1, 0, f], [-0.5, 0.52, f], [-0.1, 0.24, f], [0.4, 0.68, f], [1.1, -0.02, f], [W, -0.3, f]);
    s.draw([[0.12, -0.4, f], [W, -0.42, f]], { w: 0.9, ...o });
    for (let i = 0; i < 4; i++) s.draw([[0.5 + i * 0.2 + drift, -0.58 - i * 0.14, f], [1.2 + i * 0.12 + drift, -0.58 - i * 0.14, f]], { w: 0.7, p: [0.3, 1, 0.3], ...o });
    s.draw(far, { w: 0.95, ...o });
    s.cover([...far, [W, -0.42, f], [-1.1, -0.42, f], far[0]], 1.5);
    s.draw(arc(sun, X, Y, 0.24), { w: 1, ...o });
    for (let i = 0; i < 9; i++) { const a = (i / 9 + t) * TAU, c = Math.cos(a), d = Math.sin(a); s.draw([[sun[0] + c * 0.32, sun[1] + d * 0.32, f], [sun[0] + c * 0.44, sun[1] + d * 0.44, f]], { w: 0.7, ...o }); }
  }, 1.25);

  // 5: colour, in threes: plain, striped and dotted stand for red, green and blue
  s.part(4);
  const c = z(1);
  layer(c, 0.04, (face) => {
    const n = 18, step = (2 * W) / n;
    for (let i = 1; i < n; i++) s.draw([[-W + i * step, -H, c], [-W + i * step, H, c]], { w: i % 3 ? 0.4 : 0.8, within: face, sway: 0.2 });
    for (let j = 1; j < 6; j++) s.draw([[-W, -H + (j * 2 * H) / 6, c], [W, -H + (j * 2 * H) / 6, c]], { w: 0.7, within: face, sway: 0.2 });
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) {
      const x = -W + (i + 0.5) * step, y = -H + ((j + 0.5) * 2 * H) / 6;
      if (i % 3 === 1) for (const d of [-0.09, 0, 0.09]) s.draw([[x - step * 0.36, y + d - 0.03, c], [x + step * 0.36, y + d + 0.03, c]], { w: 0.5, sway: 0.1 });
      if (i % 3 === 2) s.draw([[x, y - 0.13, c], [x, y + 0.13, c]], { w: 1.7, sway: 0.1 });
    }
  });

  // 4: liquid crystal: rods that turn, each in its own cell
  s.part(3);
  const l = z(2);
  layer(l, 0.12, (face) => {
    const nx = 12, ny = 6;
    for (let i = 1; i < nx; i++) s.draw([[-W + (i * 2 * W) / nx, -H, l], [-W + (i * 2 * W) / nx, H, l]], { w: 0.35, within: face, sway: 0.2 });
    for (let j = 1; j < ny; j++) s.draw([[-W, -H + (j * 2 * H) / ny, l], [W, -H + (j * 2 * H) / ny, l]], { w: 0.35, within: face, sway: 0.2 });
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = -W + ((i + 0.5) * 2 * W) / nx, y = -H + ((j + 0.5) * 2 * H) / ny, a = ((i * 7 + j * 5) % 9) / 9 * Math.PI + TAU * t * 2;
      s.draw([[x - Math.cos(a) * 0.12, y - Math.sin(a) * 0.12, l], [x + Math.cos(a) * 0.12, y + Math.sin(a) * 0.12, l]], { w: 1.35, sway: 0.1, land: 2, lift: 3 });
    }
  });

  // 3: the first filter lets through light that waves one way
  s.part(2);
  const p = z(3);
  layer(p, 0.04, (face) => { for (let i = 1; i < 17; i++) s.draw([[-W, -H + (i * 2 * H) / 17, p], [W, -H + (i * 2 * H) / 17, p]], { w: 0.55, within: face, sway: 0.3 }); });

  // 2: the diffuser, a milky sheet
  s.part(1);
  const q = z(4);
  layer(q, 0.09, () => { for (let i = 0; i < 190; i++) s.dot([-W + 0.08 + (2 * W - 0.16) * part01(i * 0.7548776), -H + 0.08 + (2 * H - 0.16) * part01(i * 0.5698403), q], 0.9 + 0.5 * part01(i * 0.27)); });

  // 1: the lights, in a shallow tray
  s.part(0);
  const b = z(5);
  layer(b, 0.16, () => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
      const x = -W + ((i + 0.5) * 2 * W) / 8, y = -H + ((j + 0.5) * 2 * H) / 4;
      s.draw(arc([x, y, b], X, Y, 0.075), { w: 0.9, sway: 0.2 });
      for (let k = 0; k < 6; k++) { const a = (k / 6 + 0.08) * TAU, r = 0.13, e = 0.21 + 0.025 * Math.sin(TAU * (t * 4 + (i + j) / 5)); s.draw([[x + Math.cos(a) * r, y + Math.sin(a) * r, b], [x + Math.cos(a) * e, y + Math.sin(a) * e, b]], { w: 0.6, sway: 0.1, land: 1, lift: 3 }); }
    }
  }, 1.15);

  // 7: the main board, on the back cover
  s.part(6);
  const m = z(6);
  layer(m, 0.3, (face) => {
    const o = { within: face };
    s.draw([[0.0, 0.92, m], [0.0, -0.86, m], [1.88, -0.86, m], [1.88, 0.92, m], [0.0, 0.92, m]], { w: 0.9, ...o });
    const chip = (x, y, w, h) => {
      s.draw([[x - w, y + h, m], [x - w, y - h, m], [x + w, y - h, m], [x + w, y + h, m], [x - w, y + h, m]], { w: 1.1, sway: 0.2 });
      for (let i = 0; i < 5; i++) { const e = -h + ((i + 0.5) * 2 * h) / 5; s.draw([[x + w, y + e, m], [x + w + 0.08, y + e, m]], { w: 0.7, sway: 0 }); s.draw([[x - w, y + e, m], [x - w - 0.08, y + e, m]], { w: 0.7, sway: 0 }); }
      s.cover([[x - w, y + h, m], [x - w, y - h, m], [x + w, y - h, m], [x + w, y + h, m], [x - w, y + h, m]]);
    };
    chip(1.2, 0.32, 0.3, 0.27); chip(0.55, -0.3, 0.17, 0.17); chip(1.55, -0.45, 0.13, 0.2);
    for (const [x, y] of [[1.0, -0.35], [1.15, -0.6], [0.85, -0.65]]) { s.draw(arc([x, y, m], X, Y, 0.075), { w: 0.8 }); }
    for (const w of [[[1.5, 0.45], [1.7, 0.45], [1.7, 0.75]], [[1.5, 0.2], [1.72, 0.2], [1.72, -0.2]], [[0.8, 0.3], [0.5, 0.3], [0.5, 0.0]], [[0.8, 0.45], [0.25, 0.45], [0.25, -0.6]], [[1.2, 0.0], [1.2, -0.2], [1.4, -0.2]]]) s.draw(bend(w.map(([x, y]) => [x, y, m]), 0.05), { w: 0.55, sway: 0.2 });
  }, 1.2);
  // feet
  s.part(null);
  if (!s.alone) for (const x of [-1.35, 1.35]) {
    s.draw([[x, -H, m + 0.02], [x - 0.12, -H - 0.42, m + 0.5], [x + 0.02, -H - 0.42, m + 0.42]], { w: 1.2 });
    s.draw([[x, -H, m - 0.16], [x + 0.06, -H - 0.42, m - 0.62]], { w: 1.2 });
  }
  return s.pen;
}
