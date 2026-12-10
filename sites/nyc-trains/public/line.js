// NYC Trains line page: every station on one line, in order; tap a station to save it as a stop.
import { esc, readStops, writeStops, loadJson, MAX_STOPS, bulletHtml, paint, PATH_LINE_BY_COLOR } from './shared.js';

const $ = (id) => document.getElementById(id);
const head = $('line-head'), body = $('line-body'), status = $('line-status');
const key = decodeURIComponent(location.pathname.replace(/^\/line\//, '').replace(/\/+$/, ''));
const PREFIX = { subway: 'sub', lirr: 'lirr', path: 'path' };
let stops = readStops();
let data = null; // { line, stations, routes }

const listOf = (arr, word) => (arr.length > 1 ? `${arr.slice(0, -1).join(', ')} and ${arr.at(-1)}` : arr[0] || word);

function titleOf(l, routes) {
  if (l.sys === 'subway') {
    const short = routes.get(`subway:${l.key}`)?.short || l.route;
    return { h1: `${short} train`, sub: l.name, bullet: bulletHtml('subway', l.key, routes.get(`subway:${l.key}`)) };
  }
  if (l.sys === 'lirr') return { h1: l.name, sub: 'Long Island Rail Road', bullet: bulletHtml('lirr', l.route, { short: l.route, color: l.color, text: l.text }) };
  const color = Object.keys(PATH_LINE_BY_COLOR).find((c) => PATH_LINE_BY_COLOR[c].key === l.key) || l.color;
  return { h1: `PATH ${l.name}`, sub: 'Port Authority Trans-Hudson', bullet: bulletHtml('path', 'PATH', undefined, color) };
}

function noteFor(entry, stations, sys) {
  const [, skipped, some] = entry;
  const bits = [];
  if (some) bits.push('Some trains stop here.');
  if (skipped?.length) bits.push(`Express: skips ${listOf(skipped.map((id) => stations.get(`${PREFIX[sys]}:${id}`)?.name || id), '')}.`);
  return bits.join(' ');
}

function rowHtml(entry, l, stations) {
  const id = `${PREFIX[l.sys]}:${entry[0]}`;
  const s = stations.get(id);
  if (!s) return '';
  const saved = stops.includes(id);
  const full = stops.length >= MAX_STOPS && !saved;
  const note = noteFor(entry, stations, l.sys);
  const others = l.sys === 'subway' ? (s.routes || []).filter((r) => r !== l.key).map((r) => bulletHtml('subway', r, data.routes.get(`subway:${r}`))).join('') : '';
  return `<li><button type="button" class="stn" data-add="${esc(id)}" aria-disabled="${saved || full}">
    <span><span class="stn-name">${esc(s.name)}</span>${note ? `<span class="stn-note">${esc(note)}</span>` : ''}${others ? `<span class="stn-lines" aria-hidden="true">${others}</span>` : ''}</span>
    <span class="stn-state">${saved ? 'Saved' : 'Add'}</span>
  </button></li>`;
}

function render() {
  const { line: l, stations, routes } = data;
  const t = titleOf(l, routes);
  document.title = `${t.h1} - NYC Trains`;
  const total = l.segs.reduce((n, g) => n + g.st.length, 0);
  const name = (id) => stations.get(`${PREFIX[l.sys]}:${id}`)?.name || id;
  head.innerHTML = `${t.bullet}<h1>${esc(t.h1)}</h1>`;
  const full = stops.length >= MAX_STOPS;
  const lede = `<p class="line-lede">${esc(t.sub)}. ${total} stations, from ${esc(name(l.ends[0]))} to ${esc(name(l.ends[1]))}. ${full ? `You can save up to ${MAX_STOPS} stops. Remove one to add another.` : 'Tap a station to save it as a stop.'}</p>`;
  const many = l.segs.length > 1;
  body.innerHTML = lede + l.segs.map((g) => `<section class="line-sec">
    ${g.label || many ? `<h2>${esc(g.label || 'All trains')}</h2>` : ''}
    <ul class="stns">${g.st.map((e) => rowHtml(e, l, stations)).join('')}</ul></section>`).join('');
  paint(document);
}

function fail(msg, retry) {
  head.innerHTML = '';
  body.innerHTML = `<p class="line-none">${esc(msg)}</p>${retry ? '<button type="button" class="nk-btn nk-btn--secondary" id="retry">Try again</button>' : ''}`;
  $('retry')?.addEventListener('click', load);
}

async function load() {
  body.innerHTML = '<p class="line-none">Loading stations…</p>';
  try {
    const [st, rt, ln] = await Promise.all([loadJson('/data/stations.json'), loadJson('/data/routes.json'), loadJson('/data/lines.json')]);
    const line = ln.lines.find((x) => x.key === key);
    if (!line) { document.title = 'Line not found - NYC Trains'; fail('There is no line at this address.', false); return; }
    data = { line, stations: new Map(st.stations.map((s) => [s.id, s])), routes: new Map(rt.routes.map((r) => [`${r.sys}:${r.id}`, r])) };
    render();
  } catch { fail('Couldn’t load the station list.', true); }
}

body.addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]');
  if (!b || b.getAttribute('aria-disabled') === 'true') return;
  const id = b.dataset.add;
  if (stops.includes(id) || stops.length >= MAX_STOPS) return;
  stops = [...stops, id];
  writeStops(stops);
  const name = data.stations.get(id)?.name || id;
  // Update in place so keyboard focus stays on the row.
  b.setAttribute('aria-disabled', 'true');
  b.querySelector('.stn-state').textContent = 'Saved';
  status.innerHTML = `Added ${esc(name)} to your stops. <a href="/">See your stops</a>`;
  if (stops.length >= MAX_STOPS) render();
});

load();
