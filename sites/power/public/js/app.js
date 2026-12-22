// The cost to build page. Reads /data/inputs.json and recalculates in the browser; nothing leaves the page.
import { breakeven, revenueRequirement, grossConePerMwDay, midpoint } from './calc.js';

let MARKETS = {};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NF = '<span class="nf">No sourced figure</span>';

function fmt(n, d = 0) {
  return n === null || n === undefined || !Number.isFinite(n) ? null : n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}

const show = (f) => (f.unit === 'year' ? String(f.value) : fmt(f.value, f.dec ?? (f.value % 1 ? 2 : 0)));
const data = await fetch('/data/inputs.json').then((r) => r.json());
MARKETS = Object.fromEntries(Object.entries(data.markets).map(([k, m]) => [k, m.name]));
const fig = (id) => (id ? data.figures[id] : null);
const val = (id) => fig(id)?.value ?? null;

// A short source link. An estimate also gets the est. marker, with its basis as a tooltip.
const link = (f) => `<a class="src" href="${esc(f.url)}" rel="noopener">${esc(f.tag ?? f.source.split(',')[0])}</a>`;
const est = (f) => (f.kind === 'estimate' ? `<span class="est" title="${esc(f.basis)}">est.</span>` : '');
const links = (ids) => {
  const seen = new Set();
  return ids.map(fig).filter(Boolean).filter((f) => f.value !== null && !seen.has(f.tag + f.url) && seen.add(f.tag + f.url)).map((f) => (f.kind === 'estimate' ? `${link(f)} ${est(f)}` : link(f))).join(' ');
};
const details = (ids) => `<details class="det"><summary>Details</summary><ul>${ids.map(fig).filter(Boolean).map((f) => (
  f.value === null
    ? `<li>${esc(f.label)}: not found. ${esc(f.searched)}</li>`
    : `<li>${esc(f.label)}: ${show(f)} ${esc(f.unit)}. ${link(f)}, ${esc(f.date)}, ${esc(f.kind)}${f.basis ? `. ${esc(f.basis)}` : ''}${f.note ? `. ${esc(f.note)}` : ''}</li>`
)).join('')}</ul></details>`;

function defaults(plant, mk) {
  const c = data.cases[plant][mk];
  // A list with no sourced value gives null, so the page shows Not found instead of Infinity.
  const range = (ids) => {
    const v = ids.map(val).filter((x) => x !== null);
    if (!v.length) return { lo: null, hi: null, mid: null };
    const lo = Math.min(...v); const hi = Math.max(...v);
    return { lo, hi, mid: midpoint(lo, hi) };
  };
  const hr = c.hr ? val(c.hr) / 1000 : 0;
  const cf = val(c.cf);
  return { c, capex: range(c.capex), fom: range(c.fom), vom: val(c.vom), hr, cf: cf === null ? null : cf / 100 };
}

const state = {
  rate: val(data.defaults.rate), life: val(data.defaults.life), gas: val(data.defaults.gas),
  market: 'pjm', plant: 'ccgt',
};
const scenario = {};

function loadScenario() {
  const d = defaults(state.plant, state.market);
  scenario.capex = d.capex.mid; scenario.hr = d.hr; scenario.cf = d.cf === null ? null : d.cf * 100;
}

const field = (id, label, extra = '') => `<div class="nk-field"><label for="${id}">${label}</label>${extra}</div>`;
const input = (id, v, step = 'any') => `<input id="${id}" type="number" inputmode="decimal" step="${step}" value="${v === null || v === undefined ? '' : v}">`;

