// A whole night squeezed into a short list, to save it and to send it to other phones. unpack(f, pack(s)) is the same
// night to a hundredth of a tile, and plays on the same way.
import { begin } from './step.js';

const WHO = ['at', 'd', 'face', 'p', 'v', 'wait'], CLEANER = [...WHO, 'want', 'state', 'sheet', 'safe', 'stun', 'run', 'held', 'polished', 'freed'], EXHIBIT = [...WHO, 'sleep', 'cover', 'mode', 'dash', 'still', 'bones'];
const NIGHT = ['t', 'seed', 'brisk', 'coats', 'state', 'over', 'keys', 'used', 'broken', 'locked', 'left', 'lamp', 'lampT', 'angry'];
const short = (v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10000) / 10000 : v ?? 0);
const take = (o, keys) => keys.map((k) => short(o[k])), give = (o, keys, list) => { keys.forEach((k, i) => { o[k] = list[i]; }); return o; };

export function pack(f, s) {
  let shine = '';
  for (let k = 0; k < f.polish.length; k += 3) shine += String.fromCharCode(48 + s.shine[f.polish[k]] + 3 * (s.shine[f.polish[k + 1]] || 0) + 9 * (s.shine[f.polish[k + 2]] || 0));
  return [f.id, take(s, NIGHT), shine, s.sheets.join(''), s.vases.join(''), s.known.join(''), [s.lost.state, s.lost.t], s.cleaners.map((c) => take(c, CLEANER)), s.exhibits.map((e) => [...take(e, EXHIBIT), e.trail])];
}
export function unpack(f, data) {
  const [id, night, shine, sheets, vases, known, lost, cleaners, exhibits] = data;
  if (id !== f.id || exhibits.length !== f.exhibits.length) return null;
  const s = begin(f, { cleaners: cleaners.length }); give(s, NIGHT, night);
  f.polish.forEach((i, k) => { s.shine[i] = Math.floor((shine.charCodeAt(Math.floor(k / 3)) - 48) / 3 ** (k % 3)) % 3; });
  s.sheets = [...sheets].map(Number); s.vases = [...vases].map(Number); s.known = [...known].map(Number); s.lost = { state: lost[0], t: lost[1] };
  s.cleaners.forEach((c, n) => give(c, CLEANER, cleaners[n]));
  s.exhibits.forEach((e, n) => { give(e, EXHIBIT, exhibits[n]); e.trail = exhibits[n].at(-1).slice(); });
  return s;
}
