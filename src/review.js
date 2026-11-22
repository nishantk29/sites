// Private review queue: /review, /review.json, POST /review/dismiss,
// POST /review/run. Cloudflare Access JWTs (Cf-Access-Jwt-Assertion).
// ACCESS_TEAM, ACCESS_AUD and ACCESS_EMAILS are required plain vars;
// if any is missing the queue is closed (503).
import { esc, formatDate, sha256Hex } from './lib.js';
import { layout } from './render.js';
import { runJob } from './job.js';
import { verifyAccessJwt } from './access-jwt.js';

const MAX_LIST = 500;
const NO_STORE = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };

/** Constant-time comparison: hash both sides, then compare fixed-length digests. */
export async function safeEqual(a, b) {
  const [x, y] = await Promise.all([sha256Hex(String(a)), sha256Hex(String(b))]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

function allowedEmails(raw) {
  return String(raw || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}

/** Returns a Response when the request must be refused, otherwise null. */
export async function checkAuth(request, env) {
  const team = env.ACCESS_TEAM;
  const aud = env.ACCESS_AUD;
  const emails = allowedEmails(env.ACCESS_EMAILS);
  if (!team || !aud || emails.length === 0) {
    return new Response('review queue not configured', { status: 503, headers: { ...NO_STORE, 'content-type': 'text/plain; charset=utf-8' } });
  }
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) {
    return new Response('authentication required', { status: 401, headers: { ...NO_STORE, 'content-type': 'text/plain; charset=utf-8' } });
  }
  let claims;
  try {
    claims = await verifyAccessJwt(token, { team, aud, jwks: env.__testJwks, fetch: env.__testFetch });
  } catch {
    return new Response('authentication required', { status: 401, headers: { ...NO_STORE, 'content-type': 'text/plain; charset=utf-8' } });
  }
  const email = String(claims.email || '').trim().toLowerCase();
  if (!email || !emails.includes(email)) {
    return new Response('forbidden', { status: 403, headers: { ...NO_STORE, 'content-type': 'text/plain; charset=utf-8' } });
  }
  return null;
}

export async function listCandidates(kv, { includeDismissed = false } = {}) {
  const out = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: 'cand:', cursor });
    for (const k of page.keys) {
      if (out.length >= MAX_LIST) break;
      const v = await kv.get(k.name, 'json');
      if (v && (includeDismissed || v.status !== 'dismissed')) out.push({ key: k.name, ...v });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && out.length < MAX_LIST);
  out.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || '') || a.url.localeCompare(b.url));
  return out;
}

export function sourceSnippet(c) {
  const entry = { url: c.url, title: c.title, publisher: c.publisher || 'PUBLISHER', ...(c.date ? { date: c.date } : {}) };
  return JSON.stringify(entry, null, 2);
}

