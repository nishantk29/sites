// Private review queue: /review, /review.json, POST /review/dismiss,
// POST /review/approve, POST /review/run, POST /review/autorate/approve,
// POST /review/autorate/dismiss. Cloudflare Access JWTs
// (Cf-Access-Jwt-Assertion). ACCESS_TEAM, ACCESS_AUD and ACCESS_EMAILS are
// required plain vars; if any is missing the queue is closed (503).
import { esc, formatDate, sha256Hex } from './lib.js';
import { layout } from './render.js';
import { runJob } from './job.js';
import { verifyAccessJwt } from './access-jwt.js';
import { LAST_KEY } from './linkcheck.js';
import { STAGE_LABEL, STAGE_ORDER, STATUS_LABEL, STATUS_ORDER } from './score.js';
import { forgetOverlayCache, saveApproval, todayIso, validateApproval, verifyQuote } from './overlays.js';
import { acceptPhoto, photoCandidateKey } from './photos.js';
import { AUTORATE_RUN_KEY, listProposals, overlayRecord } from './autorate.js';
import { EVIDENCE_HOSTS } from './adapters/metric-index.js';

const MAX_LIST = 500;
const AUTORATE_KEY_RE = /^autorate:[a-z0-9-]+:[a-z0-9-]+$/;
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
      if (v && v.status !== 'approved' && (includeDismissed || v.status !== 'dismissed')) out.push({ key: k.name, ...v });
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

const dismissForm = (c, label = 'Dismiss document') => (c.status !== 'dismissed'
  ? `<form method="post" action="/review/dismiss" class="inline-form"><input type="hidden" name="key" value="${esc(c.key)}"><button type="submit" class="nk-btn nk-btn--secondary">${label}</button></form>`
  : '');

/** Approval form for the politicians with overlays on. Nothing is published until this is submitted. */
function approvalForm(c, p, today = todayIso()) {
  if (c.status === 'dismissed') return '';
  const suggested = c.matches?.[0]?.itemId;
  const itemOptions = p.items.map((i) => `<option value="${esc(i.id)}"${i.id === suggested ? ' selected' : ''}>${esc(i.title)}</option>`).join('');
  const statusOptions = STATUS_ORDER.map((s) => `<option value="${s}">${esc(STATUS_LABEL[s])}</option>`).join('');
  const stageOptions = STAGE_ORDER.map((s) => `<option value="${s}">${esc(STAGE_LABEL[s])}</option>`).join('');
  return `<details class="nk-more"><summary>Approve for the public page</summary>
      <form method="post" action="/review/approve" class="review-approve">
        <input type="hidden" name="key" value="${esc(c.key)}">
        <label>Item <select name="itemId" required>${itemOptions}</select></label>
        <label>New status <select name="status" required>${statusOptions}</select></label>
        <label>Stage <select name="stage" required>${stageOptions}</select></label>
        <label>Date of the official action <input type="date" name="date" value="${esc(today)}" max="${esc(today)}" required></label>
        <label>One-line rationale <textarea name="rationale" maxlength="280" rows="2" required></textarea></label>
        <p class="foot">The headline "${esc(c.title)}" must appear word for word on the source page, or the approval is refused. When evidence is partial, pick the lower status.</p>
        <button type="submit" class="nk-btn nk-btn--secondary">Approve and publish</button>
      </form>
    </details>`;
}

function deadLinkRow(c) {
  return `<li class="nk-row review-row" id="${esc(c.key)}" data-kind="dead-link">
      <p class="nk-row__meta">Dead link · checked ${esc(c.checkedAt ? formatDate(c.checkedAt.slice(0, 10)) : 'unknown')} · ${c.httpStatus ? `HTTP ${esc(c.httpStatus)}` : esc(c.error === 'dns' ? 'DNS lookup failed' : c.error || 'no response')}${c.status === 'dismissed' ? ' · Dismissed' : ''}</p>
      <h3 class="nk-row__title"><a href="${esc(c.url)}" rel="noopener">${esc(c.url)}</a></h3>
      <p>Used in: ${esc((c.where || []).join('; ') || 'unknown')}.</p>
      <p class="foot">Nothing was changed. If the link really is gone, replace or remove it in the data file in a pull request.</p>
      ${dismissForm(c, 'Dismiss link')}
    </li>`;
}

