// Builds public/index.html and public/404.html from data/sites.json: one hero card, then one card per site, in the order of the file.
// The layout follows Last Letter: the accent only on the hero, outlined cards with hard shadows. The 404 lists the same cards,
// so a lost visitor is one tap from any site.
import fs from 'node:fs';
import { header, footer, notFound, THEME_HEAD, EGG_SCRIPT } from '../../../packages/nk-design-system/chrome/chrome.mjs';
const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const url = (h) => `https://${h}.hatethespurs.com/`;
const arrow = '<svg class="card__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const INK = '#1b1a17';
const EMBLEMS = {
  receipt: '<path d="M16 8h32v48l-5-4-5 4-6-4-6 4-5-4-5 4z" fill="#fff"/><path d="M23 20h18M23 28h18M23 36h10"/>',
  train: '<rect x="14" y="10" width="36" height="38" rx="9" fill="#fff"/><rect x="20" y="17" width="24" height="12" rx="3"/><circle cx="23" cy="39" r="2.5" fill="' + INK + '"/><circle cx="41" cy="39" r="2.5" fill="' + INK + '"/><path d="M20 48l-6 8M44 48l6 8M10 56h44"/>',
  reel: '<rect x="8" y="14" width="48" height="36" rx="4" fill="#fff"/><path d="M8 22h48M8 42h48M16 14v8M26 14v8M38 14v8M48 14v8M16 42v8M26 42v8M38 42v8M48 42v8"/><path d="M32 41c-6-5-8-8-8-11a8 8 0 0116 0c0 3-2 6-8 11z" fill="#ffd93d"/><circle cx="32" cy="30" r="3"/>',
  manual: '<path d="M10 12h20a4 4 0 014 4v38a4 4 0 00-4-4H10z" fill="#fff"/><path d="M54 12H38a4 4 0 00-4 4v38a4 4 0 014-4h16z" fill="#fff"/><path d="M17 22h10M17 30h10M41 22h7M41 30h7"/>',
  power: '<path d="M24 6v12M40 6v12"/><path d="M16 18h32v8a16 16 0 01-32 0z" fill="#fff"/><path d="M32 42v14"/><path d="M34 22l-7 9h6l-3 8 9-11h-6z" fill="#ffd93d"/>',
  dice: '<g transform="rotate(-8 32 32)"><rect x="12" y="12" width="40" height="40" rx="8" fill="#fff"/><g fill="' + INK + '" stroke="none"><circle cx="22" cy="22" r="3"/><circle cx="42" cy="22" r="3"/><circle cx="32" cy="32" r="3"/><circle cx="22" cy="42" r="3"/><circle cx="42" cy="42" r="3"/></g></g>',
};
const emblem = (k) => `<svg class="card__emblem" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${EMBLEMS[k]}</svg>`;
const card = (s) => `<li><a class="card card--${s.color}" href="${url(s.host)}" data-name="${esc(s.name)}" data-try="${esc(s.try)}">${emblem(s.emblem)}<h3 class="card__name">${esc(s.name)}</h3><span class="card__tag">${esc(s.tag)}</span><span class="card__desc">${esc(s.desc)}</span><span class="card__try"><b>Try</b> ${esc(s.try)}</span><span class="card__host">${s.host}.hatethespurs.com</span>${arrow}</a></li>`;
const MASCOT = `<svg class="mascot" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><g class="mascot__body"><path d="M60 14V4" /><circle cx="60" cy="4" r="4" fill="#fff"/><path d="M22 70c0-30 16-56 38-56s38 26 38 56c0 18-12 30-38 30S22 88 22 70z" fill="#ffd93d"/><g class="mascot__eyes"><ellipse cx="45" cy="60" rx="6" ry="9" fill="${INK}" stroke="none"/><ellipse cx="75" cy="60" rx="6" ry="9" fill="${INK}" stroke="none"/></g><path class="mascot__smile" d="M48 78q12 10 24 0"/><ellipse class="mascot__o" cx="60" cy="80" rx="7" ry="8" fill="${INK}"/><path d="M40 100l-4 10M80 100l4 10"/></g></svg>`;
const names = sites.map((s) => s.name);
const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');

const TOP = header({ name: 'Hate the Spurs', home: '/', help: { href: '/help/', label: 'Help and FAQ' }, family: 'none' });
const FOOT = footer({ credits: 'sites-hub' }) + EGG_SCRIPT;

