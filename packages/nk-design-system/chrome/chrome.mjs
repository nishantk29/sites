// The shared top bar and footer for every Hate the Spurs site (docs/design-standard.md, "Sites").
// One source: server code and build scripts import header() and footer() from here; static pages hold a marker block
// that `npm run sync-ds` fills from the same functions, and scripts/site-chrome.test.mjs fails when a block drifts.
// The structure follows the Game Night top bar (home link, title, one link on the right) so games can adopt the same
// markup later with family.css classes. Styles live in css/chrome.css and use only tokens.css values.

export const SITES_URL = 'https://sites.hatethespurs.com/';
export const GAMES_URL = 'https://gamenight.hatethespurs.com/';
export const CREDITS_URL = `${SITES_URL}credits/`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// The one outlined button on the right: "All sites" everywhere, "Game Night" on the sites hub and the front page.
export function switchLink(to = 'sites') {
  return to === 'games'
    ? { href: GAMES_URL, label: 'Game Night' }
    : { href: SITES_URL, label: 'All sites' };
}

// name: the site's name. home: its home path. links: up to three { href, label }. current: the href of the page shown.
// to: 'sites' (default) or 'games' for the button on the right.
export function header({ name, home = '/', links = [], current = '', to = 'sites' }) {
  if (links.length > 3) throw new Error('the site header holds at most three links');
  const sw = switchLink(to);
  const nav = links.length
    ? `<nav class="nk-top__nav" aria-label="${esc(name)}"><ul>${links.map((l) => `<li><a href="${esc(l.href)}"${l.href === current ? ' aria-current="page"' : ''}>${esc(l.label)}</a></li>`).join('')}</ul></nav>`
    : '';
  return `<header class="nk-top"><div class="nk-top__in">`
    + `<a class="nk-top__brand" href="${esc(home)}"${current === home ? ' aria-current="page"' : ''}><span class="nk-top__mark" aria-hidden="true"></span>${esc(name)}</a>`
    + nav
    + `<a class="nk-top__switch" href="${sw.href}">${sw.label}</a>`
    + `</div></header>`;
}

// credits: the site's anchor on the shared credits page (its folder name, like "nyc-trains").
// note: the site's own data-source and disclaimer line, as trusted HTML written by the site (may hold links).
export function footer({ credits, note = '' }) {
  const links = [
    { href: SITES_URL, label: 'All sites' },
    { href: GAMES_URL, label: 'Game Night' },
    { href: `${CREDITS_URL}#${credits}`, label: 'Credits' },
  ];
  return `<footer class="nk-foot"><div class="nk-foot__in">`
    + `<div class="nk-foot__main"><a class="nk-foot__name" href="${SITES_URL}">Hate the Spurs</a>`
    + `<ul class="nk-foot__links">${links.map((l) => `<li><a href="${esc(l.href)}">${l.label}</a></li>`).join('')}</ul></div>`
    + (note ? `<p class="nk-foot__note">${note}</p>` : '')
    + `</div></footer>`;
}

// Static pages: <!-- nk-header {json} -->…<!-- /nk-header --> and <!-- nk-footer {json} -->…<!-- /nk-footer -->.
// The JSON is the argument to header() or footer(); fill() rewrites what sits between the markers.
const BLOCK = /<!-- nk-(header|footer) (\{[\s\S]*?\}) -->[\s\S]*?<!-- \/nk-\1 -->/g;

export function fill(html) {
  return html.replace(BLOCK, (_, kind, json) => {
    const args = JSON.parse(json);
    return `<!-- nk-${kind} ${json} -->${kind === 'header' ? header(args) : footer(args)}<!-- /nk-${kind} -->`;
  });
}

export function hasBlocks(html) {
  return [...html.matchAll(BLOCK)].map((m) => m[1]);
}
