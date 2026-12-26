// The overview page: each kind of plant, its picture, and the price it has to charge in PJM and ERCOT, cheapest first.
// The words and pictures are in the page; this fills in the prices and the bars, so they change when the data does.
import { loadModel, total, fmt, longDate, sourcesHtml } from './data.js';
import { track, sizeTrack } from './chart.js';

const m = await loadModel();
const { data } = m;
const rows = [...document.querySelectorAll('.plant[data-plant]')];
const markets = ['pjm', 'ercot'];
// one scale for every bar, so any two can be compared by eye
const scale = Math.max(...rows.flatMap((li) => markets.map((mk) => total(m.parts(li.dataset.plant, mk)) ?? 0)));

for (const li of rows) {
  const plant = li.dataset.plant;
  for (const mk of markets) {
    const row = li.querySelector(`[data-market="${mk}"]`);
    const parts = m.parts(plant, mk);
    row.querySelector('.num').textContent = parts ? `$${fmt(total(parts), 0)}` : 'no figure';
    row.querySelector('.est').hidden = !(parts && m.estimated(plant, mk));
    row.querySelector('.quote__bar').innerHTML = track();
    sizeTrack(row, parts, scale);
  }
}
const price = (plant, mk) => total(m.parts(plant, mk));
const list = document.getElementById('bars');
const hydro = list.querySelector('.plant:not([data-plant])');
rows.sort((a, b) => (price(a.dataset.plant, 'pjm') ?? 1e9) - (price(b.dataset.plant, 'pjm') ?? 1e9)).forEach((li) => list.insertBefore(li, hydro));

// Offshore wind has a price but no picture of its own, so it is a line under wind.
const also = document.querySelector('.plant__also');
also.textContent = `Offshore wind needs $${fmt(price('wind_off', 'pjm'), 0)} in PJM and $${fmt(price('wind_off', 'ercot'), 0)} in ERCOT.`;
also.hidden = false;

// Two sentences read straight from the model, so they change when the data does.
const be = (plant, mk) => fmt(price(plant, mk), 0);
document.getElementById('reading').textContent = `At these inputs a combined cycle gas plant needs about $${be('ccgt', 'pjm')} per MWh in PJM and $${be('ccgt', 'ercot')} in ERCOT. Utility solar needs about $${be('solar', 'pjm')} and $${be('solar', 'ercot')}.`;
document.getElementById('checked').textContent = `Figures last checked ${longDate(Object.values(data.sources).map((x) => x.checked).sort().pop())}.`;
document.getElementById('sources').innerHTML = sourcesHtml(data);
