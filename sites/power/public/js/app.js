// The calculator page. Reads /data/inputs.json and recalculates in the browser; nothing leaves the page.
import { revenueRequirement, grossConePerMwDay, breakevenParts } from './calc.js';
import { loadModel, PARTS, total, esc, fmt, sourcesHtml } from './data.js';
import { tally, track, sizeTrack } from './chart.js';

const m = await loadModel();
const { data, fig, val, defaults, markets: MARKETS } = m;
// One muted dash wherever no published figure was found; the footnote under each table says so once.
const NF = '<span class="nf" title="No published figure found">&ndash;</span>';
const DASH_NOTE = '<p class="foot">A dash means no published figure was found. est. marks an estimate from a stated assumption.</p>';
const show = (f) => (f.unit === 'year' ? String(f.value) : fmt(f.value, f.dec ?? (f.value % 1 ? 2 : 0)));
// Money reads the way people say it, sign first: "$40.74 per kW a year", not "40.74 $/kW-year".
const PER = { 'kW-year': 'kW a year', 'MW-day': 'MW a day', 'MW-day UCAP': 'MW a day (UCAP)', 'MW-year ICAP': 'MW a year (ICAP)' };
const said = (f) => {
  if (f.unit.startsWith('$/')) { const per = f.unit.slice(2); return `$${show(f)} per ${PER[per] ?? per}`; }
  return f.unit.startsWith('year') ? years(f.value) : `${show(f)} ${f.unit}`;
};
const years = (n) => (n > 1900 ? String(n) : `${n} ${n === 1 ? 'year' : 'years'}`);
const $ = (id) => document.getElementById(id);

const link = (f) => `<a class="src" href="${esc(f.url)}" rel="noopener">${esc(f.tag ?? f.source.split(',')[0])}</a>`;
const est = (f) => (f.kind === 'estimate' ? ` <span class="est" title="${esc(f.basis)}">est.</span>` : '');
const links = (ids) => {
  const seen = new Set();
  return ids.map(fig).filter(Boolean).filter((f) => f.value !== null && !seen.has(f.tag + f.url) && seen.add(f.tag + f.url)).map(link).join(' ');
};
const details = (ids) => `<details class="det"><summary>Dates and notes</summary><ul>${ids.map(fig).filter(Boolean).map((f) => (
  f.value === null
    ? `<li>${esc(f.label)}: not found. ${esc(f.searched)}</li>`
    : `<li>${esc(f.label)}: ${esc(said(f))}. ${link(f)}, ${esc(f.date)}, ${esc(f.kind)}${f.basis ? `. ${esc(f.basis)}` : ''}${f.note ? `. ${esc(f.note)}` : ''}</li>`
)).join('')}</ul></details>`;

const state = { ...m.base(), market: 'pjm', plant: 'ccgt', table: 'pjm' };
// The home page links here with a plant already chosen: /cost/?plant=solar
const asked = new URLSearchParams(location.search);
if (Object.hasOwn(data.cases, asked.get('plant') ?? '')) state.plant = asked.get('plant');
if (Object.hasOwn(MARKETS, asked.get('market') ?? '')) { state.market = asked.get('market'); state.table = state.market; }
const scenario = {};
const PLATES = { ccgt: ['gas-combined-cycle', 'Combined cycle'], ct: ['gas-simple-cycle', 'Gas peaker'], solar: ['solar', 'Solar'], bess: ['battery', 'Battery'],
  wind_on: ['wind', 'Onshore wind'], wind_off: ['wind-sea', 'Offshore wind'], nuclear: ['nuclear', 'Nuclear'] };