/** A pending photo from Wikimedia Commons: credit and source shown, nothing published until "Use this photo". */
function photoBlock(cand) {
  if (!cand || cand.status !== 'new') return '';
  return `<h3 class="title3">Photo</h3>
      <p>Suggested from Wikimedia Commons: <a href="${esc(cand.sourceUrl)}" rel="noopener">${esc(cand.title)}</a>. ${esc(cand.credit)}. ${esc(cand.width)} by ${esc(cand.height)} pixels.</p>
      <form method="post" action="/review/photo" class="inline-form"><input type="hidden" name="key" value="${esc(photoCandidateKey(cand.politicianId))}"><button type="submit" class="nk-btn nk-btn--secondary">Use this photo</button></form>
      <form method="post" action="/review/photo/skip" class="inline-form"><input type="hidden" name="key" value="${esc(photoCandidateKey(cand.politicianId))}"><button type="submit" class="nk-btn nk-btn--secondary">Skip this photo</button></form>`;
}

/** One auto-rating proposal: what the official data shows, and a form to approve or dismiss it. */
function proposalRow(r, p, today = todayIso()) {
  const statusOptions = STATUS_ORDER.map((s) => `<option value="${s}"${s === r.proposedStatus ? ' selected' : ''}>${esc(STATUS_LABEL[s])}</option>`).join('');
  const numbers = Object.entries(r.numbers || {}).map(([k, v]) => `${esc(k)} ${esc(v)}`).join(', ');
  const day = r.sourceUpdated && r.sourceUpdated <= today ? r.sourceUpdated : today;
  const min = p.termStart || '';
  const max = p.termEnd && p.termEnd < today ? p.termEnd : today;
  return `<li class="nk-row review-row" id="${esc(r.key)}" data-kind="auto-rating">
      <p class="nk-row__meta">${esc(STATUS_LABEL[r.currentStatus] || r.currentStatus)} now · Suggested ${esc(STATUS_LABEL[r.proposedStatus] || r.proposedStatus)} · ${esc(r.confidenceLabel || 'unknown')} confidence · source updated ${esc(r.sourceUpdated ? formatDate(r.sourceUpdated) : 'unknown')}</p>
      <h3 class="nk-row__title"><a href="/${esc(p.id)}/#${esc(r.itemId)}">${esc(r.itemTitle || r.itemId)}</a></h3>
      <p>${esc(r.rationale || '')}</p>
      ${numbers ? `<p class="foot">Figures: ${numbers}.</p>` : ''}
      ${r.conflict ? `<p class="foot">This differs from a status a person set. Nothing changed on the public page.</p>` : ''}
      ${r.evidenceUrl ? `<p class="foot">Evidence: <a href="${esc(r.evidenceUrl)}" rel="noopener">${esc(r.evidenceUrl)}</a></p>` : ''}
      <details class="nk-more"><summary>Approve for the public page</summary>
        <form method="post" action="/review/autorate/approve" class="review-approve">
          <input type="hidden" name="key" value="${esc(r.key)}">
          <label>New status <select name="status" required>${statusOptions}</select></label>
          <label>Date of the evidence <input type="date" name="date" value="${esc(day)}" min="${esc(min)}" max="${esc(max)}" required></label>
          <label>One-line rationale <textarea name="rationale" maxlength="280" rows="2" required>${esc(r.rationale || '')}</textarea></label>
          <p class="foot">Open the evidence link and check the figure before you approve. When evidence is partial, pick the lower status.</p>
          <button type="submit" class="nk-btn nk-btn--secondary">Approve and publish</button>
        </form>
      </details>
      <form method="post" action="/review/autorate/dismiss" class="inline-form"><input type="hidden" name="key" value="${esc(r.key)}"><button type="submit" class="nk-btn nk-btn--secondary">Dismiss suggestion</button></form>
    </li>`;
}

function proposalsBlock(list, p) {
  return `<h3 class="title3">Auto-rating suggestions <span class="sub num">(${list.length})</span></h3>
      ${list.length ? `<ul class="nk-rows">${list.map((r) => proposalRow(r, p)).join('\n')}</ul>` : '<p class="muted">No suggestions waiting.</p>'}`;
}

