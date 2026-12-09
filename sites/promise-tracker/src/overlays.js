// Approved changes as KV overlays. An approval is written by the owner on /review
// and merged into the bundled politician data when a page loads, so a status
// change goes live without a redeploy. Nothing here runs without an approval.
//
// KV keys:
//   overlay:<politicianId>   JSON array of approval records (one read per page load)
//   audit:<iso>:<candidate>  one record per approval (who/when/what/source)
//   flag:overlays-off        "1" stops approvals from being applied (kill switch)
import { STAGE_ORDER, STATUS_ORDER, historyOf, inferredStage } from './score.js';
import { isoDay } from './lib.js';
import { photoMetaKey } from './photos.js';

/** Sources an approval may cite. Plain https on these hosts only: the NYC Mayor's Office and the NYC Council (Legistar). */
export const ALLOWED_SOURCE_HOSTS = ['www.nyc.gov', 'nyc.gov', 'legistar.council.nyc.gov'];
export const OVERLAY_FLAG = 'flag:overlays-off';
const CACHE_MS = 60_000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const overlayKey = (politicianId) => `overlay:${politicianId}`;

/**
 * Checks one approval before it is stored. Returns { ok, value } or { ok: false, error }.
 * `candidate` is the review-queue record the approval comes from.
 */
