// One stop's history page, drawn from src/data/station-pages.json into the shell the build writes (public/learn/station.html).
// Every stop shares one shell, so a change to the header or footer never touches hundreds of files. Pure: no fetch, no Worker API.
import { consistOf } from '../../public/cars.js';
import { bulletLink } from '../../public/shared.js';

export const RIDERS_WEEK = 'October 5 to 11, 2026';
const DATA = {
  stations: ['MTA, subway stations', 'https://data.ny.gov/d/39hk-dx4f'],
  riders: ['MTA, subway ridership by hour', 'https://data.ny.gov/d/5wq4-mkjj'],
  art: ['MTA, permanent art catalog', 'https://data.ny.gov/d/4y8j-9pkd'],
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]);
// keep "42 St", "Times Sq" and "Penn Station" on one line
export const whole = (name) => esc(name).replace(/ (St|Sq)(?=$|-)/g, '&nbsp;$1').replace('Penn Station', 'Penn&nbsp;Station');

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
/** Line breaks in a paragraph: a date or a sum stays whole, and the last line has at least two words. Takes text or HTML. */
export const unbroken = (html) => html
  .replace(new RegExp(`(${MONTHS}) (\\d{1,2})\\b`, 'g'), '$1&nbsp;$2')
  .replace(/(\$[\d.,]+) (million|billion)/g, '$1&nbsp;$2')
  .replace(/([^\s<>]+) ([^\s<>]+)$/, (m, a, b) => (a.length + b.length < 20 ? `${a}&nbsp;${b}` : m));

// The sign takes the colour of the station's first line, darkened where white letters need it.
const TILE = { 1: '#b3261e', 2: '#b3261e', 3: '#b3261e', 4: '#14532f', 5: '#14532f', 6: '#14532f', 7: '#7a2a80', A: '#0a3d91', C: '#0a3d91', E: '#0a3d91', B: '#9c4200', D: '#9c4200', F: '#9c4200', M: '#9c4200', G: '#3b6b1c', J: '#6b4423', Z: '#6b4423', L: '#4f5a64', N: '#705300', Q: '#705300', R: '#705300', W: '#705300', S: '#4f5a64', SIR: '#0a3d91', PATH: '#0a3d91', LIRR: '#14532f' };
export const tileOf = (s) => TILE[s.platforms[0].trains.split(' ')[0]] || '#4f5a64';

/** Rows of [what, value] that share a value become one row: "1 2 3" and "7" both open in 1917 -> one line. */
function grouped(platforms, value) {
  const m = new Map();
  for (const p of platforms) m.set(value(p), [...(m.get(value(p)) || []), ...p.trains.split(' ')]);
  if (m.size === 1) return esc([...m.keys()][0]);
  return [...m].map(([v, t]) => `<span>${esc(v)} <small>${esc(list([...new Set(t)]))}</small></span>`).join('');
}

