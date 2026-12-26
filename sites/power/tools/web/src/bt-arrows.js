// The battery site's arrows, one list per step (see arrows.js). Flow 0 charges, flow 1 sends power out.
const into = { on: 0, u: [0.04, 0.98], s: { f: 0.1 }, kind: 'power' };
const rows = { pts: [[12, -1, 4.5], [7, -1.2, 5], [1.5, -0.6, 4.4]], kind: 'power' }, back = { pts: [[0, -0.8, 4.6], [6, -1.2, 5], [12, -0.6, 3]], kind: 'power' };
const away = { pts: [[14, 3, -1], [17.5, 5, -9], [21, 5.5, -18], [24, 4.5, -27]], kind: 'power' };
export const ARROWS = {
  charge: [{ ...into, say: 'Power in', sayAt: 0.45 }, rows],
  peak: [back, { ...away, say: 'Power out', sayAt: 0.4 }],
  round: [{ ...into, say: '100 MWh went in', sayAt: 0.4 }, { ...away, say: 'About 82 came out', sayAt: 0.5 }],
};
