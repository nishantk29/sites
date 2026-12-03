// Builds the front page HTML from data/groups.json. Pure function, so the tests can check the output.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const url = (host) => `https://${host}.hatethespurs.com/`;

const card = (s) =>
  `<li><a class="card" href="${url(s.host)}"><span class="card__name">${esc(s.name)}</span><span class="card__desc">${esc(s.desc)}</span><span class="card__host">${esc(s.host)}.hatethespurs.com</span></a></li>`;

const group = (id, title, items) =>
  `<section class="section" aria-labelledby="${id}"><div class="wrap"><h2 class="title2" id="${id}">${esc(title)}</h2><ul class="cards">${items.map(card).join('')}</ul></div></section>`;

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
<section class="hero"><div class="wrap"><h1 class="display">Games and small sites.</h1><p class="lead">Party games for one room, and a few sites I use. All free, no sign-up.</p></div></section>
${group('games', 'Games', data.games)}
${group('helpers', 'Helper tools', data.helpers)}
${group('sites', 'Sites', data.sites)}
</main>
<footer class="nk-footer"><div class="wrap nk-footer__in"><p class="nk-footer__sig">Made by Hate the Spurs</p><p class="nk-footer__fine">Hosted on Cloudflare.</p></div></footer>
</body>
</html>
`;
}
