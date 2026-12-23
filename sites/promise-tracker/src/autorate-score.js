// Auto-rating scorer. Pure: no I/O. Turns one observation from an official
// data source into a proposed status for one item, or leaves it unrated.
//
// Rules (docs/auto-rating.md explains them for readers):
// - Missing, failed, stale or ambiguous data leaves the item unrated.
// - "exists" criteria (an order, law or rule is on record): found -> Done (kept),
//   high confidence; the only kind that may publish without a person.
// - "threshold" criteria: target met -> Done; moved from the baseline toward
//   the target -> Working on it; otherwise unrated. All are proposals.
// - A missed deadline proposes Broken at low confidence. Broken is never
//   published without a person, because the methodology needs a reversal on record.
import { STATUS_ORDER } from './score.js';
import { fillTemplate } from './adapters/http.js';

export const CADENCE_DAYS = { daily: 7, weekly: 21, monthly: 75, yearly: 400 };
export const AUTO_PUBLISH_MIN_CONFIDENCE = 0.9;
const SOURCE_KINDS = {
  'nycgov-page': ['exists'],
  'congress-gov-bill': ['exists'],
  'legistar-matter': ['exists'],
  'nyc-open-data': ['threshold'],
  'ny-open-data': ['threshold'],
  'checkbook-nyc': ['threshold'],
  gdelt: ['threshold'],
  'google-factcheck': ['exists'],
  govtrack: ['exists'],
};
const REQUIRED_PARAMS = {
  'nycgov-page': ['phrase'],
  'nyc-open-data': ['dataset', 'select'],
  'ny-open-data': ['dataset', 'select'],
  'checkbook-nyc': ['typeOfData', 'column'],
  'congress-gov-bill': ['congress', 'type', 'number'],
};
const DAY = 86400000;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 2 }));
const isRealDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

/** Checks the schema cannot express. Returns readable error strings. */
export function criteriaErrors(criteria) {
  const errors = [];
  if (!criteria) return errors;
  const kinds = SOURCE_KINDS[criteria.source];
  if (kinds && !kinds.includes(criteria.kind)) errors.push(`criteria: source ${criteria.source} supports kind ${kinds.join(' or ')}, not ${criteria.kind}`);
  for (const p of REQUIRED_PARAMS[criteria.source] || []) {
    if (criteria.params?.[p] === undefined || criteria.params[p] === '') errors.push(`criteria: source ${criteria.source} needs params.${p}`);
  }
  const filled = fillTemplate(criteria.evidenceUrl || '', criteria.params);
  if (/\{[a-zA-Z0-9_]+\}/.test(filled)) errors.push(`criteria: evidenceUrl has a placeholder with no matching param`);
  if (criteria.whenFound && criteria.kind !== 'exists') errors.push('criteria: whenFound only applies to kind exists');
  if (criteria.deadline && !isRealDate(criteria.deadline)) errors.push(`criteria: invalid deadline ${criteria.deadline}`);
  if (criteria.kind === 'threshold' && criteria.baseline !== undefined) {
    const dir = criteria.direction || (criteria.comparator === 'lte' ? 'down' : 'up');
    const wrongSide = dir === 'up' ? criteria.baseline >= criteria.threshold : criteria.baseline <= criteria.threshold;
    if (wrongSide) errors.push('criteria: baseline already meets the threshold for this direction');
  }
  return errors;
}

export function staleLimit(criteria) {
  return Number(criteria.maxAgeDays) || CADENCE_DAYS[criteria.cadence] || CADENCE_DAYS.monthly;
}

const unrated = (reason, extra = {}) => ({ rated: false, reason, ...extra });

