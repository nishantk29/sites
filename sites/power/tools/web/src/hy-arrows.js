// The dam's arrows, one list per step (see arrows.js).
export const ARROWS = {
  whole: [{ on: 0, u: [0.13, 0.53], s: { j: 0 }, kind: 'water', say: 'Water falls', sayAt: 0.45 }, { on: 0, u: [0.84, 0.97], s: { a: 1.6 }, kind: 'water', say: 'And leaves', sayAt: 0.9 }],
  store: [{ pts: [[-13, -1.5, 2.4], [-13, 4, 2.4], [-13, 9.6, 2.4]], kind: 'turn', say: 'Height stores the energy' }],
  drop: [{ on: 0, u: [0.13, 0.53], s: { j: 0 }, kind: 'water', say: 'Water speeds up', sayAt: 0.55 }],
  spin: [{ on: 0, u: [0.44, 0.545], s: { j: 0 }, kind: 'water', say: 'Water in', sayAt: 0.1 }, { spin: [10.6, 1.7, 1.1], r: 3, axis: 'y', sweep: 3, kind: 'turn', say: 'Shaft turns' }],
  river: [{ on: 0, u: [0.69, 0.98], s: { a: 1.6, j: 0.3 }, kind: 'water', say: 'Slower water', sayAt: 0.7 }],
  back: [{ on: 0, u: [0.53, 0.13], s: { j: 0 }, kind: 'water', say: 'Water pumped up', sayAt: 0.5 }, { spin: [10.6, 1.7, 1.1], r: 3.4, axis: 'y', sweep: 3, way: -1, kind: 'turn' }],
};
