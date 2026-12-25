// Austerlitz in cut glass, looking east from the French side as Napoleon's men did. The valley in front is ground glass, the
// matt kind an engraver leaves unpolished: shapes move behind it and can't be made out. On the heights the Allied columns
// come down to the right and leave the middle bare. Then the sun comes up behind the hill and the frost is polished away,
// facet by facet, and the shapes turn out to be two French divisions already climbing.
// This file says where everyone is and how clear the glass is. crystal.js cuts it.
import { FIRE, UNITS, at } from './battle.js';
import { buildArmy, poseAt, place, rng } from '../engine/timeline.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
export const SUNRISE = 30, CLEAR = 41;
/** The picture is `wide` units across (100 m each on the ground, north on the left) and `high` units tall, y down. */
export function viewFor(width, height) { const wide = width / height > 1.35 ? 80 : 56; return { wide, high: (wide * height) / width, left: width / height > 1.35 ? -33 : -25 }; }
/** The top edge of the heights across the picture. */
export const crest = (view, z) => view.high * (0.415) + 5.2 * (1 - Math.exp(-(((z - 2) / 31) ** 2))) + Math.sin(z * 0.17 + 0.6) * 0.45;
/** Where a spot on the ground falls in the picture: x east of the crest line is behind the hill. */
export function spotOn(view, x, z) { const u = clamp((x + 42) / 42, -0.2, 1.15), top = crest(view, z), g = u < 0 ? u : Math.min(1, u) ** 0.94; return [z, mix(view.high * 1.03, top + 0.3, g) + Math.max(0, x) * 0.42, mix(1.42, 0.78, clamp(u))]; }
export const sunAt = (view, t) => [view.left + view.wide * 0.57, mix(view.high * 0.47, view.high * 0.2, ease((t - SUNRISE) / 26))];
/** How much light has come up, 0 to 1. */
export const light = (t) => ease((t - SUNRISE + 4) / 20);
/** How frosted the glass is at a place: 1 is matt, 0 polished. The same sum runs in the shader for each facet. */
export const FROST = { from: CLEAR, spread: 0.36, right: 9 };

const IN = ['legrand', 'hilaire', 'vandamme', 'rivaud', 'oudinot', 'guardFoot', 'dokhturov', 'langeron', 'przy', 'kamensky', 'milo', 'kolowrat', 'liechtenstein', 'russianGuns', 'margaron', 'sokolnitz', 'telnitz'];
const army = buildArmy(UNITS.filter((u) => IN.includes(u.id)), 1805), p = [0, 0], rand = rng(2);
// Cells of the sheet of figures: marching (two steps) and firing, seen from behind, from the front and from the side.
export const CELL = { french: { away: 0, toward: 8, side: 8, fire: 2 }, russia: { away: 10, toward: 3, side: 10, fire: 5 }, austria: { away: 12, toward: 6, side: 12, fire: 14 }, horse: 16, frenchHorse: 18, gun: 20, star: 21, puff: 22, flag: 23, eagle: 24, cross: 25 };
const near = FIRE.filter((f) => Math.abs(f.z - 4) < 34).map((f) => ({ ...f, from: at(f.from), to: at(f.to) }));
/** Fills `out` with sprites, far to near: [x, y, size, cell, flip, tint, alpha, behind the hill]. */
export function people(view, t, out) {
  out.length = 0; for (const unit of army) {
    const pose = poseAt(unit.keys, t), was = poseAt(unit.keys, t - 0.4), go = Math.hypot(pose.x - was.x, pose.z - was.z) > 0.06, horse = unit.kind === 'horse' || unit.kind === 'heavy', sheet = CELL[unit.side === 'france' ? 'french' : unit.side], a = ((pose.a % 360) + 540) % 360 - 180;
    const face = Math.abs(a - 90) < 58 ? 'away' : Math.abs(a + 90) < 58 ? 'toward' : 'side', flip = face === 'side' ? (Math.abs(a) > 90 ? 1 : -1) : 1, fighting = pose.wild > 0.12 && !go;
    unit.figures.forEach((f, i) => {
      const gone = t - f.falls; if (gone > 1.5) return; place(gone > 0 ? poseAt(unit.keys, f.falls) : pose, f.u, f.v, p); const x = p[0] + f.jx * 0.7, z = p[1] + f.jz * 0.7; if (z < view.left - 3 || z > view.left + view.wide + 3 || x > 14 || x < -46) return;
      if (i % 5 > 2 && !horse && unit.kind !== 'gun') return; const [px, py, s] = spotOn(view, x, z), step = go ? Math.floor(t * 2.4 + f.phase) & 1 : 0, shoot = fighting && Math.sin(t * 1.9 + f.phase * 3) > 0.2; let cell = horse ? (unit.side === 'france' ? CELL.frenchHorse : CELL.horse) + step : unit.kind === 'gun' ? CELL.gun : shoot && face !== 'side' ? sheet.fire : sheet[face] + step;
      out.push([px, py + (go ? Math.abs(Math.sin(t * 7.5 + f.phase)) * -0.12 : 0) + clamp(gone) * 0.5, s * (horse ? 5.2 : unit.kind === 'gun' ? 3.6   : 4.9) * (0.96 + f.luck * 0.08), cell, flip, f.luck, 1 - clamp(gone / 1.5), x > 0.6 ? 1 : 0, x]);
      // One flag for every two or three battalions.
      if (!horse && unit.kind !== 'gun' && i % 45 === 21 && gone < 0) out.push([px + 0.35, py - 0.1, s * 7.6, unit.side === 'france' ? CELL.eagle : unit.side === 'russia' ? CELL.cross : CELL.flag, 1, f.luck, 1, x > 0.6 ? 1 : 0, x - 0.01]);
    });
  }
  for (const fire of near) for (let i = 0; i < Math.min(26, fire.n); i++) { const a = i * 2.399 + fire.x, r = Math.sqrt((i + 0.5) / 26) * fire.r, period = 2.2 + ((i * 0.37) % 1) * 1.6, age = (t + i * 0.77) % period; if (t < fire.from + (i % 9) * 0.35 || t > fire.to) continue; const x = fire.x + Math.cos(a) * r, z = fire.z + Math.sin(a) * r; if (x > 3 || z < view.left - 2 || z > view.left + view.wide + 2) continue; const [px, py, s] = spotOn(view, x, z); if (age < 0.16) out.push([px, py - s * 1.6, s * 2.6, CELL.star, 1, 0.5, 1 - age / 0.16, 0, x - 0.02]); const u = age / period; out.push([px + u * 0.9, py - s * (1.2 + u * 2), s * (1.4 + u * 3), CELL.puff, 1, 0.5, 0.5 * ease(age * 6) * (1 - u), 0, x - 0.02]); }
  return out.sort((a, b) => b[8] - a[8]);
}
