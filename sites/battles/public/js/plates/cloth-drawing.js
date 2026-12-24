// Ayacucho as an Andean cloth. Every shape is stepped, because on a loom a line can only climb thread by thread. One
// letter is one crossing of the threads.
export const DYE = { k: [0.10, 0.06, 0.07], r: [0.70, 0.09, 0.12], c: [0.86, 0.18, 0.16], p: [0.86, 0.22, 0.42], o: [0.93, 0.45, 0.10], y: [0.96, 0.72, 0.17], g: [0.20, 0.42, 0.17], l: [0.47, 0.60, 0.20], t: [0.05, 0.42, 0.45], b: [0.10, 0.20, 0.50], s: [0.27, 0.53, 0.76], w: [0.95, 0.90, 0.78], n: [0.42, 0.22, 0.12], v: [0.36, 0.13, 0.37], h: [0.72, 0.42, 0.25] };

const FOOT = ['...kkk....', '..kkkkk...', '...hhh....', '...hhh...k', '...hhh..k.', '..bbbbbk..', '.bbwbwbkk.', '.b.bwbkbb.', '.w.bbbk.w.', '...yky....', '...www....', '...w.w....', '...w.w....', '..kk.kk...'];
const FOOT_B = [...FOOT.slice(0, 11), '..ww.ww...', '..w...w...', '.kk..kk...'];
const LANCER = ['..................k', '......rr.........kk', '.....rrr........k.y', '.....hh........k...', '.....hh.......k....', '....rrr......k.....', '....ryrrwwwwk..k...', '....rrr....k..kkk..', '....rrr...k..nnkn..', '.k..yyy..k..nnnnnn.', '.kknnwwnnnnnnnn.nn.', '.k.nnwwnnnnnnn.....', '.k.nnkknnnnnnn.....', '..nnnnnnnnnnnn.....', '..nn.......nnn.....', '.nn.........nn.....', '.n...........nn....', '.kk...........kk...'];
const LANCER_B = [...LANCER.slice(0, 14), '...nn......nn......', '....nn....nn.......', '.....n...nn........', '.....kk..kk........'];
const LLAMA = ['.......w.w', '.......www', '.......wkw', '.......www', '.......ww.', 'w......ww.', 'wwwwwwwww.', '.wprprpww.', '.wrprprww.', '.wwwwwwww.', '..w.w.w.w.', '..w.w.w.w.', '..k.k.k.k.'];
const CONDOR = ['k.........................k', 'kk.......................kk', '.kkk........kkk........kkk.', '.kkkkk.....kkwkk.....kkkkk.', '..kkwkkkk..kwwwk..kkkkwkk..', '...kkwkwkkkkkkkkkkkwkwkk...', '.....kkwkwkkkkkkkwkwkk.....', '........kkkkkkkkkkk........', '............kkk............', '...........kkkkk...........', '..........kk.k.kk..........'];

