// Promise score and status-as-of helpers. Pure functions; no I/O.
export const STATUS_ORDER = ['kept', 'in_progress', 'stalled', 'broken', 'not_started'];
export const STATUS_LABEL = { kept: 'Done', in_progress: 'Working on it', stalled: 'Stuck', broken: 'Broken', not_started: 'Not started' };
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
  const total = STATUS_ORDER.reduce((a, s) => a + counts[s], 0);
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
