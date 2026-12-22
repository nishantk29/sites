// Loads /data/inputs.json and answers the questions both pages ask of it: a figure by id, the default inputs for a plant
// in a market, and the breakeven parts for that pair. Nothing leaves the page.
import { breakevenParts, midpoint } from './calc.js';

export const PARTS = [
  { key: 'capital', name: 'Build cost' },
  { key: 'fixed', name: 'Fixed running cost' },
  { key: 'variable', name: 'Variable running cost' },
  { key: 'fuel', name: 'Fuel' },
];

export async function loadModel() {
  const data = await fetch(new URL('../data/inputs.json', import.meta.url)).then((r) => r.json());
  const fig = (id) => (id ? data.figures[id] : null);
  const val = (id) => fig(id)?.value ?? null;
  // A list with no sourced value gives null, so the page shows a dash instead of Infinity.
  const range = (ids) => {
    const v = ids.map(val).filter((x) => x !== null);
    if (!v.length) return { lo: null, hi: null, mid: null };
    const lo = Math.min(...v); const hi = Math.max(...v);
    return { lo, hi, mid: midpoint(lo, hi) };
  };
  function defaults(plant, mk) {
    const c = data.cases[plant][mk];
    const cf = val(c.cf);
    return { c, capex: range(c.capex), fom: range(c.fom), vom: val(c.vom), hr: c.hr ? val(c.hr) / 1000 : 0, cf: cf === null ? null : cf / 100 };
  }
  const base = () => ({ rate: val(data.defaults.rate), life: val(data.defaults.life), gas: val(data.defaults.gas) });
  // The four parts of the breakeven price at the midpoint of the sources, for the given cost of capital, life and gas price.
  function parts(plant, mk, s = base()) {
    const d = defaults(plant, mk);
    const gas = data.cases[plant].gas;
    return breakevenParts({ capex: d.capex.mid, fom: d.fom.mid, vom: d.vom, heatRate: gas ? d.hr : 0, gas: gas ? s.gas : 0, cf: d.cf, r: s.rate / 100, n: s.life });
  }
  const estimated = (plant, mk) => fig(data.cases[plant][mk].cf)?.kind === 'estimate';
  const markets = Object.fromEntries(Object.entries(data.markets).map(([k, m]) => [k, m.name]));
  return { data, fig, val, defaults, base, parts, estimated, markets };
}

export const total = (p) => (p ? p.capital + p.fixed + p.variable + p.fuel : null);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function fmt(n, d = 0) {
  return n === null || n === undefined || !Number.isFinite(n) ? null : n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}
export const longDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// The sources list: what each source covers, how it is kept current, and when it was last checked.
export function sourcesHtml(data) {
  return `<ul class="srcs">${Object.values(data.sources).map((s) => `<li><span><a target="_blank" class="srcs__name" href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a><span class="sub">${esc(s.covers)}</span></span>
<span class="srcs__meta">${s.how === 'automatic' ? 'Updated by a yearly job' : 'Read by hand'}, last checked ${longDate(s.checked)}${s.edition ? ` (${esc(s.edition)})` : ''}. ${s.termsUrl ? `<a href="${esc(s.termsUrl)}" rel="noopener">${esc(s.terms)}</a>` : esc(s.terms)}</span></li>`).join('')}</ul>`;
}
