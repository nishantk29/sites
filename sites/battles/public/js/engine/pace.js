// What the moves of every battle seen from among the men have in common, as plain functions of the battle's clock, so that the
// slider can run them backwards and tests can check them with no browser: how far a unit has gone, how hard its legs work, when
// each man answers an order, how a man falls.
import { poseAt, smooth } from './timeline.js';

export const STEP = 0.1; // the tables hold one number for every tenth of a second
export const clamp = (v) => Math.min(1, Math.max(0, v));
export const ramp = (t, a, b) => smooth(clamp((t - a) / (b - a)));
export const read = (table, t) => { const x = Math.min(table.length - 1, Math.max(0, t / STEP)), i = Math.floor(x); return table[i] + (table[Math.min(table.length - 1, i + 1)] - table[i]) * (x - i); };
/** How hard the legs work: not at all when the unit stands, a full step from a slow walk up. */
export const gait = (speed) => smooth(clamp((speed - 0.06) / 0.7));

// Men answer an order one after another, not all at once: four beats, a fifth of a second apart.
export const LAGS = 4;
export const lagOf = (f) => Math.min(LAGS - 1, Math.floor(((f.luck * 7919) % 1) * LAGS));
export const posesAt = (unit, t) => Array.from({ length: LAGS }, (_, k) => poseAt(unit.keys, Math.max(0, t - k * 0.2)));

/** A man who falls: `since` seconds after he is hit. Thrown back or down, he lies where he fell and does not stir again. */
export function falling(since, way) {
  const down = smooth(clamp((since - 0.12) / 1.15));
  return { down, tilt: way * (down * 1.5 + (since < 0.3 ? Math.sin(clamp(since / 0.3) * Math.PI) * 0.12 : 0)), faded: smooth(clamp((since - 1.6) / 3.2)) };
}

/** Whoever is hit on the move goes on a little way and comes to rest: how many seconds' worth of his pace he still covers. */
export const onwards = (since, rolls = 0.9) => { const q = Math.min(since, rolls); return q - (q * q) / (2 * rolls); };
/** 1 until four tenths of a second before he falls, then down to 0: whatever he was doing, he lets go of it. */
export const holding = (f, t) => (f.falls - t > 0.4 ? 1 : ramp(t, f.falls, f.falls - 0.4));

// A drawn pose: feet, hands and the line of the weapon in body units (hips at 47, shoulders at 77); lean, drop, nod and twist.
export const pose = (fL, fR, hL, hR, w, lean = 0, drop = 0, nod = 0, twist = 0) => ({ fL, fR, hL, hR, w, lean, drop, nod, twist });
/** The poses in the order the graphics card holds them, and where each stands in that list. */
export function posed(list) { const names = Object.keys(list); return { POSES: names.map((n) => list[n]), POSE: Object.fromEntries(names.map((n, i) => [n, i])) }; }
/** Between pose a and pose b by k, over the resting pose by w. */
export const act = (m, a, b, k, w = 1) => { m.a = a; m.b = b; m.k = k; m.w = w; return m; };

/** A figure's state is one object used again for every man, so nothing is made anew hundreds of times a frame. */
export function clear(m) {
  m.a = m.b = m.k = m.c = m.w = m.x = m.z = m.yaw = m.tilt = m.roll = m.rear = m.sunk = m.phase = m.stride = m.tool = 0;
  m.mud = m.faded = m.turn = m.gallop = m.neck = m.drop = m.stuck = m.small = 0; m.shown = m.rider = 1; m.state = '';
  return m;
}
export const fresh = () => clear({});
