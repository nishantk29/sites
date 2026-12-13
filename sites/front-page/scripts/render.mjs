// Builds the front page HTML from data/groups.json. Pure function, so the tests can check the output.
import { header, footer , THEME_HEAD, EGG_SCRIPT } from '../../../packages/nk-design-system/chrome/chrome.mjs';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const tile = (s) => `<li><a class="row" href="${esc(s.href)}"><span class="row__text"><span class="row__name">${esc(s.name)}</span><span class="row__desc">${esc(s.desc)}</span></span><span class="row__host">${esc(s.host)}</span><svg class="row__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a></li>`;

export function render(data) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hate the Spurs</title>
<meta name="description" content="Party games and small websites made by Hate the Spurs. All free to use, with no sign-up.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header({ name: 'Hate the Spurs', help: { href: 'https://sites.hatethespurs.com/help/', label: 'Help and FAQ' } })}
<main id="main">
<section class="hero"><div class="wrap">
  <h1 class="title1">Games and small sites I made</h1>
  <p class="lead">I use all of them myself. They’re free, and none of them needs an account.</p>
</div></section>
<section class="list" aria-label="All sites"><div class="wrap"><ul class="rows">${[...data.games, ...data.sites].map(tile).join('')}</ul></div></section>
</main>
${footer({ credits: 'front-page', note: 'Built and hosted on Cloudflare.' })}${EGG_SCRIPT}
</body>
</html>
`;
}
