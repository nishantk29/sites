// US generation by source, billion kWh. EIA, generation-major-source.csv, 2007 to 2025 (2025 preliminary).
export const NAMES = ['Coal', 'Natural gas', 'Nuclear', 'Renewables', 'Oil and other'];
export const YEARS = {
  2007: [2016, 897, 806, 353, 85], 2008: [1986, 883, 806, 381, 63], 2009: [1756, 921, 799, 418, 57], 2010: [1847, 988, 807, 427, 56], 2011: [1733, 1014, 790, 513, 49],
  2012: [1514, 1226, 769, 495, 44], 2013: [1581, 1125, 789, 522, 49], 2014: [1582, 1127, 797, 539, 49], 2015: [1352, 1335, 797, 544, 50], 2016: [1239, 1379, 806, 609, 44],
  2017: [1206, 1298, 805, 687, 40], 2018: [1149, 1472, 807, 707, 46], 2019: [965, 1589, 809, 729, 39], 2020: [773, 1627, 790, 783, 37], 2021: [898, 1579, 780, 815, 38],
  2022: [832, 1687, 772, 901, 40], 2023: [675, 1806, 775, 895, 32], 2024: [652, 1870, 782, 976, 28], 2025: [737, 1807, 785, 1069, 31],
};
const CLS = ['d-coal', 'd-cc', 'd-nuclear', 'd-hydro', 'd-oil'];
const SAY = { 2007: 'Coal makes nearly half of it.', 2009: 'A recession, and less power used.', 2016: 'Gas passes coal for the first time.', 2020: 'Renewables pass coal.', 2024: 'Coal at its lowest on this chart.', 2025: 'Coal climbs back a little, and renewables pass a trillion kilowatt-hours.' };
export const shares = (y) => { const v = YEARS[y], t = v.reduce((a, b) => a + b); return v.map((n) => (n / t) * 100); };

function start() {
  const $ = (id) => document.getElementById(id);
  const ys = Object.keys(YEARS).map(Number), top = 4600, svg = $('m-svg');
  const X = (y) => ((y - ys[0]) / (ys.length - 1)) * 720, Y = (v) => 400 - (v / top) * 400;
  const put = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.append(e); return e; };
  const upTo = (y, i) => YEARS[y].slice(0, i).reduce((a, b) => a + b, 0);
  // oil on top, coal at the foot, so coal's fall reads as a slope
  NAMES.forEach((_, i) => put('path', { class: CLS[i], d: `M${ys.map((y) => `${X(y).toFixed(1)} ${Y(upTo(y, i + 1)).toFixed(1)}`).join('L')}L${[...ys].reverse().map((y) => `${X(y).toFixed(1)} ${Y(upTo(y, i)).toFixed(1)}`).join('L')}Z` }));
  const line = put('path', { class: 'mix__at' });
  function show() {
    const y = Number($('m-year').value), s = shares(y);
    $('m-out').textContent = y;
    line.setAttribute('d', `M${Math.min(717, Math.max(3, X(y)))} 0V400`);
    $('m-key').replaceChildren(...NAMES.map((n, i) => {
      const li = document.createElement('li'), k = document.createElement('i'), b = document.createElement('b'), p = document.createElement('span'), t = document.createElement('span');
      k.className = CLS[i]; b.textContent = n; p.textContent = `${Math.round(s[i])}%`; t.textContent = YEARS[y][i].toLocaleString('en-US');
      li.append(k, b, p, t); return li;
    }).reverse());
    $('m-say').textContent = SAY[y] ?? '';
  }
  $('m-year').addEventListener('input', show);
  $('mix').hidden = false;
  show();
}
if (typeof document !== 'undefined') start();
