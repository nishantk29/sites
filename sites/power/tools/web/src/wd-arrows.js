// The wind turbine's arrows, one list per step (see arrows.js).
const wind = (y, z = 0) => ({ pts: [[-24, y, z], [-15, y, z], [-6, y, z]], kind: 'air' });
export const ARROWS = {
  whole: [{ ...wind(24), say: 'Wind', sayAt: 0.2 }, wind(12)],
  push: [{ ...wind(24), say: 'Wind', sayAt: 0.2 }, wind(12), { spin: [-4.6, 18.35, 0], r: 8, sweep: 1.6, kind: 'turn', say: 'Blades turn' }],
  turn: [{ spin: [-1.9, 18.35, 0], r: 1.7, kind: 'turn', say: 'Slow turn', sayAt: 0.2 }],
  gear: [{ spin: [-0.6, 18.35, 0], r: 1.5, kind: 'turn' }, { spin: [2.0, 16.26, 0], r: 0.8, way: -1, kind: 'turn' }],
  make: [{ spin: [1.7, 16.26, 0], r: 0.9, way: -1, kind: 'turn', say: 'Fast shaft', sayAt: 0.2 }, { on: 2, u: [0, 0.3], kind: 'power', say: 'Electricity', sayAt: 0.6 }],
  raise: [{ on: 2, u: [0.3, 0.72], kind: 'power', say: 'Electricity', sayAt: 0.25 }, { on: 2, u: [0.74, 1], kind: 'power' }],
  grid: [{ pts: [[7, 0.6, -4.6], [7, 5, -10], [7, 8, -30]], kind: 'power' }],
};
