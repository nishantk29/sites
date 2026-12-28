// Words and small sums shared by every kind of answer.
import { SHORT } from './read.js';
import { seasonName } from './league.js';

export const sn = seasonName;
export const count = (n, one, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const pct = (x) => Math.round(x * 100);
export const fix = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('en-GB', { maximumFractionDigits: d });
export const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const namer = (L) => (t) => SHORT[L.teams[t]] || L.teams[t];
export const range = (from, to) => (from === to ? `in ${sn(from)}` : `from ${sn(from)} to ${sn(to)}`);
const TIMES = ['never', 'once', 'twice'];
export const times = (n) => TIMES[n] || `${n} times`;

// A chance in words. The forecast never says never: 10,000 seasons cannot rule anything out.
export function chance(p) {
  if (p < 0.001) return 'fewer than 1 time in 1,000';
  if (p < 0.01) return `about ${Math.round(p * 1000)} ${Math.round(p * 1000) === 1 ? 'time' : 'times'} in 1,000`;
  if (p > 0.999) return 'more than 999 times in 1,000';
  if (p > 0.99) return `about ${Math.round(p * 1000)} times in 1,000`;
  return `${pct(p)} times in 100`;
}
// Where the ball sits: 0 is well short of the line, 1 is well over it. Between a quarter and three quarters it depends.
// It goes by the whole number the reader is shown, so "75 times in 100" never gets two different answers.
export const byChance = (p) => (pct(p) >= 75 ? 'yes' : pct(p) <= 25 ? 'no' : 'depends');
export const byFact = (ok) => (ok ? 'yes' : 'no');

export function answer(a) {
  const [lo, hi, usual] = { yes: [0.62, 1, 1], no: [0, 0.38, 0], depends: [0.42, 0.58, 0.5], unsure: [0.5, 0.5, 0.5] }[a.verdict];
  return { charts: [], facts: [], terms: [], tries: [], read: '', ...a, x: Math.min(hi, Math.max(lo, a.x ?? usual)) };
}
