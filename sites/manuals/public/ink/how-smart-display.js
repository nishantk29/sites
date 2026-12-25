// A smart display pulled apart, front to back: the touch screen, the strip with microphones and camera, the circuit board, the
// speaker, and the cloth-covered body. Played, it closes, hears a question, answers on the screen and aloud, and opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[84, 104], [214, 116], [300, 360], [366, 112], [582, 392]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const ask = span(t, 0.28, 0.32) - span(t, 0.42, 0.46), say = span(t, 0.5, 0.54) - span(t, 0.7, 0.76);
  const see = eye({ yaw: -0.88 + 0.36 * shut, pitch: 0.18, far: 32, scale: 92 + 28 * shut, at: [316, 240] });
  const s = sheet({ see, seed: 373, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.55, H = 0.98, open = s.alone || apart > 0.06;
  const quad = (z, x0, y0, x1, y1) => [[x0, y1, z], [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
  const block = (z, thick, w, h, r, wt = 1.2, dy = 0) => {
    const f = bend([[-w, h + dy, z], [-w, -h + dy, z], [w, -h + dy, z], [w, h + dy, z]], r, true), all = hull(s.flat([...f, ...f.map(([x, y]) => [x, y, z - thick])]));
    s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };

  // the question going in, the answer coming out
  s.part(null);
  if (!s.alone) {
    if (ask > 0.05) for (let i = 0; i < 3; i++) s.draw(arc([36, 214], [1, 0], [0, 1], 26 + i * 20, -0.1, 0.1), { w: 1.7 * ask * (1 - i * 0.15), p: [0.3, 1, 0.3] });
    if (say > 0.05) for (let i = 0; i < 3; i++) s.draw(arc([500, 330], [1, 0], [0, 1], 60 + i * 24, -0.09, 0.09), { w: 1.8 * say * (1 - i * 0.18), p: [0.3, 1, 0.3] });
  }

  // the screen: a clock, or the weather once it has been asked
  s.part(0);
  const gz = at(0.3, 2.6);
  if (!open && t > 0.46 && t < 0.76) {
    s.draw(arc([-0.72, 0.14, gz], X, Y, 0.24), { w: 1.4 });
    for (let i = 0; i < 9; i++) { const g = (i / 9) * Math.PI * 2; s.draw([0.33, 0.46].map((r) => [-0.72 + Math.cos(g) * r, 0.14 + Math.sin(g) * r, gz]), { w: 1.4, sway: 0 }); }
    for (let i = 0; i < 4; i++) s.draw([[0.12, 0.44 - i * 0.22, gz], [[1.1, 0.8, 1.0, 0.6][i], 0.44 - i * 0.22, gz]], { w: 1.5, sway: 0.1 });
  } else {
    s.draw([[0, 0.12, gz], [0, 0.44, gz]], { w: 1.7, sway: 0 }); s.draw([[0, 0.12, gz], [0.24, -0.02, gz]], { w: 1.7, sway: 0 });
    for (let i = 0; i < 12; i++) { const g = (i / 12) * Math.PI * 2; s.draw([0.48, 0.55].map((r) => [Math.cos(g) * r, 0.12 + Math.sin(g) * r, gz]), { w: 1, sway: 0 }); }
    s.draw(arc([0, 0.12, gz], X, Y, 0.62), { w: 1.2 });
    s.draw([[-0.4, -0.72, gz], [0.4, -0.72, gz]], { w: 1.3 });
  }
  s.draw(quad(gz, -W + 0.12, -H + 0.12, W - 0.12, H - 0.16), { w: 0.8 });
  s.dot([0, H - 0.08, gz], 2.6);
  block(gz, 0.1, W, H, 0.12, 1.35);
  if (open) {
    // microphones and camera on a strip along the top
    s.part(1);
    { const z = at(0.2, 1.5), y = 0.7;
      s.round({ near: [0, y, z + 0.16], far: [0, y, z], r: 0.13, bore: 0.07, small: true });
      for (const x of [-1.15, -0.6, 0.6, 1.15]) { s.draw(arc([x, y, z], X, Y, 0.075), { w: 1, sway: 0 }); s.dot([x, y, z], 2.2); }
      for (const [a, b] of [[-1.05, -0.7], [-0.5, -0.16], [0.16, 0.5], [0.7, 1.05]]) s.draw([[a, y, z], [b, y, z]], { w: 0.5 });
      s.box([-1.35, y - 0.19, z - 0.05], [1.35, y + 0.19, z], { w: 1.2 }); }
    // the circuit board
    s.part(2);
    { const z = at(0.12, 0.55);
      s.draw(quad(z + 0.12, -0.62, -0.18, -0.22, 0.2), { w: 0.7 }); s.box([-0.72, -0.28, z], [-0.12, 0.3, z + 0.12], { w: 1.2 });
      s.box([0.08, 0, z], [0.36, 0.3, z + 0.08], { w: 1, edge: 0.5 }); s.box([0.5, 0.02, z], [0.76, 0.28, z + 0.08], { w: 1, edge: 0.5 });
      s.draw([[0.1, -0.36, z], [0.1, -0.16, z], [0.22, -0.16, z], [0.22, -0.36, z], [0.34, -0.36, z], [0.34, -0.16, z], [0.46, -0.16, z], [0.46, -0.36, z]], { w: 1.2, sway: 0 });
      for (const y of [0.08, 0.16, 0.24]) s.draw([[-0.12, y, z], [0.08, y, z]], { w: 0.5 });
      s.box([-0.95, -0.52, z - 0.05], [0.95, 0.5, z], { w: 1.2 }); }
    // the speaker
    s.part(3);
    { const z = at(0, -0.45), c = [0, -0.12];
      s.round({ near: [...c, z], far: [...c, z - 0.12], r: 0.62, bore: 0.5, solid: false, inside: (m) => { s.draw(arc([...c, z - 0.12], X, Y, 0.18), { w: 1.1 }); s.cover(arc([...c, z - 0.12], X, Y, 0.18), 1); s.behind([], () => { for (let i = 0; i < 14; i++) { const g = (i / 14) * Math.PI * 2; s.draw([0.24, 0.42].map((r) => [Math.cos(g) * r, c[1] + Math.sin(g) * r, z - 0.06]), { w: 0.7, sway: 0 }); } }); s.cover(m, 1); } });
      s.round({ near: [...c, z - 0.12], far: [...c, z - 0.4], r: 0.5, r2: 0.3, even: true });
      s.round({ near: [...c, z - 0.4], far: [...c, z - 0.62], r: 0.34, even: true }); }
  }
  // the body, wrapped in cloth, with the switch on top
  s.part(4);
  { const z = at(0.2, -1.55), y0 = -1.28, f = bend([[-1.25, 0.62, z], [-1.38, y0, z], [1.38, y0, z], [1.25, 0.62, z]], 0.2, true), b = bend([[-1.05, 0.5, z - 0.75], [-1.3, y0, z - 1.0], [1.3, y0, z - 1.0], [1.05, 0.5, z - 0.75]], 0.2, true), all = hull(s.flat([...f, ...b]));
    s.box([0.5, 0.6, z - 0.4], [0.82, 0.68, z - 0.22], { w: 1, edge: 0.5 });
    if (open) s.draw(f, { w: 1 });
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const k = (j + 0.5) / 7, y = y0 + 0.2 + i * 0.18; s.dot([1.36 - i * 0.012 - k * 0.06, y, z - 0.08 - k * 0.8 + part01(i * 0.5) * 0.1], 1.5, all); }
    if (open) for (let i = 0; i < 8; i++) for (let j = 0; j < 11; j++) s.dot([-1.15 + j * 0.23 + (i % 2) * 0.08, y0 + 0.2 + i * 0.2, z], 1.4);
    s.behind(open ? f : [], () => s.draw(all, { w: 1.35, round: 0.6, open: 0 })); s.cover(all); }
  s.part(null);
  return s.pen;
}