function buildInputs() {
  const plantOpts = Object.entries(data.cases).map(([k, p]) => `<option value="${k}"${k === state.plant ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
  const mkOpts = Object.entries(MARKETS).map(([k, n]) => `<option value="${k}"${k === state.market ? ' selected' : ''}>${n}</option>`).join('');
  document.getElementById('inputs').innerHTML = [
    field('in-market', 'Market', `<select id="in-market">${mkOpts}</select>`),
    field('in-plant', 'Plant', `<select id="in-plant">${plantOpts}</select>`),
    field('in-capex', 'Capital cost, $/kW', input('in-capex', round(scenario.capex))),
    field('in-hr', 'Heat rate, MMBtu/MWh', input('in-hr', scenario.hr)),
    field('in-cf', 'Capacity factor, percent', input('in-cf', round(scenario.cf, 1))),
    field('in-gas', 'Gas price, $/MMBtu', input('in-gas', state.gas)),
    field('in-rate', 'Cost of capital, percent', input('in-rate', state.rate)),
    field('in-life', 'Asset life, years', input('in-life', state.life, '1')),
  ].join('') + `<div class="inputs__note"><span>Cost of capital: the default is a site choice. Published reference points: ${['fin.eia', 'fin.pjm', 'fin.ercot'].map((id) => `${link(fig(id))} ${fmt(val(id), 3).replace(/0+$/, '').replace(/\.$/, '')} percent`).join(', ')}.</span> <button type="button" class="nk-btn nk-btn--secondary" id="reset">Reset inputs</button></div>`;
  syncHeatRate();
}
const round = (n, d = 0) => (n === null || n === undefined ? null : Math.round(n * 10 ** d) / 10 ** d);
function syncHeatRate() {
  const gas = data.cases[state.plant].gas;
  const el = document.getElementById('in-hr');
  el.disabled = !gas;
  if (!gas) el.value = '';
}

const num = (id) => { const v = document.getElementById(id).value; return v === '' ? null : Number(v); };

function readInputs() {
  state.gas = num('in-gas'); state.rate = num('in-rate'); state.life = num('in-life');
  scenario.capex = num('in-capex'); scenario.hr = data.cases[state.plant].gas ? num('in-hr') : 0; scenario.cf = num('in-cf');
}

const pct = (x) => (x === null ? null : x / 100);

function renderResult() {
  const d = defaults(state.plant, state.market);
  const gasPlant = data.cases[state.plant].gas;
  const p = {
    capex: scenario.capex, fom: d.fom.mid, vom: d.vom, heatRate: gasPlant ? scenario.hr : 0,
    gas: gasPlant ? state.gas : 0, cf: pct(scenario.cf), r: pct(state.rate), n: state.life,
  };
  const rr = revenueRequirement({ capex: p.capex, fom: p.fom, r: p.r, n: p.n });
  const be = breakeven(p);
  const cone = grossConePerMwDay(rr);
  const cfFig = fig(d.c.cf);
  const cell = (v, dec, unit, label, mark = '') => `<div class="stat"><div class="stat__v">${v === null ? NF : `${fmt(v, dec)}${mark}`}</div><div class="stat__l">${label}<span class="stat__u">${unit}</span></div></div>`;
  const mark = cfFig.kind === 'estimate' && scenario.cf === round(d.cf * 100, 1) ? ' <span class="est">est.</span>' : '';
  document.getElementById('result').innerHTML =
    cell(be, 2, '$/MWh', 'Breakeven price', mark) + cell(rr, 0, '$/kW-year', 'Revenue needed') + cell(cone, 0, '$/MW-day, nameplate', 'Gross CONE')
    + `<p class="result__note">Fixed O&amp;M of ${fmt(d.fom.mid, 2)} $/kW-year and variable O&amp;M of ${fmt(d.vom, 2)} $/MWh are the midpoint of the sources below.</p>`;
}

function marketTable(mk) {
  const rows = Object.entries(data.cases).map(([plant, pc]) => {
    const d = defaults(plant, mk);
    const c = d.c;
    const gasPlant = pc.gas;
    const rr = revenueRequirement({ capex: d.capex.mid, fom: d.fom.mid, r: pct(state.rate), n: state.life });
    const be = breakeven({ capex: d.capex.mid, fom: d.fom.mid, vom: d.vom, heatRate: gasPlant ? d.hr : 0, gas: gasPlant ? state.gas : 0, cf: d.cf, r: pct(state.rate), n: state.life });
    const range = (r, dec) => (r.mid === null ? NF : r.lo === r.hi ? fmt(r.mid, dec) : `${fmt(r.lo, dec)} to ${fmt(r.hi, dec)}`);
    // The midpoint is this site's calculation. When the listed figures use different dollar years, the cell says so.
    const mixed = (ids) => new Set(ids.map(fig).filter((f) => f && f.value !== null).map((f) => f.basis ?? f.note ?? '')).size > 1;
    const mid = (r, dec, ids = []) => (r.mid === null || r.lo === r.hi ? '' : `<span class="sub">Midpoint ${fmt(r.mid, dec)}, my calculation${mixed(ids) ? ', mixes sources with different dollar years or plant designs' : ''}</span>`);
    const cfFig = fig(c.cf);
    const all = [...c.capex, ...c.fom, c.vom, c.hr, c.cf, c.lead].filter(Boolean);
    const lead = fig(c.lead);
    const adderId = data.adders?.[mk]?.[plant];
    const adder = fig(adderId);
    const adderLine = adder && adder.value !== null
      ? `<span class="sub">Local interconnection adder, not in breakeven: ${fmt(adder.value, 0)} $/kW ${link(adder)}</span>`
      : '<span class="sub">Local adder: no sourced figure</span>';
    return `<tr><th scope="row" data-label="Plant">${esc(pc.name)}<span class="sub">${lead && lead.value !== null ? `Lead time ${lead.value} years ${link(lead)}` : ''}</span>${adderLine}</th>
<td data-label="Capital cost, $/kW">${range(d.capex, 0)}${mid(d.capex, 0, c.capex)}<span class="sub">${links(c.capex)}</span></td>
<td data-label="Fixed O&amp;M, $/kW-year">${range(d.fom, 2)}${mid(d.fom, 2, c.fom)}<span class="sub">${links(c.fom)}</span></td>
<td data-label="Variable O&amp;M, $/MWh">${fmt(d.vom, 2)}<span class="sub">${links([c.vom])}</span></td>
<td data-label="Heat rate, MMBtu/MWh">${gasPlant ? fmt(d.hr, 3) : 'None'}<span class="sub">${gasPlant ? links([c.hr]) : ''}</span></td>
<td data-label="Capacity factor">${d.cf === null ? NF : `${fmt(d.cf * 100, 1)} percent`}<span class="sub">${cfFig.value === null ? '' : links([c.cf])}</span></td>
<td data-label="Revenue needed, $/kW-year">${rr === null ? NF : fmt(rr, 0)}</td>
<td data-label="Breakeven, $/MWh" class="be">${be === null ? NF : fmt(be, 2)}${cfFig.kind === 'estimate' && be !== null ? ' <span class="est">est.</span>' : ''}</td></tr>
<tr class="det-row"><td colspan="8">${details(all)}</td></tr>`;
  }).join('');
  return `<table class="dt"><thead><tr><th scope="col">Plant</th><th scope="col">Capital cost, $/kW</th><th scope="col">Fixed O&amp;M, $/kW-year</th><th scope="col">Variable O&amp;M, $/MWh</th><th scope="col">Heat rate, MMBtu/MWh</th><th scope="col">Capacity factor</th><th scope="col">Revenue needed, $/kW-year</th><th scope="col">Breakeven, $/MWh</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function figureTable(ids, extraRows = '') {
  const rows = ids.map((id) => {
    const f = fig(id);
    return `<tr><th scope="row" data-label="Item">${esc(f.label)}</th><td data-label="Value">${f.value === null ? NF : `${show(f)} ${esc(f.unit)}`}${est(f)}</td><td data-label="Source">${f.value === null ? '' : link(f)}</td></tr>
<tr class="det-row"><td colspan="3">${details([id])}</td></tr>`;
  }).join('');
  return `<table class="dt dt--list"><thead><tr><th scope="col">Item</th><th scope="col">Value</th><th scope="col">Source</th></tr></thead><tbody>${rows}${extraRows}</tbody></table>`;
}

function coneSection() {
  const rows = [];
  for (const mk of ['pjm', 'ercot']) for (const [plant, pc] of Object.entries(data.cases)) {
    const d = defaults(plant, mk);
    const rr = revenueRequirement({ capex: d.capex.mid, fom: d.fom.mid, r: pct(state.rate), n: state.life });
    const g = grossConePerMwDay(rr);
    const net = fig(d.c.net);
    rows.push(`<tr><th scope="row" data-label="Plant">${esc(pc.name)}</th><td data-label="Market">${MARKETS[mk]}</td>
<td data-label="Gross CONE, my calculation, $/MW-day nameplate">${g === null ? NF : fmt(g, 0)}</td>
<td data-label="Net CONE, published">${!net || net.value === null || plant !== 'ct' || mk !== 'pjm' ? NF : `${fmt(net.value, 2)} $/MW-day accredited ${link(net)}`}</td></tr>`);
  }
  const table = `<table class="dt"><thead><tr><th scope="col">Plant</th><th scope="col">Market</th><th scope="col">Gross CONE, my calculation, $/MW-day nameplate</th><th scope="col">Net CONE, published</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  const daily = (id) => val(id) / 365;
  const mine = `<tr><th scope="row" data-label="Item">PJM gross CONE per day, ${esc(fig('cone.pjm.gross').label.split(',')[1]?.trim() ?? 'reference resource')} (my calculation: $/MW-year / 365)</th><td data-label="Value">${fmt(daily('cone.pjm.gross'), 0)} $/MW-day nameplate</td><td data-label="Source">${link(fig('cone.pjm.gross'))}</td></tr>
<tr><th scope="row" data-label="Item">ERCOT gross CONE level-real, per day (my calculation: $/kW-year x 1,000 / 365)</th><td data-label="Value">${fmt(val('cone.ercot.real') * 1000 / 365, 0)} $/MW-day nameplate</td><td data-label="Source">${link(fig('cone.ercot.real'))}</td></tr>`;
  return `<p class="note">Gross CONE is calculated from the midpoints above with your cost of capital and life. It is before tax and revenue offsets. Net CONE is published only for the PJM simple cycle reference plant; the others have no published figure. ERCOT has no capacity market.</p>${table}<h3 class="sub-h">Published CONE and the capacity price</h3>${figureTable(['cone.pjm.gross', 'cone.pjm.eas', 'cone.pjm.net_icap', 'cone.pjm.net_ucap', 'cone.pjm.price', 'cone.ercot.real', 'cone.ercot.nominal', 'cone.ercot.puct', 'netcone.ercot'], mine)}`;
}

function realitySection() {
  return `<p class="note">Deal and project prices against the model. The deal figures are statements by a company, reported by the press, for one existing plant and one set of new projects.</p>${figureTable(['deal.jack', 'deal.newbuild', 'proj.lonestar', 'proj.chesterfield', 'proj.valmy', 'turbine.year', 'turbine.prereserved', 'turbine.backlog'])}`;
}

// The short answer: breakeven by plant and market, in one small table. Everything behind it sits in the folds below.
function summaryTable() {
  const be = (plant, mk) => {
    const d = defaults(plant, mk);
    const v = breakeven({ capex: d.capex.mid, fom: d.fom.mid, vom: d.vom, heatRate: data.cases[plant].gas ? d.hr : 0, gas: data.cases[plant].gas ? state.gas : 0, cf: d.cf, r: pct(state.rate), n: state.life });
    return v === null ? NF : `${fmt(v, 2)}${fig(d.c.cf).kind === 'estimate' ? ' <span class="est">est.</span>' : ''}`;
  };
  const rows = Object.entries(data.cases).map(([plant, pc]) => `<tr><th scope="row" data-label="Plant">${esc(pc.name)}</th>${Object.entries(MARKETS).map(([mk, n]) => `<td data-label="${n}, $/MWh" class="be">${be(plant, mk)}</td>`).join('')}</tr>`).join('');
  return `<p class="note">Breakeven price in $/MWh at the midpoint of the sources, with your cost of capital, life and gas price. Open a market below for the inputs and links behind each number.</p><table class="dt dt--sum"><thead><tr><th scope="col">Plant</th>${Object.values(MARKETS).map((n) => `<th scope="col">${n}, $/MWh</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}

// Each market gets its own fold. Where a market has no market-specific figure, the US national figure is used and the fold says so.
// A figure with ".us." in its id is a US national figure, not specific to the market it sits under.
const usesNational = (mk) => Object.values(data.cases).some((pc) => (pc[mk]?.capex ?? []).some((id) => id.includes('.us.')));
function renderMarketFolds() {
  document.getElementById('markets').innerHTML = Object.entries(MARKETS).map(([mk, name]) => {
    const note = `<p class="note">Capital cost is ${esc(name)}-specific where a regional figure is listed (EIA AEO 2026 Table 4). Fixed O&amp;M, variable O&amp;M, heat rate and capacity factor are US national figures for every market, marked as such. No sourced figure means nothing was found for that market.</p>`;
    return `<details class="fold" id="fold-${mk}"><summary><h2>${esc(name)}, every input and source</h2></summary>${note}<div id="table-${mk}"></div></details>`;
  }).join('');
}

function renderTables() {
  document.getElementById('summary').innerHTML = summaryTable();
  for (const mk of Object.keys(MARKETS)) document.getElementById(`table-${mk}`).innerHTML = marketTable(mk);
  document.getElementById('cone').innerHTML = coneSection();
}

function onChange(e) {
  if (e.target.id === 'in-market' || e.target.id === 'in-plant') {
    state.market = document.getElementById('in-market').value; state.plant = document.getElementById('in-plant').value;
    readInputs(); loadScenario();
    document.getElementById('in-capex').value = round(scenario.capex);
    document.getElementById('in-hr').value = data.cases[state.plant].gas ? scenario.hr : '';
    document.getElementById('in-cf').value = round(scenario.cf, 1) ?? '';
    syncHeatRate();
  }
  readInputs(); renderResult(); renderTables();
}

function reset() {
  Object.assign(state, { rate: val(data.defaults.rate), life: val(data.defaults.life), gas: val(data.defaults.gas) });
  loadScenario(); buildInputs(); renderResult(); renderTables();
}

loadScenario();
buildInputs();
renderResult();
renderMarketFolds();
renderTables();
document.getElementById('reality').innerHTML = realitySection();
document.getElementById('inputs').addEventListener('input', onChange);
document.getElementById('inputs').addEventListener('change', onChange);
document.getElementById('inputs').addEventListener('click', (e) => { if (e.target.id === 'reset') reset(); });
