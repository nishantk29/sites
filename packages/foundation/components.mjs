// Shared components for every game and site (docs/design-standard.md, "Shared foundation"; owner decision 2026-12-10):
// the family home link and help icons, the search field, the text-page layout (help, credits, about, methodology),
// the 404 page and the callout. One source: the markup helpers below and one CSS template, rendered with the games'
// f- names into packages/game-kit/family.css and with the sites' nk- names into packages/nk-design-system/css/chrome.css
// (`npm run sync-foundation`). scripts/foundation.test.mjs fails when a copy drifts.

import { interactionCss } from './interaction.mjs';

export const SITES_URL = 'https://sites.hatethespurs.com/';
export const GAMES_URL = 'https://gamenight.hatethespurs.com/';

// Every site, for the sites' 404 page (Manuals included). Game Night is listed as the games' home.
export const SITES = [
  { name: 'City Hall Explained', url: 'https://cityhall.hatethespurs.com/' },
  { name: 'NYC Trains', url: 'https://nyctrains.hatethespurs.com/' },
  { name: 'Reelmap', url: 'https://reelmap.hatethespurs.com/' },
  { name: 'Phone Help', url: 'https://phonehelp.hatethespurs.com/' },
  { name: 'Manuals', url: 'https://manuals.hatethespurs.com/' },
  { name: 'Power', url: 'https://power.hatethespurs.com/' },
  { name: 'Health Care', url: 'https://health.hatethespurs.com/' },
  { name: 'Battles', url: 'https://battles.hatethespurs.com/' },
  { name: 'Over the Line', url: 'https://overtheline.hatethespurs.com/' },
  { name: 'Be Right Back', url: 'https://berightback.hatethespurs.com/' },
  { name: 'Game Night', url: GAMES_URL },
];

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Icons share one style: a 24 x 24 grid, a 2.5 outline in currentColor, so they follow the ink in light and dark.
const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
// Home of the family (All sites / Game Night): an outlined house, so it reads as "home" on both families.
export const homeIcon = (cls) => svg(cls, '<path d="M3.5 11 12 3.8l8.5 7.2"/><path d="M5.8 9.4v10.8h12.4V9.4"/><path d="M10 20.2v-5.4h4v5.4"/>');
export const helpIcon = (cls) => svg(cls, '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.4a2.8 2.8 0 1 1 4.2 2.4c-.9.5-1.5 1.1-1.5 2.1v.4"/><path d="M12 17.4h.01" stroke-width="3"/>');
const gridIcon = (cls) => svg(cls, '<path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/>');
export const allIcon = gridIcon;
// The one menu (owner, 2026-12-22): the top bar is the logo, the name and one button; the way home, light/dark and help are behind it.
// The browser's popover does the opening, Escape and click-away, so there is no script. items: the rows' HTML, in order.
export const menu = ({ p, items, word = false }) => `<button type="button" class="${p}nav-btn" popovertarget="${p}nav" aria-label="Site menu" title="Menu">${word ? `<span class="${p}nav-btn__word">Menu</span>` : ''}${svg(`${p}nav-btn__icon`, '<path d="M4 7h16M4 12h16M4 17h16"/>')}</button>`
  + `<nav class="${p}nav" id="${p}nav" popover aria-label="Site menu">${items.join('')}</nav>`;
// Feedback (owner ask, 2026-12-30): every menu and footer links to the one page that takes a note
// (sites/sites-hub/src/feedback.js). The policy lets that page see which page the person came from, so nobody has to say.
export const FEEDBACK_URL = `${SITES_URL}feedback/`;
export const feedbackLink = (cls, inner = 'Feedback') => `<a class="${cls}" href="${FEEDBACK_URL}" referrerpolicy="no-referrer-when-downgrade">${inner}</a>`;
export const feedbackIcon = (cls) => svg(cls, '<path d="M4.5 5.5h15v10.5H11L6.5 19.5V16h-2z"/>');

export const searchIcon = (cls) => svg(cls, '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>');

// The family home link's visible label. Its accessible name is the label itself, so what you see is what is announced.
export const FAMILY = {
  sites: { href: SITES_URL, label: 'All sites' },
  games: { href: GAMES_URL, label: 'Game Night' },
};

