// The Game Night top bar, footer and credits page: one source for every game (docs/design-standard.md, "Page shell").
// Static pages hold a marker block that `npm run sync-kit` fills from these functions, and `npm run check-kit` fails when a
// block drifts: <!-- gk-header {"name":"Bluff Dice"} -->…<!-- /gk-header --> and <!-- gk-footer {} -->…<!-- /gk-footer -->.
// The pattern is the sites' chrome (packages/nk-design-system/chrome/chrome.mjs): brand on the left, the family link on the
// right, credits and the maker in the footer, so games and sites read as one family.

import { GAMES_URL, SITES_URL, FAMILY, esc, homeIcon, helpIcon, feedbackLink, feedbackIcon, allIcon, menu as navMenu, searchField, notFoundMain } from '../foundation/components.mjs';
import { themeSettings, THEME_HEAD as THEME } from '../foundation/theme.mjs';
import { LINES_SCRIPT } from '../foundation/lines.mjs';

// The head of every game page: the theme choice, then the script that keeps a last word from standing alone.
const THEME_HEAD = `${THEME}<script>${LINES_SCRIPT}</script>`;

export { GAMES_URL, SITES_URL, THEME_HEAD };

// The icons come from the shared foundation (packages/foundation/components.mjs), so games and sites draw them alike.
export const GN_ICON = homeIcon('f-family-link__icon');
export const HELP_ICON = helpIcon('f-help-link__icon');

// name: the game's name, in the game's own lettering; it links to the game's home. The top bar carries no logo (owner, 2026-12-25: "Yes, take them out"):
// the logo lives in the tab, the phone's home screen and the homepage list.
// family: false leaves out the Game Night link (the Game Night hub itself, which would link to itself);
// family: 'sites' swaps it for the sites link ("All sites"), which is what the Game Night hub shows.
// The Game Night link is the shared family link: an outlined house and the visible label "Game Night" (hidden under
// 360px, where it stays the link's accessible name). Help is an icon with an accessible name.
// menu: the one-row bar, with the family link, light/dark and help behind one button (games move to it one at a time).
export function header({ name, family = true, menu = true }) {
  const fam = family === 'sites' ? FAMILY.sites : FAMILY.games;
  const famIcon = menu ? allIcon('f-family-link__icon') : GN_ICON;
  const famLink = family ? `<a class="f-header-gn f-family-link" href="${fam.href}" title="${family === 'sites' ? 'All Hate the Spurs sites' : 'All the games on Game Night'}">${famIcon}<span class="f-family-link__label">${fam.label}</span></a>` : '';
  const help = `<a class="f-header-help" href="/help" aria-label="How to play and FAQ" title="How to play and FAQ">${HELP_ICON}${menu ? '<span>How to play</span>' : ''}</a>`;
  const note = feedbackLink('f-header-help f-feedback', `${feedbackIcon('f-nav__icon')}<span>Feedback</span>`);
  const rest = menu
    ? navMenu({ p: 'f-', items: [`<a class="f-nav__home" href="/">${homeIcon('f-nav__icon')}<span>Home</span></a>`, famLink, themeSettings('f-'), note, help] })
    : famLink + themeSettings('f-') + help;
  return `<header class="f-header f-header--game"><div class="f-header__in">`
    + `<a class="f-header-home" href="/"><span class="f-header-title">${esc(name)}</span></a>`
    + rest
    + `</div></header>`;
}

// Credits on the left (the game's own /credits page, built from docs/credits.json), the maker on the right, in one
// compact row. note: an optional one-line attribution (plain text, 15px) under the row; longer notes go on /credits.
// sites: adds a quiet "All sites" link beside Credits.
export function footer({ note = '', sites = false } = {}) {
  return `<footer class="f-footer f-footer--game"><link rel="stylesheet" href="/signature.css"><div class="f-footer__in">`
    + `<a class="f-footer-credits" href="/credits">Credits</a>`
    + feedbackLink('f-footer-credits f-feedback')
    + `<a class="f-footer-made" href="${SITES_URL}">Made by hatethespurs</a>`
    + (sites ? `<a class="f-footer-credits f-footer-sites" href="${SITES_URL}">All sites</a>` : '')
    + (note ? `<p class="f-footer-note">${esc(note)}</p>` : '')
    + `</div></footer>`;
}

