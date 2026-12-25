// Learns src/meaning.json from the same examples as the page's own search.
//   node search/train-meaning.mjs <vectors.json>
// vectors.json is { "<question>": [768 numbers], … } from the model named in src/meaning.js, asked with its prompt(). They can come
// from Cloudflare itself or from a copy of the model run at home. The questions in test/ are never read here.
import { readFileSync, writeFileSync } from 'node:fs';

const at = (p) => new URL(p, import.meta.url);
const rd = (p) => JSON.parse(readFileSync(at(p)));
const phrases = rd('phrases.json'), names = Object.keys(phrases), K = names.length;
const vectors = JSON.parse(readFileSync(process.argv[2]));
const list = [...names.flatMap((n) => Object.values(phrases[n]).flat().map((q) => [q, n])),
  ...[1, 2, 3, 4].flatMap((i) => rd(`questions-${i}.json`)).flatMap((x) => [x.want].flat().map((n) => [x.q, n]))].filter(([, n]) => names.includes(n));
const docs = list.map(([q, n]) => {
  const v = vectors[q]; if (!v) throw new Error(`no numbers for: ${q}`);
  const len = Math.hypot(...v); return { x: Float64Array.from(v, (a) => a / len), y: names.indexOf(n) };
});
const D = docs[0].x.length, count = new Array(K).fill(0);
for (const d of docs) count[d.y]++;

// Softmax regression by gradient descent (Adam), as in train.mjs.
const W = new Float64Array(K * D), m = new Float64Array(K * D), v2 = new Float64Array(K * D), sharp = 10, rounds = 250;
for (let t = 1; t <= rounds; t++) {
  const G = new Float64Array(K * D), p = new Float64Array(K);
  for (const { x, y } of docs) {
    for (let c = 0; c < K; c++) { let s = 0; for (let i = 0, o = c * D; i < D; i++) s += x[i] * W[o + i]; p[c] = s * sharp; }
    const top = Math.max(...p); let all = 0; for (let c = 0; c < K; c++) all += (p[c] = Math.exp(p[c] - top));
    for (let c = 0; c < K; c++) { const g = (sharp / (count[y] * K)) * (p[c] / all - (c === y)); for (let i = 0, o = c * D; i < D; i++) G[o + i] += g * x[i]; }
  }
  const a = 1 - 0.9 ** t, b = 1 - 0.99 ** t, rate = 0.3 * (1 - t / (rounds + 1));
  for (let j = 0; j < W.length; j++) {
    const g = G[j] + 1e-4 * W[j];
    m[j] = 0.9 * m[j] + 0.1 * g; v2[j] = 0.99 * v2[j] + 0.01 * g * g;
    W[j] -= rate * (m[j] / a) / (Math.sqrt(v2[j] / b) + 1e-4);
  }
}
const big = W.reduce((a, x) => Math.max(a, Math.abs(x)), 0) / 127;
const bytes = Buffer.from(Int8Array.from(W, (x) => Math.round(x / big)).buffer);
writeFileSync(at('../src/meaning.json'), JSON.stringify({ names, size: D, scale: big * sharp, weights: bytes.toString('base64') }) + '\n');
console.log(`${docs.length} examples, ${bytes.length} weights`);
