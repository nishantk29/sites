// A mirrorless camera pulled apart along its lens: glass, iris, body, shutter, sensor, board, screen, battery.
// Played, light runs through it, the shutter opens, the picture lands upside down and shows on the screen; then it closes up and opens again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[80, 200], [214, 172], [376, 312], [412, 164], [468, 162], [602, 176], [206, 354]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  // apart while the light goes through, then together, then apart again
  const apart = 1 - span(t, 0.52, 0.66) + span(t, 0.82, 0.98), shut = 1 - apart;
  const see = eye({ yaw: -0.94, pitch: 0.2, far: 30, scale: 62 + 30 * shut, at: [350 - 40 * shut, 240] });
  const s = sheet({ see, seed: 63, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);
  // the photograph: light arrives, the iris closes a little, the shutter opens and shuts, the picture stays
  const light = span(t, 0.04, 0.16) - span(t, 0.42, 0.5), stop = span(t, 0.18, 0.24) - span(t, 0.36, 0.42);
  const open = s.alone ? 0.55 : span(t, 0.25, 0.29) - span(t, 0.33, 0.37), kept = s.alone ? 1 : span(t, 0.28, 0.36) * (1 - span(t, 0.9, 1));
  const shown = s.alone ? 1 : span(t, 0.38, 0.44) - span(t, 0.9, 0.97);

  // light rays, running in from the left
  if (!s.alone && light > 0.05) {
    s.part(null);
    for (let i = 0; i < 5; i++) { const y = -0.6 + i * 0.3, k = part01(t * 9 + i * 0.37) * 1.4; s.draw([[0, y, 7.6 - k], [0, y * 0.97, 6.9 - k]], { w: 0.9 * light, p: [0.2, 1, 0.3], sway: 0.2 }); }
  }

  // the lens: three pieces of glass and the barrel that slides them
  s.part(0);
  const glass = (z, r, fat) => {
    s.draw(ring(r * 0.72, z + 0.02, 0.32, 0.46), { w: 0.7, p: [0.3, 1, 0.3] });
    s.draw(ring(r * 0.55, z + 0.02, 0.34, 0.41), { w: 0.5, p: [0.3, 1, 0.3] });
    s.round({ near: [0, 0, z], far: [0, 0, z - fat], r, wall: 1.05, rim: 0.9 });
  };
  const gz = at(2.2, 6.5);
  glass(gz, 0.8, 0.16);
  if (apart > 0.15) glass(at(2.0, 5.7), 0.62, 0.2);
  const lz = at(2.25, 5.0), le = lz - 1.25;
  s.round({
    near: [0, 0, lz], far: [0, 0, le], r: 0.95, bore: 0.8, wall: 1.3, solid: true,
    inside: (m) => { s.draw(ring(0.66, lz - 0.25), { w: 0.6, within: m }); s.draw(ring(0.5, lz - 0.45), { w: 0.6, within: m }); s.draw(ring(0.36, lz - 0.5, 0.33, 0.45), { w: 0.6, within: m }); },
    marks: () => {
      for (const d of [0.22, 0.78, 1.02]) s.draw(ring(0.95, lz - d, -0.3, 0.36), { w: 0.6 });
      for (let i = 0; i < 17; i++) { const g = (-0.22 + i * 0.03) * TAU; s.draw([[Math.cos(g) * 0.95, Math.sin(g) * 0.95, lz - 0.28], [Math.cos(g) * 0.95, Math.sin(g) * 0.95, lz - 0.72]], { w: 0.7, sway: 0.2 }); }
    },
  });

  // the iris: seven thin blades round a hole
  s.part(1);
  const iz = at(1.3, 3.0), hole = 0.52 - 0.24 * (s.alone ? 0.6 : stop), n = 7;
  if (s.alone || apart > 0.1) {
    const p = (i, r) => [Math.cos((i / n) * TAU + 0.2) * r, Math.sin((i / n) * TAU + 0.2) * r, iz];
    const gap = Array.from({ length: n + 1 }, (_, i) => p(i, hole));
    s.draw(gap, { w: 1.1 });
    for (let i = 0; i < n; i++) { const a = p(i, hole), b = p(i + 1, hole), d = a.map((v, k) => v - b[k]), l = Math.hypot(...d); let k = 0; while (Math.hypot(a[0] + (d[0] / l) * k, a[1] + (d[1] / l) * k) < 0.72) k += 0.02; s.draw([a, a.map((v, j) => v + (d[j] / l) * k)], { w: 0.8 }); }
    s.round({ near: [0, 0, iz], far: [0, 0, iz - 0.18], r: 0.86, bore: 0.73, wall: 1.2 });
  }

  // the body, front half: grip, mount, hump, dials
  s.part(null);
  const bz = at(0.75, 1.7), H = 1.05, V = 1.62;
  if (!s.alone) {
    const outline = [[-V, -H, bz], [V, -H, bz], [V, H * 0.8, bz], [0.62, H * 0.86, bz], [0.42, H * 1.32, bz], [-0.42, H * 1.32, bz], [-0.62, H * 0.86, bz], [-V, H * 0.8, bz]];
    const face = bend(outline, 0.14, true), mouth = ring(0.82, bz);
    for (const x of [1.18]) { s.round({ near: [x, H * 0.8 + 0.2, bz - 0.4], far: [x, H * 0.8, bz - 0.4], r: 0.24, u: X, v: [0, 0, 1], wall: 1 }); }
    s.round({ near: [-1.12, H * 0.8 + 0.12, bz - 0.36], far: [-1.12, H * 0.8, bz - 0.36], r: 0.13, u: X, v: [0, 0, 1], wall: 1 });
    // the grip bulges toward the hand (on the camera's right, the viewer's left)
    s.draw(sweep([-1.5, H * 0.62, bz + 0.02], [-1.22, H * 0.5, bz + 0.16], [-1.18, 0, bz + 0.2], [-1.22, -H * 0.72, bz + 0.12], [-1.45, -H * 0.86, bz + 0.02]), { w: 0.9 });
    s.draw(arc([1.2, 0.5, bz], X, Y, 0.09), { w: 0.8 });
    s.draw(ring(0.98, bz), { w: 0.9 }); s.draw(mouth, { w: 1 });
    s.draw(face, { w: 1.35 }); s.cover(face, 2, mouth);
    const back = face.map(([x, y, z]) => [x, y, z - 0.55]);
    const skin = [[V, H * 0.7, bz], [V, H * 0.7, bz - 0.55], [V, -H * 0.9, bz - 0.55], [V, -H * 0.9, bz]];
    for (const [x, y] of [[V - 0.03, H * 0.77], [V - 0.03, -H * 0.97], [0.62, H * 0.86], [0.4, H * 1.31]]) s.draw([[x, y, bz], [x, y, bz - 0.55]], { w: 0.8, sway: 0.2 });
    s.draw(back, { w: 1 }); s.cover(skin, 1); s.cover(back, 1.5, mouth);
  }

  // the screen, folded out to the side so it faces forward; the picture is the right way up
  const pic = (p, w) => {
    const L = (u, v) => p(u, v);
    s.draw([L(-0.86, -0.4), L(0.86, -0.4)], { w: 0.7 * w });
    s.draw(sweep(L(-0.52, -0.4), L(-0.52, -0.1)), { w: 1.1 * w });
    s.draw(sweep(L(-0.52, -0.12), L(-0.78, 0.0), L(-0.74, 0.36), L(-0.5, 0.52), L(-0.28, 0.34), L(-0.26, 0.0), L(-0.52, -0.12)), { w: 0.9 * w });
    s.draw([L(0.02, -0.4), L(0.02, 0.04), L(0.36, 0.36), L(0.7, 0.04), L(0.7, -0.4)], { w: 1 * w });
    s.draw([L(-0.06, -0.03), L(0.36, 0.36), L(0.78, -0.03)], { w: 1.1 * w });
    s.draw([L(0.28, -0.4), L(0.28, -0.12), L(0.46, -0.12), L(0.46, -0.4)], { w: 0.8 * w });
  };
  s.part(5);
  const kz = at(0.1, -3.2), hx = 1.72, wide = 2.0;
  if (shown > 0.05) pic((u, v) => [hx + 0.12 + wide / 2 + u * 0.95, v * 1.15 - 0.12, kz + 0.02], shown);
  s.draw(bend([[hx + 0.18, 0.62, kz], [hx + 0.18, -0.72, kz], [hx + wide - 0.02, -0.72, kz], [hx + wide - 0.02, 0.62, kz]], 0.05, true), { w: 0.7 });
  s.box([hx + 0.08, -0.84, kz - 0.14], [hx + 0.08 + wide, 0.74, kz], { w: 1.25 });
  s.draw([[hx - 0.05, 0.42, kz - 0.08], [hx + 0.08, 0.42, kz - 0.08]], { w: 1.8 }); s.draw([[hx - 0.05, -0.52, kz - 0.08], [hx + 0.08, -0.52, kz - 0.08]], { w: 1.8 });
  if (s.alone || apart > 0.05) {
    // the viewfinder's little window, on the back shell
    s.box([-0.36, H * 0.9, kz - 0.35], [0.36, H * 1.3, kz + 0.1], { w: 1.05 });
  }

  // the shutter: two sets of thin slats in a frame
  s.part(2);
  const sz = at(0.3, -0.35), fw = 1.0, fh = 0.74, ow = 0.76, oh = 0.5;
  if (s.alone || apart > 0.1) {
    const m = [[-ow, oh, sz], [-ow, -oh, sz], [ow, -oh, sz], [ow, oh, sz], [-ow, oh, sz]], drop = oh * 2 * open;
    for (let i = 0; i < 6; i++) { const y = oh - ((i + 1) * 2 * oh) / 6; if (y > -oh + drop - 0.01) continue; s.draw([[-ow, y, sz], [ow, y, sz]], { w: 0.7, sway: 0.3 }); }
    const edge = -oh + 2 * oh * (1 - open);
    if (open > 0.02) { s.draw([[-ow, edge, sz], [ow, edge, sz]], { w: 1.4 }); for (let i = 0; i < 6; i++) { const y = -oh + i * 0.03; s.draw([[-ow, y, sz], [ow, y, sz]], { w: 0.4 }); } }
    s.draw(m, { w: 1 });
    s.box([-fw, -fh, sz - 0.1], [fw, fh, sz], { w: 1.2, cover: false });
    const f = [[-fw, fh, sz], [-fw, -fh, sz], [fw, -fh, sz], [fw, fh, sz], [-fw, fh, sz]];
    s.cover(f, 2);
  }

  // the sensor, with the picture on it upside down
  s.part(3);
  const nz = at(0.15, -1.3);
  if (s.alone || apart > 0.1) {
    if (kept > 0.05) pic((u, v) => [-u * 0.74, -v * 0.86 + 0.04, nz + 0.01], 0.85 * kept);
    else for (let i = 1; i < 9; i++) { s.draw([[-0.76 + i * 0.169, 0.5, nz], [-0.76 + i * 0.169, -0.5, nz]], { w: 0.35, sway: 0.2 }); if (i < 6) s.draw([[-0.76, 0.5 - i * 0.167, nz], [0.76, 0.5 - i * 0.167, nz]], { w: 0.35, sway: 0.2 }); }
    s.draw([[-0.76, 0.5, nz], [-0.76, -0.5, nz], [0.76, -0.5, nz], [0.76, 0.5, nz], [-0.76, 0.5, nz]], { w: 0.9 });
    s.box([-0.98, -0.72, nz - 0.12], [0.98, 0.72, nz], { w: 1.2 });
  }

  // the processor board
  s.part(4);
  const cz = at(0.12, -2.25);
  if (s.alone || apart > 0.1) {
    for (let i = 0; i < 7; i++) { s.draw([[-0.18 + i * 0.1, 0.34, cz + 0.02], [-0.18 + i * 0.1, 0.46, cz + 0.02]], { w: 0.7, sway: 0.1, land: 1, lift: 1 }); s.draw([[-0.18 + i * 0.1, -0.34, cz + 0.02], [-0.18 + i * 0.1, -0.46, cz + 0.02]], { w: 0.7, sway: 0.1, land: 1, lift: 1 }); }
    s.box([-0.26, -0.34, cz], [0.5, 0.34, cz + 0.08], { w: 1.1 });
    s.box([-0.92, 0.1, cz], [-0.5, 0.44, cz + 0.06], { w: 0.8 }); s.box([-0.92, -0.44, cz], [-0.62, -0.1, cz + 0.06], { w: 0.8 });
    s.draw([[-0.5, 0.2, cz], [-0.36, 0.2, cz], [-0.36, 0.1, cz], [-0.26, 0.1, cz]], { w: 0.6 }); s.draw([[-0.62, -0.26, cz], [-0.44, -0.26, cz], [-0.44, -0.12, cz], [-0.26, -0.12, cz]], { w: 0.6 });
    s.draw([[0.5, 0.16, cz], [0.72, 0.16, cz], [0.72, 0.5, cz]], { w: 0.6 }); s.draw([[0.5, -0.1, cz], [0.86, -0.1, cz], [0.86, -0.5, cz]], { w: 0.6 });
    s.box([-1.1, -0.72, cz - 0.08], [1.1, 0.72, cz], { w: 1.2 });
  }

  // battery and memory card, dropped out of the grip
  s.part(6);
  const dy = at(-0.35, -1.95), ax = -1.12, az = at(0.4, 1.6);
  if (s.alone || apart > 0.1) {
    for (let i = 0; i < 3; i++) s.draw([[ax - 0.14 + i * 0.13, dy + 0.42, az + 0.02], [ax - 0.14 + i * 0.13, dy + 0.3, az + 0.02]], { w: 1.4, sway: 0.1 });
    s.box([ax - 0.26, dy - 0.5, az - 0.5], [ax + 0.26, dy + 0.5, az], { w: 1.25 });
    const card = bend([[ax + 1.0, dy + 0.4, az], [ax + 1.0, dy - 0.3, az], [ax + 1.52, dy - 0.3, az], [ax + 1.52, dy + 0.24, az], [ax + 1.38, dy + 0.4, az]], 0.03, true);
    s.draw([[ax + 1.08, dy - 0.02, az], [ax + 1.44, dy - 0.02, az]], { w: 0.6 }); s.draw([[ax + 1.08, dy - 0.14, az], [ax + 1.34, dy - 0.14, az]], { w: 0.6 });
    for (let i = 0; i < 4; i++) s.draw([[ax + 1.08 + i * 0.08, dy + 0.34, az], [ax + 1.08 + i * 0.08, dy + 0.24, az]], { w: 0.7, sway: 0.1, land: 1, lift: 1 });
    s.draw(card, { w: 1.1 }); s.cover(card);
  }
  if (s.alone) return s.pen;

  // the back shell
  s.part(null);
  const shell = [[-V, -H, kz - 0.1], [V, -H, kz - 0.1], [V, H * 0.8, kz - 0.1], [-V, H * 0.8, kz - 0.1]];
  if (apart > 0.1) { s.draw(bend(shell, 0.12, true), { w: 1.2 }); s.draw(bend(shell.map(([x, y, z]) => [x, y, z - 0.2]), 0.12, true), { w: 0.9 }); }
  if (apart > 0.4) for (const [a, b] of [[7.6, gz], [gz - 0.2, 5.75], [le, iz + 0.05], [iz - 0.2, bz + 0.1]]) s.draw([[0, 0, a], [0, 0, b]], { w: 0.45, sway: 0.2 });
  return s.pen;
}
