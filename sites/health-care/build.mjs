// Writes the static pages from pages/*.mjs with one shared head. Run `node build.mjs`, then `npm run sync-ds` at the
// root (it fills the shared header and footer).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import home from './pages/home.mjs';
import training from './pages/training.mjs';
import fields from './pages/fields.mjs';
import words from './pages/words.mjs';
import visit from './pages/visit.mjs';
import paying from './pages/paying.mjs';
import drugs from './pages/drugs.mjs';
import care from './pages/care.mjs';
import rules from './pages/rules.mjs';
import help from './pages/help.mjs';

const theme = readFileSync(new URL('../battles/public/help/index.html', import.meta.url), 'utf8')
  .match(/<!-- nk-theme \{\} -->[\s\S]*?<!-- \/nk-theme -->/)[0];

const SECTIONS = [['/', 'Map'], ['/visit/', 'Patient'], ['/paying/', 'Bills'], ['/care/', 'Care'], ['/drugs/', 'Drugs'], ['/rules/', 'Rules'], ['/training/', 'Training'], ['/fields/', 'Fields'], ['/words/', 'Words']];

const nav = (current) => `<nav class="hc-sections" aria-label="Pages"><ul>${SECTIONS
  .map(([href, name]) => `<li><a href="${href}"${href === current ? ' aria-current="page"' : ''}>${name}</a></li>`).join('')}</ul></nav>`;

// Each page ends with what the site is not, and a way on to the next page.
const NEXT = { '/': ['/visit/', 'coral', 'One broken wrist, from visit to bill'], '/visit/': ['/paying/', 'sky', 'Who pays, and how'], '/paying/': ['/care/', 'mint', 'Where care happens'], '/care/': ['/drugs/', 'amber', 'Follow a drug'], '/drugs/': ['/rules/', 'coral', 'Rules and cost'], '/rules/': ['/training/', 'lilac', 'Becoming a doctor, dentist or nurse'], '/training/': ['/fields/', 'sky', 'Areas of study'], '/fields/': ['/words/', 'mint', 'The words'], '/words/': ['/visit/', 'coral', 'One broken wrist, from visit to bill'] };
const ending = (path) => { const n = NEXT[path]; return n ? `<p class="hc-note">This site explains how the system works. It is not medical, legal or insurance advice. In an emergency, call 911.</p>
<a class="hc-next m-${n[1]}" href="${n[0]}"><span>Next</span><b>${n[2]}</b></a>
</main>` : '</main>'; };

function page({ file, path, title, description, main, script }) {
  const header = { name: 'US Health Care', home: '/', help: { href: '/help/', label: 'Help and FAQ' }, menu: true };
  if (path === '/help/') header.current = '/help/';
  const out = new URL(`public/${file}`, import.meta.url);
  mkdirSync(new URL('.', out), { recursive: true });
  writeFileSync(out, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${theme}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#1c1a5a">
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
${path && path !== '/help/' ? nav(path) : ''}
${main.replace('</main>', () => ending(path))}
${script || path ? '<script type="module" src="/js/app.js"></script>\n' : ''}<!-- nk-footer {"credits":"health-care"} --><!-- /nk-footer -->
</body>
</html>
`);
}

for (const p of [home, visit, paying, care, drugs, rules, training, fields, words, help]) page(p);
page({ file: '404.html', title: 'Page not found - Health Care', description: 'This page is not here.', main: '<main id="main" class="nk-textpage"><h1>Page not found</h1><p>There is nothing at this address. <a href="/">See how the system works</a>.</p></main>' });
