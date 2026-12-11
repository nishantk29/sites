// The Game Night top bar, footer and credits page: one source for every game (docs/design-standard.md, "Page shell").
// Static pages hold a marker block that `npm run sync-kit` fills from these functions, and `npm run check-kit` fails when a
// block drifts: <!-- gk-header {"name":"Bluff Dice"} -->…<!-- /gk-header --> and <!-- gk-footer {} -->…<!-- /gk-footer -->.
// The pattern is the sites' chrome (packages/nk-design-system/chrome/chrome.mjs): brand on the left, the family link on the
// right, credits and the maker in the footer, so games and sites read as one family.

import { GAMES_URL, SITES_URL, FAMILY, esc, homeIcon, helpIcon, searchField, notFoundMain } from '../foundation/components.mjs';

export { GAMES_URL, SITES_URL };

// The icons come from the shared foundation (packages/foundation/components.mjs), so games and sites draw them alike.
export const GN_ICON = homeIcon('f-family-link__icon');
export const HELP_ICON = helpIcon('f-help-link__icon');

// name: the game's name. logo: its icon (default /icons/favicon.svg); darkLogo: the same logo drawn for the dark ground (default the
// logo with -dark before .svg, written by `npm run sync-logos`; Safari ignores the dark block inside an SVG, so the header picks it with <picture>). The logo and name link to the game's home.
// family: false leaves out the Game Night link (the Game Night hub itself, which would link to itself);
// family: 'sites' swaps it for the sites link ("All sites"), which is what the Game Night hub shows.
// The Game Night link is the shared family link: an outlined house and the visible label "Game Night" (hidden under
// 360px, where it stays the link's accessible name). Help is an icon with an accessible name.
// themeToggle: true adds an icon button between the family link and Help that switches light and dark by hand (theme.js
// wires it). Off by default: a game opts in by writing "themeToggle":true in its gk-header marker.
const ICON = (cls, inner) => `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
export const SUN_ICON = ICON('f-theme-link__sun', '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>');
export const MOON_ICON = ICON('f-theme-link__moon', '<path d="M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6z"/>');
export function header({ name, logo = '/icons/favicon.svg', darkLogo = logo.replace(/\.svg$/, '-dark.svg'), family = true, themeToggle = false }) {
  const fam = family === 'sites' ? FAMILY.sites : FAMILY.games;
  return `<header class="f-header f-header--game"><div class="f-header__in">`
    + `<a class="f-header-home" href="/"><picture><source media="(prefers-color-scheme: dark)" srcset="${esc(darkLogo)}"><img class="f-header-logo" src="${esc(logo)}" alt="" width="32" height="32"></picture><span class="f-header-title">${esc(name)}</span></a>`
    + (family ? `<a class="f-header-gn f-family-link" href="${fam.href}" title="${family === 'sites' ? 'All Hate the Spurs sites' : 'All the games on Game Night'}">${GN_ICON}<span class="f-family-link__label">${fam.label}</span></a>` : '')
    + (themeToggle ? `<button type="button" class="f-header-theme" data-theme-toggle aria-label="Switch to dark mode" title="Switch to dark mode" aria-pressed="false">${MOON_ICON}${SUN_ICON}</button>` : '')
    + `<a class="f-header-help" href="/help" aria-label="How to play and FAQ" title="How to play and FAQ">${HELP_ICON}</a>`
    + `</div></header>`;
}

// Credits on the left (the game's own /credits page, built from docs/credits.json), the maker on the right, in one
// compact row. note: an optional one-line attribution (plain text, 15px) under the row; longer notes go on /credits.
export function footer({ note = '' } = {}) {
  return `<footer class="f-footer f-footer--game"><link rel="stylesheet" href="/signature.css"><div class="f-footer__in">`
    + `<a class="f-footer-credits" href="/credits">Credits</a>`
    + `<a class="f-footer-made" href="${SITES_URL}">Made by hatethespurs</a>`
    + (note ? `<p class="f-footer-note">${esc(note)}</p>` : '')
    + `</div></footer>`;
}

// The shared search field with the games' class names (packages/foundation/components.mjs).
export const search = (opts) => searchField({ p: 'f-', btn: 'f-btn f-btn--primary', ...opts });

// The shared 404 page's <main>: "Page not found", one line, a primary button back to the game, and Game Night.
export const notFound = ({ name }) => notFoundMain({ p: 'f-', btn: 'f-btn f-btn--primary', btn2: 'f-btn f-btn--secondary', family: 'games', name });

const BLOCK = /<!-- gk-(header|footer|notfound) (\{[\s\S]*?\}) -->[\s\S]*?<!-- \/gk-\1 -->/g;
const RENDER = { header, footer, notfound: (a) => notFound(a) };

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
  { name: 'Geist (typeface)', licence: 'SIL Open Font License 1.1', url: 'https://github.com/vercel/geist-font' },
  { name: 'Instrument Serif (typeface)', licence: 'SIL Open Font License 1.1', url: 'https://github.com/Instrument/instrument-serif' },
];

export function creditsPage({ name, entry, logo, themeToggle = false }) {
  const link = (n, href) => (href ? `<a href="${esc(href)}">${esc(n)}</a>` : esc(n));
  const inspired = (entry?.inspiredBy || []).map((i) => `<li>${link(i.name, i.url)}${i.by ? `, ${esc(i.by)}` : ''}</li>`).join('');
  const used = [...(entry?.reusedCode || [])];
  for (const f of KIT_FONTS) if (!used.some((u) => u.name.split(' ')[0] === f.name.split(' ')[0])) used.push(f);
  const reused = used.map((r) => `<li>${link(r.name, r.url)}, ${esc(r.licence)}</li>`).join('');
  const hj = JSON.stringify({ name, ...(logo ? { logo } : {}), ...(themeToggle ? { themeToggle: true } : {}) });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Credits | ${esc(name)}</title>
<meta name="description" content="What ${esc(name)} is inspired by, and the code and fonts it uses.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${esc(logo || '/icons/favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="${esc((logo || '/icons/favicon.svg').replace(/\.svg$/, '-dark.svg'))}" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
</head>
<body class="f-std">
<!-- generated by packages/game-kit/chrome.mjs from docs/credits.json: run npm run sync-kit, do not edit -->
<a class="f-skip" href="#main">Skip to content</a>
${fill(`<!-- gk-header ${hj} --><!-- /gk-header -->`)}
<main id="main" class="f-textpage">
  <h1>Credits</h1>
  ${inspired ? `<section class="f-textpage__section"><h2>Inspired by</h2><ul>${inspired}</ul></section>` : ''}
  <section class="f-textpage__section"><h2>Code and fonts used</h2><ul>${reused}</ul></section>
</main>
${fill('<!-- gk-footer {} --><!-- /gk-footer -->')}
${themeToggle ? '<script type="module" src="/js/theme.js"></script>\n' : ''}</body>
</html>
`;
}
