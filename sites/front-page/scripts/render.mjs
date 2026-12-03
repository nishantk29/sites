// Builds the front page HTML from data/groups.json. Pure function, so the tests can check the output.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Flat marks in the hub's style: one 48px shape per box. Cut-outs take the box colour (.cut).
const MARKS = {
  dice: '<rect x="6" y="6" width="36" height="36" rx="5"/><circle class="cut" cx="16" cy="16" r="3.2"/><circle class="cut" cx="32" cy="32" r="3.2"/><circle class="cut" cx="24" cy="24" r="3.2"/>',
  wallet: '<rect x="6" y="13" width="36" height="27" rx="4"/><circle class="cut" cx="33" cy="26.5" r="3.4"/>',
  stamp: '<circle cx="24" cy="19" r="11"/><rect x="12" y="33" width="24" height="8" rx="2"/>',
  train: '<rect x="10" y="7" width="28" height="30" rx="6"/><rect class="cut" x="15" y="13" width="18" height="9" rx="2"/><rect x="13" y="40" width="7" height="4" rx="1"/><rect x="28" y="40" width="7" height="4" rx="1"/>',
  film: '<rect x="6" y="11" width="36" height="26" rx="3"/><rect class="cut" x="12" y="17" width="24" height="14" rx="1.5"/>',
};

const box = (s) =>
  `<li><a class="box" href="${esc(s.href)}" style="--c:${esc(s.fill)};--t:${esc(s.text)}">` +
  `<svg class="mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${MARKS[s.mark] || ''}</svg>` +
  `<span class="box__name">${esc(s.name)}</span>` +
  `<span class="box__desc">${esc(s.desc)}</span>` +
  `<span class="box__host">${esc(s.host)}</span></a></li>`;

const group = (id, title, items, extra = '') =>
  `<section class="home" aria-labelledby="${id}"><div class="wrap"><h2 class="title2" id="${id}">${esc(title)}</h2>` +
  `<ul class="boxes${extra}">${items.map(box).join('')}</ul></div></section>`;

export function render(data) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hate the Spurs</title>
<meta name="description" content="Party games and small sites by Hate the Spurs. Free, no sign-up.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nk-nav"><div class="wrap nk-nav__in"><a class="nk-nav__brand" href="/">Hate the Spurs</a></div></header>
<main id="main">
<section class="hero"><div class="wrap"><h1 class="display">Party games and a few sites.</h1><p class="lead">Games for one room, and sites about New York. Free, no sign-up.</p></div></section>
${group('games', 'Games', data.games)}
${group('sites', 'Sites', data.sites, ' boxes--three')}
</main>
<footer class="nk-footer"><div class="wrap nk-footer__in"><p class="nk-footer__sig">Made by Hate the Spurs</p><p class="nk-footer__fine">Built and hosted on Cloudflare.</p></div></footer>
</body>
</html>
`;
}
