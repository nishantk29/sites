// How a gas peaker works: the simple cycle gas turbine on the shared stage.
// Built to public/how/gas-simple-cycle/scene.js.
import { canTh, FLOOR, STACK } from '../../film/src/scene.js';
import { run } from './stage.js';
import { buildParts } from './parts.js';
import { makeFlow } from './flow.js';
import { LOOK, COATED, HEAT, canFlames } from './gas.js';
import { SHOTS, APART_X, APART_Y, CAN_OUT } from './shots.js';
import { ARROWS } from './gas-arrows.js';

// what a part is called when you point at it, and the step that explains it
const NAMES = { inlet: 'Air inlet', comp: 'Compressor', comb: 'Combustors', fuel: 'Fuel pipe', turb: 'Turbine', shaft: 'Shaft', gen: 'Generator', grid: 'Transformer', exhaust: 'Exhaust and stack' };
const STEP_OF = { inlet: 'air', comp: 'squeeze', comb: 'burn', fuel: 'burn', turb: 'spin', shaft: 'spin', gen: 'power', grid: 'power', exhaust: 'exhaust' };

run({
  look: LOOK, coated: COATED, heat: HEAT, names: NAMES, stepOf: STEP_OF, shots: SHOTS, arrows: ARROWS,
  pieces: buildParts,
  // where a piece goes when the machine comes apart: sections slide along the shaft, casings drop, cans move out
  move(p) {
    const x = APART_X[p.part] || 0;
    if (p.layer === 'core') return [x, APART_Y.core[p.part] || 0, 0];
    if (p.layer === 'case') return [x, APART_Y.case, 0];
    if (p.layer === 'can') { const th = canTh(p.sector); return [x, Math.cos(th) * CAN_OUT, Math.sin(th) * CAN_OUT]; }
    return [x, 0, 0];
  },
  lift: APART_Y.cover, floor: FLOOR, floorDrop: APART_Y.core.base,
  // hovering a word for a part inside the closed machine opens it
  opens: (part) => part !== 'exhaust' && part !== 'grid' && part !== 'inlet',
  together: { comb: ['comb', 'fuel'] },
  heatOf: (focus) => (focus ? (focus.has('comb') ? 1 : focus.has('turb') ? 0.6 : 0.25) : 0.8),
  flames: canFlames(),
  lamps: [{ at: [2.4, 1.6, 2.2], hex: 0xff7a2a, reach: 9, power: 8 }, { at: [5.2, 0.4, 2.4], hex: 0xff9a40, reach: 8, power: 5 }],
  flows: (small) => [makeFlow(small ? 450 : 1260)],
  plume: { at: [(STACK.x0 + STACK.x1) / 2, STACK.y1, 0], part: 'exhaust' },
});