const plate = (name) => `<picture><source media="(prefers-color-scheme: dark)" srcset="/plates/${name}-dark.webp"><img src="/plates/${name}-light.webp" alt="" decoding="async"></picture>`;
// a picture added after the page loaded has to follow a light or dark choice made on the settings page
function followChoice(root) {
  const chosen = document.documentElement.getAttribute('data-theme');
  if (chosen) for (const src of root.querySelectorAll('source')) src.media = chosen === 'dark' ? 'all' : 'not all';
}
function buildPicker() {
  $('picker').innerHTML = `<legend class="visually-hidden">Plant type</legend>${Object.keys(data.cases).map((k) => `<label class="pick"><input type="radio" name="plant" value="${k}"${k === state.plant ? ' checked' : ''}>${plate(PLATES[k][0])}<span>${PLATES[k][1]}</span></label>`).join('')}`;
  followChoice($('picker'));
}
function renderPlate() {
  // the chosen plant's colour fills the top of the page
  document.querySelector('.calc').dataset.tint = { bess: 'bess', wind_on: 'wind', wind_off: 'wind' }[state.plant] ?? state.plant;
  const name = PLATES[state.plant][0];
  if ($('plate').dataset.name === name) return;
  $('plate').dataset.name = name;
  $('plate').innerHTML = plate(name);
  followChoice($('plate'));
}
const round = (n, d = 0) => (n === null || n === undefined ? null : Math.round(n * 10 ** d) / 10 ** d);
const pct = (x) => (x === null ? null : x / 100);

function loadScenario() {
  const d = defaults(state.plant, state.market);
  scenario.capex = d.capex.mid; scenario.hr = d.hr; scenario.cf = d.cf === null ? null : d.cf * 100;
}

const field = (id, label, control, about = '') => `<div class="nk-field"><label for="${id}">${label}</label>${about ? control.replace(/^<(\w+)/, `<$1 aria-describedby="${id}-about"`) : control}${about ? `<span class="inputs__about" id="${id}-about">${about}</span>` : ''}</div>`;
const input = (id, v, step = 'any') => `<input id="${id}" type="number" inputmode="decimal" step="${step}" value="${v === null || v === undefined ? '' : v}">`;