// The search field: the icon sits inside the field with real left padding, so text never runs under it; an optional
// button sits outside at the same 52px. p is the class prefix ('f-' or 'nk-'); btn the family's primary button classes.
export function searchField({ p, btn, id, name = 'q', label, placeholder = '', value = '', button = '', action = '', method = 'get', labelHidden = false }) {
  if (!id || !label) throw new Error('a search field needs an id and a label');
  const form = action ? ` action="${esc(action)}" method="${esc(method)}"` : '';
  return `<form class="${p}search" role="search"${form}>`
    + `<label class="${p}search__label${labelHidden ? ` ${p}search__label--hidden` : ''}" for="${esc(id)}">${esc(label)}</label>`
    + `<div class="${p}search__row"><div class="${p}search__field">${searchIcon(`${p}search__icon`)}`
    + `<input class="${p}search__input" type="search" id="${esc(id)}" name="${esc(name)}" placeholder="${esc(placeholder)}" value="${esc(value)}" autocomplete="off" enterkeyhint="search"></div>`
    + (button ? `<button class="${btn} ${p}search__btn" type="submit">${esc(button)}</button>` : '')
    + `</div></form>`;
}

// The 404 page's <main>: h1, one line, one primary button home, then the family: the sites list, or Game Night.
export function notFoundMain({ p, btn, btn2, family, name, home = '/' }) {
  const head = `<main id="main" class="${p}textpage ${p}notfound">`
    + `<h1>Page not found</h1>`
    + `<p class="${p}textpage__lede">There’s nothing at this address. It may have moved.</p>`
    + `<div class="${p}notfound__actions"><a class="${btn}" href="${esc(home)}">Back to ${esc(name)}</a>`;
  if (family === 'games') {
    return `${head}<a class="${btn2}" href="${GAMES_URL}">All the games on Game Night</a></div></main>`;
  }
  const list = SITES.map((s) => `<li><a href="${s.url}">${esc(s.name)}</a></li>`).join('');
  return `${head}</div><section class="${p}textpage__section"><h2>All sites</h2><ul class="${p}notfound__list">${list}</ul></section></main>`;
}

// ---- the CSS template -----------------------------------------------------------------------------------------------
// $p is the class prefix; $name is a token as the family names it (see VARS). Only tokens, so the sites' spacing check
// and the checker's type-scale and control rules pass on both copies.
const VARS = {
  'f-': {
    ink: 'var(--f-ink)', bg: 'var(--f-bg)', muted: 'var(--f-muted)', wash: 'var(--f-wash)',
    s1: 'var(--f-s1)', s2: 'var(--f-s2)', s3: 'var(--f-s3)', s4: 'var(--f-s4)', s5: 'var(--f-s5)',
    margin: 'var(--f-margin)', maxw: 'var(--f-maxw)', 'page-top': 'var(--f-page-top)', 'page-bottom': 'var(--f-page-bottom)', 'section-gap': 'var(--f-section-gap)',
    tap: 'var(--f-tap)', col: 'var(--f-col)', radius: 'var(--f-r-inset)', 'border-w': 'var(--f-border)', 'control-h': 'var(--f-btn-h)',
  },
  'nk-': {
    ink: 'var(--ink)', bg: 'var(--bg)', muted: 'var(--ink-3)', wash: 'color-mix(in srgb, var(--ink) 7%, var(--bg))',
    s1: 'var(--s1)', s2: 'var(--s2)', s3: 'var(--s3)', s4: 'var(--s4)', s5: 'var(--s5)',
    margin: 'var(--margin)', maxw: 'var(--maxw)', 'page-top': 'var(--page-top)', 'page-bottom': 'var(--page-bottom)', 'section-gap': 'var(--section-gap)',
    tap: 'var(--tap)', col: '40rem', radius: 'var(--r-control)', 'border-w': 'var(--line)', 'control-h': 'var(--control-h)',
  },
};

