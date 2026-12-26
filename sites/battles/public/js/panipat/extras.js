// People who are on the field but not counted in either army: the crews at the guns, the man who holds the parasol over Babur, the
// drummers, the bearers of the standards, and the drovers with the oxen. And the smoke and dust of the day.
import { smooth } from '../engine/timeline.js';
import { clamp, clear, fresh, ramp } from '../engine/pace.js';
import { SHOTS } from './battle.js';
import { TOOL } from './figures.js';
import { POSE as P, along, lastShot } from './moves.js';

// Two guns to each master. They stand in the gaps between the carts, looking south.
export const GUNS = [['aliQuli', -1.35], ['aliQuli', 1.35], ['mustafa', 15.65], ['mustafa', 18.35]].map(([who, x], i) => ({ who, x, z: -11.6 - (i % 2) * 0.35, late: (i % 2) * 0.35, i }));
export const RECOIL = 0.7;
const firedAt = (g, t) => { let last = null; for (const s of SHOTS[g.who]) if (t >= s + g.late) last = s + g.late; return last; };
/** How far a gun has jumped back at time t; its crew then runs it up again. */
export const recoil = (g, t) => { const s = firedAt(g, t); if (s === null) return 0; const age = t - s; return RECOIL * (age < 0.18 ? age / 0.18 : 1 - ramp(age, 1.4, 3.2)); };

export function company(add, t, clock, babur) {
  const m = fresh(), put = (kind, look, x, z, yaw, more) => add(kind, look, Object.assign(clear(m), { x, z, yaw, c: P.stand, a: P.stand, b: P.stand, wild: 0 }, more));
  for (const g of GUNS) {
    // The gunner waits with his lit match, reaches to the touch-hole, and leans away; the others ram the next charge and carry shot.
    const next = SHOTS[g.who].map((s) => s + g.late).find((s) => s > t) ?? Infinity, last = firedAt(g, t), to = next - t, since = last === null ? 99 : t - last, back = recoil(g, t), busy = last !== null || next < 99 ? ramp(t, 55, 57) * (1 - ramp(t, 76, 78)) : 0;
    const reach = to < 1.1 ? 1 - ramp(to, 0.1, 1.0) : 1 - ramp(since, 0.15, 0.9), duck = since < 0.9 ? 1 - ramp(since, 0.3, 0.9) : 0, load = busy * ramp(since, 1.3, 1.9) * ramp(to, 1.0, 1.7);
    put('gunner', g.i % 3, g.x - 1.12, g.z - 1.0 - back, 118 - 8 * reach, { tool: TOOL.linstock, a: P.ease, b: P.touch, k: reach, w: 1, turn: 0.1 * Math.sin(clock * 0.6 + g.i) });
    const c = (t * 0.9 + g.i * 0.3) % 1, stroke = c < 0.5 ? smooth(c * 2) : 1 - smooth(c * 2 - 1); put('gunner', (g.i + 1) % 3, g.x + 0.8 - 0.35 * load, g.z + 0.2 + 1.25 * load - back, -60 - 100 * load, { tool: TOOL.ramrod, a: load > 0.5 ? P.touch : P.ease, b: load > 0.5 ? P.ready : P.flinch, k: load > 0.5 ? stroke : duck, w: 1 });
    put('gunner', (g.i + 2) % 3, g.x + 1.3, g.z - 1.9, -150, { a: P.ease, b: P.flinch, k: Math.max(duck, to < 0.5 ? 1 - to * 2 : 0), w: 1, turn: 0.25 * Math.sin(clock * 0.4 + g.i * 2) });
  }
  if (babur) { // everything about Babur keeps with him
    const x = along(babur.x, t), z = along(babur.z, t), yaw = along(babur.yaw, t), r = (yaw * Math.PI) / 180, beside = (right, back) => [x + Math.cos(r) * right - Math.sin(r) * back, z + Math.sin(r) * right + Math.cos(r) * back], more = { phase: along(babur.dist, t) / 3.6 + 0.4, stride: ramp(along(babur.speed, t), 0.06, 0.76), c: P.ride };
    let [a, b] = beside(1.25, 1.1); put('archer', 0, a, b, yaw, { ...more, tool: TOOL.parasol, a: P.shade, b: P.shade, w: 1 });
    [a, b] = beside(-2.6, 2.6); const beat = (t * 1.6) % 1, k = 0.5 + 0.5 * Math.sin(beat * Math.PI * 2), loud = ramp(t, 10, 12) * (1 - ramp(t, 84, 88)); put('drummer', 0, a, b, yaw - 8, { ...more, phase: more.phase + 0.3, tool: TOOL.stick, a: P.drumA, b: P.drumB, k, w: loud });
    [a, b] = beside(3.4, 2.9); put('drummer', 0, a, b, yaw + 8, { ...more, phase: more.phase + 0.6, tool: TOOL.stick, a: P.drumB, b: P.drumA, k, w: loud });
  }
  [[-29.6, -42.2, 40, 0], [-19.6, -43.6, -60, 1], [11, -42.6, 150, 0], [29.8, -42, 20, 1]].forEach(([x, z, yaw, look], i) => put('drover', look, x, z, yaw, { tool: TOOL.stick, a: P.ease, b: P.ease, w: 0.6 + 0.4 * Math.sin(clock * 0.5 + i), turn: 0.4 * Math.sin(clock * 0.3 + i * 2) }));
}

