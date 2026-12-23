// What the two gas machines share: how each metal of the gas turbine looks, which ones glow, and where its flames sit.
import { M, NCAN, CAN, canTh } from '../../film/src/scene.js';

// colour, metalness, roughness
export const LOOK = {
  [M.PAINT]: [0x8796a8, 0.6, 0.38], [M.CUT]: [0xd89237, 0.35, 0.45], [M.INNER]: [0x454d58, 0.75, 0.42], [M.CBLADE]: [0xd5dde6, 1, 0.24],
  [M.CVANE]: [0x8f9aa8, 1, 0.38], [M.DRUM]: [0x5d6673, 1, 0.34], [M.SHAFT]: [0xc3cad3, 1, 0.2], [M.TBLADE]: [0xe0a05e, 1, 0.3],
  [M.TVANE]: [0xa4744c, 1, 0.4], [M.LINER]: [0xb29170, 0.95, 0.32], [M.COPPER]: [0xe0854a, 1, 0.28], [M.GENPAINT]: [0x2f6b7a, 0.45, 0.4],
  [M.CORE]: [0x343a43, 0.85, 0.48], [M.STEEL]: [0x6f7884, 0.85, 0.42], [M.GALV]: [0xaab3bb, 0.9, 0.38], [M.FILTER]: [0x9b968a, 0, 0.9],
  [M.YELLOW]: [0xd8a829, 0.25, 0.48], [M.PORCELAIN]: [0x8c4a34, 0.1, 0.22], [M.CONCRETE]: [0x77746c, 0, 0.95], [M.CLAD]: [0xb4bbc2, 0.45, 0.5],
  [M.HOTMETAL]: [0x70503f, 0.75, 0.5], [M.BUS]: [0xcd7a3e, 1, 0.34], [M.TDISC]: [0x756963, 1, 0.34], [M.FUELPIPE]: [0xdcac2c, 0.45, 0.38],
};
// painted parts get a clear coat on larger screens
export const COATED = new Set([M.PAINT, M.GENPAINT, M.YELLOW, M.FUELPIPE, M.PORCELAIN]);
// how strongly each metal glows once the burners are lit
export const HEAT = { [M.LINER]: 0.5, [M.TVANE]: 0.34, [M.TBLADE]: 0.26, [M.HOTMETAL]: 0.14, [M.TDISC]: 0.08 };

// in each combustor can a blue-white core at the burner, turning yellow and then orange towards the turbine
const FLAME = [[0.16, 0x9cc2ff, 0.5], [0.5, 0xfff0c4, 0.78], [0.86, 0xff8a2e, 0.95]]; // how far along the can, colour, size
export function canFlames() {
  const out = [];
  for (let i = 0; i < NCAN; i++) {
    const th = canTh(i);
    FLAME.forEach(([f, hex, size], j) => {
      const x = CAN.ax + (CAN.bx - CAN.ax) * f, r = CAN.ar + (CAN.br - CAN.ar) * f;
      out.push({ at: [x, r * Math.cos(th), r * Math.sin(th)], hex, size, phase: i * 1.7 + j * 2.3 });
    });
  }
  return out;
}