export function validateApproval(input, { person, candidate, today }) {
  const fail = (error) => ({ ok: false, error });
  if (!person || !Array.isArray(person.items)) return fail('unknown politician');
  if (!candidate || candidate.politicianId !== person.id) return fail('candidate does not belong to this politician');
  const item = (person.items || []).find((i) => i.id === input.itemId);
  if (!item) return fail('unknown item');
  if (!STATUS_ORDER.includes(input.status)) return fail('status must be one of the five allowed values');
  const stage = input.stage || inferredStage(input.status);
  if (!STAGE_ORDER.includes(stage)) return fail('stage must be one of the five allowed values');
  // Round-trip check: Date quietly rolls 2026-02-31 over to March, so the date must read back unchanged.
  const parsed = DATE_RE.test(input.date || '') ? new Date(`${input.date}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input.date) return fail('date must be a real YYYY-MM-DD');
  if (input.date > today) return fail('date cannot be in the future');
  // Former officials: the NYC feed carries the current administration's news, so an approval outside the term is refused.
  if (person.termStart && input.date < person.termStart) return fail('date is before the term started');
  if (person.termEnd && input.date > person.termEnd) return fail('date is after the term ended');
  const rationale = String(input.rationale || '').trim();
  if (rationale.length < 1 || rationale.length > 280) return fail('rationale must be 1 to 280 characters');
  let url;
  try { url = new URL(candidate.url); } catch { return fail('candidate URL is not valid'); }
  if (url.protocol !== 'https:' || !ALLOWED_SOURCE_HOSTS.includes(url.hostname)) return fail('source host is not on the approved list');
  const quote = String(candidate.title || '').trim();
  if (!quote || quote.length > 300) return fail('candidate has no quotable title');
  return {
    ok: true,
    value: {
      politicianId: person.id,
      itemId: item.id,
      status: input.status,
      stage,
      date: input.date,
      rationale,
      quote,
      source: { url: candidate.url, title: candidate.title, publisher: candidate.publisher || url.hostname },
    },
  };
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–' };

/** Visible text of an HTML page: no scripts or styles, no tags, entities decoded. */
export function htmlToText(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') {
        const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    });
}

/** Same words and punctuation, with curly quotes, dashes and whitespace normalised; case ignored. */
export function normaliseForQuote(text) {
  return String(text)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Fetches the cited page and checks that the quote appears in its visible text.
 * Returns { ok: true } or { ok: false, reason }. Never throws.
 */
export async function verifyQuote(url, quote, fetchFn = globalThis.fetch) {
  try {
    const res = await fetchFn(url, { headers: { accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return { ok: false, reason: `source returned HTTP ${res.status}` };
    const text = htmlToText(await res.text());
    return normaliseForQuote(text).includes(normaliseForQuote(quote))
      ? { ok: true }
      : { ok: false, reason: 'quote not found word for word on the source page' };
  } catch (e) {
    return { ok: false, reason: `source could not be read: ${String(e?.message || e).slice(0, 120)}` };
  }
}

/**
 * Pure. Returns a new politician with the approvals applied in date order.
 * The input object is never changed.
 */
export function applyOverlays(person, approvals = []) {
  if (!approvals.length) return person;
  const items = (person.items || []).map((it) => ({ ...it, sources: [...(it.sources || [])] }));
  const byId = new Map(items.map((it) => [it.id, it]));
  let reviewedThrough = person.reviewedThrough;
  const ordered = [...approvals].sort((a, b) => a.date.localeCompare(b.date) || String(a.approvedAt).localeCompare(String(b.approvedAt)));
  for (const a of ordered) {
    const item = byId.get(a.itemId);
    if (!item) continue;
    const history = [...historyOf(item), { date: a.date, status: a.status, source: a.source.url }];
    item.history = history.sort((x, y) => x.date.localeCompare(y.date));
    item.status = a.status;
    item.stage = a.stage;
    item.rationale = a.rationale;
    item.dates = { ...(item.dates || {}), lastUpdated: a.date };
    if (!item.sources.some((s) => s.url === a.source.url)) item.sources.push({ ...a.source });
    if (!reviewedThrough || a.date > reviewedThrough) reviewedThrough = a.date;
  }
  return { ...person, reviewedThrough, items };
}

const cache = new WeakMap();

/**
 * One KV read per politician per minute per isolate. The kill switch is read in the same call.
 * `ids` are the promise politicians (the registry), not the roster, so a page load reads
 * a fixed, small number of keys.
 */
async function loadState(kv, ids) {
  const cacheKey = ids.join(',');
  const byIds = cache.get(kv) || new Map();
  const hit = byIds.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.state;
  let state = { off: false, overlays: {}, photos: {} };
  try {
    state.off = (await kv.get(OVERLAY_FLAG)) === '1';
    // Two reads per politician; run them together so many files do not add up.
    const reads = await Promise.all(ids.map((id) => Promise.all([kv.get(overlayKey(id), 'json'), kv.get(photoMetaKey(id), 'json')])));
    ids.forEach((id, n) => {
      const [list, photo] = reads[n];
      state.overlays[id] = Array.isArray(list) ? list : [];
      state.photos[id] = photo || null;
    });
  } catch {
    // A failed read shows the bundled data, never a half-applied overlay.
    state = { off: true, overlays: {}, photos: {} };
  }
  byIds.set(cacheKey, { at: Date.now(), state });
  cache.set(kv, byIds);
  return state;
}

export function forgetOverlayCache(kv) {
  cache.delete(kv);
}

/**
 * Returns the people list with approved overlays applied. `ids` names the promise
 * politicians whose overlays to read. No KV, or switch on: unchanged.
 */
export async function withOverlays(people, env, ids = []) {
  const kv = env?.QUEUE;
  if (!kv || !ids.length) return people;
  const state = await loadState(kv, ids);
  if (state.off) return people;
  // Overlays are keyed by the promise file's id, which is lowercase; a roster
  // person for a member of Congress carries the uppercase bioguide id.
  const keyOf = new Map(ids.map((id) => [id.toLowerCase(), id]));
  return people.map((p) => {
    const key = keyOf.get(String(p.id).toLowerCase());
    if (!key) return p;
    let q = state.overlays[key]?.length ? applyOverlays(p, state.overlays[key]) : p;
    if (state.photos[key]) q = { ...q, photo: state.photos[key] };
    return q;
  });
}

/** Appends an approval and writes its audit record. Read-modify-write on one key per politician. */
export async function saveApproval(kv, record, candidateKey, approvedAt = new Date()) {
  const existing = (await kv.get(overlayKey(record.politicianId), 'json')) || [];
  const stored = { ...record, approvedAt: approvedAt.toISOString(), candidateKey };
  await kv.put(overlayKey(record.politicianId), JSON.stringify([...existing, stored]));
  await kv.put(`audit:${approvedAt.toISOString()}:${candidateKey}`, JSON.stringify({ ...stored, action: 'approve' }));
  forgetOverlayCache(kv);
  return stored;
}

export const todayIso = (now = new Date()) => isoDay(now);