function buildInputs() {
  const mkOpts = Object.entries(MARKETS).map(([k, n]) => `<option value="${k}"${k === state.market ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const refs = ['fin.eia', 'fin.pjm', 'fin.ercot'].map((id) => `${link(fig(id))}\u00a0${fmt(val(id), 3).replace(/0+$/, '').replace(/\.$/, '')}`).join(', ');
  $('inputs').innerHTML = [
    field('in-market', 'Market', `<select id="in-market">${mkOpts}</select>`),
    field('in-capex', 'Build cost, $ per kW', input('in-capex', round(scenario.capex)), 'What it costs to build, for each kW it can make'),
    field('in-cf', 'Capacity factor, %', input('in-cf', round(scenario.cf, 1)), 'How much it makes in a year, against running flat out'),
    field('in-hr', 'Heat rate', input('in-hr', scenario.hr), 'MMBtu of fuel burned for each MWh; lower is better'),
    field('in-gas', 'Gas price, $ per MMBtu', input('in-gas', state.gas), 'MMBtu is a million British thermal units of heat'),
    field('in-rate', 'Cost of capital, %', input('in-rate', state.rate), 'What lenders and owners want each year'),
    field('in-life', 'Asset life, years', input('in-life', state.life, '1'), 'Years the plant has to pay itself back'),
  ].join('') + `<div class="inputs__note"><span>The ${fmt(m.base().rate)} percent cost of capital is this site's choice. Published reference points, in percent: ${refs}.</span><button type="button" class="nk-btn nk-btn--secondary" id="reset">Reset inputs</button></div>`;
  syncHeatRate();
}
function syncHeatRate() {
  const gas = data.cases[state.plant].gas;
  const el = $('in-hr');
  el.disabled = !gas;
  if (!gas) el.value = '';
}
const num = (id) => { const v = $(id).value; return v === '' ? null : Number(v); };
function readInputs() {
  state.gas = num('in-gas'); state.rate = num('in-rate'); state.life = num('in-life');
  scenario.capex = num('in-capex'); scenario.hr = data.cases[state.plant].gas ? num('in-hr') : 0; scenario.cf = num('in-cf');
}

// The answer: the breakeven price, its four parts on one bar, and the two yearly figures behind it.
function buildAnswer() {
  $('answer').innerHTML = `<div class="answer__main"><span class="answer__label" id="answer-label"></span><span class="answer__v"><span id="be-sign">$</span><span id="be"></span> <small>per MWh</small><span id="be-est"></span></span></div>
${track()}
<dl class="parts">${PARTS.map((p) => `<div><dt><span class="key key--${p.key}"></span>${p.name}</dt><dd id="part-${p.key}"></dd></div>`).join('')}</dl>
<dl class="also"><div><dt>Income it needs each year, per kW of size</dt><dd id="rr"></dd></div><div><dt>Gross CONE, per MW of nameplate a day</dt><dd id="cone-day"></dd></div></dl>
<p class="answer__note">CONE is the cost of new entry: the same yearly income, per MW and per day, the way power markets quote it. Nameplate is the most the plant is built to make.</p>
<p class="answer__note" id="answer-note"></p>`;
}
function renderAnswer() {
  renderPlate();
  const d = defaults(state.plant, state.market);
  const gasPlant = data.cases[state.plant].gas;
  const p = { capex: scenario.capex, fom: d.fom.mid, vom: d.vom, heatRate: gasPlant ? scenario.hr : 0, gas: gasPlant ? state.gas : 0, cf: pct(scenario.cf), r: pct(state.rate), n: state.life };
  const parts = breakevenParts(p);
  const rr = revenueRequirement({ capex: p.capex, fom: p.fom, r: p.r, n: p.n });
  const be = total(parts);
  $('answer-label').textContent = `${data.cases[state.plant].name} in ${MARKETS[state.market]} breaks even at`;
  if (be === null) { $('be').textContent = 'no figure'; delete $('be').dataset.v; } else tally($('be'), be, 2);
  $('be-sign').hidden = be === null;
  const cfFig = fig(d.c.cf);
  $('be-est').innerHTML = cfFig.kind === 'estimate' && scenario.cf === round(d.cf * 100, 1) ? ` <span class="est" title="${esc(cfFig.basis)}">est.</span>` : '';
  // a slim copy of the price that stays under the top bar while the inputs scroll past (the full answer is read aloud, this is not)
  $('live').innerHTML = `<span>${esc(data.cases[state.plant].name)}, ${esc(MARKETS[state.market])}</span><b>${be === null ? 'no figure' : `$${fmt(be, 2)} <small>per MWh</small>`}</b>`;
  sizeTrack($('answer'), parts, be || 1);
  for (const part of PARTS) $(`part-${part.key}`).textContent = parts ? `$${fmt(parts[part.key], 2)}` : '';
  $('rr').textContent = rr === null ? '' : `$${fmt(rr, 0)}`;
  $('cone-day').textContent = rr === null ? '' : `$${fmt(grossConePerMwDay(rr), 0)}`;
  $('answer-note').textContent = `Counts $${fmt(d.fom.mid, 2)} per kW a year for fixed upkeep and staff (fixed O&M) and $${fmt(d.vom, 2)} per MWh for upkeep that rises with use (variable O&M), the midpoint of the published figures.${state.plant === 'bess' ? ' Battery breakeven is per MWh discharged and leaves out the cost of charging.' : ''}`;
}

// The short answer: breakeven by plant type in every market, the unit once in the caption.
function summaryTable() {
  const cell = (plant, mk) => {
    const v = total(m.parts(plant, mk, state));
    return v === null ? NF : `${fmt(v, 2)}${m.estimated(plant, mk) ? ' <span class="est">est.</span>' : ''}`;
  };
  const rows = Object.entries(data.cases).map(([plant, pc]) => `<tr><th scope="row">${esc(pc.name).replace(/ (\S+)$/, '&nbsp;$1')}</th>${Object.keys(MARKETS).map((mk) => `<td class="n be">${cell(plant, mk)}</td>`).join('')}</tr>`).join('');
  return `<div class="tw"><table class="dt dt--sum"><caption>Breakeven price in $ per MWh, at the midpoint of the sources with your cost of capital, life and gas&nbsp;price.</caption><thead><tr><th scope="col">Plant type</th>${Object.values(MARKETS).map((n) => `<th scope="col" class="n">${esc(n)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><p class="note scroll-hint">Scroll sideways to see all eight markets.</p>${DASH_NOTE}`;
}

// One sources table, switched between the markets. Units sit in the column headings only.
function marketTable(mk) {
  const rows = Object.entries(data.cases).map(([plant, pc]) => {
    const d = defaults(plant, mk);
    const c = d.c;
    const be = total(m.parts(plant, mk, state));
    const range = (r, dec) => (r.mid === null ? NF : `<span class="v">${r.lo === r.hi ? fmt(r.mid, dec) : `${fmt(r.lo, dec)} to ${fmt(r.hi, dec)}`}</span>`);
    const mid = (r, dec) => (r.mid === null || r.lo === r.hi ? '' : `<span class="sub">midpoint ${fmt(r.mid, dec)}</span>`);
    const cfFig = fig(c.cf);
    const lead = fig(c.lead);
    // A local cost of connecting to the grid, where one is published. It is shown, not added to the breakeven.
    const adder = fig(data.adders?.[mk]?.[plant]);
    const all = [...c.capex, ...c.fom, c.vom, c.hr, c.cf, c.lead, adder?.id].filter(Boolean);
    return `<tr><th scope="row">${esc(pc.name)}${lead && lead.value !== null ? `<span class="sub">${years(lead.value)} to build</span>` : ''}${adder && adder.value !== null ? `<span class="sub">Grid connection, not in breakeven: $${fmt(adder.value, 0)} per kW ${link(adder)}</span>` : ''}</th>
<td class="n" data-label="Build cost">${range(d.capex, 0)}${mid(d.capex, 0)}<span class="sub">${links(c.capex)}</span></td>
<td class="n" data-label="Fixed O&amp;M">${range(d.fom, 2)}${mid(d.fom, 2)}<span class="sub">${links(c.fom)}</span></td>
<td class="n" data-label="Variable O&amp;M"><span class="v">${fmt(d.vom, 2)}</span><span class="sub">${links([c.vom])}</span></td>
<td class="n" data-label="Heat rate"><span class="v">${pc.gas ? fmt(d.hr, 3) : 'none'}</span><span class="sub">${pc.gas ? links([c.hr]) : ''}</span></td>
<td class="n" data-label="Capacity factor">${d.cf === null ? NF : `<span class="v">${fmt(d.cf * 100, 1)}${est(cfFig)}</span>`}<span class="sub">${cfFig.value === null || cfFig.kind === 'estimate' ? '' : links([c.cf])}</span></td>
<td class="n be" data-label="Breakeven">${be === null ? NF : `<span class="v">${fmt(be, 2)}${cfFig.kind === 'estimate' ? ' <span class="est">est.</span>' : ''}</span>`}</td></tr>
<tr class="det-row"><td colspan="7">${details(all)}</td></tr>`;
  }).join('');
  return `<div class="tw"><table class="dt dt--wide"><thead><tr><th scope="col">Plant type</th><th scope="col" class="n">Build cost, $ per kW</th><th scope="col" class="n">Fixed O&amp;M, $ per kW a year</th><th scope="col" class="n">Variable O&amp;M, $ per MWh</th><th scope="col" class="n">Heat rate, MMBtu per MWh</th><th scope="col" class="n">Capacity factor, %</th><th scope="col" class="n">Breakeven, $ per MWh</th></tr></thead><tbody>${rows}</tbody></table></div>${DASH_NOTE}
<p class="foot">Build cost is the regional figure for ${esc(MARKETS[mk])} from each source; where sources differ the range and its midpoint are shown, and they can mix dollar years and plant designs. Running costs, heat rates and capacity factors are US national figures.</p>`;
}
function renderMarket() {
  $('tabs').innerHTML = Object.entries(MARKETS).map(([k, n]) => `<button type="button" data-mk="${k}" aria-pressed="${k === state.table}">${esc(n)}</button>`).join('');
  $('market-table').innerHTML = marketTable(state.table);
}

function figureTable(ids, extraRows = '') {
  const rows = ids.map((id) => {
    const f = fig(id);
    return `<tr><th scope="row">${esc(f.label)}</th><td class="n">${f.value === null ? NF : `<span class="v">${esc(said(f))}</span>${est(f)}`}</td><td>${f.value === null ? '' : `${link(f)}<span class="sub">${esc(f.date)}</span>`}</td></tr>`;
  }).join('');
  return `<div class="tw"><table class="dt"><thead><tr><th scope="col">Item</th><th scope="col" class="n">Value</th><th scope="col">Source</th></tr></thead><tbody>${rows}${extraRows}</tbody></table></div>`;
}

function coneSection() {
  const rows = [];
  // Only PJM and ERCOT have published cost of new entry studies to set beside the calculation.
  for (const mk of ['pjm', 'ercot']) for (const [plant, pc] of Object.entries(data.cases)) {
    const d = defaults(plant, mk);
    const g = grossConePerMwDay(revenueRequirement({ capex: d.capex.mid, fom: d.fom.mid, r: pct(state.rate), n: state.life }));
    const net = fig(d.c.net);
    rows.push(`<tr><th scope="row">${esc(pc.name)}</th><td>${esc(MARKETS[mk])}</td><td class="n">${g === null ? NF : fmt(g, 0)}</td>
<td class="n">${!net || net.value === null || plant !== 'ct' || mk !== 'pjm' ? NF : `<span class="v">${fmt(net.value, 2)}</span><span class="sub">accredited ${link(net)}</span>`}</td></tr>`);
  }
  const table = `<div class="tw"><table class="dt"><caption>$ per MW a day. Gross CONE is this site's calculation on nameplate capacity; net CONE is the published figure.</caption><thead><tr><th scope="col">Plant type</th><th scope="col">Market</th><th scope="col" class="n">Gross CONE</th><th scope="col" class="n">Net CONE</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const mine = `<tr><th scope="row">PJM gross CONE per day (this site's calculation: yearly figure / 365)</th><td class="n"><span class="v">$${fmt(val('cone.pjm.gross') / 365, 0)} per MW a day, nameplate</span></td><td>${link(fig('cone.pjm.gross'))}</td></tr>
<tr><th scope="row">ERCOT gross CONE level-real, per day (this site's calculation: per kW a year x 1,000 / 365)</th><td class="n"><span class="v">$${fmt(val('cone.ercot.real') * 1000 / 365, 0)} per MW a day, nameplate</span></td><td>${link(fig('cone.ercot.real'))}</td></tr>`;
  return `<p class="note">CONE is the cost of new entry: the yearly revenue a new plant needs, per day and per megawatt. Gross CONE here uses the midpoints above with your cost of capital and life, before tax and revenue offsets. Net CONE takes off expected energy revenue and is published only for PJM's simple cycle reference plant. ERCOT has no capacity market.</p>${table}${DASH_NOTE}<h3 class="sub-h">Published CONE and the PJM capacity price</h3>${figureTable(['cone.pjm.gross', 'cone.pjm.eas', 'cone.pjm.net_icap', 'cone.pjm.net_ucap', 'cone.pjm.price', 'cone.ercot.real', 'cone.ercot.nominal', 'cone.ercot.puct', 'netcone.ercot'], mine)}`;
}

const realitySection = () => `<p class="note">Reported deal and project costs, to set against the model. The deal figures are a company's own statements as reported by the press, for one existing plant and one set of new projects.</p>${figureTable(['deal.jack', 'deal.newbuild', 'proj.lonestar', 'proj.chesterfield', 'proj.valmy', 'turbine.year', 'turbine.prereserved', 'turbine.backlog'])}`;

function renderTables() {
  $('summary').innerHTML = summaryTable();
  renderMarket();
  $('cone').innerHTML = coneSection();
}

function onChange(e) {
  if (e.target.id === 'in-market' || e.target.name === 'plant') {
    state.market = $('in-market').value; state.plant = document.querySelector('#picker input:checked').value;
    readInputs(); loadScenario();
    $('in-capex').value = round(scenario.capex);
    $('in-hr').value = data.cases[state.plant].gas ? scenario.hr : '';
    $('in-cf').value = round(scenario.cf, 1) ?? '';
    syncHeatRate();
  }
  readInputs(); renderAnswer(); renderTables();
}
function reset() {
  Object.assign(state, m.base());
  loadScenario(); buildInputs(); renderAnswer(); renderTables();
}

loadScenario();
buildPicker();
buildInputs();
buildAnswer();
renderAnswer();
renderTables();
$('reality').innerHTML = realitySection();
$('sources').innerHTML = sourcesHtml(data);
$('inputs').addEventListener('input', onChange);
$('inputs').addEventListener('change', onChange);
$('picker').addEventListener('change', onChange);
$('inputs').addEventListener('click', (e) => { if (e.target.id === 'reset') reset(); });
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.table = b.dataset.mk; renderMarket(); } });
