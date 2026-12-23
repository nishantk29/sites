// Styled error pages for the Worker (404, 500, 426) and the static public/404.html (scripts/build-404.mjs).
// No error text ever reaches the page: only the fixed title and line passed in.
// The top bar, footer and 404 body below are the kit's marker blocks (packages/game-kit/chrome.mjs), written the way
// sync-kit fills them into public/index.html and public/404.html, so the Worker's pages and the static ones match.
import { header, footer, notFound, THEME_HEAD } from '../../../packages/game-kit/chrome.mjs';
import { errorBody, CRASH } from '../public/js/error-screen.js';
import { SECURITY_HEADERS } from './embedded-assets.js';

const HEADER = `<!-- gk-header {"name":"Gilded Chamber","menu":true} -->${header({ name: 'Gilded Chamber', menu: true })}<!-- /gk-header -->`;
const FOOTER = `<!-- gk-footer {"sites":true} -->${footer({ sites: true })}<!-- /gk-footer -->`;
const NOTFOUND = `<!-- gk-notfound {"name":"The Gilded Chamber"} -->${notFound({ name: 'The Gilded Chamber' })}<!-- /gk-notfound -->`;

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
<!-- gk-theme {} -->${THEME_HEAD}<!-- /gk-theme -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title || d.title} | The Gilded Chamber</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#E6F4EC" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#08190F" media="(prefers-color-scheme: dark)">
<style>html{background:#E6F4EC;color-scheme:light dark}@media (prefers-color-scheme:dark){html:not([data-theme="light"]){background:#08190F}}html[data-theme="dark"]{background:#08190F}</style>
<link rel="preload" href="/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/table.css">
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