// The page shell (bug: short pages left the footer floating with a blank strip below it). A page whose <body> holds the
// shared footer is a column at least one dynamic viewport tall (100vh first for browsers without dvh; 100dvh follows
// iOS Safari's toolbars), and the footer's auto top margin takes up the slack, so a short page ends at the footer and a
// long page grows with no extra scroll. The footer is a direct child of <body> on every page, whatever the app root
// (main, #app, .wrap) is, so no content element needs a rule. Only the `:has()` guard changes layout: a body with no
// footer (the games' unmigrated shells) is untouched. $body is the page's body selector, $foot the footer's class.
const SHELL = {
  'f-': { body: '.f-std:has(> .f-footer)', foot: '.f-footer', gap: '' },
  'nk-': { body: 'body:has(> .nk-foot)', foot: '.nk-foot', gap: '$body > :has(+ .nk-foot){margin-bottom:var(--page-bottom)}\n' },
};
const SHELL_CSS = `/* page shell: the footer sits at the bottom of a short page, with no blank strip under it and no extra scroll */
$body{display:flex;flex-direction:column;min-height:100vh;min-height:100dvh}
$body > *{flex-shrink:0}
$body > main{flex:1 0 auto}
$body > $foot{margin-top:auto}
$gap`;

const TEMPLATE = `
/* the family home link in the top bar: an outlined house and a short visible label ("All sites" or "Game Night").
   Under 360px the label is hidden visually but stays the link's name. */
.$pfamily-link{flex:none;display:inline-flex;align-items:center;gap:$s1;min-height:$tap;padding:0 $s1;border-radius:$radius;
  color:inherit;text-decoration:none;font-size:$fs-small;font-weight:$w-bold;line-height:1;white-space:nowrap}
.$pfamily-link__icon,.$phelp-link__icon{flex:none;width:24px;height:24px;display:block}
@media (max-width:359.98px){.$pfamily-link__label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}

/* the one menu (owner, 2026-12-22): one button at the end of the top bar; the rows are full-width controls */
.$pnav-btn{flex:none;display:inline-grid;place-items:center;box-sizing:border-box;width:$control-h;height:$control-h;margin:0 0 0 auto;padding:0;
  border:0;border-radius:$radius;background:none;color:inherit;cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent}
.$pnav-btn:hover{background:$wash}
.$pnav-btn:focus-visible{outline:3px solid $ink;outline-offset:2px}
.$pnav-btn svg{width:24px;height:24px}
.$pnav[popover]{position:fixed;inset:calc(env(safe-area-inset-top) + $control-h + $s4) max($margin,calc((100% - $maxw) / 2)) auto auto;box-sizing:border-box;width:min(18rem,100vw - 2 * $margin);max-height:calc(100dvh - $control-h - $s4 - $s4);overflow-y:auto;margin:0;padding:$s2;
  border:$border-w solid color-mix(in srgb,$ink 20%,$bg);border-radius:$radius;background:$bg;color:$ink}
.$pnav:popover-open{display:grid;gap:$s1}
.$pnav[popover] > a,.$psettings button{display:flex;align-items:center;justify-content:flex-start;gap:$s3;box-sizing:border-box;width:100%;max-width:none;height:auto;min-height:$control-h;margin:0;padding:0 $s3;
  border-radius:$radius;color:inherit;font:inherit;font-size:$fs-body;font-weight:$w-bold;line-height:1.2;text-align:left;text-decoration:none}
.$pnav .$pnav__game{display:grid;gap:$s1;margin-bottom:$s1;padding-bottom:$s2;border-bottom:$border-w solid color-mix(in srgb,$ink 20%,$bg)}
.$pnav .$pnav__item{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;box-sizing:border-box;width:100%;min-height:$control-h;margin:0;padding:$s2 $s3;border:0;border-radius:$radius;background:none;color:inherit;
  font:inherit;font-size:$fs-body;font-weight:$w-bold;line-height:1.2;text-align:left;cursor:pointer;-webkit-appearance:none;appearance:none}
.$pnav .$pnav__item:hover{background:$wash}
.$pnav .$pnav__item:focus-visible{outline:3px solid $ink;outline-offset:-3px}
.$pnav .$pnav__item--danger{color:inherit;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px}
.$pnav .$pnav__item span + span{font-size:$fs-small;font-weight:$w-regular;color:inherit;opacity:.8}
.$pnav > a:hover{background:$wash}
.$pnav > a:focus-visible{outline:3px solid $ink;outline-offset:-3px}
.$pnav svg{flex:none;width:24px;height:24px}
.$pnav .$pfamily-link__label{position:static;width:auto;height:auto;overflow:visible;clip:auto}
/* Settings (packages/foundation/theme.mjs): one row in the menu that opens a full screen; the chosen row is ticked. */
.$psettings button{border:0;background:none;cursor:pointer;-webkit-appearance:none;appearance:none}
.$psettings__row::after{content:"\\203A";margin-inline-start:auto;font-size:$fs-h3;line-height:1}
[dir="rtl"] .$psettings__row::after{content:"\\2039"}
.$pprefs{position:fixed;inset:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0 0 env(safe-area-inset-bottom);border:0;overflow:auto;overscroll-behavior:contain;background:$bg;color:$ink;text-align:start}
.$pprefs__bar{position:sticky;top:0;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:$s2;padding:env(safe-area-inset-top) $margin 0;border-bottom:$border-w solid color-mix(in srgb,$ink 20%,$bg);background:$bg}
.$pprefs__bar strong{font-size:$fs-h3}
.$psettings .$pprefs__back{justify-self:start;width:auto;gap:$s1;padding:0 $s2 0 0}
.$pprefs__back::before{content:"\\2039";font-size:$fs-h2;line-height:1}
[dir="rtl"] .$pprefs__back::before{content:"\\203A"}
.$pprefs__list{box-sizing:border-box;width:min(32rem,100%);margin-inline:auto;padding:$s2 $margin $s5}
.$psettings .$psettings__choice{justify-content:space-between;border-bottom:$border-w solid color-mix(in srgb,$ink 20%,$bg);border-radius:0;font-weight:$w-regular}
.$psettings .$psettings__choice[aria-pressed="true"]{font-weight:$w-bold}
.$psettings__choice[aria-pressed="true"]::after{content:"\\2713"}
.$psettings > .$psettings__choice{justify-content:flex-start;gap:$s3;padding-inline-start:calc($s5 + $s5);border:0;border-radius:$radius;font-weight:$w-bold}
.$psettings > [aria-pressed="true"]::after{margin-inline-start:auto}
.$psettings button:hover{background:$wash}
.$psettings button:focus-visible{outline:3px solid $ink;outline-offset:-3px}
.$psettings__label{display:block;padding:$s5 $s3 $s2;font-size:$fs-small;font-weight:$w-bold}
/* The chosen text size, on top of the device's own: every size here is in rem. */
/* Simple mode, off until chosen in Settings (owner, 2026-12-26 and 2026-12-30): larger letters and nothing moving. */
:root[data-simple]{font-size:118.75%}
@media (max-height:600px){:root[data-simple]{font-size:103.125%}} /* a very short phone: the first button must stay on its first screen */
:root[data-text="large"]{font-size:112.5%}
:root[data-text="largest"]{font-size:125%}
:root[data-simple][data-text]{font-size:125%}
:root[data-simple] *,:root[data-simple] *::before,:root[data-simple] *::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important;scroll-behavior:auto!important}
:root[data-simple] .$pbtn{white-space:normal}
/* Bigger text may need two lines in a button rather than run off a narrow phone. */
:root[data-text] .$pbtn{white-space:normal}
@supports not selector(:popover-open){.$pnav-btn{display:none}.$pnav{display:flex;margin-left:auto}}
@media print{.$pnav-btn{display:none}}

/* search field: icon inside with real left padding (text starts 48px in, clear of the 20px icon at 16px), the optional
   button outside at the same 52px. No shadow on either. */
.$psearch{display:grid;gap:$s2;min-width:0}
.$psearch__label{font-size:$fs-small;font-weight:$w-bold;line-height:$lh-body}
.$psearch__label--hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.$psearch__row{display:flex;gap:$s2;align-items:stretch;min-width:0}
.$psearch__field{position:relative;flex:1 1 auto;min-width:0}
.$psearch__icon{position:absolute;left:$s4;top:50%;width:20px;height:20px;transform:translateY(-50%);color:$muted;pointer-events:none}
.$psearch__input{box-sizing:border-box;display:block;width:100%;height:$control-h;min-height:$control-h;margin:0;padding:0 $s4 0 calc($s4 * 3);
  border:$border-w solid $ink;border-radius:$radius;background:$bg;color:$ink;box-shadow:none;
  font-family:inherit;font-size:$fs-body;font-weight:$w-regular;line-height:1.2;-webkit-appearance:none;appearance:none}
.$psearch__input::placeholder{color:$muted;opacity:1}
.$psearch__input::-webkit-search-decoration{-webkit-appearance:none}
.$psearch__btn{flex:none;height:$control-h;min-height:$control-h;box-shadow:none}

/* text page (help, credits, about, methodology, 404): one column, its left edge on the page container's (the logo, the footer's Credits); each heading grouped with its text (12px), a section
   gap between groups, a medium gap (24px) under the h1. One body size; examples go in a callout, never smaller text. */
.$ptextpage{box-sizing:border-box;width:min($col,100% - 2 * $margin);margin-left:max($margin,calc((100% - $maxw) / 2));margin-right:auto;padding:$page-top 0 $page-bottom;
  display:flex;flex-direction:column;font-size:$fs-body;line-height:$lh-body}
.$ptextpage > *{margin:0}
.$ptextpage > * + *{margin-top:$section-gap}
.$ptextpage > h1 + *{margin-top:$s5}
.$ptextpage h1{font-size:$fs-h1;font-weight:$w-bold;line-height:$lh-heading;letter-spacing:-.02em}
.$ptextpage h2{font-size:$fs-h2;font-weight:$w-bold;line-height:$lh-heading;letter-spacing:-.015em}
.$ptextpage h3{font-size:$fs-h3;font-weight:$w-bold;line-height:$lh-heading}
.$ptextpage__lede{font-size:$fs-lead;line-height:$lh-body}
.$ptextpage__section{display:grid;gap:$s3;align-content:start}
.$ptextpage__section > *{margin:0}
.$ptextpage p,.$ptextpage li{font-size:$fs-body;line-height:$lh-body}
.$ptextpage ul,.$ptextpage ol{display:grid;gap:$s2;margin:0;padding:0 0 0 $s5}
/* links in lists (credits, sources) are tap targets: 48px tall, the text after them stays on the baseline */
.$ptextpage li > a{display:inline-flex;align-items:center;min-height:$tap}
.$pcallout{box-sizing:border-box;padding:$s4;border-radius:$radius;background:$wash;font-size:$fs-body;line-height:$lh-body}

/* 404: the text page, with one primary button home and the family under it */
.$pnotfound__actions{display:flex;flex-wrap:wrap;gap:$s3}
.$pnotfound__list{list-style:none;padding:0}
.$pnotfound__list a{display:inline-flex;align-items:center;min-height:$tap;font-weight:$w-bold}
`;