// Which man of a unit carries its standard, how far from the middle of the front, what it is and its colour.
const RED = [0.84, 0.18, 0.12], ORANGE = [0.95, 0.52, 0.12], BLUE = [0.14, 0.28, 0.66], GREEN = [0.16, 0.50, 0.33], WHITE = [0.95, 0.93, 0.86], TEAL = [0.14, 0.58, 0.60];
export const STANDARDS = { centre: [[0.42, 'tail'], [0.62, 'tail'], [0.2, 'flag', RED], [0.84, 'flag', ORANGE]], right: [[0.3, 'flag', RED], [0.7, 'tail']], left: [[0.3, 'tail'], [0.7, 'flag', ORANGE]], reserve: [[0.5, 'flag', RED]], flankRight: [[0.5, 'flag', RED]], flankLeft: [[0.5, 'flag', ORANGE]],
  lodiVan: [[0.16, 'flag', GREEN], [0.5, 'flag', BLUE], [0.82, 'flag', WHITE]], lodiCentre: [[0.1, 'flag', TEAL], [0.38, 'flag', BLUE], [0.64, 'flag', GREEN], [0.9, 'flag', WHITE]], lodiLeft: [[0.25, 'flag', BLUE], [0.75, 'flag', GREEN]], lodiRight: [[0.25, 'flag', WHITE], [0.75, 'flag', TEAL]], lodiFoot: [[0.3, 'flag', GREEN], [0.7, 'flag', BLUE]] };
/** The bearer nearest that place who lives longest. */
export const bearersOf = (unit) => (STANDARDS[unit.id] ?? []).map(([u]) => unit.figures.reduce((best, f, i) => { const q = Math.abs(f.u - u) + f.v * 0.3 + (f.falls === Infinity ? 0 : 2); return q < best[0] ? [q, i] : best; }, [99, 0])[1]);

const SMOKE = [0.90, 0.84, 0.86], PALE = [0.96, 0.92, 0.88], WIND = 0.55; // a light air from the west
export function smoke(put, near, t, screens) {
  for (const g of GUNS) for (const shot of SHOTS[g.who]) {
    const age = t - shot - g.late; if (age < 0 || age > 11) continue; const y = 1.1, z = g.z + 1.5;
    if (age < 0.16) put('flash', g.x, y, z, 1.0, 0, 0, 0.5);
    if (age < 0.5) put('ball', g.x, y + age * 2, z + age * 46, 1);
    for (let k = 0; k < 7; k++) { const q = Math.max(0, age - k * 0.03), out = (1 - Math.exp(-q * 1.5)) * (0.8 + k * 0.62), size = (0.35 + 0.95 * (1 - Math.exp(-q * 1.1))) * (0.75 + 0.5 * Math.sin(k * 2.3 + g.i) ** 2), x = g.x + Math.sin(k * 2.6 + shot) * 0.35 * (1 + q * 0.5) + WIND * q, h = y - 0.4 + 0.16 * q + Math.cos(k * 1.7) * 0.2; const w = near(x, h + 0.5, z + out, 1.6); if (w) put('puff', x, Math.max(-0.1, h), z + out, size, k * 1.3 + q * 0.12, 0, k * 0.37 + shot, 1, k % 2 ? SMOKE : PALE, clamp((age - 2.5 - k * 0.5) / 6.5), w < 26); }
  }
  for (const [i, x, z] of screens) { const s = lastShot(t, i); if (s === null) continue; const age = t - s; if (age > 4 || !near(x, 2, z + 2, 2)) continue; if (age < 0.12) put('flash', x + 0.06, 1.98, z + 2.15, 0.42, 0, 0, 0.5); for (let k = 0; k < 3; k++) { const q = age, out = 0.25 + (1 - Math.exp(-q * 2)) * (0.45 + k * 0.45); put('puff', x + 0.06 + WIND * q * 0.8 + Math.sin(k * 3 + i) * 0.12, 1.75 + 0.14 * q, z + 2.1 + out, 0.16 + 0.34 * (1 - Math.exp(-q * 1.6)), k * 2 + i, 0, k * 0.3 + i * 0.1, 1, k % 2 ? SMOKE : PALE, clamp((age - 1 - k * 0.3) / 2.6), false); } }
}
const DUST = [0.95, 0.82, 0.64];
/** Dust behind a horse at the gallop, in small curled clouds. */
export function dust(put, m, seed) {
  const r = (m.yaw * Math.PI) / 180, k = m.gallop; for (let i = 0; i < 3; i++) { const c = (m.phase * 0.55 + seed + i / 3) % 1, back = 1.5 + c * 3.2, side = Math.sin(seed * 40 + i * 2.1 + Math.floor(m.phase * 0.55 + seed + i / 3) * 1.7) * 0.6; put('dust', m.x - Math.sin(r) * back + Math.cos(r) * side, -0.16 + c * 0.2, m.z + Math.cos(r) * back + Math.sin(r) * side, (0.22 + 0.62 * Math.sqrt(c)) * k, seed * 30 + i, 0, seed + i * 0.3, 0.7, DUST, clamp(c * 1.25 - 0.3), false); }
}
