// A cordless drill pulled apart along its shaft: bit, chuck, clutch, gears, motor, body with trigger, battery.
// Played, it goes together, the trigger is pulled, the bit turns and chips fly, and it comes apart again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[446, 362], [444, 238], [408, 104], [324, 112], [262, 126], [176, 140], [66, 180]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const pull = span(t, 0.28, 0.33) - span(t, 0.7, 0.75);
  const see = eye({ yaw: -0.98, pitch: 0.2, far: 30, scale: 62 + 26 * shut, at: [340 - 24 * shut, 178 - 4 * shut] });
  const s = sheet({ see, seed: 97, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);
  // turns: the motor runs far faster than the bit
  const slow = TAU * (span(t, 0.28, 0.75) * 6), fast = TAU * (t * 9);
  const gear = (cx, cy, z, r, n, turn, deep = 0.06) => { const p = []; for (let i = 0; i < n; i++) for (const [d, k] of [[0, 0], [0.18, deep], [0.42, deep], [0.6, 0]]) { const g = ((i + d) / n) * TAU + turn; p.push([cx + Math.cos(g) * (r + k), cy + Math.sin(g) * (r + k), z]); } return [...p, p[0]]; };

  // chips from the hole
  if (pull > 0.1 && !s.alone) {
    s.part(null);
    for (let i = 0; i < 9; i++) { const k = part01(t * 5 + i / 9), a = -1.9 + ((i * 7) % 9) * 0.42, d = 0.25 + k * 0.9; s.draw([[Math.cos(a) * d, Math.sin(a) * d - k * k * 0.5, 2.75 - k * 0.2], [Math.cos(a) * (d + 0.12), Math.sin(a) * (d + 0.12) - k * k * 0.6, 2.7 - k * 0.2]], { w: 1.2 * pull * (1 - k), sway: 0.2, land: 1, lift: 2 }); }
  }

  // the bit: a rod with a groove winding round it
  s.part(6);
  const bz = at(2.65, 5.7), br = 0.13, long = 1.5;
  const helix = (shift, w) => { let run = []; const out = () => { if (run.length > 2) s.draw(run, { w, sway: 0.1, land: 2, lift: 2 }); run = []; }; for (let i = 0; i <= 120; i++) { const k = i / 120, g = slow - k * TAU * 3.2 + shift; if (Math.cos(g - 0.35) > -0.05) run.push([Math.cos(g) * br, Math.sin(g) * br, bz - 0.12 - k * (long * 0.72)]); else out(); } out(); };
  helix(0, 1.5); helix(0.5, 0.6); helix(Math.PI, 1.5); helix(Math.PI + 0.5, 0.6);
  { const tip = [...ring(br, bz - 0.12), [0, 0, bz]]; s.draw([ring(br, bz - 0.12, 0.25, 0.26)[0], [0, 0, bz], ring(br, bz - 0.12, 0.75, 0.76)[0]], { w: 1, land: 1, lift: 1 }); s.cover(tip, 0); }
  s.round({ near: [0, 0, bz - 0.12], far: [0, 0, bz - long], r: br, wall: 1.05, even: true, small: true });

  // the chuck: three jaws in a cone, then the sleeve you twist
  s.part(5);
  const cz = at(1.55, 3.55);
  for (let i = 0; i < 3; i++) { const g = slow + (i / 3) * TAU, p = (r, d) => [Math.cos(g + d) * r, Math.sin(g + d) * r, cz + 0.02]; s.draw([p(0.1, -0.5), p(0.26, -0.24), p(0.26, 0.24), p(0.1, 0.5)], { w: 0.9, sway: 0.1 }); }
  s.round({ near: [0, 0, cz], far: [0, 0, cz - 0.42], r: 0.3, r2: 0.46, wall: 1.2, rim: 1, even: true });
  s.round({ near: [0, 0, cz - 0.42], far: [0, 0, cz - 1.05], r: 0.48, wall: 1.3, even: true, marks: () => { for (let i = 0; i < 26; i++) { const g = (i / 26) * TAU + slow; if (Math.cos(g - 0.2) < 0) continue; s.draw([[Math.cos(g) * 0.48, Math.sin(g) * 0.48, cz - 0.52], [Math.cos(g) * 0.48, Math.sin(g) * 0.48, cz - 0.96]], { w: 0.8, sway: 0, land: 1, lift: 1 }); } } });

  // the clutch ring with its numbers
  s.part(4);
  const kz = at(0.48, 1.85);
  if (s.alone || apart > 0.08) {
    for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU + 0.3; s.round({ near: [Math.cos(g) * 0.42, Math.sin(g) * 0.42, kz + 0.1], far: [Math.cos(g) * 0.42, Math.sin(g) * 0.42, kz], r: 0.07, wall: 0.8, small: true }); }
    s.draw(ring(0.26, kz), { w: 0.9 });
  }
  s.round({ near: [0, 0, kz], far: [0, 0, kz - 0.48], r: 0.56, wall: 1.3, even: true, marks: () => { for (let i = 0; i < 9; i++) { const g = (-0.16 + i * 0.05) * TAU, p = (a, z) => [Math.cos(g + a) * 0.56, Math.sin(g + a) * 0.56, kz - z]; s.draw([p(0, 0.32), p(0, 0.44)], { w: 0.9, sway: 0, land: 1, lift: 1 }); if (i % 2 === 0) s.dot(p(0, 0.18), 1.7); } } });

  if (s.alone || apart > 0.06) {
    // the gears: one small wheel in the middle turns three, inside a toothed ring
    s.part(3);
    const gz = at(-0.1, 0.55), sun = -slow * 4;
    s.draw(gear(0, 0, gz, 0.13, 8, sun, 0.05), { w: 0.9, sway: 0 }); s.cover(ring(0.17, gz), 0);
    for (let i = 0; i < 3; i++) { const g = (i / 3) * TAU + 0.5 + slow, x = Math.cos(g) * 0.35, y = Math.sin(g) * 0.35; s.draw(arc([x, y, gz], X, Y, 0.05), { w: 0.8, sway: 0, land: 1, lift: 1 }); s.draw(gear(x, y, gz, 0.15, 10, -sun * 0.8, 0.04), { w: 0.9, sway: 0 }); s.cover(arc([x, y, gz], X, Y, 0.18), 0); }
    s.draw(gear(0, 0, gz, 0.55, 30, 0, -0.045), { w: 0.8, sway: 0 });
    s.round({ near: [0, 0, gz], far: [0, 0, gz - 0.34], r: 0.66, wall: 1.3, even: true });

    // the motor: a shaft in a ring of copper coils
    s.part(2);
    const mz = at(-0.4, -0.75), g0 = fast;
    s.round({ near: [0, 0, mz + 0.42], far: [0, 0, mz], r: 0.07, wall: 0.9, small: true });
    for (let i = 0; i < 4; i++) { const g = g0 + (i / 4) * TAU; s.draw([[Math.cos(g) * 0.1, Math.sin(g) * 0.1, mz], [Math.cos(g) * 0.22, Math.sin(g) * 0.22, mz]], { w: 0.8, sway: 0 }); }
    s.draw(ring(0.24, mz), { w: 0.9 });
    for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU, p = (r, a) => [Math.cos(g + a) * r, Math.sin(g + a) * r, mz]; for (let k = -2; k < 3; k++) s.draw([p(0.31, k * 0.13), p(0.51, k * 0.1)], { w: 0.7, sway: 0, land: 1, lift: 1 }); s.draw(bend([p(0.29, -0.4), p(0.54, -0.33), p(0.54, 0.33), p(0.29, 0.4)], 0.04, true), { w: 0.9, sway: 0.1 }); }
    s.round({ near: [0, 0, mz], far: [0, 0, mz - 1.0], r: 0.62, wall: 1.3, even: true, marks: () => { for (const d of [0.14, 0.86]) s.draw(ring(0.62, mz - d, -0.27, 0.3), { w: 0.7 }); for (let i = 0; i < 5; i++) { const g = (-0.12 + i * 0.07) * TAU; s.draw([[Math.cos(g) * 0.62, Math.sin(g) * 0.62, mz - 0.3], [Math.cos(g) * 0.62, Math.sin(g) * 0.62, mz - 0.7]], { w: 1.1, sway: 0.1 }); } } });
  }

  // the trigger, in front of the handle
  const hz = at(0, -2.75);
  s.part(1);
  const tz = hz - 0.55 + at(0, 0.5) - 0.16 * pull;
  s.box([-0.16, -1.28, tz - 0.26], [0.16, -0.82, tz], { w: 1.15 });
  if (s.alone) { s.box([-0.2, -1.3, tz - 1.0], [0.2, -0.78, tz - 0.34], { w: 1.1 }); s.draw(sweep([0.1, -0.9, tz - 1.0], [0.1, -0.8, tz - 1.25], [0.1, -0.95, tz - 1.45]), { w: 0.9 }); s.draw(sweep([0.1, -1.12, tz - 1.0], [0.1, -1.05, tz - 1.25], [0.1, -1.2, tz - 1.45]), { w: 0.9 }); }

  // the body: barrel and handle
  s.part(null);
  if (!s.alone) {
    s.round({ near: [0, 0, hz], far: [0, 0, hz - 1.75], r: 0.72, bore: 0.6, wall: 1.4, even: true, inside: (m) => { s.draw(ring(0.6, hz - 0.3), { w: 0.6, within: m }); }, marks: () => { for (let i = 0; i < 5; i++) s.draw(ring(0.72, hz - 1.0 - i * 0.12, -0.03, 0.1), { w: 1.1 }); s.draw(ring(0.72, hz - 0.22, -0.27, 0.3), { w: 0.7 }); } });
    // the handle, a flat-sided grip leaning back; its near side faces us
    const w = 0.27, side = (x) => bend([[x, -0.5, hz - 0.62], [x, -1.4, hz - 0.8], [x, -2.05, hz - 0.72], [x, -2.35, hz - 0.35], [x, -2.62, hz - 0.35], [x, -2.62, hz - 1.95], [x, -2.35, hz - 1.95], [x, -2.05, hz - 1.6], [x, -1.4, hz - 1.5], [x, -0.5, hz - 1.4]], 0.12, true);
    const a = side(w), b = side(-w);
    for (let i = 0; i < 4; i++) s.draw(sweep([w, -1.15 - i * 0.2, hz - 1.18], [w, -1.2 - i * 0.2, hz - 1.3], [w, -1.16 - i * 0.2, hz - 1.42]), { w: 0.8 });
    s.draw(a, { w: 1.3 }); s.cover(a, 1.5);
    s.draw(b, { w: 1.1 }); s.cover([...a.slice(0, 40), ...b.slice(0, 40).reverse(), a[0]], 1.5); s.cover(b, 1.5);
  }

  // the battery, slid off below
  s.part(0);
  const y0 = at(-2.62, -3.25);
  s.box([-0.3, y0, hz - 1.6], [0.3, y0 + at(0, 0.16) + 0.001, hz - 0.8], { w: 0.9 });
  for (let i = 0; i < 4; i++) s.draw([[0.44, y0 - 0.32, hz - 1.35 + i * 0.12], [0.44, y0 - 0.2, hz - 1.35 + i * 0.12]], { w: 1.8, sway: 0, land: 1, lift: 1 });
  s.box([-0.44, y0 - 0.55, hz - 2.0], [0.44, y0, hz - 0.3], { w: 1.35 });
  return s.pen;
}
