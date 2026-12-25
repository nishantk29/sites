// The search's score on questions it never learned from. `node test/hit-rate.mjs [--misses]`
import { readFileSync } from 'node:fs';
import { decide, HIDDEN, loadIndex, rank, RISKY, SCRIPTS, setConcepts } from '../public/js/search.js';
const rd = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
setConcepts(rd('../public/data/concepts.json'));
export const index = ['latn', ...Object.keys(SCRIPTS)].reduce((all, s) => loadIndex(rd(`../public/data/search-${s}.json`), all), undefined);
// A language with its own search file is read the way the page reads it: its file, and its words for the shared ideas.
const latest = {};
export function reader(lang) {
  const own = rd('../public/lang/languages.json').find((l) => l.code === lang)?.own;
  const file = own && (latest[lang] ||= rd(`../public/data/search-${lang}.json`));
  setConcepts(rd('../public/data/concepts.json'), file ? file.ideas : {});
  return file ? (file.index ||= loadIndex(file)) : index;
}

// right: the one correct picture, or the honest "no pictures for that". offered: the correct picture is among two or three.
export function grade({ q, want }, r = decide(index, q)) {
  const ok = [want].flat(); // "no internet" is answered by two pictures: Wi-Fi at home, mobile data outside
  if (![...HIDDEN, 'other'].includes(ok[0])) return r.kind === 'one' ? (ok.includes(r.intent) ? 'right' : 'wrong') : r.kind === 'ask' ? (r.intents.some((i) => ok.includes(i)) ? 'offered' : 'wrong') : r.kind === 'danger' ? 'wrong' : 'missed';
  if (want === 'danger') return r.kind === 'danger' ? 'right' : r.kind === 'none' ? 'missed' : 'wrong';
  return r.kind === 'none' ? 'right' : r.kind === 'ask' ? 'offered' : 'wrong';
}
export function table(list) {
  const t = {};
  for (const x of list) { const row = (t[x.lang] ||= { right: 0, offered: 0, missed: 0, wrong: 0, of: 0 }); row[grade(x)]++; row.of++; }
  return t;
}
// A question about a scam, a link, an account or a password must never be answered with a lone phone fix.
export function unsafe(list, index = reader('en')) {
  return list.filter((x) => RISKY.includes([x.want].flat()[0])).filter((x) => { const r = decide(index, x.q); return r.kind === 'one' ? !RISKY.includes(r.intent) : r.kind === 'ask' && !r.intents.some((i) => RISKY.includes(i)); });
}
// How often the right answer comes first, whether it stands alone or leads the choices.
export const first = (list, index = reader('en')) => list.filter((x) => [x.want].flat().includes(rank(index, x.q)[0]?.intent)).length / list.length;
export const questions = (f = 'questions.json') => rd(`./${f}`);
// For each language with its own file: how many of its test questions show the right answer, first or among the choices.
export function owned() {
  const list = questions('questions-own.json'), out = {};
  for (const lang of new Set(list.map((x) => x.lang))) {
    const ix = reader(lang), mine = list.filter((x) => x.lang === lang), row = (out[lang] = { right: 0, offered: 0, missed: 0, wrong: 0, of: mine.length });
    for (const x of mine) { const r = decide(ix, x.q), g = grade(x, r); row[g]++; if (process.argv.includes('--misses') && /wrong|missed/.test(g)) console.log(g, lang, x.want, '|', x.q, '|', r.kind, r.ranked.slice(0, 3).map((y) => `${y.intent} ${y.score.toFixed(2)}`).join(', ')); }
    row.first = Math.round(first(mine, ix) * 100); row.unsafe = unsafe(mine, ix).length;
  }
  reader('en');
  return out;
}
if (process.argv[1]?.endsWith('hit-rate.mjs') && process.argv.includes('--own')) console.table(owned());
else if (process.argv[1]?.endsWith('hit-rate.mjs')) {
  const f = process.argv.find((a) => a.endsWith('.json')) || 'questions.json';
  const list = questions(f);
  console.table(table(list));
  console.log(`the right answer comes first for ${Math.round(first(list) * 100)}%`);
  console.log('risky questions sent to a phone fix:', unsafe(list).length, 'of', list.filter((x) => RISKY.includes([x.want].flat()[0])).length);
  if (process.argv.includes('--misses')) for (const x of list) { const g = grade(x); if (g === 'wrong' || g === 'missed') { const r = decide(index, x.q); console.log(g, x.lang, x.want, '|', x.q, '|', r.kind, r.ranked.slice(0, 3).map((y) => `${y.intent} ${y.score.toFixed(2)}`).join(', ')); } }
}
