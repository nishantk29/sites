// Fresh trivia for the Host's pool, from Open Trivia DB (https://opentdb.com, free, no key). Runs in the Worker only, so the
// browser never talks to a third party and no user data is sent: the upstream request carries nothing but a category id.
// Open Trivia DB allows 1 request per 5 seconds per IP, so one category is fetched at a time, at most once every 6 seconds,
// and the results sit in the Cache API for hours. Nothing here is required: the bundled starter set is the fallback.
import { LIMITS } from '../public/js/content.js';

export const UPSTREAM = 'https://opentdb.com/api.php';
export const TIMEOUT_MS = 3000;          // per upstream request
export const MIN_GAP_MS = 6000;          // Open Trivia DB: 1 request per 5 seconds
export const BACKOFF_MS = 60000;         // after a rate-limit answer
export const TTL_MS = 12 * 60 * 60 * 1000;
export const MAX_BODY = 200 * 1024;
export const MAX_CATEGORIES = 10;
// Family-safe subjects only. Open Trivia DB has no content rating, so the category list is the first filter and BLOCKED is the second.
export const SUBJECTS = [
  { id: 9, label: 'General knowledge' }, { id: 17, label: 'Science and nature' }, { id: 22, label: 'Geography' }, { id: 23, label: 'History' },
  { id: 25, label: 'Art' }, { id: 11, label: 'Film' }, { id: 12, label: 'Music' }, { id: 21, label: 'Sports' }, { id: 27, label: 'Animals' }, { id: 20, label: 'Mythology' },
];
const BLOCKED = /\b(sex\w*|rap(e|ed|ist)|porn\w*|nud(e|ity)|naked|drugs?|cocaine|heroin|meth|marijuana|weed|suicid\w*|murder\w*|kill\w*|massacre\w*|nazi\w*|hitler|holocaust|genocide|slave\w*|terror\w*|abus\w*|alcohol\w*|beer|wine|vodka|whisk(e)?y|cigarettes?|tobacco|gambl\w*|casino|penis|vagina|breasts?|condom\w*|fuck\w*|shit\w*|damn\w*|hell|bitch\w*|bastard)\b/i;
// A multiple-choice stem that makes no sense once the choices are gone.
const NEEDS_CHOICES = /following|which of these|which one of|true or false|all of the above|none of the above|both of|\bchoices?\b/i;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ldquo: '"', rdquo: '"', lsquo: "'", rsquo: "'", hellip: '…', ndash: '–', mdash: '—',
  eacute: 'é', egrave: 'è', ecirc: 'ê', aacute: 'á', agrave: 'à', acirc: 'â', auml: 'ä', ouml: 'ö', uuml: 'ü', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', ccedil: 'ç',
  Eacute: 'É', Ouml: 'Ö', Uuml: 'Ü', deg: '°', pound: '£', euro: '€', shy: '' };

// Decode HTML entities to plain text. Returns null if one is unknown or the code point is not valid, so a mangled clue is dropped, not shown.
export function decodeEntities(s) {
  let bad = false;
  const out = String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      if (!(n >= 32 && n <= 0x10ffff) || (n >= 0xd800 && n <= 0xdfff)) { bad = true; return ''; }
      return String.fromCodePoint(n);
    }
    if (e in NAMED) return NAMED[e];
    bad = true; return '';
  });
  return bad ? null : out;
}

// Plain text or nothing: decoded, whitespace collapsed, and no markup characters, controls or leftover entities.
export function plain(s) {
  if (typeof s !== 'string') return null;
  const d = decodeEntities(s);
  if (d == null) return null;
  const t = d.replace(/\s+/g, ' ').trim();
  return t && !/[<>]|[\u0000-\u001f\u007f]|&\w+;/.test(t) ? t : null;
}

const RANK = { easy: 0, medium: 1, hard: 2 };

// One upstream result to a { q, a, rank } clue, or null if it should not be used.
export function toClue(r) {
  if (!r || r.type !== 'multiple' || !(r.difficulty in RANK)) return null;
  const q = plain(r.question), a = plain(r.correct_answer);
  const wrong = Array.isArray(r.incorrect_answers) ? r.incorrect_answers.map(plain) : [];
  if (!q || !a || wrong.some((w) => w == null)) return null;
  if (q.length > LIMITS.q || a.length > LIMITS.a) return null;
  if (NEEDS_CHOICES.test(q) || BLOCKED.test(`${q} ${a} ${wrong.join(' ')}`)) return null;
  if (a.length > 4 && q.toLowerCase().includes(a.toLowerCase())) return null; // never give the answer away
  return { q, a, rank: RANK[r.difficulty] };
}

