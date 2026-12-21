// Builds public/index.html and public/404.html from data/sites.json: one hero card, then one card per site, in the order of the file.
// A quiet index: a short intro, then one card per site with a preview of the site itself, its name, purpose and one fact. The 404 lists the same cards,
// so a lost visitor is one tap from any site.
import fs from 'node:fs';
import { header, footer, notFound, THEME_HEAD, EGG_SCRIPT } from '../../../packages/nk-design-system/chrome/chrome.mjs';
const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const url = (h) => `https://${h}.hatethespurs.com/`;
const arrow = '<svg class="card__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
// One line of recent fact per card, read from each site's own data in this repo at build time (so it is as fresh as the
// last hub build, not live). A missing or changed file falls back to the static "fact" in data/sites.json.
const read = (f) => JSON.parse(fs.readFileSync(`../../${f}`, 'utf8'));
const num = (n) => n.toLocaleString('en-US');
const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const FACTS = {
  receipts() {
    // The site's scorecard, which the card preview shows, counts the current mayor's platform pledges and promises
    // (recorded actions are not promises), so the fact line counts the same thing.
    const dir = '../../sites/promise-tracker/data/politicians';
    const people = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => read(`sites/promise-tracker/data/politicians/${f}`));
    const now = people.reduce((a, p) => (p.termStart > a.termStart ? p : a));
    const n = now.items.filter((i) => i.section === 'platform' || i.section === 'promise').length;
    return `${num(n)} promises tracked for ${now.name}, last checked ${day(now.reviewedThrough)}`;
  },
  nyctrains: () => `${num(read('sites/nyc-trains/public/data/stations.json').stations.length)} stations on the subway, LIRR and PATH`,
  manuals() {
    const dir = '../../sites/manuals/data/catalog';
    const all = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => read(`sites/manuals/data/catalog/${f}`));
    return `${num(all.length)} models from ${new Set(all.map((d) => d.brand)).size} brands so far`;
  },
  power() {
    const d = read('sites/power/public/data/inputs.json');
    return `${Object.keys(d.cases).length} plant types, costs last checked ${day(d.checked)}`;
  },
  gamenight() {
    // Games on the Game Night shelf: listed (visible) entries of kind "game". The owner is also unlisting these four in a
    // separate change; they are excluded here so the count is right before and after it lands (drop this once it has).
    const UNLISTING = new Set(['quest', 'gilded', 'truths', 'table']);
    const js = fs.readFileSync('../../games/hub/public/games.js', 'utf8');
    const games = [...js.matchAll(/id: "([a-z0-9-]+)", visible: (true|false), kind: "([a-z]+)",[\s\S]*?name: "([^"]+)"/g)]
      .filter((m) => m[2] === 'true' && m[3] === 'game' && !UNLISTING.has(m[1])).map((m) => m[4]);
    return `${games.length} games, from ${games[0]} to ${games.at(-1)}`;
  },
  };
const fact = (s) => {
  try { const f = FACTS[s.host]?.(); if (f && !/NaN|undefined|Invalid/.test(f)) return f; } catch { /* fall through to the static line */ }
  return s.fact || '';
};
// Previews: phone-size captures of each live site (scripts/previews.mjs), AVIF with a WebP fallback, light and dark.
// The shared theme script flips the dark <source> media on the first hand-picked theme; pick.js keeps it right on later toggles.
const PREVIEW = { w: 480, h: 517 };
const hasPreview = (h) => ['light', 'dark'].every((m) => ['avif', 'webp'].every((x) => fs.existsSync(`public/previews/${h}-${m}.${x}`)));
const preview = (s, i) => {
  if (!hasPreview(s.host)) return '<span class="card__shot" aria-hidden="true"></span>';
  const src = (m, x) => `/previews/${s.host}-${m}.${x}`;
  const lazy = i === 0 ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<span class="card__shot"><picture><source type="image/avif" media="(prefers-color-scheme: dark)" data-scheme="dark" srcset="${src('dark', 'avif')}"><source type="image/webp" media="(prefers-color-scheme: dark)" data-scheme="dark" srcset="${src('dark', 'webp')}"><source type="image/avif" srcset="${src('light', 'avif')}"><img src="${src('light', 'webp')}" width="${PREVIEW.w}" height="${PREVIEW.h}" alt="" decoding="async" ${lazy}></picture></span>`;
};
const card = (s, i) => {
  const f = fact(s);
  return `<li><a class="card nk-tap" href="${url(s.host)}" data-name="${esc(s.name)}" data-desc="${esc(s.desc)}">${preview(s, i)}<span class="card__no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h3 class="card__name">${esc(s.name)}</h3><span class="card__desc">${esc(s.desc)}</span>${f ? `<span class="card__fact">${esc(f)}</span>` : ''}<span class="card__host">${s.host}.hatethespurs.com${arrow}</span></a></li>`;
};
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
<meta name="theme-color" content="#fafaf9">
<meta name="theme-color" content="#121212" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css">
${hasPreview(sites[0].host) ? `<link rel="preload" as="image" type="image/avif" href="/previews/${sites[0].host}-light.avif" media="(prefers-color-scheme: light)" fetchpriority="high">\n<link rel="preload" as="image" type="image/avif" href="/previews/${sites[0].host}-dark.avif" media="(prefers-color-scheme: dark)" fetchpriority="high">` : ''}
</head>
<body data-impeccable-ignore="hard-offset-shadow">
<a class="skip" href="#sites">Skip to the sites</a>
${TOP}
<div class="page">
<main id="main">
<div class="hero">
  <h1 class="hero__title">${esc(h1)}</h1>
  <p class="hero__lede">${esc(lede)}</p>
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
  description: `Small websites I built: ${list}.`,
  h1: 'Hate the Spurs',
  lede: 'Small websites I built for New York politics, subway times, streaming, manuals, power plant costs and party games.',
}));
fs.writeFileSync('public/404.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Page not found - Hate the Spurs</title>
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#fafaf9">
<meta name="theme-color" content="#121212" media="(prefers-color-scheme: dark)">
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
<meta name="theme-color" content="#fafaf9">
<meta name="theme-color" content="#121212" media="(prefers-color-scheme: dark)">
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
