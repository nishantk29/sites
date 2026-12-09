// Daily auto-rating check. For every item with `criteria`, read its official
// data source, score it (src/autorate-score.js) and store the result for the
// review queue. It never edits a data file. It publishes on its own only one
// case: an order, law or rule found on the official record (kind "exists", high
// confidence), for an item still Not started or Working on it, with no human
// approval on that item. Everything else waits on /review.
//
// KV keys:
//   autorate:<politicianId>:<itemId>  latest proposal for one item (written only when it changes)
//   run:autorate:last                 run log: counts, unrated reasons, errors
//   overlay:<politicianId>, audit:*   only through saveApproval (src/overlays.js), as for a human approval
//   flag:autorate-off                 "1" stops the check entirely (no reads, no writes)
//   flag:overlays-off                 "1" keeps proposals coming but publishes nothing
import { metricSources as defaultSources } from './adapters/metric-index.js';
import { AUTO_PUBLISH_MIN_CONFIDENCE, scoreItem } from './autorate-score.js';
import { OVERLAY_FLAG, overlayKey, saveApproval } from './overlays.js';
import { inferredStage } from './score.js';
import { isoDay, sha256Hex } from './lib.js';

// Must match the daily entry in wrangler.jsonc triggers.crons.
export const AUTORATE_CRON = '30 11 * * *';
export const AUTORATE_FLAG = 'flag:autorate-off';
export const AUTORATE_RUN_KEY = 'run:autorate:last';
export const AUTORATE_SOURCE = 'auto-rating';
export const MAX_AUTORATE_WRITES = 100;
export const autorateKey = (politicianId, itemId) => `autorate:${politicianId}:${itemId}`;
const UPGRADEABLE = new Set(['not_started', 'in_progress']);

/** Same result as last time? Then nothing is written. */
export async function fingerprint(score) {
  return (await sha256Hex(JSON.stringify([score.rated, score.proposedStatus || null, score.numbers || null, score.sourceUpdated || null, score.reason || null]))).slice(0, 16);
}

/** Overlay approvals made by a person (not by this check) for one item. */
export function humanApprovals(overlays, itemId) {
  return (overlays || []).filter((a) => a.itemId === itemId && a.approvedBy !== AUTORATE_SOURCE);
}

/** Effective status now: bundled data with approved overlays on top. */
export function currentStatus(item, overlays) {
  const mine = (overlays || []).filter((a) => a.itemId === item.id).sort((a, b) => a.date.localeCompare(b.date) || String(a.approvedAt).localeCompare(String(b.approvedAt)));
  return mine.length ? mine.at(-1).status : item.status;
}

/**
 * Pure decision for one scored item. Returns { action, conflict, reason }:
 * action is 'none' (matches the current status), 'propose' (wait for a person)
 * or 'publish' (auto-publish allowed).
 */
export function decide({ item, score, overlays, overlaysOff }) {
  if (!score.rated) return { action: 'none', reason: score.reason };
  const now = currentStatus(item, overlays);
  if (score.proposedStatus === now) return { action: 'none', reason: 'matches the current status' };
  const human = humanApprovals(overlays, item.id);
  const lastHuman = human.at(-1);
  const conflict = Boolean(lastHuman && lastHuman.status !== score.proposedStatus);
  if (conflict) return { action: 'propose', conflict: true, reason: 'differs from a status a person approved' };
  const canPublish = score.autoPublishEligible
    && score.proposedStatus === 'kept'
    && score.confidence >= AUTO_PUBLISH_MIN_CONFIDENCE
    && UPGRADEABLE.has(now)
    && human.length === 0
    && !overlaysOff;
  if (canPublish) return { action: 'publish', conflict: false };
  const reason = !UPGRADEABLE.has(now) ? `current status ${now} was set by a person` : overlaysOff ? 'publishing is switched off' : 'needs a person to approve';
  return { action: 'propose', conflict: !UPGRADEABLE.has(now) && score.proposedStatus !== now && score.autoPublishEligible, reason };
}

/** The overlay record an approval of this proposal stores (auto or by a person). */
export function overlayRecord(person, item, proposal, { status = proposal.proposedStatus, rationale = proposal.rationale, date } = {}) {
  const day = date || proposal.sourceUpdated || proposal.checkedAt;
  const url = proposal.evidenceUrl;
  return {
    politicianId: person.id,
    itemId: item.id,
    status,
    stage: inferredStage(status),
    date: clampToTerm(day, person),
    rationale: String(rationale).slice(0, 280),
    quote: proposal.evidenceTitle || proposal.metric,
    source: { url, title: proposal.evidenceTitle || `Official record: ${proposal.metric}`, publisher: proposal.publisher || new URL(url).hostname },
  };
}

function clampToTerm(day, person) {
  if (person.termStart && day < person.termStart) return person.termStart;
  if (person.termEnd && day > person.termEnd) return person.termEnd;
  return day;
}

const PUBLISHER = {
  'nycgov-page': 'Office of the Mayor of New York City',
  'nyc-open-data': 'NYC Open Data',
  'ny-open-data': 'New York State Open Data',
  'checkbook-nyc': 'Checkbook NYC',
  'congress-gov-bill': 'Congress.gov',
};

