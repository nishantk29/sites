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
import cost from './pages/cost.mjs';
import rules from './pages/rules.mjs';
import help from './pages/help.mjs';

const theme = readFileSync(new URL('../battles/public/help/index.html', import.meta.url), 'utf8')
  .match(/<!-- nk-theme \{\} -->[\s\S]*?<!-- \/nk-theme -->/)[0];

const SECTIONS = [['/', 'Start'], ['/visit/', 'A broken wrist'], ['/paying/', 'Who pays'], ['/care/', 'Where care happens'], ['/drugs/', 'Drugs'], ['/cost/', 'Cost'], ['/rules/', 'Rules'], ['/training/', 'Training'], ['/fields/', 'Specialties'], ['/words/', 'Words']];

const nav = (current) => `<nav class="hc-sections" aria-label="Pages"><ul>${SECTIONS
  .map(([href, name]) => `<li><a href="${href}"${href === current ? ' aria-current="page"' : ''}>${name}</a></li>`).join('')}</ul></nav>`;

// Each page ends with what the site is not, and a way on to the next page.
const NEXT = { '/': ['/visit/', 'Every line of the bill'], '/visit/': ['/paying/', 'Who pays'], '/paying/': ['/care/', 'Where care happens'], '/care/': ['/drugs/', 'How a drug reaches patients'], '/drugs/': ['/cost/', 'What it costs, and why'], '/cost/': ['/rules/', 'Who makes the rules'], '/rules/': ['/training/', 'How doctors, dentists and nurses train'], '/training/': ['/fields/', 'What they specialize in'], '/fields/': ['/words/', 'What the words mean'], '/words/': ['/', 'The whole system in one story'] };
const ending = (path) => { const n = NEXT[path]; return n ? `<div class="hc-end"><div class="hc-in"><p class="hc-next">Next: <a href="${n[0]}">${n[1]}</a></p>
<p class="hc-note">This site covers the United States only. It is not medical, legal or insurance advice. In an emergency, call 911.</p></div></div>
</main>` : '</main>'; };

// An amount, a date, a country or a named part never breaks across two lines.
const MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December';
const whole = (html) => html.replace(/(\d) (billion|trillion|million|years?|months?|days?|hours|people)\b/g, '$1&nbsp;$2')
  .replace(new RegExp(`\\b(${MONTH}) (\\d)`, 'g'), '$1&nbsp;$2').replace(/\b(Part|Phase|Level|Step) ([A-D\d])\b/g, '$1&nbsp;$2')
  .replace(/<(h1|h2|p class="hc-lede")[^>]*>[\s\S]*?<\/(h1|h2|p)>/g, (m) => m.replace(/United States(?!<)/g, '<span class="hc-keep">United States</span>'));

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
${whole(main.replace('</main>', () => ending(path)))}
${script || path ? '<script type="module" src="/js/app.js"></script>\n' : ''}<!-- nk-footer {"credits":"health-care"} --><!-- /nk-footer -->
</body>
</html>
`);
}

for (const p of [home, visit, paying, care, drugs, cost, rules, training, fields, words, help]) page(p);
page({ file: '404.html', title: 'Page not found - Health Care', description: 'This page is not here.', main: '<main id="main" class="nk-textpage"><h1>Page not found</h1><p>There is nothing at this address. <a href="/">See how health care works in the United States</a>.</p></main>' });