// The family-independent tokens ($fs-body, $control-h...) are the prefixed foundation tokens.
export function componentCss(p) {
  const vars = VARS[p];
  if (!vars) throw new Error(`unknown prefix ${p}`);
  const shell = SHELL_CSS.replace(/\$gap/, SHELL[p].gap).replace(/\$body/g, SHELL[p].body).replace(/\$foot/g, SHELL[p].foot);
  return (shell + '\n' + TEMPLATE).replace(/\.\$p/g, '.' + p).replace(/\$([a-z][a-z0-9-]*)/g, (_, name) => vars[name] ?? `var(--${p}${name})`).trim() + '\n\n' + interactionCss(p);
}

export function componentBlock(p) {
  return `/* foundation-components:begin (generated by packages/foundation/components.mjs: run npm run sync-foundation, do not edit) */\n${componentCss(p)}\n/* foundation-components:end */`;
}

const BLOCK = /\/\* foundation-components:begin[\s\S]*?\/\* foundation-components:end \*\//;
export function fillComponents(css, p) {
  if (!BLOCK.test(css)) throw new Error('no foundation-components block in this stylesheet');
  return css.replace(BLOCK, () => componentBlock(p));
}
export const readComponents = (css) => BLOCK.exec(css)?.[0] ?? null;
