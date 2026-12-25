// Matches a question by its meaning, for the live site only. The page takes numbers, codes and addresses out of the question
// and sends the rest here; Cloudflare's model turns it into 768 numbers, and the learned weights (meaning.json, made by
// search/train-meaning.mjs) turn those into how likely each problem is. Nothing is stored or logged here, and whenever this
// fails the page carries on with its own search. Any error is a plain empty answer, so a question never lands in an error log.
//
// To switch on: call meaning() from the worker for POST /api/meaning, add the AI binding ("ai": { "binding": "AI" }) and a
// rate limit binding named ASKS, and put <meta name="meaning" content="/api/meaning"> in index.html.
import { clean } from '../public/js/search.js';

export const MODEL = '@cf/google/embeddinggemma-2'; // meaning.json only fits this model: another needs new weights
export const prompt = (text) => `task: classification | query: ${text}`;
const LONGEST = 200;

export function unpack({ names, size, scale, weights }) {
  const raw = Uint8Array.from(atob(weights), (c) => c.charCodeAt(0));
  if (raw.length !== names.length * size) throw new Error('meaning.json does not add up');
  return { names, size, scale, weights: new Int8Array(raw.buffer) };
}

// The model's numbers to { ring: 0.91, text: 0.02, … }, which add up to 1.
export function weigh({ names, size, scale, weights }, vector) {
  if (vector?.length !== size) throw new Error('unexpected vector');
  const len = Math.hypot(...vector) || 1;
  const sum = names.map((_, n) => { let s = 0; for (let i = 0; i < size; i++) s += vector[i] * weights[n * size + i]; return (s * scale) / len; });
  const top = Math.max(...sum), e = sum.map((x) => Math.exp(x - top)), all = e.reduce((x, y) => x + y);
  return Object.fromEntries(names.map((n, i) => [n, Math.round((e[i] / all) * 1e4) / 1e4]));
}

const answer = (status, body = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export async function meaning(request, env, table) {
  if (request.method !== 'POST') return answer(405);
  if (request.headers.get('origin') !== new URL(request.url).origin) return answer(403); // only our own page may use the allowance
  try {
    if (+request.headers.get('content-length') > 4000) return answer(413);
    if (env.ASKS && !(await env.ASKS.limit({ key: 'all' })).success) return answer(429);
    const text = clean((await request.json()).text ?? '').text.slice(0, LONGEST);
    if (!text) return answer(400);
    const out = await env.AI.run(MODEL, { input: [prompt(text)] });
    const first = out.data[0];
    return answer(200, { scores: weigh(table, first.embedding ?? first) });
  } catch {
    return answer(503);
  }
}
