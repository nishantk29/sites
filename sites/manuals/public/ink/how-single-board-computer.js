// A credit-card computer with its parts lifted off the board: processor, memory, radio, pins, USB and network sockets, screen
// and power sockets, and the memory card that slides in underneath. Played, they drop into place and it starts up.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, along, part01, X, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[354, 164], [432, 222], [58, 332], [556, 138], [292, 428], [214, 86], [128, 172]];

const TAU = Math.PI * 2, W = 1.9, D = 1.24;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.04, 0.22) + span(t, 0.8, 0.97), shut = 1 - apart;
  const card = 1 - span(t, 0.22, 0.32) + span(t, 0.74, 0.8), on = span(t, 0.34, 0.38) - span(t, 0.7, 0.74);
  const see = eye({ yaw: -0.42, pitch: 0.56, far: 30, scale: 104 + 14 * shut, at: [322, 300 - 34 * shut] });
  const s = sheet({ see, seed: 277, take, only, weight: 2.8, loose: 0.6 });
  const up = (h) => h * apart;

  // the network socket and two pairs of USB at the right-hand end, nearest first
  s.part(3);
  { const y = up(0.62) + 0.02, x = 1.28 + 0.24 * apart;
    const end = x + 0.7, ports = [[0.42, 1.1, 0], [-0.32, 0.3, 1], [-1.06, -0.44, 1]];
    for (const [z0, z1, usb] of ports) {
      const q = (z, h) => [end, y + h, z], m = (z0 + z1) / 2, half = (z1 - z0) / 2 - 0.08;
      if (usb) for (const h of [0.08, 0.34]) { s.draw(bend([q(m + half, h), q(m + half, h + 0.17), q(m - half, h + 0.17), q(m - half, h)], 0.02, true), { w: 0.9, sway: 0 }); s.draw([q(m + half * 0.7, h + 0.09), q(m - half * 0.7, h + 0.09)], { w: 1.2, sway: 0 }); }
      else { s.draw([q(m + half, 0.1), q(m + half, 0.34), q(m + half * 0.45, 0.34), q(m + half * 0.45, 0.43), q(m - half * 0.45, 0.43), q(m - half * 0.45, 0.34), q(m - half, 0.34), q(m - half, 0.1), q(m + half, 0.1)], { w: 0.9, sway: 0 }); for (let i = 0; i < 6; i++) s.draw([q(m + half * 0.6 - i * half * 0.24, 0.12), q(m + half * 0.6 - i * half * 0.24, 0.2)], { w: 0.8, sway: 0 }); }
      s.box([x, y, z0], [end, y + (usb ? 0.6 : 0.52), z1], { w: 1.25 });
    } }

  // power and two screen sockets along the near edge
  s.part(4);
  { const z = D - 0.22 + 0.5 * apart, y = 0.02 + up(-0.1);
    for (const [x, w, c] of [[-1.5, 0.34, 1], [-0.74, 0.3, 0], [-0.1, 0.3, 0]]) {
      const f = z + 0.3, m = y + 0.09;
      s.draw(c ? bend([[x + 0.05, m - 0.04, f], [x + 0.05, m + 0.04, f], [x + w - 0.05, m + 0.04, f], [x + w - 0.05, m - 0.04, f]], 0.035, true) : [[x + 0.05, m + 0.04, f], [x + 0.05, m, f], [x + 0.09, m - 0.05, f], [x + w - 0.09, m - 0.05, f], [x + w - 0.05, m, f], [x + w - 0.05, m + 0.04, f], [x + 0.05, m + 0.04, f]], { w: 0.9, sway: 0 });
      s.box([x, y, z], [x + w, y + 0.17, f], { w: 1.1, edge: 0.6 });
    } }

  // the processor under its metal lid
  s.part(0);
  { const y = 0.03 + up(1.12), x = -0.74, z = -0.3;
    s.draw(bend([[x + 0.1, y + 0.12, z + 0.56], [x + 0.1, y + 0.12, z + 0.1], [x + 0.58, y + 0.12, z + 0.1], [x + 0.58, y + 0.12, z + 0.56]], 0.05, true), { w: 0.8 });
    if (on > 0.05 && !s.alone) for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * TAU, c = [x + 0.34, z + 0.33]; s.draw([0.5, 0.62].map((r) => [c[0] + Math.cos(g) * r, 0.04, c[1] + Math.sin(g) * r]), { w: 1.2 * on, sway: 0 }); }
    s.box([x, y, z], [x + 0.68, y + 0.12, z + 0.66], { w: 1.3 }); }
  // the memory beside it
  s.part(1);
  { const y = 0.03 + up(0.92), x = 0.24, z = -0.3; s.draw([[x + 0.1, y + 0.08, z + 0.5], [x + 0.3, y + 0.08, z + 0.5]], { w: 0.8 }); s.draw([[x + 0.1, y + 0.08, z + 0.4], [x + 0.4, y + 0.08, z + 0.4]], { w: 0.8 }); s.dot([x + 0.1, y + 0.08, z + 0.1], 1.8); s.box([x, y, z], [x + 0.5, y + 0.08, z + 0.6], { w: 1.2 }); }
  // the radio, under a small can, at the far left
  s.part(6);
  { const y = 0.03 + up(0.7), x = -1.74, z = -0.62;
    for (const r of [0.1, 0.19, 0.28]) s.draw(arc([x + 0.22, y + 0.12, z + 0.32], X, Z, r, 0.6, 0.9), { w: 0.9, sway: 0 });
    s.dot([x + 0.22, y + 0.12, z + 0.33], 2);
    s.box([x, y, z], [x + 0.46, y + 0.12, z + 0.44], { w: 1.15 }); }
  // two rows of pins along the far edge
  s.part(5);
  { const y = 0.03 + up(1.42), n = 20;
    for (const z of [-1.0, -1.12]) for (let i = 0; i < n; i++) { const x = -1.3 + i * 0.12; s.draw([[x, y + 0.12, z], [x, y + 0.36, z]], { w: 1.5, sway: 0, land: 1, lift: 1 }); }
    s.box([-1.36, y, -1.18], [1.04, y + 0.12, -0.94], { w: 1.05, edge: 0.5 }); }

  // the board: holes in the corners, copper lines, and the light that says it is on
  s.part(null);
  if (!s.alone) {
    const f = bend([[-W, 0, D], [-W, 0, -D], [W, 0, -D], [W, 0, D]], 0.16, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, -0.07, z])]));
    for (const [x, z] of [[-W + 0.17, D - 0.17], [-W + 0.17, -D + 0.17], [1.12, D - 0.17], [1.2, -D + 0.17]]) s.draw(arc([x, 0, z], X, Z, 0.08), { w: 0.9, sway: 0 });
    const lines = [[[-0.4, 0, 0.36], [-0.4, 0, 0.6], [-0.6, 0, 0.72], [-0.6, 0, 1.0]], [[-0.06, 0, 0.1], [0.24, 0, 0.1]], [[-0.06, 0, -0.06], [0.24, 0, -0.06]], [[0.74, 0, 0], [0.96, 0, 0], [1.06, 0, 0.1], [1.26, 0, 0.1]], [[-0.4, 0, -0.32], [-0.4, 0, -0.92]], [[-0.2, 0, -0.32], [-0.1, 0, -0.5], [-0.1, 0, -0.92]], [[-0.74, 0, 0], [-1.26, 0, -0.2]]];
    if (on > 0.05) lines.forEach((l, i) => { for (const k of [0, 0.5]) s.dot(along(l, part01(t * 9 + i * 0.37 + k)), 2.4 * on); });
    for (const l of lines) s.draw(l, { w: 0.55 });
    s.dot([-1.72, 0, 0.62], on > 0.5 ? 3 : 1.5);
    if (on > 0.05) for (let i = 0; i < 7; i++) { const g = (i / 7) * TAU; s.draw([0.08, 0.15].map((r) => [-1.72 + Math.cos(g) * r, 0, 0.62 + Math.sin(g) * r]), { w: 1 * on, sway: 0 }); }
    if (apart > 0.4) for (const [x, z, w, d] of [[-0.74, -0.3, 0.68, 0.66], [0.24, -0.3, 0.5, 0.6], [-1.74, -0.62, 0.46, 0.44], [-1.36, -1.18, 2.4, 0.24]]) s.draw([[x, 0, z + d], [x, 0, z], [x + w, 0, z], [x + w, 0, z + d], [x, 0, z + d]], { w: 0.45 });
    s.draw(f, { w: 1 }); s.behind(f, () => s.draw(all, { w: 1.4, round: 0.5, open: 0 })); s.cover(all, 1.5);
  }

  // the card, going in under the left-hand end
  s.part(2);
  { const x = -W - 0.1 - 0.62 * card, y = -0.1 - 0.12 * apart, f = [[x, y, 0.62], [x, y, 0.1], [x + 0.56, y, 0.1], [x + 0.7, y, 0.24], [x + 0.7, y, 0.62], [x, y, 0.62]], all = hull(s.flat([...f, ...f.map(([a, , b]) => [a, y - 0.04, b])]));
    for (let i = 0; i < 6; i++) s.draw([[x + 0.6, y, 0.29 + i * 0.055], [x + 0.68, y, 0.29 + i * 0.055]], { w: 1, sway: 0 });
    s.draw([[x + 0.12, y, 0.52], [x + 0.12, y, 0.2]], { w: 0.8 }); s.draw([[x + 0.22, y, 0.52], [x + 0.22, y, 0.3]], { w: 0.8 });
    s.draw(f, { w: 0.9 }); s.draw(all, { w: 1.2, round: 0.5, open: 0 }); s.cover(all); }
  s.part(null);
  return s.pen;
}
