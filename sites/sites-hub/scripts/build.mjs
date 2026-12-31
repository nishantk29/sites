// Builds public/index.html, 404, help and credits from data/sites.json: a masthead, a first screen listing every site, then one
// full screen per site, in the order of the file. Each site has a thing of its own on one floor (public/stage-3d.js draws it in 3D; public/art/ holds the same
// things as still pictures for browsers that don't), its name, what it does, one fact read from its data and a link.
import fs from 'node:fs';
import { notFound, THEME_HEAD, EGG_TAG } from '../../../packages/nk-design-system/chrome/chrome.mjs';
import { themeSettings } from '../../../packages/foundation/theme.mjs';
import { helpIcon, feedbackIcon, homeIcon, menu } from '../../../packages/foundation/components.mjs';
import { BATTLES } from '../../battles/battles.mjs';
import { cardsCss, loadSites, placeArt, stripe } from './cards.mjs';
// Which sites, and in what order, from data/sites.json; their words, colours, lettering and art from each site's own card.json.
const sites = loadSites();
const placed = placeArt(sites);
fs.writeFileSync('public/art/cards/stripe.svg', stripe(sites));
fs.writeFileSync('public/cards.css', cardsCss(sites, placed));
// The booklet and the panel show the site's own art, so that is also their still picture. The other things have a photograph.
const shows = (s) => (s.art && ['booklet', undefined].includes(s.thing) ? placed.get(s.host) : null);
// The list's small pictures have no words of their own and get their size from site.css.
const still = (s, kind, alt) => {
  const own = alt ? shows(s) : shows(s)?.list ?? shows(s);
  const print = own?.light.endsWith('.webp');
  return `<img class="${kind}" src="${own?.light ?? `/art/${s.host}${alt ? '' : '-list'}.webp`}"${alt && (print ? ' width="960" height="640"' : ' width="1200" height="900"')} alt="${esc(alt)}"`;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// `host` names a site's art and anchor here; `address` is its subdomain when that differs.
const url = (s) => `https://${s.domain ?? `${s.address ?? s.host}.hatethespurs.com`}/`;
// One line of recent fact per site, read from each site's own data in this repo at build time (so it is as fresh as the
// last hub build, not live). A missing or changed file falls back to the static "fact" in data/sites.json.
const read = (f) => JSON.parse(fs.readFileSync(`../../${f}`, 'utf8'));
const num = (n) => n.toLocaleString('en-US');
const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const FACTS = {
  receipts() {
    const count = (dir) => fs.readdirSync(`../../sites/promise-tracker/data/guide/${dir}`).filter((f) => f.endsWith('.json')).length;
    return `New York City only: ${count('policies')} plans and ${count('parts')} parts of government`;
  },
  nyctrains: () => `${num(read('sites/nyc-trains/public/data/stations.json').stations.length)} stations in New York City, Long Island and New Jersey`,
  // no number here: the library grows without this page being built again, so pick.js asks Manuals for it
  manuals: () => 'Official manuals, sorted by brand',
  power() {
    const parts = [...fs.readFileSync('../../sites/power/public/index.html', 'utf8').matchAll(/class="part"[\s\S]*?<h2>([^<]+)<\/h2>/g)].map((m) => m[1].toLowerCase());
    return parts.length > 1 ? `The United States grid, from ${parts[0]} to ${parts.at(-1)}` : '';
  },
  battles() {
    const ready = BATTLES.filter((b) => b.ready);
    return `${ready.length} battles, from ${ready[0].place} in ${ready[0].year} to the ${ready.at(-1).place} in ${ready.at(-1).year}`;
  },
  gamenight() {
    // Games on the Game Night shelf: listed (visible) entries of kind "game".
    const js = fs.readFileSync('../../games/hub/public/games.js', 'utf8');
    const games = [...js.matchAll(/id: "([a-z0-9-]+)", visible: (true|false), kind: "([a-z]+)",[\s\S]*?name: "([^"]+)"/g)]
      .filter((m) => m[2] === 'true' && m[3] === 'game').map((m) => m[4]);
    return `${games.length} games, from ${games[0]} to ${games.at(-1)}`;
  },
  };
const fact = (s) => {
  try { const f = FACTS[s.host]?.(); if (f && !/NaN|undefined|Invalid/.test(f)) return f; } catch { /* fall through to the static line */ }
  return s.fact || '';
};
// Words that belong together stay on one line: a no-break space holds them. The translations read it as a plain space.
const glue = (t) => t.replace(/\b(New York City|New York|New Jersey|Long Island|Premier League|United States|Pacific Ocean|Mafia Night|AI apps|one phone|One broken wrist|The answer is|Every result|\d+ BC|(?:in|since) \d{4}|\d+ (?:games|plans|parts|battles|stations))\b/g, (m) => m.replaceAll(' ', '\u00a0'));
const names = sites.map((s) => s.name);
const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');

// The hub has its own top and bottom (scripts/site-identity.json): the name set as a masthead, no bar, and a large sign-off.
// The class names, the theme button and the help link are the shared ones, so the family's checks still read them.
const top = ({ h1 = false, current = '' } = {}) => {
  const brand = `<a class="nk-top__brand" href="/"><span class="nk-top__name">Hate the Spurs</span></a>`;
  const rows = [
    `<a class="nk-nav__home" href="/">${homeIcon('nk-nav__icon')}<span>Home</span></a>`,
    themeSettings('nk-'),
    `<a class="nk-top__icon-link" href="/feedback/">${feedbackIcon('nk-nav__icon').replace(' width="24" height="24"', '')}<span>Feedback</span></a>`,
    `<a class="nk-top__icon-link" href="/help/" aria-label="Help and FAQ" title="Help and FAQ"${current === '/help/' ? ' aria-current="page"' : ''}>${helpIcon('nk-help-link__icon')}<span>Help</span></a>`,
  ];
  return `<header class="nk-top"><div class="nk-top__in">${h1 ? `<h1 class="mast">${brand}</h1>` : brand}${menu({ p: 'nk-', items: rows })}</div></header>`;
};
const foot = (extra = '') => `<footer class="nk-foot"><div class="nk-foot__in">${extra}<a class="nk-foot__credit-link" href="https://sites.hatethespurs.com/credits/#sites-hub">Credits</a><a class="nk-foot__credit-link" href="/feedback/">Feedback</a><a class="nk-foot__made" href="https://sites.hatethespurs.com/">Made by hatethespurs</a></div></footer>` + EGG_TAG;
const FOOT = foot();
// The home page alone says where the name comes from.
// "COYG" drawn by hand on a 100-unit cap height, so there is no font to load. Each letter is one centre line, stroked three times
// for the three lines of Art Deco lettering (site.css .why).
const arc = (cx, cy, r, from, to) => {
  const at = (deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)].map((v) => +v.toFixed(1));
  return `M${at(from)}A${r} ${r} 0 ${(to - from + 360) % 360 > 180 ? 1 : 0} 1 ${at(to)}`;
};
const COYG = [arc(50, 50, 42, 40, 320), 'M162 8a42 42 0 1 1 0 84a42 42 0 1 1 0-84z', 'M226 4L262 42L298 4M262 42V100', `${arc(374, 50, 42, 0, 318)}M416 50H378`].join('');
const WHY = `<p class="why"><svg viewBox="-4 -5 432 110" role="img" aria-label="COYG"><path id="coyg" class="why__a" d="${COYG}"/>${['b', 'c'].map((k) => `<use href="#coyg" class="why__${k}"/>`).join('')}</svg></p>`;

