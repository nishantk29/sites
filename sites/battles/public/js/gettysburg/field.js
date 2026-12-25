// Pickett's Charge on a pieced quilt, seen from behind the Union wall, looking west. At first the field is folded in pleats
// and the trees where the Confederates wait look close. When they step out the pleats open one after another in front of
// them, and the short walk turns into nearly a mile. Where a man falls, his place stays as a line of white stitches.
// This file says how the cloth lies and where everyone is. cloth.js sews it.
import { FIRES, UNITS } from './battle.js';
import { buildArmy, poseAt, place, rng } from '../engine/timeline.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
// The cloth is measured from the wall: `s` runs west (away from the viewer) in the page's own units, `x` to the right is north.
export const MIDDLE = 8.5, ROWS = 420, NEAR = -13, FAR = 31, LONG = 2.05, PLEATS = 7, FIRST = 2.4, LAST = 20.4, FOLD = 1.29;
const west = (x) => 0.5 - x, across = (z) => MIDDLE - z;
const CHARGE = UNITS.filter((u) => ['heth', 'trimble', 'pickett'].includes(u.id)).map((u) => ({ ...u, keys: buildArmy([{ ...u, figures: 1 }])[0].keys }));
/** How far the leading ranks still have to go. */
export const front = (t) => { let least = 1e9; for (const u of CHARGE) for (let i = 0; i <= 8; i++) least = Math.min(least, west(poseAt(u.keys, Math.min(t, 146) - i * 0.0).x)); return least; };
export const opened = (i, t) => { const s = mix(FIRST, LAST, (i + 0.5) / PLEATS); return ease((s + 0.4 - front(t)) / 2.6); };
const ground = (s) => 1.5 * Math.exp(-((s / 4.2) ** 2)) - 1.1 * Math.exp(-(((s - 9) / 5) ** 2)) + 0.9 * ease((s - 13) / 9);
/** Fills the table of rows: [depth, height, slope along depth, slope along height] for each step west. */
export function lay(t, out) {
  const step = (FAR - NEAR) / (ROWS - 1), folds = Array.from({ length: PLEATS }, (_, i) => (1 - opened(i, t)) * FOLD); let d = NEAR * LONG, h = 0;
  for (let r = 0; r < ROWS; r++) { const s = NEAR + r * step, k = ((s - FIRST) / (LAST - FIRST)) * PLEATS, i = Math.floor(k), a = i >= 0 && i < PLEATS ? folds[i] * Math.sin((k - i) * Math.PI * 2) * 1.12 : 0, up = ground(s + step * 0.5) - ground(s - step * 0.5); out[r * 4] = d; out[r * 4 + 1] = h + ground(s); const dd = Math.cos(a) * step * LONG, dh = Math.sin(a) * step * LONG; out[r * 4 + 2] = dd / step; out[r * 4 + 3] = (dh + up) / step; d += dd; h += dh; }
  // Keep the wall where it is: everything is measured from s = 0, which lies before the first pleat.
  return out;
}
const spot = [0, 0]; export function onCloth(table, s, out = [0, 0]) { const r = clamp((s - NEAR) / (FAR - NEAR)) * (ROWS - 1), i = Math.min(ROWS - 2, Math.floor(r)), u = r - i; out[0] = mix(table[i * 4], table[i * 4 + 4], u); out[1] = mix(table[i * 4 + 1], table[i * 4 + 5], u); return out; }
/** The wall has one corner in it, the Angle. South of it the wall stands a little further west. */
export const wallAt = (x) => mix(1.7, -0.9, ease((x - 0.7) / 0.5));
export const MAN = { grey: 0, butternut: 2, blue: 4, kneel: 6, load: 7, stitches: 8, gun: 9, flagRed: 10, flagBlue: 11, stone: 12, tree: 13, tree2: 14, puff: 15, burst: 16 };

