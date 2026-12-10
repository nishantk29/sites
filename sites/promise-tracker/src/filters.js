// Filtering shared by the server render. public/app.js mirrors this logic on
// the client using the same data-* attributes, so both paths agree.
import { SECTIONS, STATUSES } from './lib.js';

/** Lower-cased text a search query is matched against. */
export function searchText(item, politician) {
  const topicLabels = item.topics.map((t) => politician.topics.find((x) => x.id === t)?.label || t);
  return [item.plainTitle || '', item.title, item.forYou || '', item.summary, item.rationale, ...topicLabels, ...item.sources.map((s) => `${s.publisher} ${s.title}`)]
    .join(' ')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/** Reads and sanitises filter params; unknown values are dropped. show=all lists every row instead of the first few per section. */
export function readFilters(searchParams, politician) {
  const q = (searchParams.get('q') || '').trim().slice(0, 100);
  const topic = searchParams.get('topic') || '';
  const status = searchParams.get('status') || '';
  const section = searchParams.get('section') || '';
  return {
    q,
    topic: (politician.topics || []).some((t) => t.id === topic) ? topic : '',
    status: STATUSES.includes(status) ? status : '',
    section: SECTIONS.some((s) => s.id === section) ? section : '',
    all: searchParams.get('show') === 'all',
  };
}

export const hasFilters = (f) => Boolean(f.q || f.topic || f.status || f.section);

export function itemMatches(item, politician, f) {
  if (f.section && item.section !== f.section) return false;
  if (f.status && item.status !== f.status) return false;
  if (f.topic && !item.topics.includes(f.topic)) return false;
  if (f.q) {
    const hay = searchText(item, politician);
    const terms = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.every((t) => hay.includes(t))) return false;
  }
  return true;
}

/** Rows shown per section before "Show more" (the rest are in the page, hidden, so filters and links still find them). */
export const LIST_STEP = 10;