/**
 * Runs the check. Idempotent: a second run on the same data writes nothing but
 * the run log. `sources` and `sleep` are injectable for tests.
 */
export async function runAutoRate({ env, politicians, fetch = globalThis.fetch, now = new Date(), sources = defaultSources, sleep, maxWrites = MAX_AUTORATE_WRITES }) {
  const kv = env.QUEUE;
  if (!kv) throw new Error('QUEUE KV binding missing');
  const startedAt = now.toISOString();
  if ((await kv.get(AUTORATE_FLAG)) === '1') return { startedAt, off: true };
  const today = isoDay(now);
  const overlaysOff = (await kv.get(OVERLAY_FLAG)) === '1';
  const ctx = { fetch, env, cache: new Map(), sleep, today };
  const log = { startedAt, checked: 0, rated: 0, unrated: 0, proposed: 0, published: 0, conflicts: 0, unchanged: 0, writes: 0, capped: false, items: {} };
  let writesLeft = maxWrites;

  for (const person of politicians) {
    const items = (person.items || []).filter((i) => i.criteria);
    if (!items.length) continue;
    let overlays = (await kv.get(overlayKey(person.id), 'json')) || [];
    for (const item of items) {
      const c = item.criteria;
      const where = `${person.id}/${item.id}`;
      log.checked++;
      let observation;
      const source = sources[c.source];
      try {
        observation = source ? await source(c, ctx) : { ok: false, reason: `unknown source ${c.source}` };
      } catch (e) {
        observation = { ok: false, reason: `source error: ${String(e?.message || e).slice(0, 200)}` };
      }
      const score = scoreItem({ criteria: c, observation, today });
      const decision = decide({ item, score, overlays, overlaysOff });
      log.items[where] = { rated: score.rated, status: score.proposedStatus || null, action: decision.action, reason: decision.reason || score.reason || null };
      if (score.rated) log.rated++; else log.unrated++;

      const key = autorateKey(person.id, item.id);
      const previous = await kv.get(key, 'json');
      const fp = await fingerprint(score);
      if (decision.action === 'none') {
        // A stale proposal that no longer applies is closed, once.
        if (previous && previous.state === 'proposed' && previous.fingerprint !== fp && writesLeft > 0) {
          await kv.put(key, JSON.stringify({ ...previous, state: 'superseded', supersededAt: startedAt, latest: summary(score, decision) }));
          writesLeft--; log.writes++;
        } else log.unchanged++;
        continue;
      }
      if (previous && previous.fingerprint === fp) { log.unchanged++; continue; }
      // A publish costs three writes (overlay, audit, record); never start one the cap cannot finish.
      if (writesLeft < (decision.action === 'publish' ? 3 : 1)) { log.capped = true; continue; }

      const record = {
        politicianId: person.id,
        itemId: item.id,
        itemTitle: item.title,
        metric: c.metric,
        source: c.source,
        kind: c.kind,
        publisher: PUBLISHER[c.source] || null,
        evidenceTitle: c.params?.phrase || null,
        currentStatus: currentStatus(item, overlays),
        ...summary(score, decision),
        fingerprint: fp,
        state: 'proposed',
        createdAt: startedAt,
      };
      if (decision.action === 'publish') {
        const value = overlayRecord(person, item, record, { date: today });
        const stored = await saveApproval(kv, { ...value, approvedBy: AUTORATE_SOURCE }, key, now);
        overlays = [...overlays, stored];
        record.state = 'published';
        record.publishedAt = startedAt;
        log.published++;
        log.writes += 2;
        writesLeft -= 2;
      } else {
        log.proposed++;
        if (decision.conflict) log.conflicts++;
      }
      await kv.put(key, JSON.stringify(record));
      writesLeft--; log.writes++;
    }
  }
  log.finishedAt = new Date().toISOString();
  await kv.put(AUTORATE_RUN_KEY, JSON.stringify(log));
  return log;
}

function summary(score, decision) {
  return {
    rated: score.rated,
    proposedStatus: score.proposedStatus || null,
    confidence: score.confidence ?? null,
    confidenceLabel: score.confidenceLabel || null,
    rationale: score.rationale || null,
    numbers: score.numbers || {},
    evidenceUrl: score.evidenceUrl || null,
    sourceUpdated: score.sourceUpdated || null,
    checkedAt: score.checkedAt || null,
    needsHuman: Boolean(score.needsHuman),
    conflict: Boolean(decision.conflict),
    reason: decision.reason || score.reason || null,
  };
}

/** Proposals waiting for a person, newest first. */
export async function listProposals(kv, { includeClosed = false, limit = 500 } = {}) {
  const out = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: 'autorate:', cursor });
    for (const k of page.keys) {
      if (out.length >= limit) break;
      const v = await kv.get(k.name, 'json');
      if (v && (includeClosed || v.state === 'proposed')) out.push({ key: k.name, ...v });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && out.length < limit);
  out.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || a.key.localeCompare(b.key));
  return out;
}
