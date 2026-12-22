// Sorts the machine's triangles into the pieces that move on their own: what spins, what lifts off, and where each
// piece goes when the machine comes apart. Geometry comes from the shared builder in ../../film/src/scene.js.
import { M, NCAN, TAU, tipR, buildScene } from '../../film/src/scene.js';

const CASE = new Set([M.PAINT, M.CUT, M.INNER, M.HOTMETAL]);

function rotorPart(x) {
  if (x < -6) return 'gen';
  if (x < -2.7) return 'shaft';
  if (x < 1.55) return 'comp';
  if (x < 3.9) return 'shaft';
  return 'turb';
}
function stillPart(m, x, y) {
  if (m === M.WIRE || m === M.PYLON) return null; // the power line outside: not part of the machine
  if (m === M.CONCRETE) return 'base';
  if (m === M.BUS || m === M.PORCELAIN || x < -14.6) return 'grid';
  if (m === M.FUELPIPE) return 'fuel';
  if (m === M.CLAD || m === M.FILTER) return x > 9 ? 'exhaust' : 'inlet';
  if (y < -2.1) return 'base';
  if ((m === M.GALV || m === M.STEEL || m === M.YELLOW) && y > 2.6) return x > 6 ? 'exhaust' : 'inlet';
  if (x < -6) return 'gen';
  if (x < -2.75) return 'inlet';
  if (x < 1.5) return 'comp';
  if (x < 3.98) return 'comb';
  if (x < 6.45) return 'turb';
  return 'exhaust';
}
const sector = (y, z) => Math.floor((((Math.atan2(z, y) % TAU) + TAU) % TAU) / TAU * NCAN);

// Returns [{ part, layer: 'rotor' | 'case' | 'cover' | 'core' | 'can', sector, groups: Map(material -> [floats]) }]
export function buildParts(opt) {
  const scene = buildScene(opt), chunks = new Map();
  const put = (part, layer, sec, m, data, i) => {
    const key = part + '|' + layer + '|' + sec;
    let c = chunks.get(key);
    if (!c) chunks.set(key, (c = { part, layer, sector: sec, groups: new Map() }));
    let g = c.groups.get(m);
    if (!g) c.groups.set(m, (g = []));
    for (let k = i; k < i + 21; k += 7) g.push(data[k], data[k + 1], data[k + 2], data[k + 3], data[k + 4], data[k + 5]);
  };
  for (const body of ['fix', 'rot', 'cov']) {
    const d = scene[body];
    for (let i = 0; i < d.length; i += 21) {
      const x = (d[i] + d[i + 7] + d[i + 14]) / 3, y = (d[i + 1] + d[i + 8] + d[i + 15]) / 3, z = (d[i + 2] + d[i + 9] + d[i + 16]) / 3, m = d[i + 6], r = Math.hypot(y, z);
      if (body === 'rot') { put(rotorPart(x), 'rotor', -1, m, d, i); continue; }
      const part = stillPart(m, x, body === 'cov' ? 0 : y);
      if (!part) continue;
      if (body === 'cov') { put(part, 'cover', -1, m, d, i); continue; }
      if (part === 'comb' && r > 1.05 && (m === M.LINER || m === M.STEEL || m === M.INNER || m === M.GALV) && r < 2.45 && x > 1.4 && x < 4.05) { put('comb', 'can', sector(y, z), m, d, i); continue; }
      const shell = CASE.has(m) && ((part === 'comp' && r > tipR(x) - 0.02) || (part === 'turb' && r > tipR(x) - 0.02) || (part === 'comb' && r > 1.3) || (part === 'exhaust' && x < 9.45 && r > 1.6) || (part === 'gen' && r > 1.8));
      put(part, shell ? 'case' : 'core', -1, m, d, i);
    }
  }
  return [...chunks.values()];
}
