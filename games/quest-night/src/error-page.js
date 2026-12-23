// Styled error pages for the Worker (404, 500, 426) and the static public/404.html (scripts/build-404.mjs).
// The chrome (top bar, not-found block, footer) is the kit's marker output for Quest Night, copied verbatim so the Worker
// and the static page match byte for byte (test/error-pages.test.js). Re-run scripts/build-404.mjs after a chrome change.
// No error text ever reaches the page: only the fixed title and line passed in.
import { header, footer, notFound, THEME_HEAD } from '../../../packages/game-kit/chrome.mjs';
import { errorBody } from '../public/js/error-screen.js';

export const ERRORS = {
  404: { title: 'Page not found', line: 'The page you wanted isn’t here. Head back to the games.' },
  426: { title: 'This address is for the game', line: 'Open Quest Night from its home page to play.' },
  500: { title: 'Something went wrong', line: 'The server hit an error. Try again in a moment.' },
};

const HEADER = `<!-- gk-header {"name":"Quest Night","menu":true} -->${header({ name: 'Quest Night', menu: true })}<!-- /gk-header -->`;
const FOOTER = `<!-- gk-footer {"sites":true} -->${footer({ sites: true })}<!-- /gk-footer -->`;
const NOTFOUND = `<!-- gk-notfound {"name":"Quest Night"} -->${notFound({ name: 'Quest Night' })}<!-- /gk-notfound -->`;

export const errorPage = ({ status = 404, title, line } = {}) => {
  const d = ERRORS[status] || ERRORS[500];
  const notFound = status === 404 && !title && !line;
  const main = notFound ? NOTFOUND : errorBody({ title: title || d.title, line: line || d.line });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<!-- gk-theme {} -->${THEME_HEAD}<!-- /gk-theme -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title || d.title} | Quest Night</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#17317E">
<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/table.css">
</head>
<body class="f-std">
<a class="f-skip" href="#main">Skip to content</a>
${HEADER}
${main}
${FOOTER}
</body>
</html>
`;
};

export const errorResponse = (status, headers = {}) => new Response(errorPage({ status }), {
  status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
