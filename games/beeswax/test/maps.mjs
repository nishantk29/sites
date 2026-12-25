// What a floor has to be before anyone plays it: joined up, no dead ends, no open squares.
import { beside, LANE, VASE, WALL, MIRROR } from '../public/js/core/floor.js';
export function faults(f) {
  const out = [], soft = (i) => ![WALL, VASE, MIRROR].includes(f.cell[i]);
  const xy = (i) => `${i % f.w},${Math.floor(i / f.w)}`;
  const seen = new Set([f.starts[0]]), list = [f.starts[0]];
  for (const i of list) { const to = [0, 1, 2, 3].map((d) => beside(f, i, d)).filter(soft); if (f.lift[i] >= 0) to.push(f.lift[i]); for (const j of to) if (!seen.has(j)) { seen.add(j); list.push(j); } }
  for (const i of f.polish) {
    if (!seen.has(i)) out.push(`cut off ${xy(i)}`);
    const n = [0, 1, 2, 3].filter((d) => soft(beside(f, i, d))).length;
    if (n < 2 && f.lift[i] < 0) out.push(`dead end ${xy(i)}`);
    if ([0, 1].every((d) => soft(beside(f, i, d))) && soft(beside(f, beside(f, i, 0), 1))) out.push(`open square ${xy(i)}`);
  }
  if (f.starts.length !== 4) out.push(`${f.starts.length} starts`);
  if (f.lost < 0) out.push('no lost property');
  return out;
}
