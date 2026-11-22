// Inline SVG charts built from page data. No client JS. Each returns { svg, table } where
// table is an HTML fallback with the same numbers.
import { STATUS_ORDER, STATUS_LABEL, PROMISE_SECTIONS } from './score.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const STATUS_VAR = { kept: 'var(--st-done)', in_progress: 'var(--st-working)', stalled: 'var(--st-stuck)', broken: 'var(--st-broken)', not_started: 'var(--st-none)' };
let uid = 0; const id = (p) => `${p}-${++uid}`;

export function statusBar(counts, { label = 'Promises by status', height = 16 } = {}) {
  const total = STATUS_ORDER.reduce((a, s) => a + (counts[s] || 0), 0);
  const tid = id('sb'); let x = 0;
  const segs = total ? STATUS_ORDER.filter((s) => counts[s]).map((s) => {
    const w = (counts[s] / total) * 1000; const r = `<rect x="${x.toFixed(1)}" y="0" width="${Math.max(w - 2, 1).toFixed(1)}" height="${height}" fill="${STATUS_VAR[s]}"/>`; x += w; return r;
  }).join('') : `<rect x="0" y="0" width="1000" height="${height}" fill="var(--fill)"/>`;
  const aria = total ? STATUS_ORDER.map((s) => `${STATUS_LABEL[s]} ${counts[s] || 0}`).join(', ') : 'No items yet';
  const svg = `<svg viewBox="0 0 1000 ${height}" preserveAspectRatio="none" role="img" aria-labelledby="${tid}" style="border-radius:4px"><title id="${tid}">${esc(label)}: ${esc(aria)} of ${total}.</title>${segs}</svg>`;
  const legend = `<ul class="nk-legend">${STATUS_ORDER.map((s) => `<li><i style="background:${STATUS_VAR[s]}"></i>${STATUS_LABEL[s]} <b>${counts[s] || 0}</b></li>`).join('')}</ul>`;
  return { svg, legend, total };
}

/** Plain semicircle gauge, score 0-10. */
export function gauge(score, { label = 'Promise score' } = {}) {
  const tid = id('g'); const r = 90, cx = 100, cy = 100;
  const pt = (f) => [cx - r * Math.cos(Math.PI * f), cy - r * Math.sin(Math.PI * f)];
  const [x0, y0] = pt(0), [x1, y1] = pt(1);
  const track = `<path d="M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="var(--fill)" stroke-width="14" stroke-linecap="butt"/>`;
  let val = '';
  if (score != null) { const f = Math.max(0, Math.min(1, score / 10)); const [xe, ye] = pt(f); val = `<path d="M${x0} ${y0} A${r} ${r} 0 0 1 ${xe.toFixed(2)} ${ye.toFixed(2)}" fill="none" stroke="var(--ink)" stroke-width="14" stroke-linecap="butt"/>`; }
  const ticks = [0, 5, 10].map((t) => { const [tx, ty] = pt(t / 10); return `<text x="${tx.toFixed(0)}" y="${(ty + 22).toFixed(0)}" text-anchor="middle" font-size="11" fill="var(--ink-2)">${t}</text>`; }).join('');
  return `<svg viewBox="0 -4 200 130" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(label)}: ${score == null ? 'not enough data yet' : score.toFixed(1) + ' out of 10'}</title>${track}${val}${ticks}</svg>`;
}

