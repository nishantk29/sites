// Asks the plain files and the database search the same questions over the real list (data/library), to prove the files
// match today's search and to count what they add (typos, plain words). Read-only; no network.
// Usage: node import/compare-real.mjs data/library
import { linesFromDir, shardsFrom } from './build-files.mjs';
import { findInFiles, findNearInFiles, findTypo, findByWords, wordsQuery } from '../src/lib/files.js';
import { findInLibrary, findNear } from '../src/lib/library.js';

const lines = linesFromDir(process.argv[2]);
const R = lines.map((l) => l.split('\t'));
const idOf = (c) => `${c[2]}/${c[4]}|${c[6]}|${c[8]}`;
const byKey = R.map((c, i) => [c[4], idOf(c), i]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
const shards = shardsFrom(lines);
const load = async (s) => shards.get(s) ?? [];
const kindName = { 'user-manual': 'user manual', 'service-manual': 'service and repair' };
const lo = (k) => { let a = 0, b = byKey.length; while (a < b) { const m = (a + b) >> 1; if (byKey[m][0] < k) a = m + 1; else b = m; } return a; };
const db = { prepare: () => ({ bind: (key, hi, brand, limit) => ({ all: async () => {
  const out = [];
  for (let i = lo(key); i < byKey.length && byKey[i][0] < hi && out.length < (limit ?? 100); i += 1) {
    const c = R[byKey[i][2]];
    if (!brand || c[2] === brand) out.push({ brand: c[1], model: c[3], kind: c[6], title: `${c[1]} ${c[3]}`, source: c[8], url: c[9] });
  }
  return { results: out };
} }) }) };
const sig = (rows) => rows.map((r) => [r.brand, r.model, r.kind, r.url].join('|')).join('\n');

let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
const sample = Array.from({ length: 600 }, () => R[rnd(R.length)]);
let same = 0, diff = 0, nearSame = 0, nearN = 0, typoDb = 0, typoFiles = 0, typoN = 0;
const shown = [];
for (const c of sample) {
  const q = `${c[1]} ${c[3]}`;
  const a = sig(await findInFiles(load, q)), b = sig(await findInLibrary(db, q));
  if (a === b) same += 1; else { diff += 1; if (shown.length < 3) shown.push(['EXACT', q]); }
  // half typed
  const half = `${c[1]} ${c[3].slice(0, Math.max(3, c[3].length - 2))}x`;
  const n1 = await findNearInFiles(load, half), n2 = await findNear(db, half); nearN += 1;
  if (sig(n1.rows) === sig(n2.rows)) nearSame += 1; else if (shown.length < 6) shown.push(['NEAR', half]);
  // one wrong letter in the middle
  const key = c[4]; if (key.length >= 5) {
    const i = 2 + rnd(key.length - 3); const bad = key.slice(0, i) + (key[i] === 'q' ? 'z' : 'q') + key.slice(i + 1);
    const tq = `${c[1]} ${bad}`; typoN += 1;
    if ((await findInLibrary(db, tq)).length || (await findNear(db, tq)).rows.length) typoDb += 1;
    if ((await findInFiles(load, tq)).length || (await findNearInFiles(load, tq)).rows.length || (await findTypo(load, tq)).rows.length) typoFiles += 1;
  }
}
console.log(`exact and prefix searches: ${same}/${sample.length} identical, ${diff} different`);
console.log(`half-typed searches: ${nearSame}/${nearN} identical`);
console.log(`one wrong letter: database answers ${typoDb}/${typoN}, files answer ${typoFiles}/${typoN}`);
if (shown.length) console.log('differences', JSON.stringify(shown));
const brandKinds = new Map();
for (const [f, rows] of shards) for (const r of rows) brandKinds.set(`${r[1]}/${r[4]}`, (brandKinds.get(`${r[1]}/${r[4]}`) ?? 0) + 1);
const dev = new Map(R.map((c) => [`${c[4]}|${c[9]}`, c[10] || 'other']));
const bk = new Map();
for (const rows of shards.values()) for (const r of rows) { const k = `${r[1]}/${dev.get(`${r[0]}|${r[6]}`)}`; if (!bk.has(k)) bk.set(k, []); bk.get(k).push(r); }
const loadBK = async (brand, kind) => bk.get(`${brand}/${kind}`) ?? [];
for (const q of ['lg washer', 'samsung tv manual', 'sony camera', 'toyota rav4 2008', 'honda civic', 'whirlpool dishwasher', 'roland tr808', 'roland tr 808 service manual', 'toyata rav4', 'wm3400cw', 'lg wm3400']) {
  const words = wordsQuery(q);
  const rows = (await findInFiles(load, q)).length ? await findInFiles(load, q) : (await findNearInFiles(load, q)).rows.length ? (await findNearInFiles(load, q)).rows : (await findTypo(load, q)).rows.length ? (await findTypo(load, q)).rows : await findByWords(loadBK, q);
  console.log(`"${q}" -> ${rows.length} rows; first: ${rows[0] ? rows[0].title : '-'}`);
}
