// Writes the static pages from pages/*.mjs with one shared head. Run `node build.mjs`, then `npm run sync-ds` at the
// root (it fills the shared header and footer).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import home from './pages/home.mjs';
import arsenal from './pages/arsenal.mjs';
import spurs from './pages/spurs.mjs';
import help from './pages/help.mjs';

const theme = readFileSync(new URL('../battles/public/help/index.html', import.meta.url), 'utf8')
  .match(/<!-- nk-theme \{\} -->[\s\S]*?<!-- \/nk-theme -->/)[0];

const missing = {
  file: '404.html',
  path: '/404',
  title: 'Page not found | The Big Six',
  description: 'That page does not exist.',
  textpage: true,
  main: '<h1>Page not found</h1>\n<p>That one went wide of the post. <a href="/">Back to the clubs</a>.</p>',
};

export const PAGES = [home, arsenal, spurs, help, missing];

export function render({ file, path, title, description, main, script, textpage }) {
  const header = { name: 'The Big Six', home: '/', help: { href: '/help/', label: 'Help and FAQ' }, menu: true };
  if (path === '/' || path === '/help/') header.current = path;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${theme}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f7f4ef">
<meta name="theme-color" content="#161112" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<!-- nk-header ${JSON.stringify(header)} --><!-- /nk-header -->
<main id="main"${textpage ? ' class="nk-textpage"' : ''}>
${main}
</main>
<!-- nk-footer {"credits":"clubs"} --><!-- /nk-footer -->${script ? `\n<script type="module" src="${script}"></script>` : ''}
</body>
</html>
`;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  for (const page of PAGES) {
    const out = new URL(`public/${page.file}`, import.meta.url);
    mkdirSync(new URL('.', out), { recursive: true });
    writeFileSync(out, render(page));
  }
}