/** Stacked columns by month: Done / Working / Stuck / Broken counts reached by month end. */
export function progressOverTime(months, { label = 'Progress over time', narrow = false } = {}) {
  const tid = id('p'); const W = narrow ? 360 : 640, H = narrow ? 200 : 220, pad = { l: 28, r: 8, t: 10, b: 26 };
  const keys = ['kept', 'in_progress', 'stalled', 'broken'];
  const max = Math.max(1, ...months.map((m) => keys.reduce((a, k) => a + (m[k] || 0), 0)));
  const nice = Math.ceil(max / 10) * 10; const bw = (W - pad.l - pad.r) / months.length;
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / nice);
  const grid = [0, nice / 2, nice].map((v) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--hairline)"/><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--ink-2)">${v}</text>`).join('');
  const cols = months.map((m, i) => { let acc = 0; const x = pad.l + i * bw + bw * 0.18; const w = bw * 0.64;
    const rects = keys.map((k) => { const v = m[k] || 0; if (!v) return ''; const y1 = y(acc + v), y0 = y(acc); acc += v; return `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${(y0 - y1).toFixed(1)}" fill="${STATUS_VAR[k]}"/>`; }).join('');
    return `${rects}<text x="${(x + w / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--ink-2)">${esc(m.label)}</text>`; }).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(label)}</title>${grid}${cols}</svg>`;
  const table = `<table><thead><tr><th scope="col">Month</th>${keys.map((k) => `<th scope="col">${STATUS_LABEL[k]}</th>`).join('')}</tr></thead><tbody>${months.map((m) => `<tr><th scope="row">${esc(m.label)}</th>${keys.map((k) => `<td>${m[k] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return { svg, table };
}

/** Horizontal stacked bars per topic. rows: [{label, counts}] */
export function topicBreakdown(rows, { label = 'Promises by topic', narrow = false } = {}) {
  const tid = id('t'); const W = narrow ? 360 : 640, rh = 26, lw = narrow ? 140 : 170; const H = rows.length * rh + 4;
  const max = Math.max(1, ...rows.map((r) => STATUS_ORDER.reduce((a, s) => a + (r.counts[s] || 0), 0)));
  const sc = (W - lw - 30) / max;
  const body = rows.map((r, i) => { let x = lw; const yy = i * rh + 4; const tot = STATUS_ORDER.reduce((a, s) => a + (r.counts[s] || 0), 0);
    const segs = STATUS_ORDER.map((s) => { const v = r.counts[s] || 0; if (!v) return ''; const rr = `<rect x="${x.toFixed(1)}" y="${yy + 4}" width="${Math.max(v * sc - 1.5, 1).toFixed(1)}" height="14" fill="${STATUS_VAR[s]}"/>`; x += v * sc; return rr; }).join('');
    return `<text x="0" y="${yy + 16}" font-size="13" fill="var(--ink)">${esc(r.label)}</text>${segs}<text x="${(x + 6).toFixed(1)}" y="${yy + 16}" font-size="12" fill="var(--ink-2)">${tot}</text>`; }).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(label)}</title>${body}</svg>`;
  const table = `<table><thead><tr><th scope="col">Topic</th>${STATUS_ORDER.map((s) => `<th scope="col">${STATUS_LABEL[s]}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.label)}</th>${STATUS_ORDER.map((s) => `<td>${r.counts[s] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return { svg, table };
}

/** Same-day-of-term comparison. rows: [{name, score|null, note}] */
export function compareChart(rows, { label = 'Promise score at the same point in the term', narrow = false } = {}) {
  const tid = id('c'); const W = narrow ? 360 : 640, rh = 44, lw = narrow ? 110 : 150; const H = rows.length * rh;
  const sc = (W - lw - 60) / 10;
  const body = rows.map((r, i) => { const yy = i * rh;
    const bar = r.score == null
      ? `<rect x="${lw}" y="${yy + 12}" width="${10 * sc}" height="18" fill="none" stroke="var(--hairline)" stroke-dasharray="4 4"/><text x="${lw + 10}" y="${yy + 25}" font-size="12" fill="var(--ink-2)">${esc(r.note || 'Not gathered yet')}</text>`
      : `<rect x="${lw}" y="${yy + 12}" width="${10 * sc}" height="18" fill="var(--fill)"/><rect x="${lw}" y="${yy + 12}" width="${(r.score * sc).toFixed(1)}" height="18" fill="var(--ink)"/><text x="${(lw + 10 * sc + 8).toFixed(1)}" y="${yy + 26}" font-size="13" fill="var(--ink)">${r.score.toFixed(1)}</text>`;
    return `<text x="0" y="${yy + 26}" font-size="13" fill="var(--ink)">${esc(r.name)}</text>${bar}`; }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(label)}: ${rows.map((r) => `${r.name} ${r.score == null ? 'not gathered yet' : r.score.toFixed(1)}`).join('; ')}</title>${body}</svg>`;
}

/** Month-end cumulative counts from each item's history (latest update when no history). */
export function monthlyProgress(p) {
  const out = []; const start = new Date(p.termStart + 'T00:00:00Z'); const end = new Date(p.reviewedThrough + 'T00:00:00Z');
  for (let d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1)); d <= end; d.setUTCMonth(d.getUTCMonth() + 1)) {
    const me = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)); const asOf = (me > end ? end : me).toISOString().slice(0, 10);
    const row = { label: d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }), asOf, kept: 0, in_progress: 0, stalled: 0, broken: 0 };
    for (const it of p.items) { if (!PROMISE_SECTIONS.has(it.section)) continue; let s = null;
      for (const e of (it.history?.length ? it.history : [{ date: it.dates?.lastUpdated, status: it.status }])) if (e.date && e.date <= asOf) s = e.status;
      if (s && s in row && s !== 'not_started') row[s]++; }
    out.push(row);
  }
  return out;
}
export function topicRows(p) {
  const lab = Object.fromEntries(p.topics.map((t) => [t.id, t.label])); const m = new Map();
  for (const it of p.items) { if (!PROMISE_SECTIONS.has(it.section)) continue; for (const t of it.topics) { if (!m.has(t)) m.set(t, { label: lab[t] || t, counts: {} }); const c = m.get(t).counts; c[it.status] = (c[it.status] || 0) + 1; } }
  return [...m.values()].sort((a, b) => Object.values(b.counts).reduce((x, y) => x + y, 0) - Object.values(a.counts).reduce((x, y) => x + y, 0));
}
