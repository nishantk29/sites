// The Game Night top bar, footer and credits page: one source for every game (docs/design-standard.md, "Page shell").
// Static pages hold a marker block that `npm run sync-kit` fills from these functions, and `npm run check-kit` fails when a
// block drifts: <!-- gk-header {"name":"Bluff Dice"} -->…<!-- /gk-header --> and <!-- gk-footer {} -->…<!-- /gk-footer -->.
// The pattern is the sites' chrome (packages/nk-design-system/chrome/chrome.mjs): brand on the left, the family link on the
// right, credits and the maker in the footer, so games and sites read as one family.

export const GAMES_URL = 'https://gamenight.hatethespurs.com/';
export const SITES_URL = 'https://sites.hatethespurs.com/';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Icons are drawn on a 24 x 24 grid with a 2.5 stroke in currentColor, so they follow the ink in light and dark.
// Game Night's mark is the hub's "G" (games/hub/public/icons/favicon.svg) inside a rounded tile.
export const GN_ICON = '<svg class="f-header-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2" y="2" width="20" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M15.6 8.4A5 5 0 1 0 17 12h-4.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"/></svg>';
export const HELP_ICON = '<svg class="f-header-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M9.2 9.3a2.9 2.9 0 1 1 4.3 2.5c-.9.5-1.5 1.1-1.5 2.1v.6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.5" fill="currentColor"/></svg>';

// name: the game's name. logo: its icon (default /icons/favicon.svg). The logo and name link to the game's home.
export function header({ name, logo = '/icons/favicon.svg' }) {
  return `<header class="f-header f-header--game"><div class="f-header__in">`
    + `<a class="f-header-home" href="/"><img class="f-header-logo" src="${esc(logo)}" alt="" width="32" height="32"><span class="f-header-title">${esc(name)}</span></a>`
    + `<a class="f-header-gn" href="${GAMES_URL}" aria-label="Game Night" title="Game Night">${GN_ICON}</a>`
    + `<a class="f-header-help" href="/help" aria-label="How to play and FAQ" title="How to play and FAQ">${HELP_ICON}</a>`
    + `</div></header>`;
}

// Credits on the left (the game's own /credits page, built from docs/credits.json), the maker on the right.
export function footer() {
  return `<footer class="f-footer f-footer--game"><link rel="stylesheet" href="/signature.css"><div class="f-footer__in">`
    + `<a class="f-footer-credits" href="/credits">Credits</a>`
    + `<a class="f-footer-made" href="${SITES_URL}">Made by hatethespurs</a>`
    + `</div></footer>`;
}

const BLOCK = /<!-- gk-(header|footer) (\{[\s\S]*?\}) -->[\s\S]*?<!-- \/gk-\1 -->/g;

// Rewrites what sits between each pair of markers. The JSON is the argument to header() or footer().
export function fill(html) {
  return html.replace(BLOCK, (_, kind, json) => {
    const args = JSON.parse(json);
    return `<!-- gk-${kind} ${json} -->${kind === 'header' ? header(args) : footer(args)}<!-- /gk-${kind} -->`;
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

export function creditsPage({ name, entry, logo }) {
  const link = (n, href) => (href ? `<a href="${esc(href)}">${esc(n)}</a>` : esc(n));
  const inspired = (entry?.inspiredBy || []).map((i) => `<li>${link(i.name, i.url)}${i.by ? `, ${esc(i.by)}` : ''}</li>`).join('');
  const used = [...(entry?.reusedCode || [])];
  for (const f of KIT_FONTS) if (!used.some((u) => u.name.split(' ')[0] === f.name.split(' ')[0])) used.push(f);
  const reused = used.map((r) => `<li>${link(r.name, r.url)}, ${esc(r.licence)}</li>`).join('');
  const hj = JSON.stringify(logo ? { name, logo } : { name });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Credits | ${esc(name)}</title>
<meta name="description" content="What ${esc(name)} is inspired by, and the code and fonts it uses.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${esc(logo || '/icons/favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
</head>
<body class="f-std">
<!-- generated by packages/game-kit/chrome.mjs from docs/credits.json: run npm run sync-kit, do not edit -->
<a class="f-skip" href="#main">Skip to content</a>
${fill(`<!-- gk-header ${hj} --><!-- /gk-header -->`)}
<main id="main" class="f-page f-page--narrow">
  <h1 class="f-h1">Credits</h1>
  ${inspired ? `<h2 class="f-h3">Inspired by</h2>\n  <ul class="f-rules">${inspired}</ul>` : ''}
  <h2 class="f-h3">Code and fonts used</h2>
  <ul class="f-rules">${reused}</ul>
</main>
${fill('<!-- gk-footer {} --><!-- /gk-footer -->')}
</body>
</html>
`;
}
