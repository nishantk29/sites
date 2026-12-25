// Writes the static pages from one shared head, so the theme script and links are identical. Run, then npm run sync-ds.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const theme = readFileSync(new URL('../power/public/help/index.html', import.meta.url), 'utf8').match(/<!-- nk-theme \{\} -->[\s\S]*?<!-- \/nk-theme -->/)[0];
const head = (title, description, css, over) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${theme}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f4efe6">
<meta name="theme-color" content="#1b1a17" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/ds/css/glass.css">
<link rel="stylesheet" href="/site.css">${[css, '/css/glass.css'].flat().filter(Boolean).map((c) => `\n<link rel="stylesheet" href="${c}">`).join('')}
<script type="module" src="/js/glass.js"></script>
</head>
<body${over ? ' data-glass="over"' : ''}>
<a class="skip" href="#main">Skip to content</a>`;
const chrome = (current) => `<!-- nk-header {"name":"Battles","home":"/","help":{"href":"/help/","label":"Help and FAQ"},"menu":true${current ? `,"current":"${current}"` : ''}} --><!-- /nk-header -->`;
const foot = `<!-- nk-footer {"credits":"battles","name":"Battles"} --><!-- /nk-footer -->
</body>
</html>
`;
// css: the battle's own stylesheet (its headline font and colours). over: its picture runs up under the glass header. Pages also name
// their font's file as preload, which is kept in the page data but not written:
// a font preload link makes WebKit (Safari, iPhones) sometimes never fire load when the page is opened again at its own address (PR 412).
export const page = ({ file, title, description, current, main, script, css, over }) => (mkdirSync(new URL(`public/${file}`.replace(/[^/]+$/, ''), import.meta.url), { recursive: true }), writeFileSync(new URL(`public/${file}`, import.meta.url),
  `${head(title, description, css, over)}\n${chrome(current)}\n${main}\n${script ? `<script type="module" src="${script}"></script>\n` : ''}${foot}`));
