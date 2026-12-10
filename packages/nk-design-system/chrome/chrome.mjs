// The shared top bar and footer for every Hate the Spurs site (docs/design-standard.md, "Sites"), to Nishant's spec of
// 2026-12-10. One source: server code and build scripts import header() and footer() from here; static pages hold a
// marker block that `npm run sync-ds` fills from the same functions, and scripts/site-chrome.test.mjs fails on drift.
// The markup is plain HTML with no site-only dependency, so the game kit can reuse it: pass family: 'games' and a
// "How to play" help link. Styles live in css/chrome.css and use only tokens.css values.

export const SITES_URL = 'https://sites.hatethespurs.com/';
export const GAMES_URL = 'https://gamenight.hatethespurs.com/';
export const CREDITS_URL = `${SITES_URL}credits/`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// The family marks, inline so they need no cross-site request: the sites hub's mark and the Game Night mark.
const FAMILY = {
  sites: {
    href: SITES_URL,
    label: 'Hate the Spurs sites',
    svg: '<svg class="nk-top__family" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" width="29" height="29" rx="4" fill="#c8102e" stroke="#111113" stroke-width="3"/><path d="M10 9h2.7v5.7h6.6V9H22v14h-2.7v-6.2h-6.6V23H10z" fill="#fff"/></svg>',
  },
  games: {
    href: GAMES_URL,
    label: 'Game Night',
    svg: '<svg class="nk-top__family" viewBox="0 0 64 64" width="28" height="28" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="12" fill="#1B1A17"/><path d="M44.02 19.98A17 17 0 1 0 49 32H34" fill="none" stroke="#F4EFE6" stroke-width="7"/></svg>',
  },
};

const HELP_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5"/><path d="M12 17.6h.01" stroke-width="3"/></svg>';

// name: the app's name. icon: its own icon (default its favicon). home: its home path.
// help: { href, label } for the app's FAQ and instructions ("Help and FAQ" on sites, "How to play" on games).
// family: 'sites' (default) or 'games', the family mark on the right. current: the path of the page shown.
export function header({ name, icon = '/favicon.svg', home = '/', help, family = 'sites', current = '' }) {
  if (!help?.href) throw new Error('the top bar needs a help link to the app\'s FAQ and instructions');
  const fam = FAMILY[family];
  if (!fam) throw new Error(`unknown family "${family}"`);
  const label = help.label || 'Help and FAQ';
  return `<header class="nk-top"><div class="nk-top__in">`
    + `<a class="nk-top__brand" href="${esc(home)}"${current === home ? ' aria-current="page"' : ''}><img class="nk-top__icon" src="${esc(icon)}" alt="" width="28" height="28">${esc(name)}</a>`
    + `<a class="nk-top__icon-link" href="${fam.href}" aria-label="${fam.label}" title="${fam.label}">${fam.svg}</a>`
    + `<a class="nk-top__icon-link" href="${esc(help.href)}" aria-label="${esc(label)}" title="${esc(label)}"${current === help.href ? ' aria-current="page"' : ''}>${HELP_SVG}</a>`
    + `</div></header>`;
}

// credits: the app's anchor on the shared credits page (its folder name, like "nyc-trains").
// note: the app's own data-source and disclaimer line, as trusted HTML written by the app (may hold links).
export function footer({ credits, note = '' }) {
  return `<footer class="nk-foot"><div class="nk-foot__in">`
    + `<div class="nk-foot__credits"><a class="nk-foot__credit-link" href="${CREDITS_URL}#${esc(credits)}">Credits</a>`
    + (note ? `<p class="nk-foot__note">${note}</p>` : '')
    + `</div>`
    + `<a class="nk-foot__made" href="${SITES_URL}">Made by hatethespurs</a>`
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
