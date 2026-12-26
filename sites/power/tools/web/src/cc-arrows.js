// The combined cycle plant's arrows, one list per step (see arrows.js). Flow 0 is the gas, flow 1 the water and steam.
export const ARROWS = {
  whole: [{ on: 0, u: [0.01, 0.125], kind: 'air', say: 'Air in' }, { on: 0, u: [0.945, 1], kind: 'cool', say: 'Cooler gas out' }],
  gas: [{ pts: [[-2.8, 1.2, 1.2], [-0.6, 1.1, 1.2], [1.3, 1.0, 1.2]], kind: 'air', say: 'Air' }, { pts: [[1.8, 1.4, 1.6], [4.2, 1.2, 1.5], [8.6, 1.0, 1.4]], kind: 'gas', say: 'Hot gas', sayAt: 0.85 }],
  heat: [{ pts: [[7.5, 0.6, 2.8], [12, 1.6, 3.1], [16.5, 3, 3.1]], kind: 'gas', say: 'Hot gas in', sayAt: 0.1 }, { pts: [[17.5, 3.1, 3.1], [22, 3.2, 3.1], [27.5, 4.6, 2.2]], kind: 'cool', say: 'Cooler gas out', sayAt: 0.8 }],
  boil: [{ pts: [[18.5, 5.4, 2.8], [18.5, 7.4, 2.8], [18.5, 9.4, 2.8]], kind: 'water', say: 'Water rises and boils', sayAt: 0.1 }, { on: 1, u: [0.262, 0.44], kind: 'steam', say: 'Steam to the turbine', sayAt: 0.75 }],
  steam: [{ on: 1, u: [0.45, 0.5], kind: 'steam', say: 'Steam in', sayAt: 0.1 }, { pts: [[24.2, 2.6, 9], [26, 2.9, 9.2], [29.4, 3.3, 9.3]], kind: 'steam' }, { spin: [22.6, 1.5, 7.6], r: 1.1, kind: 'turn' }],
  cool: [{ pts: [[27.6, 1.0, 9.4], [27.6, -0.6, 9.6], [27.6, -2, 9.6]], kind: 'steam', say: 'Used steam', sayAt: 0.1 }, { on: 1, u: [0.805, 0.97], kind: 'water', say: 'Water goes back', sayAt: 0.4 }],
  out: [{ pts: [[-8, 3.6, 1], [-13, 4.4, 0.6], [-17.6, 3.8, -0.4]], kind: 'power', say: 'To the grid', sayAt: 0.5 }],
};
