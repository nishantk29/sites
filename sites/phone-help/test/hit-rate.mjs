// The search's score on questions it never learned from. `node test/hit-rate.mjs [--misses]`
import { readFileSync } from 'node:fs';
import { decide, loadIndex, RISKY, setConcepts, SHOWN } from '../public/js/search.js';
const rd = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
setConcepts(rd('../public/data/concepts.json'));
const index = loadIndex(rd('../public/data/search.json'));

// right: the one correct picture, or the honest "no pictures for that". offered: the correct picture is among two or three.
export function grade({ q, want }, r = decide(index, q)) {
  const ok = [want].flat(); // "no internet" is answered by two pictures: Wi-Fi at home, mobile data outside
  if (SHOWN.includes(ok[0])) return r.kind === 'one' ? (ok.includes(r.intent) ? 'right' : 'wrong') : r.kind === 'ask' ? (r.intents.some((i) => ok.includes(i)) ? 'offered' : 'wrong') : r.kind === 'danger' ? 'wrong' : 'missed';
  if (want === 'danger') return r.kind === 'danger' ? 'right' : r.kind === 'none' ? 'missed' : 'wrong';
  return r.kind === 'none' ? 'right' : r.kind === 'ask' ? 'offered' : 'wrong';
}
export function table(list) {
  const t = {};
  for (const x of list) { const row = (t[x.lang] ||= { right: 0, offered: 0, missed: 0, wrong: 0, of: 0 }); row[grade(x)]++; row.of++; }
  return t;
}
// A question about a scam, a link, an account or a password must never be answered with a lone phone fix.
export function unsafe(list) {
  return list.filter((x) => RISKY.includes(x.want)).filter((x) => { const r = decide(index, x.q); return r.kind === 'one' ? !RISKY.includes(r.intent) : r.kind === 'ask' && !r.intents.some((i) => RISKY.includes(i)); });
}
export const questions = (f = 'questions.json') => rd(`./${f}`);
if (process.argv[1]?.endsWith('hit-rate.mjs')) {
  const f = process.argv.find((a) => a.endsWith('.json')) || 'questions.json';
  const list = questions(f);
  console.table(table(list));
  console.log('risky questions sent to a phone fix:', unsafe(list).length, 'of', list.filter((x) => RISKY.includes(x.want)).length);
  if (process.argv.includes('--misses')) for (const x of list) { const g = grade(x); if (g === 'wrong' || g === 'missed') { const r = decide(index, x.q); console.log(g, x.lang, x.want, '|', x.q, '|', r.kind, r.ranked.slice(0, 3).map((y) => `${y.intent} ${y.score.toFixed(2)}`).join(', ')); } }
}
