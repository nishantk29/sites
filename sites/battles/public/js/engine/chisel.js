// The tool the round people and beasts are carved with (engine/shaper.js), in two grains: every turn cut fine for the few who
// stand nearest the reader, or with fewer faces to a turn for the crowd behind them, whose outlines are the same to the eye.
import { shaper } from './shaper.js';

let grain = 1;
export const faces = (n) => Math.max(grain < 0.25 ? 4 : 5, Math.round(n * grain));
export function carver(trunk) {
  const m = shaper(trunk);
  for (const name of ['round', 'pipe']) { const cut = m[name]; m[name] = (rings, sides, ...rest) => cut.call(m, rings, faces(sides), ...rest); }
  return m;
}
/** Carves something at this grain: 1 is the finest. */
export function atGrain(fine, make) { grain = fine; try { return make(); } finally { grain = 1; } }
const key = (r, g, b) => (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255);
/** A table from colour to anything, made of { '#rrggbb': value }, that is asked with a corner's own three numbers. */
export function byInk(table, otherwise) {
  const m = new Map(Object.entries(table).map(([h, v]) => [parseInt(h.slice(1), 16), v]));
  return (r, g, b) => m.get(key(r, g, b)) ?? otherwise;
}
