// The nuclear plant's arrows, one list per step (see arrows.js). Flow 0 is the reactor's own water, 1 the steam, 2 the cooling water.
export const ARROWS = {
  whole: [{ on: 1, u: [0.15, 0.44], kind: 'steam', say: 'Steam' }, { pts: [[38, 15, -9], [38, 19.5, -9], [38.8, 25, -9]], kind: 'cool', say: 'Warm, moist air' }],
  fission: [{ pts: [[-2.6, -0.6, 1.5], [-2.6, 1.2, 1.6], [-2.6, 3.0, 1.5]], kind: 'water', say: 'Water heats up', sayAt: 0.15 }],
  loop: [{ on: 0, u: [0.225, 0.39], kind: 'gas', say: 'Hot water out', sayAt: 0.4 }, { on: 0, u: [0.67, 0.86], kind: 'water', say: 'Cooler water back', sayAt: 0.6 }],
  boil: [{ on: 0, u: [0.4, 0.655], s: { f: 0.99, j: 0.75 }, kind: 'gas' }, { on: 1, u: [0.145, 0.24], kind: 'steam', say: 'Steam', sayAt: 0.3 }],
  spin: [{ on: 1, u: [0.38, 0.44], kind: 'steam', say: 'Steam in', sayAt: 0.1 }, { pts: [[19.4, 2.7, 1.5], [21.4, 2.9, 1.8], [24.4, 3.3, 1.9]], kind: 'steam' }, { spin: [17.6, 1.5, 0], r: 2.3, sweep: 2.6, kind: 'turn' }],
  out: [{ pts: [[14.4, 2.6, -1], [14.2, 2.2, -4.2], [14.2, 1.2, -6.4]], kind: 'power', say: 'Electricity', sayAt: 0.3 }, { pts: [[14.4, 1.6, -8], [15.6, 5.4, -11], [17.2, 9.6, -15]], kind: 'power', say: 'To the grid', sayAt: 0.8 }],
  cool: [{ pts: [[22.5, 0.6, -2], [27, 1.4, -6], [32, 1.2, -9]], kind: 'gas', say: 'Warm water', sayAt: 0.3 }, { pts: [[35, -2, 2], [29.5, -3, 5], [23.5, -2.4, 4]], kind: 'water', say: 'Cool water', sayAt: 0.6 }, { pts: [[38, 15, -9], [38, 19.5, -9], [38.8, 25, -9]], kind: 'cool', say: 'Warm, moist air' }],
};