function renderQueue(groups, politicians, runs, showAll, linkRun, photoCands = new Map(), proposals = new Map(), autoRun = null) {
  const byPid = new Map(politicians.map((p) => [p.id, p]));
  const sections = politicians.map((p) => {
    const list = groups.get(p.id) || [];
    const dead = list.filter((c) => c.kind === 'dead-link');
    const docs = list.filter((c) => c.kind !== 'dead-link');
    const run = runs.get(p.id);
    const titleOf = (id) => p.items.find((i) => i.id === id)?.title || id;
    const rows = docs.map((c) => `<li class="nk-row review-row" id="${esc(c.key)}">
      <p class="nk-row__meta">${esc(c.date ? formatDate(c.date) : 'Undated')} · ${esc(c.kind || c.adapter)} · Suggested section: ${esc(c.suggestedSection)}${c.status === 'dismissed' ? ' · Dismissed' : ''}</p>
      <h3 class="nk-row__title"><a href="${esc(c.url)}" rel="noopener">${esc(c.title)}</a></h3>
      ${c.matches?.length
        ? `<p>Possible matches: ${c.matches.map((m) => `<a href="/${esc(p.id)}/#${esc(m.itemId)}">${esc(titleOf(m.itemId))}</a> (score ${m.score}: ${esc(m.matchedTerms.join(', '))})`).join('; ')}</p>`
        : `<p>No item matched. Topic keywords hit: ${esc((c.topics || []).join(', '))}. Consider a new item.</p>`}
      <details class="nk-more snippet"><summary>Source entry (JSON)</summary><pre><code>${esc(sourceSnippet(c))}</code></pre></details>
      ${approvalForm(c, p)}
      ${dismissForm(c)}
    </li>`).join('\n');
    const runNote = run
      ? `Last run ${esc(run.startedAt)}: ${Object.entries(run.adapters).map(([k, a]) => `${esc(k)} fetched ${a.fetched}, wrote ${a.written}${a.skipped ? ` (${esc(a.skipped)})` : ''}${a.error ? ` (error: ${esc(a.error)})` : ''}`).join('; ')}.`
      : 'No run recorded yet.';
    return `<section class="section" aria-labelledby="rq-${esc(p.id)}"><div class="wrap stack">
      <h2 class="title2" id="rq-${esc(p.id)}">${esc(byPid.get(p.id).name)} <span class="sub num">(${list.length})</span></h2>
      <p class="foot">${runNote}</p>
      ${photoBlock(photoCands.get(p.id))}
      ${proposalsBlock(proposals.get(p.id) || [], p)}
      <h3 class="title3">Dead links <span class="sub num">(${dead.length})</span></h3>
      ${dead.length ? `<ul class="nk-rows">${dead.map(deadLinkRow).join('\n')}</ul>` : '<p class="muted">No dead links waiting.</p>'}
      <h3 class="title3">New documents <span class="sub num">(${docs.length})</span></h3>
      ${docs.length ? `<ul class="nk-rows">${rows}</ul>` : '<p class="muted">No candidates waiting.</p>'}
    </div></section>`;
  }).join('\n');

  const linkNote = linkRun
    ? `Last link check ${esc(linkRun.startedAt)}: checked ${linkRun.checked?.length || 0} of ${linkRun.total || 0} links, ${linkRun.queued || 0} newly flagged.`
    : 'No link check recorded yet.';
  const autoNote = autoRun
    ? (autoRun.off ? `Auto-rating is switched off (checked ${esc(autoRun.startedAt)}).` : `Last auto-rating check ${esc(autoRun.startedAt)}: checked ${autoRun.checked || 0} items, ${autoRun.proposed || 0} new suggestions, ${autoRun.published || 0} published on their own, ${autoRun.unrated || 0} left unrated.`)
    : 'No auto-rating check recorded yet.';
  const body = `<section class="hero hero--page"><div class="wrap prose">
  <h1 class="title1">Review queue</h1>
  <p class="lead">Documents the weekly job matched to tracked items, and links that stopped working. Approving a document changes the public page right away, with no redeploy. The date must fall inside the person’s term.</p>
  <p class="foot">${linkNote}</p>
  <p class="foot">${autoNote}</p>
  <div class="review-actions"><a href="${showAll ? '/review' : '/review?show=all'}">${showAll ? 'Hide dismissed' : 'Show dismissed too'}</a>
  <form method="post" action="/review/run" class="inline-form"><button type="submit" class="nk-btn nk-btn--primary">Run weekly job now</button></form></div>
</div></section>
  ${sections}`;
  return layout({ title: 'Review queue', body, noindex: true });
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Checks a person's approval of an auto-rating suggestion. The evidence URL comes
 * from the stored suggestion, never from the form. Returns { ok, value } or { ok: false, error }.
 */
export function checkProposalApproval(input, { rec, politicians, today }) {
  const fail = (error) => ({ ok: false, error });
  const person = politicians.find((p) => p.id === rec.politicianId);
  if (!person) return fail('unknown politician');
  const item = (person.items || []).find((i) => i.id === rec.itemId);
  if (!item) return fail('unknown item');
  if (!STATUS_ORDER.includes(input.status)) return fail('Pick one of the listed statuses.');
  const parsed = DAY_RE.test(input.date) ? new Date(`${input.date}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input.date) return fail('Enter a real date.');
  if (input.date > today) return fail('The date can’t be in the future. Pick today or earlier.');
  if (person.termStart && input.date < person.termStart) return fail('The date is before the term started. Pick a date inside the term.');
  if (person.termEnd && input.date > person.termEnd) return fail('The date is after the term ended. Pick a date inside the term.');
  const rationale = input.rationale.trim();
  if (rationale.length < 1 || rationale.length > 280) return fail('Write a rationale of 1 to 280 characters.');
  let url;
  try { url = new URL(rec.evidenceUrl); } catch { return fail('suggestion has no valid evidence URL'); }
  if (url.protocol !== 'https:' || !EVIDENCE_HOSTS.includes(url.hostname)) return fail('The evidence isn’t on the approved list of sites, so it can’t be approved here.');
  const value = overlayRecord(person, item, rec, { status: input.status, rationale, date: input.date });
  return { ok: true, value: { ...value, approvedBy: 'review' } };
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
    if (path === '/review/approve') {
      const form = await request.formData().catch(() => null);
      if (!form) return new Response('bad request', { status: 400, headers: NO_STORE });
      const key = form.get('key');
      if (!key || !/^cand:[a-z0-9-]+:[0-9a-f]{16}$/.test(key)) return new Response('bad key', { status: 400, headers: NO_STORE });
      const cand = await kv.get(key, 'json');
      if (!cand) return new Response('not found', { status: 404, headers: NO_STORE });
      if (cand.status === 'approved' || cand.status === 'dismissed') return new Response(`already ${cand.status}`, { status: 409, headers: NO_STORE });
      const person = politicians.find((p) => p.id === cand.politicianId);
      const now = new Date();
      const checked = validateApproval({
        itemId: String(form.get('itemId') || ''),
        status: String(form.get('status') || ''),
        stage: String(form.get('stage') || ''),
        date: String(form.get('date') || ''),
        rationale: String(form.get('rationale') || ''),
      }, { person, candidate: cand, today: todayIso(now) });
      if (!checked.ok) return new Response(checked.error, { status: 422, headers: NO_STORE });
      const quote = await verifyQuote(cand.url, checked.value.quote, env.__overlayFetch || globalThis.fetch);
      if (!quote.ok) return new Response(quote.reason, { status: 422, headers: NO_STORE });
      await saveApproval(kv, checked.value, key, now);
      await kv.put(key, JSON.stringify({ ...cand, status: 'approved', approvedAt: now.toISOString() }));
      return new Response(null, { status: 303, headers: { ...NO_STORE, location: '/review' } });
    }
    if (path === '/review/photo/skip') {
      const form = await request.formData().catch(() => null);
      const key = String(form?.get('key') || '');
      const m = /^photocand:([a-z0-9-]+)$/.exec(key);
      if (!m || !politicians.some((p) => p.id === m[1])) return new Response('bad key', { status: 400, headers: NO_STORE });
      const cand = await kv.get(key, 'json');
      if (!cand) return new Response('not found', { status: 404, headers: NO_STORE });
      if (cand.status === 'new') await kv.put(key, JSON.stringify({ ...cand, status: 'dismissed', dismissedAt: new Date().toISOString() }));
      return new Response(null, { status: 303, headers: { ...NO_STORE, location: '/review' } });
    }
    if (path === '/review/photo') {
      const form = await request.formData().catch(() => null);
      const key = String(form?.get('key') || '');
      const m = /^photocand:([a-z0-9-]+)$/.exec(key);
      if (!m || !politicians.some((p) => p.id === m[1])) return new Response('bad key', { status: 400, headers: NO_STORE });
      const cand = await kv.get(key, 'json');
      if (!cand) return new Response('not found', { status: 404, headers: NO_STORE });
      if (cand.status !== 'new') return new Response(`already ${cand.status}`, { status: 409, headers: NO_STORE });
      const now = new Date();
      const res = await acceptPhoto(kv, cand, env.__photoFetch || globalThis.fetch, now.toISOString());
      if (!res.ok) return new Response(res.error, { status: 422, headers: NO_STORE });
      await kv.put(key, JSON.stringify({ ...cand, status: 'approved', approvedAt: now.toISOString() }));
      await kv.put(`audit:${now.toISOString()}:${key}`, JSON.stringify({ action: 'approve-photo', politicianId: m[1], sourceUrl: cand.sourceUrl, credit: cand.credit, approvedAt: now.toISOString() }));
      forgetOverlayCache(kv);
      return new Response(null, { status: 303, headers: { ...NO_STORE, location: '/review' } });
    }
    if (path === '/review/autorate/approve') {
      const form = await request.formData().catch(() => null);
      if (!form) return new Response('bad request', { status: 400, headers: NO_STORE });
      const key = String(form.get('key') || '');
      if (!AUTORATE_KEY_RE.test(key)) return new Response('bad key', { status: 400, headers: NO_STORE });
      const rec = await kv.get(key, 'json');
      if (!rec) return new Response('not found', { status: 404, headers: NO_STORE });
      if (rec.state !== 'proposed') return new Response(`already ${rec.state}`, { status: 409, headers: NO_STORE });
      const now = new Date();
      const checked = checkProposalApproval({
        status: String(form.get('status') || ''),
        date: String(form.get('date') || ''),
        rationale: String(form.get('rationale') || ''),
      }, { rec, politicians, today: todayIso(now) });
      if (!checked.ok) return new Response(checked.error, { status: 422, headers: NO_STORE });
      await saveApproval(kv, checked.value, key, now);
      await kv.put(key, JSON.stringify({ ...rec, state: 'approved', approvedAt: now.toISOString(), approvedStatus: checked.value.status }));
      return new Response(null, { status: 303, headers: { ...NO_STORE, location: '/review' } });
    }
    if (path === '/review/autorate/dismiss') {
      const form = await request.formData().catch(() => null);
      const key = String(form?.get('key') || '');
      if (!AUTORATE_KEY_RE.test(key)) return new Response('bad key', { status: 400, headers: NO_STORE });
      const rec = await kv.get(key, 'json');
      if (!rec) return new Response('not found', { status: 404, headers: NO_STORE });
      // The fingerprint stays, so the daily check does not raise the same suggestion again.
      if (rec.state === 'proposed') await kv.put(key, JSON.stringify({ ...rec, state: 'dismissed', dismissedAt: new Date().toISOString() }));
      return new Response(null, { status: 303, headers: { ...NO_STORE, location: '/review' } });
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

  const proposalList = await listProposals(kv, { includeClosed: showAll, limit: MAX_LIST });
  const autoRun = await kv.get(AUTORATE_RUN_KEY, 'json');
  if (path === '/review.json') {
    return Response.json({ candidates, runs: Object.fromEntries(runs), autorate: { proposals: proposalList, lastRun: autoRun } }, { headers: NO_STORE });
  }
  const proposals = new Map();
  for (const r of proposalList) proposals.set(r.politicianId, [...(proposals.get(r.politicianId) || []), r]);
  const groups = new Map();
  for (const c of candidates) groups.set(c.politicianId, [...(groups.get(c.politicianId) || []), c]);
  const linkRun = await kv.get(LAST_KEY, 'json');
  const photoCands = new Map();
  for (const p of politicians) {
    const pc = await kv.get(photoCandidateKey(p.id), 'json');
    if (pc) photoCands.set(p.id, pc);
  }
  return new Response(renderQueue(groups, politicians, runs, showAll, linkRun, photoCands, proposals, autoRun),{ headers: { ...NO_STORE, 'content-type': 'text/html; charset=utf-8' } });
}