function facts(s) {
  // "Culver Line and Fulton Street Line" reads better as "Culver and Fulton Street lines".
  const lines = (l) => (l.includes(' and ') ? `${list(l.split(' and ').map((x) => x.replace(/ Line$/, '')))} lines` : l);
  const system = (p) => (s.system || p.company === 'SIR' ? p.line : `${p.company} ${lines(p.line)}`);
  const rows = [
    ['Opened', grouped(s.platforms, (p) => p.opened)],
    ['Part of', grouped(s.platforms, system)],
  ];
  if (s.platforms[0].place) rows.push(['Where', grouped(s.platforms, (p) => p.place)]);
  if (s.riders) rows.push(['Riders', `${s.riders.toLocaleString('en-US')} in one week${s.rank <= 50 ? `, number ${s.rank} in the subway` : ''}`]);
  return `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

const RAIL_CARS = {
  PATH: 'Every PATH train is made of one kind of car, the <a href="/learn/trains#pa5">PA5</a>.',
  LIRR: 'The Long Island Rail Road runs several kinds of car. Its live feed often gives a car number, and then the live times name the model. <a href="/learn/trains#rail">See the railroad cars</a>.',
};

// The feed never says which car is coming, so this says what usually runs, line by line.
function trainsHere(s) {
  if (s.system) return `<section class="cars-here"><h2>Trains you’ll see</h2><p>${RAIL_CARS[s.system]}</p></section>`;
  const by = new Map();
  for (const r of s.routes.filter((x) => !x.endsWith('X'))) {
    const c = consistOf(r);
    if (!c) continue;
    const key = c.models.join(' ');
    by.set(key, [...(by.get(key) || []), r === 'SI' ? 'Staten Island Railway' : r.length > 1 || r === 'H' ? 'S' : r]);
  }
  if (!by.size) return '';
  const car = (m) => `<a href="/learn/trains#${m.toLowerCase().replace(/a$/, '')}">${m}</a>`;
  const rows = [...by].map(([models, rs]) => {
    const ms = models.split(' ').map(car);
    return `<li><b>${esc(list([...new Set(rs)]))}</b> ${ms.length > 1 ? `${ms.slice(0, -1).join(', ')} or ${ms.at(-1)}` : ms[0]}</li>`;
  }).join('');
  return `<section class="cars-here"><h2>Trains you’ll see</h2><ul>${rows}</ul><p class="note">These are the cars that usually run. The live feed doesn’t say which one is coming.</p></section>`;
}

function artHere(s) {
  const told = (s.story || []).map((x) => x[1]).join(' ').toLowerCase();
  const rest = (s.art || []).filter((a) => !told.includes(a.title.toLowerCase()));
  if (!rest.length) return '';
  const one = (a) => `<li><cite>${a.url ? `<a href="${esc(a.url)}" rel="noopener">${esc(a.title)}</a>` : esc(a.title)}</cite> ${esc([a.artist, a.year].filter(Boolean).join(', '))}</li>`;
  return `<section class="art-here"><h2>${rest.length < s.art.length ? 'More art here' : 'Art here'}</h2><ul>${rest.map(one).join('')}</ul></section>`;
}

function sources(s, checked) {
  const told = [...new Set((s.story || []).flatMap((x) => x[2]))].map((k) => s.sources[k]);
  const dates = [...new Set(s.platforms.map((p) => p.source))].map((url) => [url.includes('wikipedia.org') ? 'Wikipedia, opening date' : 'Opening date', url]);
  const all = [...told, ...dates.filter(([, url]) => !told.some((t) => t[1] === url)), ...(s.system ? [] : [DATA.stations]), ...(s.riders ? [DATA.riders] : []), ...(s.art ? [DATA.art] : [])];
  return `<details class="sources"><summary>${all.length} sources</summary><p>Checked ${checked}.${s.riders ? ` Riders are entries from ${RIDERS_WEEK}, counting any stations joined to this one.` : ''}</p><ul>${all.map(([label, url]) => `<li><a href="${esc(url)}" rel="noopener">${esc(label)}</a></li>`).join('')}</ul></details>`;
}

const paint = (html) => html.replace(/data-bg="([0-9A-Fa-f]{6})" data-fg="([0-9A-Fa-f]{6})"/g, 'style="background:#$1;color:#$2"');

export function stationBody(s, { routes, checked }) {
  const bullets = s.system ? `<b>${s.system === 'PATH' ? 'PATH' : 'Long Island Rail Road'}</b>` : s.routes.map((r) => bulletLink('subway', r, routes[r], undefined, `${routes[r]?.short || r} train`)).join('');
  const story = s.story?.length
    ? `<div class="story">${s.story.map(([h, p]) => `<section><h2>${esc(h)}</h2><p>${unbroken(esc(p))}</p></section>`).join('\n')}</div>`
    : '<p class="note no-story">This stop’s story isn’t written yet. One goes up only when good sources back it.</p>';
  return `<div class="sign" style="--tile:${tileOf(s)}"><h1>${whole(s.name)}</h1></div>
<div class="stop-lines">${paint(bullets)}<span>${esc(s.borough)}</span></div>
${facts(s)}
${story}
<div class="story">${trainsHere(s)}${artHere(s)}</div>
<p class="stop-more"><a href="/#map">Live trains</a><a href="/learn/stations/">Every stop</a></p>
${sources(s, checked)}`;
}

/** Fill the shell. Replacements are functions, so a "$" in a story is never read as a pattern. */
export function stationPage(shell, s, ctx) {
  const about = s.system ? `How ${s.name} on ${s.system === 'PATH' ? 'PATH' : 'the Long Island Rail Road'} came to be and when it opened.` : s.story?.length ? `How ${s.name} came to be, when it opened and what is on its walls.` : `When ${s.name} opened, which trains stop there and what art is on its walls.`;
  return shell.replace('<!--station-->', () => stationBody(s, ctx)).replaceAll('{{title}}', () => esc(s.name)).replaceAll('{{about}}', () => esc(about));
}