// The shared search field with the games' class names (packages/foundation/components.mjs).
export const search = (opts) => searchField({ p: 'f-', btn: 'f-btn f-btn--primary', ...opts });

// The shared 404 page's <main>: "Page not found", one line, a primary button back to the game, and Game Night.
export const notFound = ({ name }) => notFoundMain({ p: 'f-', btn: 'f-btn f-btn--primary', btn2: 'f-btn f-btn--secondary', family: 'games', name });

const BLOCK = /<!-- gk-(header|footer|notfound|theme) (\{[\s\S]*?\}) -->[\s\S]*?<!-- \/gk-\1 -->/g;
const RENDER = { header, footer, notfound: (a) => notFound(a), theme: () => THEME_HEAD };

// Rewrites what sits between each pair of markers. The JSON is the argument to header() or footer().
export function fill(html) {
  return html.replace(BLOCK, (_, kind, json) => {
    const args = JSON.parse(json);
    return `<!-- gk-${kind} ${json} -->${RENDER[kind](args)}<!-- /gk-${kind} -->`;
  });
}

// The header's arguments as written in a page, or null when the page has no header block.
export function headerArgs(html) {
  const m = /<!-- gk-header (\{[\s\S]*?\}) -->/.exec(html);
  return m ? JSON.parse(m[1]) : null;
}

// The game's /credits page. entry is the game's record from docs/credits.json. The JSON's note is a maintainer's note,
// so the page shows only the lists (as the sites' credits page does). The kit's two faces are always credited.
export const KIT_FONTS = [
  { name: 'Rubik (typeface)', licence: 'SIL Open Font License 1.1', url: 'https://github.com/googlefonts/rubik' },
  { name: 'Instrument Serif (typeface)', licence: 'SIL Open Font License 1.1', url: 'https://github.com/Instrument/instrument-serif' },
];

// table: the game wears the table look (public/table.css), so its credits page wears it too, with the one menu and the short footer.
export function creditsPage({ name, entry, logo, themeAuto = '', table = false }) {
  const link = (n, href) => (href ? `<a href="${esc(href)}">${esc(n)}</a>` : esc(n));
  const inspired = (entry?.inspiredBy || []).map((i) => `<li>${link(i.name, i.url)}${i.by ? `, ${esc(i.by)}` : ''}</li>`).join('');
  const used = [...(entry?.reusedCode || [])];
  for (const f of KIT_FONTS) if (!used.some((u) => u.name.split(' ')[0] === f.name.split(' ')[0])) used.push(f);
  const reused = used.map((r) => `<li>${link(r.name, r.url)}, ${esc(r.licence)}</li>`).join('');
  const hj = JSON.stringify({ name, ...(logo ? { logo } : {}), ...(table ? { menu: true } : {}) });
  return `<!doctype html>
<html lang="en"${themeAuto ? ` data-theme-auto="${themeAuto}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Credits | ${esc(name)}</title>
<meta name="description" content="What ${esc(name)} is inspired by, and the code and fonts it uses.">
<meta name="color-scheme" content="${themeAuto === 'dark' ? 'dark light' : 'light dark'}">
<!-- gk-theme {} -->${THEME_HEAD}<!-- /gk-theme -->
<link rel="icon" href="${esc(logo || '/icons/favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="${esc((logo || '/icons/favicon.svg').replace(/\.svg$/, '-dark.svg'))}" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">${table ? '\n<link rel="stylesheet" href="/table.css">' : ''}
</head>
<body class="f-std">
<!-- generated by packages/game-kit/chrome.mjs from docs/credits.json: run npm run sync-kit, do not edit -->
<a class="f-skip" href="#main">Skip to content</a>
${fill(`<!-- gk-header ${hj} --><!-- /gk-header -->`)}
<main id="main" class="f-textpage">
  <h1>Credits</h1>
  ${inspired ? `<section class="f-textpage__section"><h2>Inspired by</h2><ul>${inspired}</ul></section>` : ''}
  <section class="f-textpage__section"><h2>Code and fonts used</h2><ul>${reused}</ul></section>
  <section class="f-textpage__section" id="this-copy" hidden><h2>This copy of the game</h2></section>
</main>
<script type="module" src="/js/trace.js"></script>
${fill(`<!-- gk-footer ${table ? '{"sites":true}' : '{}'} --><!-- /gk-footer -->`)}
</body>
</html>
`;
}
