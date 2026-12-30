// The shared top bar and footer for every Hate the Spurs site (docs/design-standard.md, "Sites"), to the owner's spec of
// 2026-12-10. One source: server code and build scripts import header() and footer() from here; static pages hold a
// marker block that `npm run sync-ds` fills from the same functions, and scripts/site-chrome.test.mjs fails on drift.
// The markup is plain HTML with no site-only dependency, so the game kit can reuse it: pass family: 'games' and a
// "How to play" help link. Styles live in css/chrome.css and use only tokens.css values.

import { SITES_URL, GAMES_URL, FAMILY as LINKS, esc, homeIcon, allIcon, menu as navMenu, helpIcon, feedbackLink, feedbackIcon, searchField, notFoundMain } from '../../foundation/components.mjs';
import { themeSettings, THEME_HEAD } from '../../foundation/theme.mjs';

export { THEME_HEAD };

export { SITES_URL, GAMES_URL };
export const CREDITS_URL = `${SITES_URL}credits/`;

// The family link on the right of the top bar, from the shared foundation (packages/foundation/components.mjs): an
// outlined house and a short visible label, "All sites" on sites and "Game Night" on games, drawn the same way the games
// draw theirs. The label is the link's accessible name; under 360px it is hidden visually and stays the name.
const FAMILY = {
  sites: { ...LINKS.sites, title: 'All the Hate the Spurs sites' },
  games: { ...LINKS.games, title: 'All the games on Game Night' },
};

// name: the app's name, in its own lettering. The top bar carries no logo (owner, 2026-12-25: "Yes, take them out"); the logo lives
// in the tab, the phone's home screen and the homepage list. home: its home path.
// help: { href, label } for the app's FAQ and instructions ("Help and FAQ" on sites, "How to play" on games).
// family: 'sites' (default), 'games', or 'none' (the sites hub itself, which would link to itself).
// current: the path of the page shown.
// settings: { href, label } for a site that keeps the light/dark choice on its own settings page (owner, 2026-12-21:
// automatic by default, the manual choice on a Settings page, not a header button). The gear link takes the button's place;
// the page still carries the head script, so a choice made anywhere in the family applies before first paint.
// theme: false leaves the sun/moon button out with nothing in its place, for a site whose Worker applies the choice
// itself (Manuals; owner ask 2026-12-21). Every other site keeps the default.
const GEAR = '<path d="M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20"/><circle cx="15" cy="7.5" r="2.5"/><circle cx="9" cy="16.5" r="2.5"/>';
const gearIcon = (cls) => `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${GEAR}</svg>`;
export function header({ name, home = '/', help, family = 'sites', current = '', settings = null, theme = true, menu = true, word = false }) {
  if (!help?.href) throw new Error('the top bar needs a help link to the app\'s FAQ and instructions');
  const fam = family === 'none' ? null : FAMILY[family];
  if (fam === undefined) throw new Error(`unknown family "${family}"`);
  const label = help.label || 'Help and FAQ';
  const famLink = fam ? `<a class="nk-top__family-link nk-family-link" href="${fam.href}" title="${fam.title}">${(menu ? allIcon : homeIcon)('nk-family-link__icon')}<span class="nk-family-link__label">${fam.label}</span></a>` : '';
  const choice = settings?.href
    ? `<a class="nk-top__icon-link nk-top__settings" href="${esc(settings.href)}" aria-label="${esc(settings.label || 'Settings')}" title="${esc(settings.label || 'Settings')}"${current === settings.href ? ' aria-current="page"' : ''}>${gearIcon('nk-settings-link__icon')}${menu ? `<span>${esc(settings.label || 'Settings')}</span>` : ''}</a>`
    : theme ? themeSettings('nk-') : '';
  const helpLink = `<a class="nk-top__icon-link" href="${esc(help.href)}" aria-label="${esc(label)}" title="${esc(label)}"${current === help.href ? ' aria-current="page"' : ''}>${helpIcon('nk-help-link__icon')}${menu ? '<span>Help</span>' : ''}</a>`;
  const note = feedbackLink('nk-top__icon-link nk-feedback', `${feedbackIcon('nk-nav__icon')}<span>Feedback</span>`);
  const rest = menu
    ? navMenu({ p: 'nk-', word, items: [`<a class="nk-nav__home" href="${esc(home)}">${homeIcon('nk-nav__icon')}<span>Home</span></a>`, famLink, choice, note, helpLink] })
    : famLink + choice + helpLink;
  return `<header class="nk-top"><div class="nk-top__in">`
    + `<a class="nk-top__brand" href="${esc(home)}"${current === home ? ' aria-current="page"' : ''}><span class="nk-top__name">${esc(name)}</span></a>`
    + rest
    + `</div></header>`;
}

// One compact row: Credits on the left (the app's anchor on the shared credits page), Made by hatethespurs on the right.
// credits: the app's folder name, like "nyc-trains". note: an optional one-line attribution (trusted HTML written by
// the app, may hold a link) shown at 15px under the row. Longer data-source notes belong on the credits page.
export function footer({ credits, note = '' }) {
  return `<footer class="nk-foot"><div class="nk-foot__in">`
    + `<a class="nk-foot__credit-link" href="${CREDITS_URL}#${esc(credits)}">Credits</a>`
    + feedbackLink('nk-foot__credit-link nk-feedback')
    + `<a class="nk-foot__made" href="${SITES_URL}">Made by hatethespurs</a>`
    + (note ? `<p class="nk-foot__note">${note}</p>` : '')
    + `</div></footer>`;
}

// The shared search field with the sites' class names (the icon inside with real left padding, an optional 52px button).
export const search = (opts) => searchField({ p: 'nk-', btn: 'nk-btn nk-btn--primary', ...opts });

// The shared 404 page's <main>: "Page not found", one line, a primary button back to the site, and every site.
export const notFound = ({ name, home = '/' }) => notFoundMain({ p: 'nk-', btn: 'nk-btn nk-btn--primary', btn2: 'nk-btn nk-btn--secondary', family: 'sites', name, home });

// Static pages: <!-- nk-header {json} -->…<!-- /nk-header --> and <!-- nk-footer {json} -->…<!-- /nk-footer -->.
// The JSON is the argument to header() or footer(); fill() rewrites what sits between the markers.
const BLOCK = /<!-- nk-(header|footer|notfound|theme) (\{[\s\S]*?\}) -->[\s\S]*?<!-- \/nk-\1 -->/g;
// The hidden 'coyg' egg (packages/game-kit/egg.js, copied to /ds/js/egg.js). It sits after the footer, not inside it, so the
// footer stays the one shared markup; every page that renders the footer loads it.
// With it goes the top bar's scrolling (js/top.js): the same pages need both.
// A page whose bar does not stick (the front page) takes the egg alone.
// lines.js (packages/foundation/lines.mjs) goes with it on every page: it keeps a last word from standing alone.
export const EGG_TAG = '<script type="module" src="/ds/js/egg.js"></script><script type="module" src="/ds/js/lines.js"></script>';
export const EGG_SCRIPT = `${EGG_TAG}<script type="module" src="/ds/js/top.js"></script>`;
const RENDER = { header, footer: (a) => footer(a) + EGG_SCRIPT, notfound: (a) => notFound(a), theme: () => THEME_HEAD };

export function fill(html) {
  return html.replace(BLOCK, (_, kind, json) => {
    const args = JSON.parse(json);
    return `<!-- nk-${kind} ${json} -->${RENDER[kind](args)}<!-- /nk-${kind} -->`;
  });
}

export function hasBlocks(html) {
  return [...html.matchAll(BLOCK)].map((m) => m[1]);
}
