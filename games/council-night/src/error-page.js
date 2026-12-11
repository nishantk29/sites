// Styled error pages for the Worker (404, 500, 426) and the static public/404.html (scripts/build-404.mjs).
// No error text ever reaches the page: only the fixed title and line passed in.
// The top bar, footer and 404 body below are the kit's marker blocks (packages/game-kit/chrome.mjs), written the way
// sync-kit fills them into public/index.html and public/404.html, so the Worker's pages and the static ones match.
import { errorBody, CRASH } from '../public/js/error-screen.js';
import { SECURITY_HEADERS } from './embedded-assets.js';

const HEADER = `<!-- gk-header {"name":"The Gilded Chamber"} --><header class="f-header f-header--game"><div class="f-header__in"><a class="f-header-home" href="/"><picture><source media="(prefers-color-scheme: dark)" srcset="/icons/favicon-dark.svg"><img class="f-header-logo" src="/icons/favicon.svg" alt="" width="32" height="32"></picture><span class="f-header-title">The Gilded Chamber</span></a><a class="f-header-gn f-family-link" href="https://gamenight.hatethespurs.com/" title="All the games on Game Night"><svg class="f-family-link__icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 11 12 3.8l8.5 7.2"/><path d="M5.8 9.4v10.8h12.4V9.4"/><path d="M10 20.2v-5.4h4v5.4"/></svg><span class="f-family-link__label">Game Night</span></a><a class="f-header-help" href="/help" aria-label="How to play and FAQ" title="How to play and FAQ"><svg class="f-help-link__icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.4a2.8 2.8 0 1 1 4.2 2.4c-.9.5-1.5 1.1-1.5 2.1v.4"/><path d="M12 17.4h.01" stroke-width="3"/></svg></a></div></header><!-- /gk-header -->`;
const FOOTER = `<!-- gk-footer {} --><footer class="f-footer f-footer--game"><link rel="stylesheet" href="/signature.css"><div class="f-footer__in"><a class="f-footer-credits" href="/credits">Credits</a><a class="f-footer-made" href="https://sites.hatethespurs.com/">Made by hatethespurs</a></div></footer><!-- /gk-footer -->`;
const NOTFOUND = `<!-- gk-notfound {"name":"The Gilded Chamber"} --><main id="main" class="f-textpage f-notfound"><h1>Page not found</h1><p class="f-textpage__lede">There’s nothing at this address. It may have moved.</p><div class="f-notfound__actions"><a class="f-btn f-btn--primary" href="/">Back to The Gilded Chamber</a><a class="f-btn f-btn--secondary" href="https://gamenight.hatethespurs.com/">All the games on Game Night</a></div></main><!-- /gk-notfound -->`;

const CSS = `@media (prefers-reduced-motion:no-preference){.err-page .f-card{animation:err-rise 280ms var(--f-ease) both}}
@keyframes err-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}`;

export const ERRORS = {
  404: { title: 'Page not found', line: 'There’s nothing at this address. It may have moved.' },
  426: { title: 'Can’t open this page', line: 'This address is only for the game’s connection. Open the game from its home page.' },
  500: CRASH,
};

export const errorPage = ({ status = 404, title, line } = {}) => {
  const d = ERRORS[status] || ERRORS[500];
  const body = status === 404 && !title && !line ? NOTFOUND : errorBody({ title: title || d.title, line: line || d.line });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title || d.title} | The Gilded Chamber</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#F4EFE6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#171613" media="(prefers-color-scheme: dark)">
<style>html{background:#F4EFE6;color-scheme:light dark}@media (prefers-color-scheme:dark){html{background:#171613}}</style>
<link rel="preload" href="/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
<style>${CSS}</style>
</head>
<body class="f-std">
<a class="f-skip" href="#main">Skip to content</a>
${HEADER}
${body}
${FOOTER}
</body>
</html>
`;
};

export const errorResponse = (status, headers = {}) => new Response(errorPage({ status }), {
  status, headers: { ...SECURITY_HEADERS, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