/** The picture as a grid of letters, `cols` by `rows`, at time t. */
export function pattern(cols, rows, t) {
  const grid = Array.from({ length: rows }, () => new Array(cols).fill('b')), wide = cols > 120;
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < cols && y >= 0 && y < rows) grid[y][x] = c; };
  const stamp = (art, x, y, { flip = false, swap = {} } = {}) => art.forEach((line, v) => [...line].forEach((c, u) => { if (c !== '.') put(x + (flip ? line.length - 1 - u : u), y + v, swap[c] ?? c); }));
  // Sky in bands, with the stepped sun.
  const horizon = Math.round(rows * 0.60), beat = Math.floor(Math.max(0, t - 7.4) * 5);
  for (let y = 0; y < horizon; y++) for (let x = 0; x < cols; x++) grid[y][x] = y < 2 ? 'k' : y < 3 ? 'y' : y < 4 ? 'r' : (y > horizon * 0.62 && (y + Math.floor(x / 2)) % 9 === 0 ? 's' : 'b');
  const sx = Math.round(cols * (wide ? 0.32 : 0.3)), sy = Math.round(rows * 0.27);
  for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) { const d = Math.max(Math.abs(x), Math.abs(y)) + Math.min(Math.abs(x), Math.abs(y)) * 0.5, m = Math.abs(x) + Math.abs(y); if (m > 16 || d > 12) continue; put(sx + x, sy + y, d < 3 ? 'r' : d < 5 ? 'y' : d < 7 ? 'o' : d < 8.5 ? 'y' : (x + y) % 2 === 0 ? 'o' : 'b'); }
  // Peaks: stepped, one inside another, each with a snow cap.
  const peak = (mx, top, base, inks) => { for (let y = top; y < base; y++) { const half = Math.floor((y - top) / 2) * 2 + 1; for (let x = -half; x <= half; x++) { const deep = Math.floor((half - Math.abs(x)) / 3); put(mx + x, y, y - top < 5 ? 'w' : inks[deep % inks.length]); } } };
  const peaks = wide ? [[8, 0.36, 'vp'], [30, 0.28, 'tl'], [cols * 0.45, 0.34, 'vr'], [cols * 0.60, 0.25, 'to']] : [[6, 0.34, 'vp'], [cols * 0.52, 0.30, 'to']];
  for (const [mx, top, inks] of peaks) peak(Math.round(mx), Math.round(rows * top), horizon, [...inks, ...(inks + 'k')]);
  // The plain, and the long stepped slope of Condorcunca on the right.
  for (let y = horizon; y < rows; y++) for (let x = 0; x < cols; x++) grid[y][x] = (y - horizon) % 11 === 0 ? 'l' : 'g';
  const foot = Math.round(cols * (wide ? 0.56 : 0.5)), rise = wide ? 0.55 : 0.9, slope = (x) => Math.round(rows * 0.80 - Math.floor(Math.max(0, x - foot) * rise / 3) * 3);
  for (let x = foot; x < cols; x++) for (let y = Math.max(5, slope(x)); y < rows * 0.86; y++) { const d = y - slope(x); put(x, y, d < 1 ? 'y' : d < 3 ? 'o' : (Math.floor(d / 3) + Math.floor(x / 3)) % 4 === 0 ? 'r' : 'n'); }
  if (wide) stamp(CONDOR, Math.round(cols * 0.62) + (beat % 40 < 20 ? 0 : 1), 7);
  // Those coming down the slope have not yet formed up; once struck they turn and climb back.
  const rout = Math.max(0, beat - 9), men = wide ? [0.66, 0.735, 0.81, 0.885, 0.955] : [0.68, 0.86];
  men.forEach((u, i) => { const back = Math.max(0, rout - i * 2), x = Math.round(cols * u) + back - Math.max(0, Math.min(3, beat - i)), y = slope(x + 5) - 14; stamp((back + i) % 2 ? FOOT_B : FOOT, x, y, { flip: back === 0, swap: { b: 'w', w: 'r', k: 'k', y: 'b' } }); });
  // The lancers and the line that struck them.
  const go = Math.min(wide ? 26 : 10, beat), ground = Math.round(rows * 0.88);
  const riders = wide ? [[0.40, 0], [0.27, 1]] : [[0.12, 0]]; riders.forEach(([u, k]) => stamp((beat + k) % 2 && go < (wide ? 26 : 10) ? LANCER_B : LANCER, Math.round(cols * u) + go, ground - 18 + k * 1, k ? { swap: { n: 'w', r: 'c' } } : {}));
  if (wide) { for (let i = 0; i < 4; i++) stamp((beat + i) % 2 && go < 26 ? FOOT_B : FOOT, Math.round(cols * 0.05) + i * 11 + Math.floor(go * 0.6), ground - 14, {}); }
  // A border of stepped hooks along the foot.
  const edge = Math.round(rows * 0.9); for (let y = edge; y < rows; y++) for (let x = 0; x < cols; x++) { const v = y - edge, m = ((x % 12) + 12) % 12; grid[y][x] = v === 0 ? 'k' : v === 1 ? 'y' : m < 6 ? (v - 2 > m ? 'r' : 'o') : (v - 2 > 11 - m ? 'r' : 'k'); }
  return grid;
}
