// Matches a question by its meaning, for the live site only. The page takes numbers, codes and addresses out of the question
// and sends the rest here; Cloudflare's model turns it into 768 numbers, and the learned weights (meaning.json, made by
// search/train-meaning.mjs) turn those into how likely each problem is. Nothing is stored or logged here, and whenever this
// fails the page carries on with its own search. Any error is a plain empty answer, so a question never lands in an error log.
// How many questions a day may go out is counted in src/asked.js.
import { clean } from '../public/js/search.js';
import { room } from './asked.js';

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

export const answer = (status, body = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

// Only our own page may ask, briefly, and one address at most 30 times a minute. The address is counted by Cloudflare, not kept here.
export async function refuse(request, env) {
  if (request.method !== 'POST') return 405;
  if (request.headers.get('origin') !== new URL(request.url).origin) return 403;
  if (+request.headers.get('content-length') > 4000) return 413;
  try { return (await env.ASKS.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' })).success ? 0 : 429; } catch { return 503; }
}

export async function meaning(request, env, table) {
  const no = await refuse(request, env);
  if (no) return answer(no);
  try {
    const text = clean((await request.json()).text ?? '').text.slice(0, LONGEST);
    if (!text) return answer(400);
    if (!(await room(env.DB, 'sent'))) return answer(429);
    const out = await env.AI.run(MODEL, { input: [prompt(text)] });
    const first = out.data[0];
    return answer(200, { scores: weigh(table, first.embedding ?? first) });
  } catch {
    return answer(503);
  }
}
