// The solar farm's arrows, one list per step (see arrows.js).
const sun = (x, z) => ({ pts: [[x + 4, 11, z + 1.6], [x + 2.2, 6.4, z + 0.8], [x + 0.4, 1.4, z]], kind: 'sun' });
export const ARROWS = {
  whole: [{ ...sun(-1.8, -4), say: 'Sunlight', sayAt: 0.15 }, { on: 1, u: [0.3, 0.97], s: { f: 0.3 }, kind: 'power', say: 'Electricity', sayAt: 0.4 }],
  shine: [{ ...sun(-7.2, -5), say: 'Sunlight', sayAt: 0.15 }, sun(-1.8, -3), sun(3.6, -6)],
  dc: [{ pts: [[13.6, 7.6, 9.6], [12.2, 4.6, 8.4], [10.9, 1.8, 7.4]], kind: 'sun', say: 'Sunlight', sayAt: 0.1 }, { on: 1, u: [0.12, 0.72], s: { f: 0.8 }, kind: 'power', say: 'One way: DC', sayAt: 0.4 }],
  ac: [{ on: 1, u: [0.72, 0.99], s: { f: 0.8 }, kind: 'power', say: 'DC in', sayAt: 0.3 }, { pts: [[19.2, -0.6, 0.4], [20.4, -1.6, 0.3], [21.6, -2.3, -0.6]], kind: 'power', say: 'AC out', sayAt: 0.7 }],
  volt: [{ on: 2, u: [0.12, 1], s: {}, kind: 'power', say: 'Low voltage in', sayAt: 0.3 }, { pts: [[23, 1.4, -8.4], [23, 4.2, -10], [23, 5.4, -14]], kind: 'power', say: 'High voltage out', sayAt: 0.7 }],
  grid: [{ pts: [[23, 1.4, -8.4], [23, 5, -11], [23, 6, -24]], kind: 'power', say: 'Electricity' }],
};
