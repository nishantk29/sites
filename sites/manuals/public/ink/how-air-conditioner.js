// A window air conditioner pulled apart from room side to street side: grille, filter, cold coil, blower, compressor,
// fan, hot coil and case. Played, it closes, cool air comes out of the front, and it opens again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[187, 362], [273, 353], [290, 166], [338, 322], [483, 310], [404, 312], [376, 146]];

const TAU = Math.PI * 2, W = 1.45, H = 1.05;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.24) + span(t, 0.78, 0.98), shut = 1 - apart;
  const on = span(t, 0.28, 0.34) - span(t, 0.7, 0.76);
  const see = eye({ yaw: -0.98 + 0.3 * shut, pitch: 0.24, far: 30, scale: 64 + 32 * shut, at: [306 + 12 * shut, 240] });
  const s = sheet({ see, seed: 113, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, turn = TAU * t * 8;
  const pane = (z, w = W, h = H, r = 0.08) => bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true);

  // cool air out of the top slots, warm room air in below
  if (on > 0.05 && !s.alone) {
    s.part(null);
    for (let i = 0; i < 5; i++) { const k = part01(t * 6 + i * 0.37), x = -1.1 + i * 0.5, z = 1.35 + k * 1.1; s.draw(sweep([x, 0.78, z], [x, 0.68, z + 0.3], [x, 0.78, z + 0.6], [x, 0.7, z + 0.9]), { w: 1.6 * on * Math.sin(Math.PI * k), p: [0.2, 1, 0.3] }); }
  }

  // the front: slots above, grille below
  s.part(null);
  const fz = at(1.3, 3.75);
  if (!s.alone) {
    for (let i = 0; i < 9; i++) s.draw([[-1.25 + i * 0.22, 0.9, fz], [-1.25 + i * 0.22, 0.58, fz]], { w: 1, sway: 0.1 });
    for (let i = 0; i < 2; i++) s.draw(arc([0.86 + i * 0.32, 0.74, fz], X, Y, 0.1), { w: 0.9 });
    for (let i = 0; i < 10; i++) s.draw([[-1.28, 0.36 - i * 0.14, fz], [1.28, 0.36 - i * 0.14, fz]], { w: 0.8, sway: 0.2 });
    s.draw(pane(fz), { w: 1.2 }); s.box([-W, -H, fz - 0.16], [W, H, fz], { w: 1.2 });
  }
  const open = s.alone || apart > 0.06;
  if (open) {
    // the filter: a fine net in a frame
    s.part(0);
    const iz = at(1.1, 2.7), net = pane(iz, W - 0.16, 0.72, 0.04), face = s.flat(net);
    for (let i = 1; i < 17; i++) s.draw([[-1.29 + i * 0.152, -0.72, iz], [-1.29 + i * 0.152, 0.72, iz]], { w: 0.35, sway: 0.1, within: face });
    for (let i = 1; i < 10; i++) s.draw([[-1.29, -0.72 + i * 0.144, iz], [1.29, -0.72 + i * 0.144, iz]], { w: 0.35, sway: 0.1, within: face });
    s.draw(net, { w: 0.8 }); s.box([-W + 0.06, -0.84, iz - 0.08], [W - 0.06, 0.84, iz], { w: 1.15 });

    // a coil: a pipe folded through thin metal fins; its bends show at the near end
    const coil = (z, deep, drops) => {
      for (let i = 0; i < 24; i++) s.draw([[-W + 0.14 + i * 0.118, 0.8, z], [-W + 0.14 + i * 0.118, -0.8, z]], { w: 0.5, sway: 0.1 });
      for (let i = 0; i < 4; i++) s.draw(sweep([W, 0.66 - i * 0.4, z - deep * 0.5], [W + 0.16, 0.62 - i * 0.4, z - deep * 0.5], [W + 0.16, 0.5 - i * 0.4, z - deep * 0.5], [W, 0.46 - i * 0.4, z - deep * 0.5]), { w: 1.7 });
      if (drops) for (let i = 0; i < 7; i++) { const k = part01(t * 3 + i * 0.43), x = -1.2 + i * 0.4; s.draw([[x, -0.86 - k * 0.3, z], [x, -0.94 - k * 0.3, z]], { w: 1.5, sway: 0, land: 1, lift: 1 }); }
      s.box([-W + 0.06, -0.84, z - deep], [W, 0.84, z], { w: 1.2 });
    };
    s.part(1);
    coil(at(0.95, 1.65), 0.26, true);

    // the blower: a wide drum of blades
    s.part(2);
    const bz = at(0.5, 0.55), bl = [-0.35, 0, bz], r = 0.72;
    for (let i = 0; i < 26; i++) { const g = (i / 26) * TAU + turn; s.draw([[bl[0] + Math.cos(g) * 0.54, Math.sin(g) * 0.54, bz], [bl[0] + Math.cos(g + 0.14) * r, Math.sin(g + 0.14) * r, bz]], { w: 0.9, sway: 0, land: 1, lift: 1 }); }
    s.draw(arc(bl, X, Y, 0.54), { w: 0.8 }); s.draw(arc(bl, X, Y, 0.1), { w: 1 });
    s.round({ near: bl, far: [bl[0], 0, bz - 0.36], r, wall: 1.2, even: true });

    // the compressor: a sealed steel pot, with the thin tube beside it
    s.part(6);
    const pz = at(-0.2, -0.62), px = -0.1;
    s.draw([...Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * TAU * 4; return [px + 0.85 + Math.cos(a) * 0.2, 0.55 - (i / 96) * 0.5 , pz + 0.1 + Math.sin(a) * 0.2]; })], { w: 0.8, sway: 0.1 });
    s.draw(sweep([px + 1.05, 0.55, pz + 0.1], [px + 1.1, 0.75, pz + 0.1], [px + 1.0, 0.95, pz + 0.05]), { w: 1 }); s.draw(sweep([px + 1.05, 0.05, pz + 0.1], [px + 1.12, -0.2, pz + 0.1], [px + 1.02, -0.45, pz + 0.05]), { w: 1 });
    s.part(3);
    const shake = 0.012 * Math.sin(turn * 5) * (s.alone ? 0 : 1);
    s.hose(sweep([px - 0.2, 0.6, pz], [px - 0.2, 0.9, pz], [px + 0.1, 1.02, pz], [px + 0.5, 0.95, pz]), 6, { w: 0.9 });
    s.draw(arc([px + shake, 0.56, pz], X, Z, 0.24, 0.5, 1), { w: 0.6 });
    s.round({ near: [px + shake, 0.58, pz], far: [px + shake, 0.36, pz], r: 0.3, r2: 0.47, u: X, v: Z, wall: 1.1, even: true });
    s.round({ near: [px + shake, 0.36, pz], far: [px + shake, -0.7, pz], r: 0.5, u: X, v: Z, wall: 1.35, even: true, marks: () => { s.draw(arc([px + shake, -0.1, pz], X, Z, 0.5, 0.02, 0.48), { w: 0.8 }); s.draw([[px + 0.1, 0.18, pz + 0.49], [px + 0.1, 0.02, pz + 0.49]], { w: 0.8 }); } });
    for (const d of [-0.4, 0.4]) s.round({ near: [px + d, -0.7, pz + 0.2], far: [px + d, -0.84, pz + 0.2], r: 0.1, u: X, v: Z, wall: 0.8, small: true });

    // the outdoor fan
    s.part(5);
    const nz = at(-0.6, -1.95);
    for (let i = 0; i < 4; i++) { const g = (i / 4) * TAU + turn, p = (r0, a, d = 0) => [Math.cos(g + a) * r0, Math.sin(g + a) * r0, nz + d]; const b = [...sweep(p(0.15, -0.3), p(0.5, -0.42, 0.06), p(0.8, -0.3, 0.08)), ...sweep(p(0.84, 0.1), p(0.8, 0.42, -0.06), p(0.45, 0.45, -0.04), p(0.15, 0.4)), p(0.15, -0.3)]; s.draw(b, { w: 1.1, sway: 0.2 }); s.cover(b, 1); }
    s.round({ near: [0, 0, nz + 0.1], far: [0, 0, nz - 0.1], r: 0.18, wall: 1, small: true });
    s.draw(arc([0, 0, nz - 0.05], X, Y, 0.93), { w: 1.1 }); s.draw(arc([0, 0, nz - 0.2], X, Y, 0.93, 0.6, 1.2), { w: 0.8 });

    // the hot coil, outside
    s.part(4);
    coil(at(-0.9, -2.95), 0.3, false);
  }
  // the case, open to the room
  s.part(null);
  if (!s.alone) {
    const cz = at(1.12, -3.9), back = at(-1.35, -5.3), f = [[-W, H, cz], [-W, -H, cz], [W, -H, cz], [W, H, cz], [-W, H, cz]];
    for (let i = 0; i < 7; i++) s.draw([[W, 0.5 - i * 0.13, cz - 0.45 * (cz - back)], [W, 0.5 - i * 0.13, cz - 0.85 * (cz - back)]], { w: 1.1, sway: 0.1 });
    if (apart > 0.3) { s.draw([[-W, H, back], [-W, -H, back], [W, -H, back]], { w: 0.6, within: s.flat(f) }); s.draw([[-W, -H, cz], [-W, -H, back]], { w: 0.6, within: s.flat(f) }); }
    s.box([-W, -H, back], [W, H, cz], { w: 1.3 });
  }
  return s.pen;
}
