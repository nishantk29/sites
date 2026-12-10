// Styled error pages for the Worker (404, 500, 426) and the static public/404.html (scripts/build-404.mjs).
// No error text ever reaches the page: only the fixed title and line passed in.
import { errorBody, CRASH } from '../public/js/error-screen.js';
import { SECURITY_HEADERS } from './embedded-assets.js';

const CSS = `@media (prefers-reduced-motion:no-preference){.err-page .f-card{animation:err-rise 280ms var(--f-ease) both}}
@keyframes err-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}`;

export const ERRORS = {
  404: { title: 'Page not found', line: 'The page you wanted isn’t here. Head back to the games.' },
  426: { title: 'Can’t open this page', line: 'This address is only for the game’s connection. Open the game from its home page.' },
  500: CRASH,
};

export const errorPage = ({ status = 404, title, line } = {}) => {
  const d = ERRORS[status] || ERRORS[500];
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
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
<style>${CSS}</style>
</head>
<body class="f-std">
<a class="f-skip" href="#main">Skip to content</a>
<div id="app">${errorBody({ title: title || d.title, line: line || d.line })}</div>
<footer class="f-footer"><div class="f-footer__in"><p class="f-muted">A Game Night game by Hate the Spurs. <a href="/fonts/LICENSE-geist.txt">Font licence</a></p></div></footer>
</body>
</html>
`;
};

export const errorResponse = (status, headers = {}) => new Response(errorPage({ status }), {
  status, headers: { ...SECURITY_HEADERS, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
