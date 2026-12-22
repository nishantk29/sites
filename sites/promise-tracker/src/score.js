// Promise score and status-as-of helpers. Pure functions; no I/O.
export const STATUS_ORDER = ['kept', 'in_progress', 'stalled', 'broken', 'not_started', 'unknown'];
/** The statuses a rule spells out and the scores count. Unknown means no record settles it, so it is left out of both. */
export const RULED_STATUSES = STATUS_ORDER.filter((st) => st !== 'unknown');
export const STATUS_LABEL = { kept: 'Done', in_progress: 'Working on it', stalled: 'Stuck', broken: 'Broken', not_started: 'Not started', unknown: 'Unknown' };
export const PROMISE_SECTIONS = new Set(['platform', 'promise']);
export const MIN_REVIEWED = 5;
const DAY = 86400000;
const toDay = (iso) => Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY);
const fromDay = (n) => new Date(n * DAY).toISOString().slice(0, 10);

/** Inclusive day count: termStart is day 1. */
export function dayOfTerm(termStart, asOf) { return toDay(asOf) - toDay(termStart) + 1; }
export function termLength(termStart, termEnd) { return toDay(termEnd) - toDay(termStart) + 1; }
/** ISO date of day N of a term (day 1 = termStart). */
export function dateOfDay(termStart, n) { return fromDay(toDay(termStart) + n - 1); }

