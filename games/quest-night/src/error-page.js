// Styled error pages, in the kit template (packages/game-kit/template/public/404.html), for the Worker (404, 500, 426) and the static public/404.html (scripts/build-404.mjs).
// No error text ever reaches the page: only the fixed title and line passed in.
import { errorBody, stdHeader } from '../public/js/error-screen.js';

export const ERRORS = {
  404: { title: 'Page not found', line: 'The page you wanted isn’t here. Head back to the games.' },
  426: { title: 'This address is for the game', line: 'Open Quest Night from its home page to play.' },
  500: { title: 'Something went wrong', line: 'The server hit an error. Try again in a moment.' },
};

export const errorPage = ({ status = 404, title, line } = {}) => {
  const d = ERRORS[status] || ERRORS[500];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title || d.title} | Quest Night</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#17317E">
<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
</head>
<body class="f-std">
<a class="f-skip" href="#main">Skip to content</a>
${stdHeader()}
${errorBody({ title: title || d.title, line: line || d.line })}
<footer class="f-footer"><div class="f-footer__in"><p class="f-muted">A Game Night game by Hate the Spurs. <a href="/fonts/LICENSE-geist.txt">Font licence</a></p></div></footer>
</body>
</html>
`;
};

export const errorResponse = (status, headers = {}) => new Response(errorPage({ status }), {
  status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
