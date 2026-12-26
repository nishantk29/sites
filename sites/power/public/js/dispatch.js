// Which plants run: a made-up region, stacked from the cheapest fuel up, and two towns sharing one line.
// Fuel cost in $ per MWh = fuel price ($/MMBtu) x heat rate (MMBtu/MWh). EIA Electric Power Annual, 2025 averages.
export const HEAT = { coal: 10.04, cc: 7.535, ct: 10.975, oil: 13.145 };
export const FUEL = { coal: 2.42, oil: 14.12, nuclear: 6.64 };
export const PLANTS = [
  { id: 'solar', name: 'Solar', say: 'solar', gw: 14 }, { id: 'wind', name: 'Wind', say: 'wind', gw: 12 }, { id: 'nuclear', name: 'Nuclear', say: 'nuclear', gw: 8 },
  { id: 'coal', name: 'Coal', say: 'coal', gw: 8 }, { id: 'cc', name: 'Gas, combined cycle', say: 'combined-cycle gas', gw: 24 }, { id: 'ct', name: 'Gas turbine', say: 'a gas turbine', gw: 10 }, { id: 'oil', name: 'Oil turbine', say: 'an oil turbine', gw: 4 },
];
const DEMAND = {
  hot: [37, 35, 34, 33, 33, 34, 36, 38, 40, 42, 45, 47, 49, 51, 53, 54, 55, 55, 55, 55, 52, 47, 43, 40],
  mild: [21, 20, 20, 20, 21, 23, 26, 27, 26, 23, 20, 18, 17, 17, 18, 20, 23, 26, 28, 29, 28, 26, 24, 22],
};
const sun = (h) => Math.max(0, Math.sin(((h - 6) / 14) * Math.PI)) * 0.9;
const breeze = (h, windy) => (windy ? 0.72 : 0.1) * (1 + 0.12 * Math.cos(((h - 2) / 12) * Math.PI));

export function dispatch({ hour, gas, day, windy }) {
  const cost = { solar: 0, wind: 0, nuclear: FUEL.nuclear, coal: FUEL.coal * HEAT.coal, cc: gas * HEAT.cc, ct: gas * HEAT.ct, oil: FUEL.oil * HEAT.oil };
  const share = { solar: hour > 6 && hour < 20 ? sun(hour) : 0, wind: breeze(hour, windy) };
  const demand = DEMAND[day][hour];
  let left = demand;
  let price = 0;
  const stack = PLANTS.map((p) => ({ ...p, cost: cost[p.id], can: p.gw * (share[p.id] ?? 1) })).sort((a, b) => a.cost - b.cost);
  for (const p of stack) {
    p.runs = Math.min(p.can, Math.max(0, left));
    left -= p.runs;
    if (p.runs > 1e-9) price = p.cost;
  }
  const last = stack.findLast((p) => p.runs > 1e-9);
  const spare = stack.filter((p) => p.cost === 0).reduce((n, p) => n + p.can - p.runs, 0);
  return { stack, demand, price, last, spare };
}

export function split(line) {
  const need = 6, west = 3.85 * HEAT.cc, dear = 3.85 * HEAT.ct;
  const flow = Math.min(line, need);
  const full = line < need;
  return { flow, full, west, east: full ? dear : west, extra: full ? (dear - west) * need * 1000 : 0 };
}

const clock = (h) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
const usd = (n) => `$${Math.round(n)}`;
const gws = (n) => (n > 0 && n < 1 ? 'under 1' : `${Math.round(n)}`);

function start() {
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = $('d-svg');
  const add = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; svg.append(e); return e; };
  const picked = (name) => document.querySelector(`input[name="${name}"]:checked`).value;
  const X = 10, Y = 1.3, BASE = 300; // 80 GW across, 1.3 units a dollar up

  function show() {
    const hour = Number($('d-hour').value), gas = Number($('d-gas').value);
    const r = dispatch({ hour, gas, day: picked('d-day'), windy: picked('d-wind') === 'windy' });
    $('d-hour-out').textContent = clock(hour);
    $('d-hour').setAttribute('aria-valuetext', clock(hour));
    $('d-gas-out').textContent = `$${gas.toFixed(2)}`;
    $('d-gas').setAttribute('aria-valuetext', `${gas.toFixed(2)} dollars per million British thermal units`);
    svg.replaceChildren();
    let x = 0;
    for (const p of r.stack) {
      const w = p.can * X, h = Math.max(6, p.cost * Y), on = p.runs * X;
      if (w > 0) add('rect', { class: `d-${p.id} is-off`, x, y: BASE - h, width: w, height: h });
      if (on > 0) add('rect', { class: `d-${p.id}`, x, y: BASE - h, width: on, height: h });
      x += w;
    }
    const at = r.demand * X, up = BASE - Math.max(6, r.price * Y);
    add('path', { class: 'd-price', d: `M0 ${up}H${at}` });
    add('path', { class: 'd-need', d: `M${at} 30V${BASE}` });
    add('text', { class: 'd-tag', x: at < 340 ? at + 12 : at - 12, y: 48, 'text-anchor': at < 340 ? 'start' : 'end' }, `${r.demand} GW needed`);
    add('path', { class: 'd-floor', d: `M0 ${BASE}H800` });
    const cut = r.spare > 0.5 && r.price === 0;
    $('d-say').textContent = cut
      ? `At ${clock(hour)}, wind and sun cover everything. The price is $0, and ${gws(r.spare)} GW has nowhere to go.`
      : `At ${clock(hour)}, the last plant in is ${r.last.say}. Everyone running gets ${usd(r.price)}\u00a0a\u00a0megawatt-\u2060hour.`;
    $('d-key').replaceChildren(...r.stack.map((p) => {
      const li = document.createElement('li');
      li.className = p.runs > 0 ? '' : 'is-idle';
      const i = document.createElement('i'); i.className = `d-${p.id}`;
      const b = document.createElement('b'); b.textContent = p.name;
      const c = document.createElement('span'); c.textContent = p.cost ? usd(p.cost) : 'no fuel';
      const g = document.createElement('span'); g.textContent = p.runs > 0 ? `${gws(p.runs)} GW` : p.can > 0 ? 'waiting' : 'none now';
      li.append(i, b, c, g);
      return li;
    }));
  }
  $('disp').addEventListener('input', show);
  $('disp').hidden = false;
  show();

  function wire() {
    const line = Number($('s-line').value), r = split(line);
    $('s-line-out').textContent = `${line} GW`;
    $('s-line').setAttribute('aria-valuetext', `${line} gigawatts`);
    $('s-w').textContent = usd(r.west);
    $('s-e').textContent = usd(r.east);
    $('s-flow').textContent = r.flow ? `${r.flow} GW${r.full ? ', full' : ''}` : 'nothing';
    $('s-wire').setAttribute('stroke-width', String(2 + r.flow * 5));
    $('s-wire').classList.toggle('is-full', r.full);
    $('s-east').classList.toggle('is-dear', r.full);
    $('s-say').textContent = r.full
      ? `The line is full, so East’s own small plants set its price. East pays about $${Math.round(r.extra / 1000)},000 more this hour.`
      : 'There is room on the line, so both towns pay the same.';
  }
  $('s-line').addEventListener('input', wire);
  $('split').hidden = false;
  wire();
}
if (typeof document !== 'undefined') start();