const IDS = ['heth', 'trimble', 'pickett', 'hays', 'gibbon', 'stannard', 'ridgeGuns', 'longLine'], MORE = { heth: 3, trimble: 3, pickett: 4, hays: 2, gibbon: 2, stannard: 2, ridgeGuns: 1, longLine: 1 };
const army = buildArmy(UNITS.filter((u) => IDS.includes(u.id)).map((u) => ({ ...u, figures: u.figures * MORE[u.id] })), 1863), rand = rng(3), p = [0, 0];
const STONES = Array.from({ length: 118 }, (_, i) => { const x = -30 + i * 0.52; return [x, wallAt(x) + (rand() - 0.5) * 0.12, 0.92 + rand() * 0.3, rand()]; }), CORNER = Array.from({ length: 6 }, (_, i) => [0.95, -0.7 + i * 0.42, 1, rand()]);
const TREES = [...Array.from({ length: 74 }, () => [(rand() - 0.5) * 78, 22.4 + rand() * 7.5, 3.6 + rand() * 2, rand()]), ...[[-3.6, -1.2], [-5, -1.5], [-4.4, -2]].map(([x, s]) => [x, s, 2.6 + rand() * 0.4, rand()])].sort((a, b) => b[1] - a[1]);
/** Fills `up` with standing pieces, far to near, and `flat` with what lies on the cloth: [x, s, size, cell, tint, alpha, turn]. */
export function pieces(t, up, flat) {
  up.length = flat.length = 0; for (const [x, s, size, tint] of TREES) up.push([x, s, size, tint < 0.5 ? MAN.tree : MAN.tree2, tint, 1, 0]); for (const [x, s, size, tint] of [...STONES, ...CORNER]) up.push([x, s, size, MAN.stone, tint, 1, 0]);
  for (const unit of army) {
    const pose = poseAt(unit.keys, t), was = poseAt(unit.keys, t - 0.3), moving = Math.hypot(pose.x - was.x, pose.z - was.z) > 0.05, blue = unit.side === 'union', back = !blue && pose.x < was.x - 0.02; unit.figures.forEach((f, i) => {
      const gone = t - f.falls; place(gone > 0 ? poseAt(unit.keys, f.falls) : pose, f.u, f.v, p); const x = across(p[1] + f.jz * 0.5), s = west(p[0] + f.jx * (0.5 + pose.wild * 0.6)); if (Math.abs(x) > 34 || s < NEAR + 1 || s > FAR - 1) return;
      if (unit.kind === 'gun') { up.push([x, s, 1.7, MAN.gun, blue ? 0.2 : 0.8, 1, blue ? 0 : 1]); return; }
      if (gone > 0) { if (f.falls > 128) flat.push([x, s, blue ? 1.8 : 2.5, MAN.stitches, f.luck, ease(gone / 0.8), f.phase]); if (gone > 0.7) return; }
      const step = moving ? Math.floor(t * 2.6 + f.phase) & 1 : 0, still = blue && !moving, cell = blue ? (still ? (Math.floor(t * 0.7 + f.phase * 2) % 3 === 0 ? MAN.load : MAN.kneel) : MAN.blue + step) : (f.luck < 0.55 ? MAN.grey : MAN.butternut) + step;
      up.push([x, s, (blue ? 1.72 : 1.95) * (0.95 + f.luck * 0.1), cell, f.luck, gone > 0 ? 1 - gone / 0.7 : 1, back ? 1 : 0]);
      if (i % (blue ? 34 : 26) === 13 && gone < 0) up.push([x + 0.2, s + 0.01, blue ? 2.7 : 3.2, blue ? MAN.flagBlue : MAN.flagRed, f.luck, 1, 0]);
    });
  }
  // Batting for smoke, and stars for shells. Most of the shells went over the men on the ridge and burst behind them.
  for (const fire of FIRES) { if (t < fire.from || t > fire.to + 2 || fire.z < -14 || fire.z > 34 || Math.abs(fire.x) > 25) continue; const n = Math.min(26, fire.n * (fire.big ? 1 : 1.4)); for (let i = 0; i < n; i++) { const period = 2.6 + ((i * 0.41) % 1) * 1.4, born = Math.floor((t - fire.from) / period + ((i * 0.618) % 1)), age = (t - fire.from) + ((i * 0.618) % 1) * period - born * period; if (born < 1 || t - age > fire.to) continue; const along = (((i * 0.618 + born * 0.37) % 1) - 0.5) * fire.w, a = (fire.a * Math.PI) / 180, z = fire.z + Math.sin(a) * along * 0 + along * Math.abs(Math.sin(a)), x = across(z), s = west(fire.x + Math.cos(a) * along); if (Math.abs(x) > 34) continue; const u = age / period; up.push([x + u * 1.1, s - 0.02, (fire.big ? 1.7 : 0.9) * (0.5 + u * 1.3), MAN.puff, (i * 0.37) % 1, ease(age * 5) * (1 - u * u), -(fire.big ? 0.7 : 1) - u * 1.5]); } }
  if (t > 130 && t < 137) for (let i = 0; i < 9; i++) { const period = 1.5, k = (t + i * 0.43) / period, n = Math.floor(k), age = (k - n) * period, luck = Math.abs(Math.sin(n * 91.7 + i * 47.3) * 437.5) % 1, luck2 = Math.abs(Math.sin(n * 17.3 + i * 71.1) * 917.3) % 1; if (age > 0.5) continue; up.push([(luck - 0.5) * 44, -2.4 - luck2 * 5, 1.5 * ease(age * 9), MAN.burst, luck, 1 - ease((age - 0.25) / 0.25), -1.8 - luck2 * 2.4]); }
  up.sort((a, b) => b[1] - a[1]); return up;
}
export function viewFor(width, height) { const wide = width / height > 1.35; return { aspect: width / height, fov: wide ? 0.62 : 0.72, eye: wide ? [-1.5, 11.5, -25] : [-2.5, 12, -26], look: wide ? [-1.5, 0.3, 9] : [-2.5, -0.4, 9] }; }
