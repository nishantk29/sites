// The tool the round people and beasts are carved with (engine/shaper.js), in two grains: every turn cut fine for the few who
// stand nearest the reader, or with fewer faces to a turn for the crowd behind them, whose outlines are the same to the eye.
import { shaper } from '../engine/shaper.js';

let grain = 1;
export const faces = (n) => Math.max(5, Math.round(n * grain));
export function carver(trunk) {
  const m = shaper(trunk);
  for (const name of ['round', 'pipe']) { const cut = m[name]; m[name] = (rings, sides, ...rest) => cut.call(m, rings, faces(sides), ...rest); }
  return m;
}
/** Carves something at this grain: 1 is the finest. */
export function atGrain(fine, make) { grain = fine; try { return make(); } finally { grain = 1; } }
