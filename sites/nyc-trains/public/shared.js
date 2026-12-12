// Helpers the stops page and the line page share. No dependencies.
import { readableOn } from './contrast.js';

export const STOPS_KEY = 'nyc-trains:stops';
export const DEFAULT_STOPS = ['sub:127', 'lirr:237', 'path:HOB'];
export const MAX_STOPS = 8;
export const SYS_WORD = { subway: 'Subway', lirr: 'LIRR', path: 'PATH' };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function readStops() {
  try {
    const raw = localStorage.getItem(STOPS_KEY);
    if (raw !== null) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return [...new Set(arr.filter((x) => typeof x === 'string'))].slice(0, MAX_STOPS);
    }
  } catch { /* fall through to defaults */ }
  return [...DEFAULT_STOPS];
}
export function writeStops(stops) {
  try { localStorage.setItem(STOPS_KEY, JSON.stringify(stops)); } catch { /* private mode */ }
}

export async function loadJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url);
  return res.json();
}

// A PATH train is known on a card only by its colour; lines.json carries the same colours (a unit test keeps them equal).
export const PATH_LINE_BY_COLOR = {
  '4D92FB': { key: 'path-hob-33', name: 'PATH Hoboken - 33rd Street' },
  '65C100': { key: 'path-hob-wtc', name: 'PATH Hoboken - World Trade Center' },
  'D93A30': { key: 'path-nwk-wtc', name: 'PATH Newark - World Trade Center' },
  'FF9900': { key: 'path-jsq-33', name: 'PATH Journal Square - 33rd Street' },
};

/** The /line/<key> page for a route: the route id on the subway, the branch name on the LIRR, the colour on PATH. */
export function lineKey(sys, route, color) {
  if (sys === 'subway') return route.id || route;
  if (sys === 'lirr') return `lirr-${String(route.short || route.name || route).replace(/ Branch$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return PATH_LINE_BY_COLOR[String(color || '').toUpperCase()]?.key || '';
}

/** Route bullet markup. `route` is the routes.json entry (may be missing); `id` its id. */
export function bulletHtml(sys, id, route, colorOverride) {
  const bg = colorOverride || route?.color || '5a6b80';
  const fg = route?.text || (colorOverride ? '000000' : 'FFFFFF');
  let cls = 'circle', label = route?.short || id;
  if (sys === 'lirr') { cls = 'pill'; label = route?.short || route?.name || 'LIRR'; }
  else if (sys === 'path') { cls = 'pill'; label = 'PATH'; }
  else if (/X$/.test(id)) cls = 'diamond';
  return `<span class="bullet ${cls}" aria-hidden="true" data-bg="${esc(bg)}" data-fg="${esc(fg)}">${esc(label)}</span>`;
}

/** The bullet as a link to its line page (44px target); a plain bullet when there is no page for it. */
export function bulletLink(sys, id, route, colorOverride, name) {
  const key = lineKey(sys, route || id, colorOverride);
  const bullet = bulletHtml(sys, id, route, colorOverride);
  if (!key) return bullet;
  return `<a class="bullet-link" href="/line/${esc(key)}" aria-label="${esc(`All stations on the ${name}`)}">${bullet}</a>`;
}

/** An LIRR row's slim branch-colour bar, as a link to the branch page. */
export function railLink(route, name) {
  const bar = `<span class="bullet rail" aria-hidden="true" data-bg="${esc(route.color || '5a6b80')}" data-fg="${esc(route.text || 'FFFFFF')}"></span>`;
  return `<a class="bullet-link" href="/line/${esc(lineKey('lirr', route))}" aria-label="${esc(`All stations on the ${name}`)}">${bar}</a>`;
}

/** Name of a line in words: "F train", "Babylon Branch", "PATH Journal Square - 33rd Street". */
export function lineName(sys, id, route, color) {
  if (sys === 'subway') return `${route?.short || id} train`;
  if (sys === 'lirr') return route?.name || `${id} Branch`;
  return PATH_LINE_BY_COLOR[String(color || '').toUpperCase()]?.name || 'PATH line';
}

// Colours are applied through the CSSOM so no inline style attributes are needed (CSP friendly).
export function paint(root) {
  root.querySelectorAll('[data-bg]').forEach((el) => {
    el.style.setProperty('--bg-c', '#' + el.dataset.bg);
    el.style.setProperty('--fg-c', '#' + readableOn(el.dataset.bg, el.dataset.fg));
  });
}

// ---------- line data, used by the line page and the By line view ----------
export const SYS_PREFIX = { subway: 'sub', lirr: 'lirr', path: 'path' };
export const listOf = (arr, word) => (arr.length > 1 ? `${arr.slice(0, -1).join(', ')} and ${arr.at(-1)}` : arr[0] || word);

/** Heading, subtitle and bullet for a lines.json line. routes: Map of "sys:id" -> route. */
export function lineTitle(l, routes) {
  if (l.sys === 'subway') {
    const short = routes.get(`subway:${l.key}`)?.short || l.route;
    return { h1: `${short} train`, sub: l.name, bullet: bulletHtml('subway', l.key, routes.get(`subway:${l.key}`)) };
  }
  if (l.sys === 'lirr') return { h1: l.name, sub: 'Long Island Rail Road', bullet: bulletHtml('lirr', l.route, { short: l.route, color: l.color, text: l.text }) };
  const color = Object.keys(PATH_LINE_BY_COLOR).find((c) => PATH_LINE_BY_COLOR[c].key === l.key) || l.color;
  return { h1: `PATH ${l.name}`, sub: 'Port Authority Trans-Hudson', bullet: bulletHtml('path', 'PATH', undefined, color) };
}

/** "Some trains stop here. Express: skips ..." for one station entry of a line segment. */
export function skipNote(entry, stations, sys) {
  const [, skipped, some] = entry;
  const bits = [];
  if (some) bits.push('Some trains stop here.');
  if (skipped?.length) bits.push(`Express: skips ${listOf(skipped.map((id) => stations.get(`${SYS_PREFIX[sys]}:${id}`)?.name || id), '')}.`);
  return bits.join(' ');
}
