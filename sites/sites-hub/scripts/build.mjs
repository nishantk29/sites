// Builds public/index.html and public/404.html from data/sites.json: one hero card, then one card per site, in the order of the file.
// The layout follows Last Letter: the accent only on the hero, outlined cards with hard shadows. The 404 lists the same cards,
// so a lost visitor is one tap from any site.
import fs from 'node:fs';
const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const url = (h) => `https://${h}.hatethespurs.com/`;
const arrow = '<svg class="card__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const card = (s) => `<li><a class="card" href="${url(s.host)}"><h3 class="card__name">${esc(s.name)}</h3><span class="card__desc">${esc(s.desc)}</span><span class="card__host">${s.host}.hatethespurs.com</span>${arrow}</a></li>`;
const names = sites.map((s) => s.name);
const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');

const page = ({ title, description, h1, lede }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f3f4f6">
<meta name="theme-color" content="#111113" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/site.css">
</head>
<body data-impeccable-ignore="hard-offset-shadow">
<a class="skip" href="#sites">Skip to the sites</a>
<div class="page">
<main id="main">
<header class="hero">
  <h1 class="hero__title">${esc(h1)}</h1>
  <p class="hero__lede">${esc(lede)}</p>
</header>
<section class="sites" id="sites" aria-labelledby="sites-title">
  <h2 class="visually-hidden" id="sites-title">The sites</h2>
  <ul class="cards">${sites.map(card).join('')}</ul>
</section>
</main>
<footer class="page__foot foot"><p>Built and hosted on Cloudflare.</p></footer>
</div>
</body>
</html>
`;

fs.writeFileSync('public/index.html', page({
  title: 'Hate the Spurs',
  description: `Small free sites I made: ${list}.`,
  h1: 'Hate the Spurs',
  lede: 'Small sites I made and use. They’re free, and none of them needs an account.',
}));
fs.writeFileSync('public/404.html', page({
  title: 'Page not found - Hate the Spurs',
  h1: 'Page not found',
  lede: 'There’s no page at this address. Pick a site below.',
}));
console.log('public/index.html and public/404.html', sites.length, 'sites');