function renderQueue(groups, politicians, runs, showAll) {
  const byPid = new Map(politicians.map((p) => [p.id, p]));
  const sections = politicians.map((p) => {
    const list = groups.get(p.id) || [];
    const run = runs.get(p.id);
    const titleOf = (id) => p.items.find((i) => i.id === id)?.title || id;
    const rows = list.map((c) => `<li class="item review-row" id="${esc(c.key)}">
      <div class="item-body">
        <p class="meta">${esc(c.date ? formatDate(c.date) : 'Undated')}<span class="sep" aria-hidden="true"> · </span>${esc(c.kind || c.adapter)}<span class="sep" aria-hidden="true"> · </span>Suggested section: ${esc(c.suggestedSection)}${c.status === 'dismissed' ? '<span class="sep" aria-hidden="true"> · </span>Dismissed' : ''}</p>
        <h3 class="item-title"><a href="${esc(c.url)}" rel="noopener">${esc(c.title)}</a></h3>
        ${c.matches?.length
          ? `<p class="relations"><span class="label">Possible matches:</span> ${c.matches.map((m) => `<a href="/${esc(p.id)}/#${esc(m.itemId)}">${esc(titleOf(m.itemId))}</a> (score ${m.score}: ${esc(m.matchedTerms.join(', '))})`).join('; ')}</p>`
          : `<p class="relations"><span class="label">No item matched.</span> Topic keywords hit: ${esc((c.topics || []).join(', '))}. Consider a new item.</p>`}
        <details class="snippet"><summary>Source entry (JSON)</summary><pre><code>${esc(sourceSnippet(c))}</code></pre></details>
        ${c.status !== 'dismissed' ? `<form method="post" action="/review/dismiss" class="inline-form"><input type="hidden" name="key" value="${esc(c.key)}"><button type="submit" class="button button-quiet">Dismiss</button></form>` : ''}
      </div>
    </li>`).join('\n');
    const runNote = run
      ? `Last run ${esc(run.startedAt)}: ${Object.entries(run.adapters).map(([k, a]) => `${esc(k)} fetched ${a.fetched}, wrote ${a.written}${a.skipped ? ` (${esc(a.skipped)})` : ''}${a.error ? ` (error: ${esc(a.error)})` : ''}`).join('; ')}.`
      : 'No run recorded yet.';
    return `<section class="tracker-section" aria-labelledby="rq-${esc(p.id)}">
      <h2 class="section-h" id="rq-${esc(p.id)}">${esc(byPid.get(p.id).name)} <span class="count tabular">(${list.length})</span></h2>
      <p class="meta">${runNote}</p>
      ${list.length ? `<ol class="items">${rows}</ol>` : '<p class="empty">No candidates waiting.</p>'}
    </section>`;
  }).join('\n');

  const body = `<div class="wrap narrow">
  <header class="masthead">
    <p class="kicker">Private</p>
    <h1>Review queue</h1>
    <p class="standfirst">Documents the weekly job matched to tracked items. Nothing here changes the public pages. To apply one, edit the politician's data file in a pull request.</p>
  </header>
  <p class="meta">${showAll ? '<a href="/review">Hide dismissed</a>' : '<a href="/review?show=all">Show dismissed too</a>'}</p>
  <form method="post" action="/review/run" class="inline-form"><button type="submit" class="button">Run the weekly job now</button></form>
  ${sections}
</div>`;
  return layout({ title: 'Review queue', body, noindex: true });
}

function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true; // non-browser clients (curl) send no Origin
  return origin === new URL(request.url).origin;
}

export async function handleReview(request, env, politicians, url) {
  const denied = await checkAuth(request, env);
  if (denied) return denied;
  const kv = env.QUEUE;
  const path = url.pathname;

  if (request.method === 'POST') {
    if (!sameOrigin(request)) return new Response('forbidden', { status: 403, headers: NO_STORE });
    if (path === '/review/run') {
      const result = await runJob({ env, politicians });
      return Response.json(result, { headers: NO_STORE });
    }
    if (path === '/review/dismiss') {
      const ct = request.headers.get('content-type') || '';
      const key = ct.includes('application/json') ? (await request.json().catch(() => ({}))).key : (await request.formData()).get('key');
      if (!key || !/^cand:[a-z0-9-]+:[0-9a-f]{16}$/.test(key)) return new Response('bad key', { status: 400, headers: NO_STORE });
      const rec = await kv.get(key, 'json');
      if (!rec) return new Response('not found', { status: 404, headers: NO_STORE });
      if (rec.status !== 'dismissed') await kv.put(key, JSON.stringify({ ...rec, status: 'dismissed', dismissedAt: new Date().toISOString() }));
      if (ct.includes('application/json')) return Response.json({ ok: true, key }, { headers: NO_STORE });
      return new Response(null, { status: 303, headers: { ...NO_STORE, location: '/review' } });
    }
    return new Response('method not allowed', { status: 405, headers: NO_STORE });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('method not allowed', { status: 405, headers: NO_STORE });
  const showAll = url.searchParams.get('show') === 'all';
  const candidates = await listCandidates(kv, { includeDismissed: showAll });
  const runs = new Map();
  for (const p of politicians) {
    const r = await kv.get(`run:${p.id}:last`, 'json');
    if (r) runs.set(p.id, r);
  }

  if (path === '/review.json') {
    return Response.json({ candidates, runs: Object.fromEntries(runs) }, { headers: NO_STORE });
  }
  const groups = new Map();
  for (const c of candidates) groups.set(c.politicianId, [...(groups.get(c.politicianId) || []), c]);
  return new Response(renderQueue(groups, politicians, runs, showAll), { headers: { ...NO_STORE, 'content-type': 'text/html; charset=utf-8' } });
}
