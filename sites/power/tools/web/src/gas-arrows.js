// The peaker's arrows, one list per step (see arrows.js).
export const ARROWS = {
  whole: [{ on: 0, u: [0.01, 0.17], kind: 'air', say: 'Air in' }, { on: 0, u: [0.87, 0.995], kind: 'gas', say: 'Hot gas out' }],
  air: [{ on: 0, u: [0.01, 0.2], kind: 'air', say: 'Air', sayAt: 0.2 }],
  squeeze: [{ pts: [[-2.7, 1.15, 1.1], [-0.6, 0.95, 1.05], [1.4, 0.75, 1.0]], kind: 'air', say: 'Air, squeezed' }, { spin: [-2.9, 0, 0], r: 1.15, kind: 'turn' }],
  burn: [{ pts: [[1.0, 3.1, 0.7], [1.05, 2.3, 0.95], [1.5, 1.7, 1.4]], kind: 'fuel', say: 'Gas fuel', sayAt: 0 }, { pts: [[1.7, 1.45, 1.55], [2.8, 1.2, 1.5], [3.9, 0.8, 1.15]], kind: 'gas', say: 'Hot gas' }],
  spin: [{ pts: [[3.7, 0.95, 1.1], [5.1, 1.1, 1.3], [6.8, 1.25, 1.45]], kind: 'gas', say: 'Hot gas' }, { spin: [6.9, 0, 0], r: 1.0, kind: 'turn' }],
  power: [{ spin: [-7.0, 0, 0], r: 1.75, kind: 'turn', say: 'Shaft turns' , sayAt: 0.1 }, { pts: [[-11.8, 1.6, 0.9], [-15, 2.2, 0.4], [-18.2, 2.6, -0.6]], kind: 'power', say: 'Electricity' }],
  exhaust: [{ on: 0, u: [0.83, 0.995], s: { f: 0.3 }, kind: 'gas', say: 'Hot gas', sayAt: 0.25 }],
};
