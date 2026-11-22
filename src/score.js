// Promise score and status-as-of helpers. Pure functions; no I/O.
export const STATUS_ORDER = ['kept', 'in_progress', 'stalled', 'broken', 'not_started'];
export const STATUS_LABEL = { kept: 'Done', in_progress: 'Working on it', stalled: 'Stuck', broken: 'Broken', not_started: 'Not started' };
export const PROMISE_SECTIONS = new Set(['platform', 'promise']);
export const MIN_ITEMS = 5;
const DAY = 86400000;
const toDay = (iso) => Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY);

/** Inclusive day count: termStart is day 1. */
export function dayOfTerm(termStart, asOf) { return toDay(asOf) - toDay(termStart) + 1; }
export function termLength(termStart, termEnd) { return toDay(termEnd) - toDay(termStart) + 1; }

/** Item history: explicit `history`, else one entry at dates.lastUpdated with the current status. */
export function historyOf(item) {
  const h = Array.isArray(item.history) && item.history.length ? item.history : [{ date: item.dates?.lastUpdated, status: item.status }];
  return [...h].filter((e) => e.date).sort((a, b) => a.date.localeCompare(b.date));
}

/** Status on a date, or null if the item didn't exist yet (in-office promise made later). */
export function statusAsOf(item, date) {
  if (item.section === 'promise' && item.dates?.promised && item.dates.promised > date) return null;
  let s = null;
  for (const e of historyOf(item)) if (e.date <= date) s = e.status;
  if (s) return s;
  return item.section === 'platform' ? 'not_started' : null;
}

/**
 * score = 10 * (Done + 0.5 * Working) / (Done + Working + Stuck + Broken + w * NotStarted)
 * w = min(1, day of term / days in full term). Counts platform + promise items only.
 */
export function promiseScore(p, { asOf = p.reviewedThrough, items = p.items } = {}) {
  const counts = { kept: 0, in_progress: 0, stalled: 0, broken: 0, not_started: 0 };
  for (const it of items || []) {
    if (!PROMISE_SECTIONS.has(it.section)) continue;
    const s = asOf === p.reviewedThrough ? it.status : statusAsOf(it, asOf);
    if (s && s in counts) counts[s]++;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const hasTerm = p.termStart && p.termEnd;
  const day = hasTerm ? Math.max(0, dayOfTerm(p.termStart, asOf)) : null;
  const full = hasTerm ? termLength(p.termStart, p.termEnd) : null;
  const w = hasTerm ? Math.min(1, day / full) : 1;
  const num = counts.kept + 0.5 * counts.in_progress;
  const den = counts.kept + counts.in_progress + counts.stalled + counts.broken + w * counts.not_started;
  const base = { counts, total, day, full, w, num, den, asOf };
  if (total < MIN_ITEMS) return { ...base, score: null, reason: 'not-enough-data' };
  if (!(den > 0)) return { ...base, score: null, reason: 'no-denominator' };
  return { ...base, score: Math.round((10 * num / den) * 10) / 10, reason: null };
}
export const formatScore = (r) => (r.score == null ? 'Not enough data yet' : r.score.toFixed(1));