// Pick five clues from a batch, easiest first (2 easy, 2 medium, 1 hard where they exist). Needs 5 distinct usable ones.
export function buildCategory(label, results, rng = Math.random) {
  const seen = new Set();
  const pool = (Array.isArray(results) ? results : []).map(toClue).filter((c) => c && !seen.has(c.q) && seen.add(c.q))
    .map((c) => ({ c, k: rng() })).sort((x, y) => x.k - y.k).map((x) => x.c);
  if (pool.length < 5) return null;
  const take = [];
  for (const [rank, n] of [[0, 2], [1, 2], [2, 1]]) take.push(...pool.filter((c) => c.rank === rank).slice(0, n));
  for (const c of pool) if (take.length < 5 && !take.includes(c)) take.push(c);
  take.sort((x, y) => x.rank - y.rank);
  return { name: `Fresh: ${label}`.slice(0, LIMITS.name), clues: take.slice(0, 5).map(({ q, a }) => ({ q, a })) };
}

// One upstream call with a hard timeout. Returns { category } or { error, rateLimited }.
export async function fetchCategory(subject, { fetchImpl = fetch, rng = Math.random, timeoutMs = TIMEOUT_MS } = {}) {
  const ctl = new AbortController();
  let timer;
  const timeout = new Promise((_, rej) => { timer = setTimeout(() => { ctl.abort(); rej(new Error('timeout')); }, timeoutMs); });
  try {
    const url = `${UPSTREAM}?amount=50&type=multiple&category=${subject.id}`;
    const res = await Promise.race([fetchImpl(url, { signal: ctl.signal, headers: { accept: 'application/json' } }), timeout]);
    if (res.status === 429) return { error: 'rate limited', rateLimited: true };
    if (!res.ok) return { error: `status ${res.status}` };
    const body = await Promise.race([res.text(), timeout]);
    if (typeof body !== 'string' || body.length > MAX_BODY) return { error: 'bad body' };
    const data = JSON.parse(body);
    if (data?.response_code === 5) return { error: 'rate limited', rateLimited: true };
    if (data?.response_code !== 0) return { error: `code ${data?.response_code}` };
    const category = buildCategory(subject.label, data.results, rng);
    return category ? { category } : { error: 'not enough usable questions' };
  } catch (e) { return { error: e?.message || 'failed' }; } finally { clearTimeout(timer); }
}

// Module state: when the last upstream call went out (per isolate; the cache below is shared per data centre).
export const state = { lastUpstream: 0 };

// Serve what is cached; top the cache up by one category if one is due and the rate limit allows. Never throws.
// store = { get(): Promise<{entries}|null>, put(obj): Promise<void> }. With nothing cached, wait (up to the timeout) for the first one.
export async function serveFresh({ store, now = Date.now(), fetchImpl = fetch, waitUntil = () => {}, rng = Math.random, timeoutMs = TIMEOUT_MS } = {}) {
  let pool = { entries: {} };
  try { pool = (await store.get()) || pool; } catch { /* treat as empty */ }
  const entries = pool.entries && typeof pool.entries === 'object' ? pool.entries : {};
  const live = () => Object.values(entries).filter((e) => e && now - e.at < TTL_MS).sort((a, b) => a.category.name.localeCompare(b.category.name)).map((e) => e.category).slice(0, MAX_CATEGORIES);
  const due = SUBJECTS.filter((s) => !entries[s.id] || now - entries[s.id].at >= TTL_MS).map((s) => ({ s, k: rng() })).sort((a, b) => a.k - b.k).map((x) => x.s);
  if (due.length && now >= state.lastUpstream + MIN_GAP_MS) {
    state.lastUpstream = now;
    const refresh = (async () => {
      const r = await fetchCategory(due[0], { fetchImpl, rng, timeoutMs });
      if (r.rateLimited) { state.lastUpstream = now + BACKOFF_MS; return; }
      if (!r.category) return;
      try {
        const latest = (await store.get()) || { entries: {} };
        latest.entries = { ...latest.entries, [due[0].id]: { at: now, category: r.category } };
        await store.put(latest);
        entries[due[0].id] = latest.entries[due[0].id];
      } catch { /* a failed cache write only means a later refetch */ }
    })();
    if (live().length === 0) await refresh; else waitUntil(refresh);
  }
  const categories = live();
  return { categories, source: 'opentdb' };
}
