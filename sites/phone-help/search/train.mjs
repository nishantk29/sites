// Teaches the search: reads the example questions beside this file and writes public/data/search-*.json.
//   node search/train.mjs --own es  only one language marked "own" in languages.json: English and search/own/es.json together
//   node search/train.mjs          learn from every example and write the file (about two minutes)
//   node search/train.mjs --check  hide a fifth of the questions at a time, to choose the limits in search.js without
//                                  looking at test/questions.json, which nothing here ever reads
import { readFileSync, writeFileSync } from 'node:fs';
import { decide, features, LIMITS, loadIndex, SCRIPTS, scriptOf, setConcepts } from '../public/js/search.js';

const at = (p) => new URL(p, import.meta.url);
const rd = (p) => JSON.parse(readFileSync(at(p)));
setConcepts(rd('../public/data/concepts.json'));
const phrases = rd('phrases.json');
const names = Object.keys(phrases);
const own = process.argv.includes('--own') && process.argv.at(-1);
// "No internet" belongs to two problems, so it teaches both. "other" is everything with no name here, and teaches nothing.
const examples = names.flatMap((n) => Object.values(phrases[n]).flat().map((q) => ({ q, want: [n] })));
const asked = [1, 2, 3, 4].flatMap((i) => rd(`questions-${i}.json`)).map((x) => ({ ...x, want: [x.want].flat() }));

export function learn(list, { rounds = 250, step = 0.3, shrink = 1e-3, sharp = 10, least = 3 } = {}) {
  const docs = list.flatMap(({ q, want }) => want.filter((w) => names.includes(w)).map((w) => ({ f: features(q), y: names.indexOf(w) })));
  const seen = new Map();
  for (const d of docs) for (const k of d.f.keys()) seen.set(k, (seen.get(k) || 0) + 1);
  const kept = [...seen].filter(([, n]) => n > 1).map(([k]) => k); // a piece seen once is noise, and doubles the file
  const id = new Map(kept.map((k, i) => [k, i])), rarity = kept.map((k) => Math.log((docs.length + 1) / (seen.get(k) + 0.5)));
  const K = names.length, size = kept.length * K, count = new Array(K).fill(0);
  for (const d of docs) {
    count[d.y]++;
    d.x = [...d.f].filter(([k]) => id.has(k)).map(([k, v]) => [id.get(k), v * rarity[id.get(k)]]);
    const len = Math.sqrt(d.x.reduce((s, [, v]) => s + v * v, 0)) || 1;
    for (const p of d.x) p[1] /= len;
  }
  // Softmax regression by gradient descent (Adam), every problem counting the same however many examples it has.
  const W = new Float32Array(size), m = new Float32Array(size), v2 = new Float32Array(size), p = new Float64Array(K);
  for (let t = 1; t <= rounds; t++) {
    const G = new Float32Array(size);
    for (const d of docs) {
      p.fill(0);
      for (const [i, v] of d.x) for (let c = 0, o = i * K; c < K; c++) p[c] += v * W[o + c];
      let all = 0; const top = Math.max(...p);
      for (let c = 0; c < K; c++) all += (p[c] = Math.exp(sharp * (p[c] - top)));
      const w = sharp / (count[d.y] * K);
      for (let c = 0; c < K; c++) p[c] = w * (p[c] / all - (c === d.y));
      for (const [i, v] of d.x) for (let c = 0, o = i * K; c < K; c++) G[o + c] += v * p[c];
    }
    const a = 1 - 0.9 ** t, b = 1 - 0.99 ** t, rate = step * (1 - t / (rounds + 1));
    for (let j = 0; j < size; j++) {
      const g = G[j] + shrink * W[j];
      m[j] = 0.9 * m[j] + 0.1 * g; v2[j] = 0.99 * v2[j] + 0.01 * g * g;
      W[j] -= rate * (m[j] / a) / (Math.sqrt(v2[j] / b) + 1e-4);
    }
  }
  // Whole fifths are enough for the weights. Anything under two fifths changes no answer and doubles the file.
  const pieces = kept.map((k, i) => {
    const w = []; for (let c = 0; c < K; c++) { const n = Math.round(W[i * K + c] * sharp * 5); if (Math.abs(n) >= least) w.push(c, n); }
    return `${k}\t${Math.round(rarity[i] * 10)}\t${w.join(' ')}`;
  }).sort();
  return { names, pieces: pieces.join('\n') };
}

// What one language says about each problem: its own phrases, and the title and the question already on the page.
export function spoken(code) {
  const page = rd(`../public/lang/${code}.json`), { phrases: mine } = rd(`own/${code}.json`);
  return names.flatMap((n) => [...mine[n], page[`${n}.name`], page[`ask.q.${n}`]].filter(Boolean).map((q) => ({ q, want: [n] })));
}

if (own) {
  const { ideas } = rd(`own/${own}.json`); setConcepts(rd('../public/data/concepts.json'), ideas);
  const list = [...names.flatMap((n) => phrases[n].en.map((q) => ({ q, want: [n] }))), ...asked.filter((x) => x.lang === 'en'), ...spoken(own)];
  writeFileSync(at(`../public/data/search-${own}.json`), JSON.stringify({ ...learn(list), ideas }) + '\n');
  console.log(`${own}: learned from ${list.length} examples`);
} else if (process.argv.includes('--check')) {
  const { grade } = await import('../test/hit-rate.mjs');
  const folds = [0, 1, 2, 3, 4].filter((f) => !process.env.FOLD || f === +process.env.FOLD);
  const marks = {}, grid = [0.55, 0.65, 0.75].flatMap((sure) => [0.03, 0.05].map((offer) => ({ ...LIMITS, sure, offer })));
  for (const f of folds) {
    const index = loadIndex(learn([...examples, ...asked.filter((_, i) => i % 5 !== f)]));
    for (const x of asked.filter((_, i) => i % 5 === f)) for (const l of grid) {
      const key = `${l.sure} ${l.offer}`, r = decide(index, x.q, l), row = (marks[key] ||= { right: 0, offered: 0, missed: 0, wrong: 0, choices: 0 });
      row[grade({ q: x.q, want: x.want.length > 1 ? x.want : x.want[0] }, r)]++; row.choices += r.intents?.length || 0;
      if (process.argv.includes('--misses') && l.sure === LIMITS.sure && l.offer === LIMITS.offer && /wrong|missed/.test(grade({ q: x.q, want: x.want.length > 1 ? x.want : x.want[0] }, r))) console.log(x.lang, x.want.join(), '|', x.q, '|', r.kind, r.ranked.slice(0, 3).map((y) => `${y.intent} ${y.score.toFixed(2)}`).join(', '));
    }
  }
  console.log(JSON.stringify(marks));
} else if (process.argv[1]?.endsWith('train.mjs')) {
  const { pieces } = learn([...examples, ...asked]), all = pieces.split('\n');
  for (const s of ['latn', ...Object.keys(SCRIPTS)]) {
    const mine = all.filter((l) => scriptOf(l.split('\t')[0]) === s);
    writeFileSync(at(`../public/data/search-${s}.json`), JSON.stringify({ names, pieces: mine.join('\n') }) + '\n');
    console.log(`${s}: ${mine.length} pieces`);
  }
  console.log(`learned from ${examples.length + asked.length} examples`);
}
