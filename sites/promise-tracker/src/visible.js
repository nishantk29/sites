// What the public site shows. One place, so no page, share card or data file can leak a hidden item.
//
// Owner decision, 2026-12-21:
// - An item is shown only when it has a written rule (`criteria`) and the last run of scripts/check-records.mjs
//   found the public record agreeing with the published status. That run's date is the item's "last checked" date.
// - A person is shown only when they have at least one shown item, or their file is a closed record (below).
// - Everything else stays in data/politicians/*.json for the review queue and comes back the day it gets a rule.
//
// Closed records: terms that have ended. Their statuses were set by hand from the linked sources when the term
// ended and nothing rechecks them, so each page says so. Empty the list to hide them.
export const CLOSED_RECORDS = ['eric-adams', 'bill-de-blasio'];

export const checkKey = (personId, itemId) => `${personId}/${itemId}`;

/** The check record for an item, or null. */
export function checkFor(checks, personId, itemId) {
  return checks?.items?.[checkKey(personId, itemId)] || null;
}

/** True when the item has a rule and its last check agreed with the published status. */
export function itemShown(person, item, checks) {
  if (!item.criteria) return false;
  const c = checkFor(checks, person.id, item.id);
  return Boolean(c && c.ok && c.status === item.status && /^\d{4}-\d{2}-\d{2}$/.test(c.checkedAt || ''));
}

const isClosed = (p, today) => CLOSED_RECORDS.includes(p.id) && Boolean(p.termEnd) && p.termEnd < today;

/**
 * The public view of one person, or null when nothing of theirs is shown.
 * Adds: closed (bool), lastChecked (oldest check date among shown items), heldBack (how many items are on file
 * but not shown), and on each item: check (its record) and advancesTitles (the plain titles of the promises it moves).
 */
export function publicPerson(person, checks, today) {
  const all = person.items || [];
  if (isClosed(person, today)) {
    return { ...person, items: all, closed: true, lastChecked: person.termEnd, heldBack: 0 };
  }
  const byId = new Map(all.map((i) => [i.id, i]));
  const items = all.filter((i) => itemShown(person, i, checks)).map((i) => ({
    ...i,
    check: checkFor(checks, person.id, i.id),
    advancesTitles: (i.advances || []).map((id) => byId.get(id)).filter(Boolean).map((t) => t.plainTitle || t.title),
  }));
  if (!items.length) return null;
  const shown = new Set(items.map((i) => i.id));
  const lastChecked = items.map((i) => i.check.checkedAt).sort()[0];
  const featured = (person.featured || []).filter((id) => shown.has(id));
  return { ...person, items, featured, closed: false, lastChecked, heldBack: all.length - items.length };
}

/** Everyone the site shows: people in office first (newest term first), then closed records. */
export function publicPeople(people, checks, today) {
  return people.map((p) => publicPerson(p, checks, today)).filter(Boolean)
    .sort((a, b) => Number(a.closed) - Number(b.closed) || (b.termStart || '').localeCompare(a.termStart || ''));
}
