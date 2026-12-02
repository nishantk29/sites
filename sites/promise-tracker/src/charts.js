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
  const legend = `<ul class="nk-legend">${STATUS_ORDER.map((s) => `<li><i class="sw ${STATUS_CLASS[s]}"></i>${STATUS_LABEL[s]} <b>${counts[s] || 0}</b></li>`).join('')}</ul>`;
  return { svg, legend, total };
}

/** Plain semicircle gauge, score 0-10 (no gradients). */
export function gauge(score, { label = 'Promise score' } = {}) {
  const tid = id('g'); const r = 90, cx = 100, cy = 100;
  const pt = (f) => [cx - r * Math.cos(Math.PI * f), cy - r * Math.sin(Math.PI * f)];
  const [x0, y0] = pt(0), [x1, y1] = pt(1);
  const track = `<path class="g-track" d="M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}"/>`;
  let val = '';
  if (score != null && score > 0) {
    const f = Math.max(0, Math.min(1, score / 10)); const [xe, ye] = pt(f);
    val = `<path class="g-value" d="M${x0} ${y0} A${r} ${r} 0 0 1 ${xe.toFixed(2)} ${ye.toFixed(2)}"/>`;
  }
  const ticks = [0, 5, 10].map((t) => { const [tx, ty] = pt(t / 10); return `<text class="c-ink2" x="${tx.toFixed(0)}" y="${(ty + 22).toFixed(0)}" text-anchor="middle" font-size="11">${t}</text>`; }).join('');
  return `<svg class="gauge-svg" viewBox="0 -4 200 130" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(label)}: ${score == null ? 'not enough data yet' : score.toFixed(1) + ' out of 10'}</title>${track}${val}${ticks}</svg>`;
}

const PROGRESS_KEYS = ['kept', 'in_progress', 'stalled', 'broken'];

/** Stacked columns by month: Done / Working / Stuck / Broken counts at month end. */
export function progressOverTime(months, { label = 'Promises with progress, by month', narrow = false } = {}) {
  const tid = id('p'); const W = narrow ? 360 : 640, H = narrow ? 200 : 220, pad = { l: 30, r: 8, t: 10, b: 26 };
  const max = Math.max(1, ...months.map((m) => sum(m, PROGRESS_KEYS)));
  const nice = Math.ceil(max / 10) * 10; const bw = (W - pad.l - pad.r) / Math.max(1, months.length);
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / nice);
  const grid = [0, nice / 2, nice].map((v) => `<line class="c-hair" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="c-ink2" x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11">${v}</text>`).join('');
  const every = narrow && months.length > 6 ? 2 : 1;
  const cols = months.map((m, i) => {
    let acc = 0; const x = pad.l + i * bw + bw * 0.18; const w = bw * 0.64;
    const rects = PROGRESS_KEYS.map((k) => { const v = m[k] || 0; if (!v) return ''; const y1 = y(acc + v), y0 = y(acc); acc += v; return `<rect class="${STATUS_CLASS[k]}" x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${(y0 - y1).toFixed(1)}"/>`; }).join('');
    const lab = i % every === 0 ? `<text class="c-ink2" x="${(x + w / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11">${esc(m.label)}</text>` : '';
    return rects + lab;
  }).join('');
  const last = months[months.length - 1];
  const summary = last ? `${label}. At the end of ${last.label}: ${PROGRESS_KEYS.map((k) => `${STATUS_LABEL[k]} ${last[k] || 0}`).join(', ')}.` : `${label}. No months yet.`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(summary)}</title>${grid}${cols}</svg>`;
  const table = `<table><caption class="visually-hidden">${esc(label)}</caption><thead><tr><th scope="col">Month</th>${PROGRESS_KEYS.map((k) => `<th scope="col">${STATUS_LABEL[k]}</th>`).join('')}</tr></thead><tbody>${months.map((m) => `<tr><th scope="row">${esc(m.label)}</th>${PROGRESS_KEYS.map((k) => `<td>${m[k] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return { svg, table };
}

/** Horizontal stacked bars per topic. rows: [{label, counts}] */
export function topicBreakdown(rows, { label = 'Promises by topic', narrow = false } = {}) {
  const tid = id('t'); const W = narrow ? 360 : 640, rh = 26, lw = narrow ? 128 : 170; const H = rows.length * rh + 4;
  const max = Math.max(1, ...rows.map((r) => sum(r.counts)));
  const sc = (W - lw - 30) / max;
  const clip = (s) => (narrow && s.length > 17 ? s.slice(0, 16).trimEnd() + '…' : s);
  const body = rows.map((r, i) => {
    let x = lw; const yy = i * rh + 4; const tot = sum(r.counts);
    const segs = STATUS_ORDER.map((s) => { const v = r.counts[s] || 0; if (!v) return ''; const rr = `<rect class="${STATUS_CLASS[s]}" x="${x.toFixed(1)}" y="${yy + 4}" width="${Math.max(v * sc - 1.5, 1).toFixed(1)}" height="14"/>`; x += v * sc; return rr; }).join('');
    return `<text class="c-ink" x="0" y="${yy + 16}" font-size="13">${esc(clip(r.label))}</text>${segs}<text class="c-ink2" x="${(x + 6).toFixed(1)}" y="${yy + 16}" font-size="12">${tot}</text>`;
  }).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(label)}: ${esc(rows.map((r) => `${r.label} ${sum(r.counts)}`).join(', '))}</title>${body}</svg>`;
  const table = `<table><caption class="visually-hidden">${esc(label)}</caption><thead><tr><th scope="col">Topic</th>${STATUS_ORDER.map((s) => `<th scope="col">${STATUS_LABEL[s]}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.label)}</th>${STATUS_ORDER.map((s) => `<td>${r.counts[s] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return { svg, table };
}

/** Same-day-of-term comparison. rows: [{name, score|null, note}] */
export function compareChart(rows, { label = 'Promise score at the same point in the term', narrow = false } = {}) {
  const tid = id('c'); const W = narrow ? 360 : 640, rh = 44, lw = narrow ? 110 : 150; const H = rows.length * rh;
  const sc = (W - lw - 44) / 10;
  const body = rows.map((r, i) => {
    const yy = i * rh;
    const bar = r.score == null
      ? `<rect class="c-dash" x="${lw}" y="${yy + 12}" width="${10 * sc}" height="18"/><text class="c-ink2" x="${lw + 10}" y="${yy + 25}" font-size="12">${esc(r.note || 'Not gathered yet')}</text>`
      : `<rect class="c-fill" x="${lw}" y="${yy + 12}" width="${10 * sc}" height="18"/><rect class="c-inkfill" x="${lw}" y="${yy + 12}" width="${(r.score * sc).toFixed(1)}" height="18"/><text class="c-ink" x="${(lw + 10 * sc + 8).toFixed(1)}" y="${yy + 26}" font-size="13">${r.score.toFixed(1)}</text>`;
    return `<text class="c-ink" x="0" y="${yy + 26}" font-size="13">${esc(r.name)}</text>${bar}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(label)}: ${esc(rows.map((r) => `${r.name} ${r.score == null ? (r.note || 'not gathered yet').toLowerCase() : r.score.toFixed(1)}`).join('; '))}</title>${body}</svg>`;
}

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