const page = ({ title, description, h1, lede }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f4efe6">
<meta name="theme-color" content="#1b1a17" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css">
</head>
<body data-impeccable-ignore="hard-offset-shadow">
<a class="skip" href="#sites">Skip to the sites</a>
${TOP}
<div class="page">
<main id="main">
<div class="hero">
  <h1 class="hero__title">${esc(h1)}</h1>
  <p class="hero__lede">${esc(lede)}</p>
  <span class="hero__stamp">free, no account</span>
  <div class="bg-scene">${MASCOT}</div>
  <div class="pick"><button class="nk-btn nk-btn--secondary pick__go" id="pick" type="button" hidden>Pick one for me</button><p class="pick__out" id="pick-out" role="status"></p></div>
</div>
<section class="sites" id="sites" aria-labelledby="sites-title">
  <h2 class="visually-hidden" id="sites-title">The sites</h2>
  <ul class="cards">${sites.map(card).join('')}</ul>
</section>
</main>
</div>
${FOOT}
<script src="/pick.js" defer></script>
</body>
</html>
`;

fs.writeFileSync('public/index.html', page({
  title: 'Hate the Spurs',
  description: `Small free sites I made: ${list}.`,
  h1: 'Hate the Spurs',
  lede: 'Small sites I made because I wanted them. Poke around, nothing here wants your email.',
}));
fs.writeFileSync('public/404.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Page not found - Hate the Spurs</title>
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f4efe6">
<meta name="theme-color" content="#1b1a17" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${TOP}
${notFound({ name: 'Hate the Spurs' })}
${FOOT}
</body>
</html>
`);
console.log('public/index.html and public/404.html', sites.length, 'sites');

// Credits for every site, from the repo's docs/credits.json. Each site's footer links to its own anchor here.
// The JSON's note field is a maintainer's note (file paths, review state), so the public page shows only the lists.
const credits = JSON.parse(fs.readFileSync('../../docs/credits.json', 'utf8')).apps.filter((a) => a.app.startsWith('sites/'));
const link = (name, href) => href ? `<a href="${esc(href)}">${esc(name)}</a>` : esc(name);
const creditItem = (a) => {
  const slug = a.app.slice('sites/'.length);
  const inspired = a.inspiredBy.map((i) => `<li>${link(i.name, i.url)}${i.by ? `, ${esc(i.by)}` : ''}</li>`).join('');
  const reused = a.reusedCode.map((r) => `<li>${link(r.name, r.url)}, ${esc(r.licence)}</li>`).join('');
  const group = (head, items) => (items ? `<div class="credit__group"><h3>${head}</h3><ul>${items}</ul></div>` : '');
  return `<section class="nk-textpage__section credit" id="${slug}" aria-labelledby="${slug}-title">
  <h2 id="${slug}-title">${esc(a.title)}</h2>
  ${a.attribution ? `<p>${esc(a.attribution)}</p>` : ''}
  ${group('Inspired by', inspired)}
  ${group('Code, fonts and data used', reused)}
</section>`;
};
fs.mkdirSync('public/credits', { recursive: true });
fs.writeFileSync('public/credits/index.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Credits - Hate the Spurs</title>
<meta name="description" content="Where the data, code and fonts on each Hate the Spurs site come from.">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f4efe6">
<meta name="theme-color" content="#1b1a17" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to the credits</a>
${TOP}
<main id="main" class="nk-textpage">
<h1>Credits</h1>
<p class="nk-textpage__lede">Where the data, code and fonts on each site come from, with their licences.</p>
${credits.map(creditItem).join('\n')}
<section class="nk-textpage__section" id="hosting"><h2>Hosting</h2><p>Built and hosted on Cloudflare.</p></section>
</main>
${FOOT}
</body>
</html>
`);
console.log('public/credits/index.html', credits.length, 'sites');

// Help and FAQ: the page the top bar's help icon opens.
const faq = [
  ['What is this?', `A list of the small websites I made: ${esc(list)}. Each one opens on its own address. Party games are on <a href="https://gamenight.hatethespurs.com/">Game Night</a>.`],
  ['Do I need an account?', 'No. Every site here is free and none of them asks you to sign up.'],
  ['Where does the data come from?', 'Every site links its Credits from the footer, and the <a href="/credits/">credits page</a> lists the data, code and fonts behind every site with their licences.'],
];
fs.mkdirSync('public/help', { recursive: true });
fs.writeFileSync('public/help/index.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Help and FAQ - Hate the Spurs</title>
<meta name="description" content="What the Hate the Spurs sites are and where their data comes from.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header({ name: 'Hate the Spurs', home: '/', help: { href: '/help/', label: 'Help and FAQ' }, family: 'none', current: '/help/' })}
<main id="main" class="nk-textpage">
<h1>Help and FAQ</h1>
${faq.map(([q, a]) => `<section class="nk-textpage__section"><h2>${q}</h2>\n<p>${a}</p></section>`).join('\n')}
</main>
${FOOT}
</body>
</html>
`);
console.log('public/help/index.html');
