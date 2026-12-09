// Builds public/index.html from data/sites.json: one hero card, then one card per site, in the order of the file.
// The layout follows Last Letter: a single column, the accent only on the hero, outlined cards with hard shadows.
import fs from 'node:fs';
const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const url = (h) => `https://${h}.hatethespurs.com/`;
const arrow = '<svg class="card__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const card = (s) => `<li><a class="card" href="${url(s.host)}"><span class="card__name">${esc(s.name)}</span><span class="card__desc">${esc(s.desc)}</span><span class="card__host">${s.host}.hatethespurs.com</span>${arrow}</a></li>`;
const names = sites.map((s) => s.name);
const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');
const html = `<!doctype html>
<html lang="en">
<!-- impeccable-disable cream-palette: warm paper is the shared family ground (Last Letter, Game Night), on purpose -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Hate the Spurs</title>
<meta name="description" content="${esc(`Small free sites by Hate the Spurs: ${list}.`)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f4efe6">
<meta name="theme-color" content="#1b1a17" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css">
</head>
<body data-impeccable-ignore="hard-offset-shadow">
<a class="skip" href="#sites">Skip to the sites</a>
<div class="page">
<main id="main">
<header class="hero">
  <h1 class="hero__title">Hate the Spurs</h1>
  <p class="hero__lede">Small sites I made and use. All free, with no sign-up.</p>
</header>
<section class="sites" id="sites" aria-labelledby="sites-title">
  <h2 class="sites__label" id="sites-title">${sites.length} sites</h2>
  <ul class="cards">${sites.map(card).join('')}</ul>
</section>
</main>
<footer class="page__foot"><p>Made by Hate the Spurs. Built and hosted on Cloudflare.</p></footer>
</div>
</body>
</html>
`;
fs.writeFileSync('public/index.html', html);
console.log('public/index.html', sites.length, 'sites');
