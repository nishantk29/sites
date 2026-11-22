// Shared helpers: escaping, dates, status vocabulary. No dependencies.

export const SECTIONS = [
  { id: 'platform', label: 'Campaign platform', short: 'Platform', kicker: 'Before taking office' },
  { id: 'promise', label: 'Promises in office', short: 'Promises', kicker: 'Since taking office' },
  { id: 'action', label: 'Actions taken', short: 'Actions', kicker: 'On the record' },
];

export const STATUSES = ['kept', 'in_progress', 'stalled', 'broken', 'not_started'];

const LABELS = {
  pledge: { kept: 'Kept', in_progress: 'In progress', stalled: 'Stalled', broken: 'Broken', not_started: 'Not started' },
  action: { kept: 'Done', in_progress: 'Under way', stalled: 'Stalled', broken: 'Reversed', not_started: 'Announced' },
};

/** Status label for display; actions use their own vocabulary. */
export function statusLabel(status, section) {
  return (section === 'action' ? LABELS.action : LABELS.pledge)[status] || status;
}

export function statusFilterLabel(status) {
  return status === 'kept' ? 'Kept / Done'
    : status === 'in_progress' ? 'In progress / Under way'
    : status === 'broken' ? 'Broken / Reversed'
    : status === 'not_started' ? 'Not started / Announced'
    : LABELS.pledge[status];
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-06-25" -> "June 25, 2026" (no locale or timezone dependence). */
export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** "November 18, 2026" -> "2026-11-18" or null. */
export function parseLongDate(s) {
  const m = /^\s*([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})\s*$/.exec(s || '');
  if (!m) return null;
  const mi = MONTHS.findIndex((x) => x.toLowerCase().startsWith(m[1].toLowerCase().slice(0, 3)));
  if (mi < 0) return null;
  return `${m[3]}-${String(mi + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

export function isoDay(date) {
  return new Date(date).toISOString().slice(0, 10);
}

export function maxDate(dates) {
  return dates.filter(Boolean).sort().at(-1) || '';
}

/** Latest date anything on a politician's page changed or was reviewed. */
export function lastUpdated(p) {
  return maxDate([p.reviewedThrough, ...p.items.map((i) => i.dates.lastUpdated)]);
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
