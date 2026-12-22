// The overview page: one chart of the breakeven price for every plant type in PJM and ERCOT, built up one cost at a time.
// The calculator covers six more markets; the chart keeps to these two so the bars stay readable on a phone.
import { loadModel, total, fmt, longDate, sourcesHtml } from './data.js';
import { barsFigure, stepper } from './chart.js';

const m = await loadModel();
const { data } = m;
const s = m.base();
const order = Object.keys(data.cases).sort((a, b) => (total(m.parts(a, 'pjm')) ?? 1e9) - (total(m.parts(b, 'pjm')) ?? 1e9));
const panels = ['pjm', 'ercot'].map((mk) => [mk, m.markets[mk]]).map(([mk, name]) => ({
  name, rows: order.map((plant) => ({ name: data.cases[plant].name, parts: m.parts(plant, mk), est: m.estimated(plant, mk) })),
}));

const STEP = [
  `Build cost: the money to build the plant, paid back over ${s.life} years at ${s.rate} percent a year and spread across the power it makes. A plant that runs few hours, like a gas peaker or a battery, spreads it thinly.`,
  'Fixed running cost: staff, insurance and upkeep, owed whether the plant runs or not.',
  'Variable running cost: wear and supplies that rise with each hour of running.',
  `Fuel: gas at $${fmt(s.gas, 2)} per MMBtu, the EIA projection for next year. Only the gas plants have a fuel bar. The model leaves out nuclear fuel.`,
];
const fig = barsFigure(document.getElementById('bars'), panels);
const cap = document.getElementById('step-text');
stepper(document.getElementById('steps'), (k) => { fig.setStep(k); cap.textContent = STEP[k - 1]; });

// Two sentences read straight from the model, so they change when the data does.
const be = (plant, mk) => fmt(total(m.parts(plant, mk)), 0);
document.getElementById('reading').textContent = `At these inputs a combined cycle gas plant needs about $${be('ccgt', 'pjm')} per MWh in PJM and $${be('ccgt', 'ercot')} in ERCOT. Utility solar needs about $${be('solar', 'pjm')} and $${be('solar', 'ercot')}.`;
document.getElementById('checked').textContent = `Figures last checked ${longDate(Object.values(data.sources).map((x) => x.checked).sort().pop())}.`;
document.getElementById('sources').innerHTML = sourcesHtml(data);
