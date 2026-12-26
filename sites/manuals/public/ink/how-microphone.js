// A singer's microphone pulled apart along its axis: grille, diaphragm, coil, magnet, handle with its rubber mount, and plug.
// Played, it goes together, sound reaches it, a signal runs down the cable, and it comes apart again.
import { eye, arc, hull, span } from './pen.js';
import { sheet, sweep, along, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[92, 388], [186, 176], [236, 336], [282, 164], [420, 346], [566, 150]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const on = span(t, 0.26, 0.32) - span(t, 0.72, 0.78);
  const see = eye({ yaw: -1.02, pitch: 0.2, far: 30, scale: 84 + 20 * shut, at: [306 + 24 * shut, 250] });
  const s = sheet({ see, seed: 149, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);
  const shake = (s.alone ? 0 : 0.04) * Math.sin(TAU * t * 24) * apart;
  const gz = at(1.15, 2.95), G = 0.74;

  // sound arriving
  if (on > 0.05 && !s.alone) { s.part(null); for (let i = 0; i < 4; i++) { const k = part01(t * 8 + i / 4); s.draw(ring(0.95 - 0.35 * k, gz + 2.1 - k * 1.3, 0.28, 0.74), { w: 1.2 * on * Math.sin(Math.PI * Math.min(1, k + 0.1)), p: [0.3, 1, 0.3], sway: 0.2 }); } }

  // the grille: a ball of woven wire with a band round its middle
  s.part(0);
  {
    const ball = (a, r = G) => ring(Math.cos(a) * r + 0.001, gz + Math.sin(a) * r);
    const all = hull([0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.57].flatMap((a) => s.flat(ball(a))));
    // two sets of wires, slanting across each other
    for (const k of [1, -1]) for (let i = 0; i < 18; i++) {
      const g = (i / 18) * TAU;
      s.draw(Array.from({ length: 12 }, (_, j) => { const a = 0.06 + (j / 11) * 1.4; return [Math.cos(g + k * a * 0.9) * Math.cos(a) * G, Math.sin(g + k * a * 0.9) * Math.cos(a) * G, gz + Math.sin(a) * G]; }), { w: 0.45, sway: 0.1, land: 1, lift: 3 });
    }
    s.draw(all, { w: 1.35, round: 0.6, open: 0.04 }); s.cover(all);
    s.round({ near: [0, 0, gz], far: [0, 0, gz - 0.16], r: G + 0.05, wall: 1.3, even: true });
    s.round({ near: [0, 0, gz - 0.16], far: [0, 0, gz - 0.62], r: G - 0.02, r2: 0.46, wall: 1.25, marks: () => { for (let i = 0; i < 30; i++) { const g = (i / 30) * TAU; for (const k of [0.12, -0.12]) s.draw([[Math.cos(g) * 0.7, Math.sin(g) * 0.7, gz - 0.2], [Math.cos(g + k) * 0.47, Math.sin(g + k) * 0.47, gz - 0.6]], { w: 0.45, sway: 0, land: 1, lift: 2 }); } } });
  }

  if (s.alone || apart > 0.06) {
    // the diaphragm: thin plastic with a dome in the middle
    s.part(1);
    const dz = at(0.6, 1.5) + shake;
    s.round({ near: [0, 0, dz + 0.08], far: [0, 0, dz], r: 0.22, wall: 0.9, rim: 0.7, even: true });
    for (let i = 0; i < 22; i++) { const g = (i / 22) * TAU; s.draw([[Math.cos(g) * 0.28, Math.sin(g) * 0.28, dz], [Math.cos(g + 0.18) * 0.42, Math.sin(g + 0.18) * 0.42, dz]], { w: 0.55, sway: 0, land: 1, lift: 2 }); }
    s.round({ near: [0, 0, dz], far: [0, 0, dz - 0.05], r: 0.48, wall: 1.15, rim: 1, even: true });

    // the coil fixed to its back
    s.part(2);
    const cz = at(0.55, 1.0) + shake;
    s.round({ near: [0, 0, cz], far: [0, 0, cz - 0.26], r: 0.25, bore: 0.2, wall: 1.1, solid: false, even: true, inside: (m) => s.draw(ring(0.2, cz - 0.26), { w: 0.6, within: m }), marks: () => { for (let i = 1; i < 6; i++) s.draw(ring(0.25, cz - i * 0.043, -0.27, 0.3), { w: 0.65, sway: 0.1 }); } });
    s.draw(sweep([0.22, -0.1, cz - 0.24], [0.34, -0.24, cz - 0.26], [0.28, -0.4, cz - 0.32], [0.38, -0.5, cz - 0.4]), { w: 0.8 });

    // the magnet in its steel cup
    s.part(3);
    const mz = at(0.45, 0.35);
    s.round({ near: [0, 0, mz + 0.02], far: [0, 0, mz - 0.02], r: 0.18, wall: 0.9, even: true });
    s.round({ near: [0, 0, mz], far: [0, 0, mz - 0.52], r: 0.42, bore: 0.28, wall: 1.3, even: true, inside: (m) => { for (let i = 0; i < 6; i++) s.draw(ring(0.28 - i * 0.008, mz - 0.02 * i, 0.02, 0.98), { w: 0.35, within: m }); }, marks: () => s.draw(ring(0.42, mz - 0.12, -0.27, 0.3), { w: 0.7 }) });
  }

  // the handle: soft rubber in its mouth holds the works, and a switch on its side
  s.part(4);
  const hz = at(0.5, -0.55);
  s.round({
    near: [0, 0, hz], far: [0, 0, hz - 2.0], r: 0.47, r2: 0.34, wall: 1.4, rim: 1, even: true, ...(apart > 0.06 ? { bore: 0.38, inside: (m) => { s.draw(ring(0.3, hz - 0.06), { w: 0.8, within: m }); s.draw(ring(0.22, hz - 0.12), { w: 0.7, within: m }); for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU; s.draw([[Math.cos(g) * 0.38, Math.sin(g) * 0.38, hz], [Math.cos(g) * 0.3, Math.sin(g) * 0.3, hz - 0.06]], { w: 0.6, within: m }); } } } : {}),
    marks: () => { s.draw(ring(0.46, hz - 0.14, -0.27, 0.3), { w: 0.8 }); s.draw(ring(0.45, hz - 0.2, -0.27, 0.3), { w: 0.6 }); s.draw(ring(0.35, hz - 1.86, -0.27, 0.3), { w: 0.8 }); },
  });

  // the plug: three pins, and the cable that carries the signal away
  s.part(5);
  const pz = at(-1.5, -3.3);
  if (s.alone || apart > 0.06) {
    for (let i = 0; i < 3; i++) { const g = (i / 3) * TAU + 0.5, c = [Math.cos(g) * 0.15, Math.sin(g) * 0.15]; s.draw(arc([c[0], c[1], pz], X, Y, 0.05), { w: 1, sway: 0 }); }
    s.draw(ring(0.27, pz), { w: 0.7 });
  }
  s.round({ near: [0, 0, pz], far: [0, 0, pz - 0.6], r: 0.33, wall: 1.25, rim: 1, even: true, marks: () => { for (const d of [0.42, 0.48, 0.54]) s.draw(ring(0.33, pz - d, -0.27, 0.3), { w: 0.6 }); } });
  s.round({ near: [0, 0, pz - 0.6], far: [0, 0, pz - 0.86], r: 0.2, r2: 0.13, wall: 1 });
  const cable = sweep([0, 0, pz - 0.86], [0, -0.06, pz - 1.15], [0.05, -0.5, pz - 1.45], [0.1, -1.2, pz - 1.5], [0.1, -1.9, pz - 1.35]);
  if (on > 0.05 && !s.alone) for (let i = 0; i < 4; i++) { const p = s.flat([along(cable, part01(t * 4 + i / 4))])[0]; s.pen.dot(p, 4.5 * on); }
  s.hose(cable, 9, { w: 1 });
  s.part(null);
  return s.pen;
}
