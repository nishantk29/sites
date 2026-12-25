// Styled error pages (the kit's 404 template: docs/design-standard.md) for the Worker (404, 500, 426) and the static public/404.html (scripts/build-404.mjs).
// No error text ever reaches the page: only the fixed title and line passed in.
import { errorBody } from '../public/js/error-screen.js';
import { town } from '../public/js/town.js';
// The kit's top bar, footer and 404 body (packages/game-kit/chrome.mjs), so the Worker's pages match the static ones.
import { header, footer, notFound, THEME_HEAD } from '../../../packages/game-kit/chrome.mjs';

const NAME = 'Mafia Night';

export const ERRORS = {
  404: { title: 'Page not found', line: 'The page you wanted isn’t here. Head back to the games.' },
  426: { title: 'Wrong door', line: 'That address is for the game itself. Open the game from the home page.' },
  500: { title: 'Something broke', line: 'It broke on our side. Try again in a moment.' },
};

export const errorPage = ({ status = 404, title, line } = {}) => {
  const d = ERRORS[status] || ERRORS[500];
  return `<!doctype html>
<html lang="en" data-fx="on" data-theme-auto="dark">
<head>
<meta charset="utf-8">
<!-- gk-theme {} -->${THEME_HEAD}<!-- /gk-theme -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title || d.title} | Mafia Night</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#1B1410">
<style>html{background:#1B1410;color-scheme:dark}</style>
<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/table.css">
<link rel="stylesheet" href="/town.css">
</head>
<body class="f-std">
<a class="f-skip" href="#main">Skip to content</a>
${header({ name: NAME })}
<div class="town-strip">${town()}</div>
${status === 404 && !title ? notFound({ name: NAME }) : errorBody({ title: title || d.title, line: line || d.line })}
${footer()}
</body>
</html>
`;
};

export const errorResponse = (status, headers = {}) => new Response(errorPage({ status }), {
  status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
