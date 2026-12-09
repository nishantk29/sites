// Inline SVG charts built from page data, server-side. No client JS.
// Colours come from CSS classes (styles.css maps them to tokens), so the SVG
// works under a strict CSP (no style attributes). Every chart has role="img",
// a <title>, and a text or table fallback with the same numbers.
import { STATUS_ORDER, STATUS_LABEL, PROMISE_SECTIONS, statusAsOf } from './score.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** CSS class per status for fills (st-*) and legend swatches (sw-*). */
export const STATUS_CLASS = { kept: 'st-kept', in_progress: 'st-in_progress', stalled: 'st-stalled', broken: 'st-broken', not_started: 'st-not_started' };
let uid = 0;
const id = (p) => `${p}-${++uid}`;
const sum = (c, keys = STATUS_ORDER) => keys.reduce((a, s) => a + (c[s] || 0), 0);

/** Segment data for the status bar: [{status, count, x, width}] on a 0-1000 scale. */
export function statusBarData(counts) {
  const total = sum(counts);
  let x = 0;
  const segments = total ? STATUS_ORDER.filter((s) => counts[s]).map((s) => {
    const width = (counts[s] / total) * 1000;
    const seg = { status: s, count: counts[s], x, width };
    x += width;
    return seg;
  }) : [];
  return { total, segments };
}

export function statusBar(counts, { label = 'Promises by status', height = 16 } = {}) {
  const { total, segments } = statusBarData(counts);
  const tid = id('sb');
  const segs = total
    ? segments.map((g) => `<rect class="${STATUS_CLASS[g.status]}" x="${g.x.toFixed(1)}" y="0" width="${Math.max(g.width - 2, 1).toFixed(1)}" height="${height}"/>`).join('')
    : `<rect class="c-fill" x="0" y="0" width="1000" height="${height}"/>`;
  const aria = total ? STATUS_ORDER.map((s) => `${STATUS_LABEL[s]} ${counts[s] || 0}`).join(', ') : 'nothing yet';
  const svg = `<svg viewBox="0 0 1000 ${height}" preserveAspectRatio="none" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(label)}: ${esc(aria)}, out of ${total}.</title>${segs}</svg>`;
  const legend = `<ul class="nk-legend">${STATUS_ORDER.filter((s) => counts[s]).map((s) => `<li><i class="sw ${STATUS_CLASS[s]}"></i>${STATUS_LABEL[s]} <b>${counts[s] || 0}</b></li>`).join('')}</ul>`;
  return { svg, legend, total };
}

const PROGRESS_KEYS = ['kept', 'in_progress', 'stalled', 'broken'];
const pct = (v) => `${(Math.round(v * 1000) / 1000)}%`;

/*
 * The charts below have no viewBox: SVG units are CSS pixels and x positions are
 * percentages of the chart's width. Text therefore renders at its real size on
 * every screen (never shrunk below 12px or blown up), and bars still fill the column.
 */

/**
 * Labels under the month columns. Up to 6 months: every month. Up to 24: every
 * third month, with the year on each January. Longer: the year on each January.
 * Every other year label gets alt: true, so narrow charts can hide it (CSS).
 */
export function monthTicks(months) {
  const n = months.length;
  const yearOf = (m) => (m.asOf || '').slice(0, 4);
  const isJan = (m) => (m.asOf || '').slice(5, 7) === '01';
  const first = (m) => (isJan(m) ? yearOf(m) : `${m.label} ${yearOf(m)}`);
  if (n <= 6) return months.map((m, i) => ({ i, text: i === 0 ? first(m) : m.label }));
  if (n <= 24) return months.flatMap((m, i) => (i % 3 ? [] : [{ i, text: i === 0 ? first(m) : isJan(m) ? yearOf(m) : m.label }]));
  const firstJan = months.findIndex(isJan);
  const out = months.flatMap((m, i) => (isJan(m) || (i === 0 && (firstJan < 0 || firstJan >= 6)) ? [{ i, text: yearOf(m) }] : []));
  return out.map((t, k) => ({ ...t, alt: out.length > 5 && k % 2 === 1 }));
}