const head = ({ title, description, extra = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff">
<meta name="theme-color" content="#0c0e12" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/fonts/gabarito-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/shrikhand-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css">
<link rel="stylesheet" href="/cards.css">
${extra}</head>`;

// What each thing on the stage is, for the still picture's description.
const ART = {
  receipts: 'A block of yellow land with a blue river winding through four pairs of open red gates.',
  manuals: 'An instruction booklet on a stand, open at an exploded drawing of a speaker.',
  gamenight: 'Three cards standing in a fan, with two dice, two pawns and two coins in front of them.',
};
// The front page has a weight budget (test/build.test.js). focusable="false" only ever mattered to Internet Explorer, and the
// top bar's icons take their size and round strokes from the stylesheets (site.css .nk-top svg) instead of on each one.
const slim = (html) => [' focusable="false"', ' width="24" height="24"', ' stroke-linecap="round" stroke-linejoin="round"'].reduce((h, a) => h.replaceAll(a, ''), html);
const section = (s, i) => {
  const f = fact(s);
  // data-art says what the site's own art comes with: a dark picture, a moving one, or neither. The stage finds them beside the picture.
  const own = shows(s), art = own ? ` data-art="${[own.dark && 'dark', own.motion && 'moves'].filter(Boolean).join(' ')}"` : '';
  return `<section class="site site--${s.host}" id="${s.host}" aria-labelledby="${s.host}-name"${s.thing ? ` data-thing="${s.thing}"` : ''}${art}>
${still(s, 'site__art', own ? s.art.alt : ART[s.host] || '')}${i ? ' loading="lazy"' : ''}><div class="site__words"><h2 class="site__name" id="${s.host}-name">${esc(s.name)}</h2>
<p class="site__desc">${esc(glue(s.desc))}</p>
${f ? `<p class="site__fact">${esc(glue(f))}</p>\n` : ''}<a class="go" href="${url(s)}">Open ${esc(s.name)}</a>
</div>
</section>`;
};
// The first screen lists every site at once, each a band of its own colour with its picture, so the count is plain before any scrolling.
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][sites.length] ?? String(sites.length);
const jumps = sites.map((s) => `<li><a class="jump jump--${s.host}" href="#${s.host}">${still(s, 'jump__art', '')}><span>${esc(s.name)}</span></a></li>`);
// Stays at the foot of the screen while the sites pass: which one you are on, and a way to any of them.
const ticks = sites.map((s) => `<li><a class="tick tick--${s.host}" href="#${s.host}" aria-label="${esc(s.name)}" title="${esc(s.name)}"></a></li>`);

fs.writeFileSync('public/index.html', slim(`${head({ title: 'Hate the Spurs', description: `Small websites I built: ${list}.`, extra: '<script type="module" src="/stage.js"></script>\n' })}
<body class="home">
<a class="skip" href="#sites">Skip to the sites</a>
${top({ h1: true })}
<main id="main">
<div class="intro">
<p class="intro__line">${COUNT} small websites I built. <a href="https://clubs.hatethespurs.com/arsenal/spurs/">Why hate the Spurs?</a></p>
<ol class="index">${jumps.join('')}</ol>
<div class="pick"><button class="nk-btn nk-btn--primary pick__go" id="pick" type="button" hidden>Pick one for me</button><p class="pick__out" id="pick-out" role="status" data-label="How about {0}?"></p></div>
</div>
<div class="walk" id="sites">
<div class="walk__stage" aria-hidden="true"><canvas id="stage"></canvas></div>
<div class="walk__sites">
${sites.map(section).join('')}
</div>
<nav class="where" aria-label="Sites">
<ol>${ticks.join('')}</ol>
<p class="where__count">${sites.length} sites</p>
</nav>
</div>
</main>
${foot(WHY)}
<script src="/pick.js" defer></script>
</body>
</html>
`));
fs.writeFileSync('public/404.html', `${head({ title: 'Page not found - Hate the Spurs' })}
<body>
<a class="skip" href="#main">Skip to content</a>
${top()}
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
  const reused = a.reusedCode.map((r) => `<li>${link(r.name, r.url)},&nbsp;${esc(r.licence)}</li>`).join('');
  const group = (head, items) => (items ? `<div class="credit__group"><h3>${head}</h3><ul>${items}</ul></div>` : '');
  return `<section class="nk-textpage__section credit" id="${slug}" aria-labelledby="${slug}-title">
  <h2 id="${slug}-title">${esc(a.title)}</h2>
  ${a.attribution ? `<p>${esc(a.attribution)}</p>` : ''}
  ${group('Inspired by', inspired)}
  ${group('Code, fonts and data used', reused)}
</section>`;
};
fs.mkdirSync('public/credits', { recursive: true });
fs.writeFileSync('public/credits/index.html', `${head({ title: 'Credits - Hate the Spurs', description: 'Where the data, code and fonts on each Hate the Spurs site come from.' })}
<body>
<a class="skip" href="#main">Skip to the credits</a>
${top()}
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
fs.writeFileSync('public/help/index.html', `${head({ title: 'Help and FAQ - Hate the Spurs', description: 'What the Hate the Spurs sites are and where their data comes from.' })}
<body>
<a class="skip" href="#main">Skip to content</a>
${top({ current: '/help/' })}
<main id="main" class="nk-textpage">
<h1>Help and FAQ</h1>
${faq.map(([q, a]) => `<section class="nk-textpage__section"><h2>${q}</h2>\n<p>${a}</p></section>`).join('\n')}
</main>
${FOOT}
</body>
</html>
`);
console.log('public/help/index.html');