/** Item history: explicit `history`, else one entry at dates.lastUpdated with the current status. */
export function historyOf(item) {
  const h = Array.isArray(item.history) && item.history.length ? item.history : [{ date: item.dates?.lastUpdated, status: item.status }];
  return [...h].filter((e) => e && e.date).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Status on a date: the latest history entry on or before it.
 * Before the first entry: platform items were pledged before the term, so they
 * count as not_started; in-office promises count as not_started only once they
 * were made (dates.promised on or before the date), otherwise they are left out (null).
 */
export function statusAsOf(item, date) {
  const promisedLater = item.section === 'promise' && item.dates?.promised && item.dates.promised > date;
  if (promisedLater) return null;
  let s = null;
  for (const e of historyOf(item)) if (e.date <= date) s = e.status;
  if (s) return s;
  if (item.section === 'platform') return 'not_started';
  if (item.section === 'promise' && item.dates?.promised && item.dates.promised <= date) return 'not_started';
  return null;
}

/** Counts of promise-type items (platform + promise) by status as of a date. */
export function countsAsOf(items, asOf) {
  const counts = { kept: 0, in_progress: 0, stalled: 0, broken: 0, not_started: 0 };
  for (const it of items || []) {
    if (!PROMISE_SECTIONS.has(it.section)) continue;
    const s = statusAsOf(it, asOf);
    if (s && s in counts) counts[s]++;
  }
  return counts;
}

/**
 * score = 10 * (Done + 0.5 * Working) / (Done + Working + Stuck + Broken + w * NotStarted)
 * w = min(1, day of term / days in full term). Counts platform + promise items only,
 * from published statuses (never the review queue).
 * Returns score null with reason 'no-denominator' or 'not-enough-data' (< 5 reviewed).
 */
export function promiseScore(p, { asOf = p.reviewedThrough, items = p.items } = {}) {
  const counts = countsAsOf(items, asOf);
  const total = RULED_STATUSES.reduce((a, s) => a + counts[s], 0);
  const reviewed = total - counts.not_started;
  const hasTerm = Boolean(p.termStart && p.termEnd);
  const full = hasTerm ? termLength(p.termStart, p.termEnd) : null;
  const day = p.termStart ? dayOfTerm(p.termStart, asOf) : null;
  const w = hasTerm ? Math.min(1, Math.max(0, day / full)) : 1;
  const num = counts.kept + 0.5 * counts.in_progress;
  const den = counts.kept + counts.in_progress + counts.stalled + counts.broken + w * counts.not_started;
  const base = { counts, total, reviewed, day, full, w, num, den, asOf };
  if (!(den > 0)) return { ...base, score: null, reason: 'no-denominator' };
  if (reviewed < MIN_REVIEWED) return { ...base, score: null, reason: 'not-enough-data' };
  return { ...base, score: Math.round((10 * num / den) * 10) / 10, reason: null };
}

export const formatScore = (r) => (r.score == null ? 'Not enough data yet' : r.score.toFixed(1));

/** Staged-credit score. The previous promiseScore() formula is unchanged and remains the default comparison baseline. */

export const STAGE_ORDER = ['none', 'announced', 'funded', 'rolling_out', 'in_effect'];
export const STAGE_CREDIT = { none: 0, announced: 0.15, funded: 0.4, rolling_out: 0.7, in_effect: 1 };
export const STAGE_LABEL = {
  none: 'No action',
  announced: 'Announced',
  funded: 'Funded or legislated',
  rolling_out: 'Rolling out',
  in_effect: 'In effect and measured',
};
/** Scope weights: citywide or core campaign pledge = 3, major program = 2, narrow or local = 1. */
export const SCOPE_WEIGHT = { narrow: 1, major: 2, citywide: 3 };
/** Actions may not contribute more than this share of campaign/in-office promise weight. */
export const ACTION_WEIGHT_SHARE_CAP = 0.25;

/**
 * Stage used when the item does not set one. Kept = in effect; working on it =
 * rolling out (the existing rule is that in_progress means real partial progress);
 * stalled = announced; not started or broken = no action (broken still deducts:
 * zero credit, full weight in the denominator).
 */
export function inferredStage(status) {
  if (status === 'kept') return 'in_effect';
  if (status === 'in_progress') return 'rolling_out';
  if (status === 'stalled') return 'announced';
  return 'none';
}

/** Explicit item.scope, else citywide for featured pledges, narrow for actions, major otherwise. */
export function inferredScope(item, { featured = [] } = {}) {
  if (item.scope === 'narrow' || item.scope === 'major' || item.scope === 'citywide') return item.scope;
  if ((featured || []).includes(item.id)) return 'citywide';
  if (item.section === 'action') return 'narrow';
  return 'major';
}

/**
 * Stage and credit as of a date. An explicit item.stage applies on or after
 * dates.lastUpdated; earlier dates use the status history. Broken always scores 0.
 */
export function stageAsOf(item, date) {
  const status = statusAsOf(item, date);
  if (status == null) return null;
  const explicit = item.stage && STAGE_CREDIT[item.stage] != null && item.dates?.lastUpdated && item.dates.lastUpdated <= date;
  const stage = status === 'broken' ? 'none' : (explicit ? item.stage : inferredStage(status));
  const credit = status === 'broken' ? 0 : STAGE_CREDIT[stage];
  return { status, stage, credit };
}

/**
 * Staged-credit score, 0–10, one decimal.
 * credit = 0 / 0.15 / 0.40 / 0.70 / 1.00 by official stage; broken or dropped = 0.
 * weight = 1, 2 or 3 by scope. Platform and promise items always count.
 * Action items count too, but their total weight is capped at 25% of the
 * platform+promise weight so standalone announcements cannot inflate the score
 * without bound. The five-item threshold still applies to platform+promise
 * items that are not "Not started". Same function for every politician.
 */
export function stagedScore(p, { asOf = p.reviewedThrough, items = p.items } = {}) {
  const featured = p.featured || [];
  const promiseRows = [];
  const actionRows = [];
  for (const it of items || []) {
    const ev = stageAsOf(it, asOf);
    if (!ev || ev.status === 'unknown') continue;
    const scope = inferredScope(it, { featured });
    const weight = SCOPE_WEIGHT[scope];
    const row = { id: it.id, section: it.section, title: it.title, ...ev, scope, weight, num: weight * ev.credit, den: weight };
    if (PROMISE_SECTIONS.has(it.section)) promiseRows.push(row);
    else if (it.section === 'action') actionRows.push(row);
  }
  const Wp = promiseRows.reduce((a, r) => a + r.weight, 0);
  const Wa = actionRows.reduce((a, r) => a + r.weight, 0);
  const cap = Wp * ACTION_WEIGHT_SHARE_CAP;
  const scale = (promiseRows.length && Wa > cap) ? cap / Wa : (promiseRows.length ? 1 : 0);
  const actionsScaled = actionRows.map((r) => ({ ...r, scale, weight: r.weight * scale, num: r.num * scale, den: r.den * scale }));
  const rows = [...promiseRows, ...actionsScaled];
  const num = rows.reduce((a, r) => a + r.num, 0);
  const den = rows.reduce((a, r) => a + r.den, 0);
  const reviewed = promiseRows.filter((r) => r.status !== 'not_started').length;
  const base = { rows, promiseRows, actionRows: actionsScaled, actionScale: scale, num, den, reviewed, promiseWeight: Wp, actionWeight: Wa, actionCap: cap, asOf };
  if (!(den > 0)) return { ...base, score: null, reason: 'no-denominator' };
  if (!promiseRows.length || reviewed < MIN_REVIEWED) return { ...base, score: null, reason: 'not-enough-data' };
  return { ...base, score: Math.round((10 * num / den) * 10) / 10, reason: null };
}


// ---------- the score shown on the site ----------
// Plain on purpose, so a reader can redo it from the page: each promise with a written rule counts once.
// Done earns 1, Working on it earns half, and Stuck, Broken and Not started earn nothing. Orders and other
// actions are not promises and are left out. So is a promise whose status is Unknown: no record says how it stands. No score is given until MIN_RULED promises have a rule.
export const MIN_RULED = 40;
export const RULE_CREDIT = { kept: 1, in_progress: 0.5, stalled: 0, broken: 0, not_started: 0 };

/** items: the shown items of one person. Returns { score (0 to 10, one decimal) or null, counted, counts }. */
export function ruleScore(items) {
  const promises = (items || []).filter((i) => PROMISE_SECTIONS.has(i.section));
  const counts = Object.fromEntries(STATUS_ORDER.map((st) => [st, promises.filter((i) => i.status === st).length]));
  const counted = promises.length - counts.unknown;
  if (counted < MIN_RULED) return { score: null, counted, counts };
  const earned = promises.reduce((n, i) => n + (RULE_CREDIT[i.status] || 0), 0);
  return { score: Math.round((earned / counted) * 100) / 10, counted, counts };
}
