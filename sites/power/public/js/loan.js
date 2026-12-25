// What the cost of money does to the price a plant needs. Texas build costs, US running costs: the same figures as data/inputs.json (a test compares them).
export const PLANTS = [
  { name: 'Gas, combined cycle', build: 930, fixed: 12.69, use: 0.587, burn: 2.91 * 6.226 + 3.57 },
  { name: 'Onshore wind', build: 1562, fixed: 40.74, use: 0.441, burn: 0 },
  { name: 'Solar', build: 1342, fixed: 23.6, use: 0.24, burn: 0 },
  { name: 'Nuclear', build: 7866, fixed: 143.91, use: 0.93, burn: 2.62 + 6.64 },
];
const YEARS = 30;
export function price(p, rate) {
  const r = rate / 100, yearly = r / (1 - (1 + r) ** -YEARS), mwh = 8.76 * p.use;
  return { money: (p.build * yearly) / mwh, rest: p.fixed / mwh + p.burn };
}
function start() {
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const rows = PLANTS.map((p) => {
    const li = document.createElement('li'), n = document.createElement('span'), b = document.createElement('b'), svg = document.createElementNS(NS, 'svg');
    n.textContent = p.name;
    svg.setAttribute('viewBox', '0 0 200 10'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    const [rest, money] = ['loan__rest', 'loan__money'].map((c) => { const r = document.createElementNS(NS, 'rect'); r.setAttribute('class', c); r.setAttribute('height', '10'); svg.append(r); return r; });
    li.append(n, b, svg); $('l-bars').append(li);
    return { p, b, rest, money };
  });
  function show() {
    const rate = Number($('l-rate').value);
    $('l-out').textContent = `${rate}%`;
    $('l-rate').setAttribute('aria-valuetext', `${rate} percent`);
    for (const { p, b, rest, money } of rows) {
      const v = price(p, rate);
      rest.setAttribute('width', v.rest.toFixed(1)); money.setAttribute('x', v.rest.toFixed(1)); money.setAttribute('width', v.money.toFixed(1));
      b.textContent = `$${Math.round(v.rest + v.money)}`;
    }
    const share = (i) => { const v = price(PLANTS[i], rate); return Math.round((v.money / (v.money + v.rest)) * 100); };
    $('l-say').textContent = `At ${rate}%, paying for the money is ${share(3)}% of what nuclear power costs, and ${share(0)}% of what gas power costs.`;
  }
  $('l-rate').addEventListener('input', show);
  $('loan').hidden = false;
  show();
}
if (typeof document !== 'undefined') start();