/** Stacked columns by month: Done / Working / Stuck / Broken counts at month end. */
export function progressOverTime(months, { label = 'Promises with progress, by month' } = {}) {
  const tid = id('p'); const H = 200, top = 10, bottom = 28;
  const max = Math.max(1, ...months.map((m) => sum(m, PROGRESS_KEYS)));
  const nice = Math.ceil(max / 10) * 10; const n = Math.max(1, months.length); const bw = 100 / n;
  const y = (v) => top + (H - top - bottom) * (1 - v / nice);
  const steps = [0, nice / 2, nice];
  const axis = `<svg class="pchart__y" width="36" height="${H}" aria-hidden="true" focusable="false">${steps.map((v) => `<text class="c-ink2" x="30" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" font-size="12">${v}</text>`).join('')}</svg>`;
  const grid = steps.map((v) => `<line class="c-hair" x1="0" x2="100%" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`).join('');
  const cols = months.map((m, i) => {
    let acc = 0; const x = i * bw + bw * 0.18; const w = bw * 0.64;
    return PROGRESS_KEYS.map((k) => { const v = m[k] || 0; if (!v) return ''; const y1 = y(acc + v), y0 = y(acc); acc += v; return `<rect class="${STATUS_CLASS[k]}" x="${pct(x)}" y="${y1.toFixed(1)}" width="${pct(w)}" height="${(y0 - y1).toFixed(1)}"/>`; }).join('');
  }).join('');
  const ticks = monthTicks(months).map((t) => {
    const at = t.i === 0 ? 'x="0" text-anchor="start"' : `x="${pct((t.i + 0.5) * bw)}" text-anchor="middle"`;
    return `<text class="c-ink2${t.alt ? ' tick-alt' : ''}" ${at} y="${H - 8}" font-size="12">${esc(t.text)}</text>`;
  }).join('');
  const last = months[months.length - 1];
  const summary = last ? `${label}. At the end of ${monthName(last)}: ${PROGRESS_KEYS.map((k) => `${STATUS_LABEL[k]} ${last[k] || 0}`).join(', ')}.` : `${label}. No months yet.`;
  const plot = `<svg class="pchart__plot" width="100%" height="${H}" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(summary)}</title>${grid}${cols}${ticks}</svg>`;
  const svg = `<div class="pchart">${axis}${plot}</div>`;
  const table = `<table><caption class="visually-hidden">${esc(label)}</caption><thead><tr><th scope="col">Month</th>${PROGRESS_KEYS.map((k) => `<th scope="col">${STATUS_LABEL[k]}</th>`).join('')}</tr></thead><tbody>${months.map((m) => `<tr><th scope="row">${esc(monthName(m))}</th>${PROGRESS_KEYS.map((k) => `<td>${m[k] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return { svg, table };
}

/** One horizontal bar, 0 to 100% of the column: [{cls, value}] segments out of max. */
export function hbar(segments, max, { height = 14 } = {}) {
  let x = 0;
  const rects = segments.filter((g) => g.value > 0).map((g) => {
    const w = (g.value / max) * 100;
    const r = `<rect class="${g.cls}" x="${pct(x)}" y="0" width="${pct(Math.max(w, 0.5))}" height="${height}"/>`;
    x += w;
    return r;
  }).join('');
  return `<svg class="hbar" width="100%" height="${height}" aria-hidden="true" focusable="false">${rects}</svg>`;
}

/** Horizontal stacked bars per topic. rows: [{label, counts}]. Names are HTML text, so they wrap instead of being cut. */
export function topicBreakdown(rows, { label = 'Promises by topic' } = {}) {
  const max = Math.max(1, ...rows.map((r) => sum(r.counts)));
  const items = rows.map((r) => `<li><span class="hbars__label">${esc(r.label)}</span>${hbar(STATUS_ORDER.map((s) => ({ cls: STATUS_CLASS[s], value: r.counts[s] || 0 })), max)}<b class="hbars__n num">${sum(r.counts)}</b></li>`).join('');
  const svg = `<ul class="hbars" aria-label="${esc(label)}">${items}</ul>`;
  const table = `<table><caption class="visually-hidden">${esc(label)}</caption><thead><tr><th scope="col">Topic</th>${STATUS_ORDER.map((s) => `<th scope="col">${STATUS_LABEL[s]}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.label)}</th>${STATUS_ORDER.map((s) => `<td>${r.counts[s] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return { svg, table };
}

/** A 0-10 score as a bar on a track. */
export function scoreBar(score) {
  return `<svg class="hbar hbar--score" width="100%" height="18" aria-hidden="true" focusable="false"><rect class="c-fill" x="0" y="0" width="100%" height="18"/>${score == null ? '' : `<rect class="c-inkfill" x="0" y="0" width="${pct(Math.max(0, Math.min(10, score)) * 10)}" height="18"/>`}</svg>`;
}

const monthName = (m) => `${m.label} ${(m.asOf || '').slice(0, 4)}`.trim();

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Month-end counts of promise-type items by status as of each month end (through reviewedThrough). */
export function monthlyProgress(p) {
  const out = [];
  if (!p.termStart || !p.reviewedThrough || p.reviewedThrough < p.termStart) return out;
  const [sy, sm] = p.termStart.split('-').map(Number);
  const end = p.reviewedThrough;
  for (let y = sy, m = sm; ; m++) {
    if (m > 12) { m = 1; y++; }
    const first = `${y}-${String(m).padStart(2, '0')}-01`;
    if (first > end) break;
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const me = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    const asOf = me > end ? end : me;
    const row = { label: MONTH_SHORT[m - 1], asOf, kept: 0, in_progress: 0, stalled: 0, broken: 0 };
    for (const it of p.items || []) {
      if (!PROMISE_SECTIONS.has(it.section)) continue;
      const s = statusAsOf(it, asOf);
      if (s && s in row) row[s]++;
    }
    out.push(row);
  }
  return out;
}

/** True when progress over time is built mostly from single latest-update dates, not real step-by-step history. */
export function historyIsThin(p) {
  const promises = (p.items || []).filter((i) => PROMISE_SECTIONS.has(i.section));
  if (!promises.length) return true;
  const withSteps = promises.filter((i) => Array.isArray(i.history) && i.history.length > 1).length;
  return withSteps / promises.length < 0.5;
}

/** Topic rows by current status for promise-type items, most promises first. */
export function topicRows(p) {
  const lab = Object.fromEntries((p.topics || []).map((t) => [t.id, t.label])); const m = new Map();
  for (const it of p.items || []) {
    if (!PROMISE_SECTIONS.has(it.section)) continue;
    for (const t of it.topics) {
      if (!m.has(t)) m.set(t, { id: t, label: lab[t] || t, counts: {} });
      const c = m.get(t).counts; c[it.status] = (c[it.status] || 0) + 1;
    }
  }
  return [...m.values()].sort((a, b) => sum(b.counts) - sum(a.counts) || a.label.localeCompare(b.label));
}
