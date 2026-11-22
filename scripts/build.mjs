// Builds public/index.html from data/sites.json. The first site is the featured one.
import fs from 'node:fs';
const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const url = (h) => `https://${h}.hatethespurs.com/`;
const img = (s, eager) => `<img src="/shots/${s.host}.jpg" width="960" height="600" alt="${esc(s.name)} home page"${eager ? '' : ' loading="lazy"'} decoding="async">`;
const [f, ...rest] = sites;
const tile = (s) => `<li><a class="nk-tile" href="${url(s.host)}"><div class="nk-media">${img(s)}</div><div class="tile-text"><p class="nk-tile__name">${esc(s.name)}</p><p class="nk-tile__desc">${esc(s.desc)}</p><p class="nk-tile__host">${s.host}.hatethespurs.com</p></div></a></li>`;
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Small sites by Nishant</title>
<meta name="description" content="Game nights, getting around New York, and keeping track of City Hall. Free, no sign-up.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/ds/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nk-nav"><div class="wrap nk-nav__in"><a class="nk-nav__brand" href="/">Nishant</a></div></header>
<main id="main">
<section class="hero"><div class="wrap hero__in">
  <h1 class="display">Small sites I made and use.</h1>
  <p class="lead">Game nights, getting around New York, and keeping track of City Hall. All free, no sign-up.</p>
</div></section>
<section class="section alt" aria-labelledby="newest"><div class="wrap feature">
  <a class="nk-media feature__shot" href="${url(f.host)}" tabindex="-1" aria-hidden="true">${img(f, true)}</a>
  <div class="feature__text"><p class="sub">Newest</p><h2 class="title1" id="newest">${esc(f.name)}</h2><p class="muted">${esc(f.desc)}</p><p><a class="nk-btn nk-btn--primary" href="${url(f.host)}">Open ${esc(f.name)}</a></p></div>
</div></section>
<section class="section" aria-labelledby="else"><div class="wrap"><div class="nk-head"><h2 class="title1" id="else">Everything else</h2></div><ul class="tiles">${rest.map(tile).join('')}</ul></div></section>
</main>
<footer class="nk-footer"><div class="wrap nk-footer__in"><p class="nk-footer__sig">Made by Nishant.</p><p class="nk-footer__fine">Built and hosted on Cloudflare. Screenshots are taken from each live site.</p></div></footer>
</body>
</html>
`;
fs.writeFileSync('public/index.html', html);
console.log('public/index.html', sites.length, 'sites');