function proposal(status, confidence, rationale, obs, today, extra = {}) {
  if (!STATUS_ORDER.includes(status)) throw new Error(`scorer produced unknown status ${status}`);
  return {
    rated: true,
    proposedStatus: status,
    confidence,
    confidenceLabel: confidence >= 0.9 ? 'high' : confidence >= 0.7 ? 'medium' : 'low',
    rationale: rationale.slice(0, 280),
    numbers: obs.numbers || {},
    evidenceUrl: obs.evidenceUrl || null,
    sourceUpdated: obs.sourceUpdated || null,
    checkedAt: today,
    autoPublishEligible: false,
    ...extra,
  };
}

/**
 * item: the data item (for its title only). criteria: item.criteria.
 * observation: what a metric source returned, or { ok: false, reason } on error.
 * today: ISO day of the check.
 */
export function scoreItem({ criteria, observation: obs, today }) {
  if (!criteria) return unrated('no criteria');
  if (!obs) return unrated('no data');
  if (!obs.ok) return unrated(obs.reason || 'source failed', { skipped: Boolean(obs.skipped) });
  if (obs.ambiguous) return unrated(`ambiguous: ${obs.reason || 'unclear answer'}`);
  if (obs.sourceUpdated && obs.sourceUpdated > today) return unrated(`ambiguous: source date ${obs.sourceUpdated} is in the future`);
  const deadlinePassed = Boolean(criteria.deadline && today > criteria.deadline);

  if (criteria.kind === 'exists') {
    if (typeof obs.exists !== 'boolean') return unrated('ambiguous: source did not say whether it exists');
    if (obs.exists) {
      // whenFound: the status the phrase stands for when it is not Done, e.g. a rule page that still says "Proposed".
      const found = criteria.whenFound || 'kept';
      return proposal(found, 0.95, `Found on the official record (${criteria.metric}), checked ${today}.`, obs, today, { autoPublishEligible: found === 'kept' });
    }
    if (deadlinePassed) {
      return proposal('broken', 0.4, `Not on the official record after the ${criteria.deadline} deadline (${criteria.metric}). Broken needs a reversal on record; check before approving.`, obs, today, { needsHuman: true });
    }
    return unrated('not on the official record yet');
  }

  // threshold
  if (!Number.isFinite(obs.value)) return unrated('ambiguous: no number from the source');
  if (!obs.sourceUpdated) return unrated('stale: source gives no update date');
  const age = daysBetween(obs.sourceUpdated, today);
  const limit = staleLimit(criteria);
  if (age > limit) return unrated(`stale: source last updated ${obs.sourceUpdated}, ${age} days ago (limit ${limit})`);

  const { threshold, baseline } = criteria;
  const comparator = criteria.comparator || 'gte';
  const direction = criteria.direction || (comparator === 'lte' ? 'down' : 'up');
  const met = comparator === 'gte' ? obs.value >= threshold : obs.value <= threshold;
  const asOf = `as of ${obs.sourceUpdated}`;
  if (met) {
    return proposal('kept', 0.8, `Official data shows ${fmt(obs.value)} against a target of ${fmt(threshold)} (${criteria.metric}), ${asOf}.`, obs, today, { needsHuman: true });
  }
  if (deadlinePassed) {
    return proposal('broken', 0.4, `Official data shows ${fmt(obs.value)}, short of ${fmt(threshold)} after the ${criteria.deadline} deadline (${criteria.metric}), ${asOf}. Broken needs a reversal on record; check before approving.`, obs, today, { needsHuman: true });
  }
  const start = baseline !== undefined ? baseline : direction === 'up' ? 0 : undefined;
  if (start === undefined) return unrated('no baseline to measure progress from');
  const moved = direction === 'up' ? obs.value > start : obs.value < start;
  if (!moved) return unrated(`no change from the baseline of ${fmt(start)}`);
  const share = threshold !== start ? Math.round((100 * (obs.value - start)) / (threshold - start)) : 0;
  return proposal('in_progress', 0.7, `Official data shows ${fmt(obs.value)}, ${share}% of the way to ${fmt(threshold)} (${criteria.metric}), ${asOf}.`, obs, today, { needsHuman: true });
}
