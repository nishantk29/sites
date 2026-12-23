// What the public site shows. One place, so no page, share card or data file can leak a hidden item.
//
// Owner decisions, 2026-12-21:
// - An item is shown when it has a written rule. There are two kinds.
//   Checked by program: the item has `criteria`, and the last run of scripts/check-records.mjs found the public
//   record agreeing with the published status. That run's date is the item's "last checked" date. If the record
//   stops agreeing, the item comes off the site until a person looks.
//   Set by AI (basis "hand"): the item has a `rule` (what each status means and the record that decides it) and no `criteria`.
//   An AI read that record and set the status on rule.setOn. The page says "Set by AI on <date>".
// - A person is shown only when they have at least one shown item.
// - Everything else stays in data/politicians/*.json for the review queue and comes back the day it gets a rule.
//
// Closed records (terms that have ended, statuses set by hand at the end of the term) were dropped from the site
// on the same day. The files stay in the repo; a name added here would bring its record back.
export const CLOSED_RECORDS = [];

export const checkKey = (personId, itemId) => `${personId}/${itemId}`;

/** The check record for an item, or null. */
export function checkFor(checks, personId, itemId) {
  return checks?.items?.[checkKey(personId, itemId)] || null;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** 'checked' (a program rechecks it), 'hand' (an AI set it from the rule's record) or null (not shown). */
export function itemBasis(person, item, checks) {
  if (item.criteria) {
    const c = checkFor(checks, person.id, item.id);
    return c && c.ok && c.status === item.status && ISO.test(c.checkedAt || '') ? 'checked' : null;
  }
  return item.rule && ISO.test(item.rule.setOn || '') ? 'hand' : null;
}

/** True when the item is shown. */
export const itemShown = (person, item, checks) => itemBasis(person, item, checks) !== null;

const isClosed = (p, today) => CLOSED_RECORDS.includes(p.id) && Boolean(p.termEnd) && p.termEnd < today;

/**
 * The public view of one person, or null when nothing of theirs is shown.
 * Adds: closed (bool), lastChecked (oldest program check date among shown items, or null), heldBack (how many items
 * are on file but not shown), and on each item: basis, check (its record, or null when set by hand) and
 * advancesTitles (the promises it moves, as { id, title, shown }).
 */
export function publicPerson(person, checks, today) {
  const all = person.items || [];
  if (isClosed(person, today)) {
    return { ...person, items: all, closed: true, lastChecked: person.termEnd, heldBack: 0 };
  }
  const byId = new Map(all.map((i) => [i.id, i]));
  const items = all.filter((i) => itemShown(person, i, checks)).map((i) => {
    const basis = itemBasis(person, i, checks);
    return {
      ...i,
      basis,
      check: basis === 'checked' ? checkFor(checks, person.id, i.id) : null,
      advancesTitles: (i.advances || []).map((id) => byId.get(id)).filter(Boolean).map((t) => ({ id: t.id, title: t.plainTitle || t.title, shown: itemShown(person, t, checks) })),
    };
  });
  if (!items.length) return null;
  const shown = new Set(items.map((i) => i.id));
  // The date of the last program run, taken only from items a program checks. Hand-set items never move it.
  const lastChecked = items.filter((i) => i.check).map((i) => i.check.checkedAt).sort()[0] || null;
  const featured = (person.featured || []).filter((id) => shown.has(id));
  return { ...person, items, featured, closed: false, lastChecked, heldBack: all.length - items.length };
}

/** Everyone the site shows: people in office first (newest term first), then closed records. */
export function publicPeople(people, checks, today) {
  return people.map((p) => publicPerson(p, checks, today)).filter(Boolean)
    .sort((a, b) => Number(a.closed) - Number(b.closed) || (b.termStart || '').localeCompare(a.termStart || ''));
}
