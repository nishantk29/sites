// Server-rendered pages. Plain HTML: search is a GET form, every download is a link, and the theme is a cookie the
// Worker reads, so nothing here needs a script.
import { TYPE_LABEL, manualFilename, formatBytes, languageName, splitTitleLanguages } from './lib/names.js';
import { header, footer, notFound as siteNotFound, EGG_SCRIPT } from '../../../packages/nk-design-system/chrome/chrome.mjs';

const SITE = 'Manuals';
// The page ground in each theme (site.css --bg), for the browser's own bars.
const GROUND = { light: '#fbfbfa', dark: '#121315' };

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const ARROW = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const CHEVRON = '<svg class="icon row__go" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7"/></svg>';
const MAGNIFIER = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';

// theme: 'light' or 'dark' when the visitor picked one on the Settings page, else null and the page follows the device.
// A picked theme also picks the icon, so a dark page on a light device still gets the dark-ground logo.
function head(theme) {
  const icon = theme === 'dark' ? '/favicon-dark.svg' : '/favicon.svg';
  const icons = theme
    ? `<link rel="icon" href="${icon}" type="image/svg+xml">`
    : '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">';
  const colors = theme
    ? `<meta name="theme-color" content="${GROUND[theme]}">`
    : `<meta name="theme-color" content="${GROUND.light}" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="${GROUND.dark}" media="(prefers-color-scheme: dark)">`;
  return { icon, icons, colors };
}

// Turns a page ({ title, description, body, noindex, current }) into the full document.
export function page({ title, description, body, noindex = false, current = '' }, theme = null) {
  const { icon, icons, colors } = head(theme);
  return `<!doctype html>
<html lang="en"${theme ? ` data-theme="${theme}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="${theme ?? 'light dark'}">
${colors}${noindex ? '\n<meta name="robots" content="noindex">' : ''}
${icons}
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header({ name: SITE, help: { href: '/help', label: 'Help and FAQ' }, current, theme: false, ...(theme ? { icon, darkIcon: icon } : {}) })}
${body.startsWith('<main') ? body : `<main id="main" class="page">\n${body}\n</main>`}
${footer({ credits: 'manuals', note: '<a href="/settings">Settings</a>' })}${EGG_SCRIPT}
</body>
</html>`;
}

// names: brand and model names offered by the browser as you type (a plain datalist, so it works with scripts off).
function searchForm({ q = '', names = null, focus = false } = {}) {
  const list = names ? `\n  <datalist id="names">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>` : '';
  return `<form class="find" action="/search" method="get" role="search">
  <label class="nk-search"><span class="sr">Brand or model</span>${MAGNIFIER}<input type="search" name="q" value="${esc(q)}" placeholder="DDJ-FLX4 or Sonos" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="100"${names ? ' list="names"' : ''}${focus ? ' autofocus' : ''}></label>
  <button class="nk-btn nk-btn--primary" type="submit">Search</button>${list}
</form>`;
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Every brand in one plain list: the name and how many models it has. The whole row is the link.
export function brandList(brands) {
  return `<ul class="brands">${brands.map((b) => `<li><a href="/b/${b.slug}"><span class="brands__name">${esc(b.name)}</span><span class="count">${b.count}</span></a></li>`).join('')}</ul>`;
}

// The doc that gets the page's one filled button: English user manual first, then any English doc, then the first doc.
export function primaryDoc(entry) {
  return (
    entry.docs.find((d) => d.type === 'user-manual' && d.lang === 'en') ??
    entry.docs.find((d) => d.lang === 'en') ??
    entry.docs[0]
  );
}

export function dlPath(entry, doc) {
  return `/dl/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`;
}

export function viewPath(entry, doc) {
  return `/v/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`;
}

export function fileNameFor(entry, doc) {
  return manualFilename({ brand: entry.brand, model: entry.model, type: doc.type, lang: doc.lang });
}

// One model as a row. The whole row opens the model's page, where the files are.
function modelRow(entry) {
  return `<li><a class="row" href="/m/${entry.brandSlug}/${entry.modelSlug}">
  <span class="row__name">${esc(entry.brand)} ${esc(entry.model)}</span>
  <span class="row__kind">${esc(entry.category)}</span>
  <span class="row__docs">${plural(entry.docs.length, 'file')}</span>${CHEVRON}
</a></li>`;
}

function brandRow(b) {
  return `<li><a class="row" href="/b/${b.slug}">
  <span class="row__name">${esc(b.name)}</span>
  <span class="row__kind">Brand</span>
  <span class="row__docs">${plural(b.count, 'model')}</span>${CHEVRON}
</a></li>`;
}

const rows = (items) => `<ul class="rows">${items.join('')}</ul>`;

export function home({ entries, brands }) {
  const names = [...brands.map((b) => b.name), ...entries.map((e) => `${e.brand} ${e.model}`)];
  const body = `<section class="top">
  <h1>Find a manual</h1>
  <p class="lead">Type a brand or model. You get the maker's own PDF, saved with a name you can find later.</p>
  ${searchForm({ names, focus: true })}
  <p class="sub">${entries.length} models from ${brands.length} brands.</p>
</section>
<section class="block" aria-labelledby="brands-h">
  <h2 id="brands-h">Brands</h2>
  ${brandList(brands)}
</section>`;
  return { title: 'Manuals: the maker\'s PDF, named properly', description: 'Type a brand or model and download the maker\'s own manual as a PDF with a clear file name.', body };
}

export function results({ q, hits, brands = [], suggestions, elsewhere = [] }) {
  let list;
  if (hits.length || brands.length) {
    const found = [brands.length ? plural(brands.length, 'brand') : '', hits.length ? plural(hits.length, 'model') : ''].filter(Boolean).join(' and ');
    list = `<p class="sub">${found} found.</p>${rows([...brands.map(brandRow), ...hits.map(modelRow)])}`;
  } else {
    const enc = encodeURIComponent(q);
    const sug = suggestions.length
      ? `<section class="block"><h2>Close matches</h2>${rows(suggestions.map(modelRow))}</section>`
      : '';
    const more = elsewhere.length
      ? `<section class="block"><h2>Found on Notice Facile</h2><p class="sub">Not checked by us. These open Notice Facile's own pages.</p><ul class="links">${elsewhere.map((e) => `<li><a href="${esc(e.url)}" rel="noopener noreferrer">${esc(e.title)} ${ARROW}</a></li>`).join('')}</ul></section>`
      : '';
    list = `<div class="empty"><p class="lead">No manual for "${esc(q)}" here yet.</p>
  <p>Check the model number on the label, then try these:</p>
  <ul class="links">
    <li><a href="https://archive.org/search?query=${enc}&amp;and%5B%5D=mediatype%3A%22texts%22" rel="noopener noreferrer">Search the Internet Archive ${ARROW}</a></li>
    <li><a href="https://www.google.com/search?q=${enc}+manual+pdf" rel="noopener noreferrer">Search the web for the PDF ${ARROW}</a></li>
  </ul></div>${sug}${more}`;
  }
  const body = `<section class="top">
  <h1>${q ? `Results for ${esc(q)}` : 'Search'}</h1>
  ${searchForm({ q })}
</section>
<section class="block">${q ? list : '<p class="lead">Type a brand or model above.</p>'}</section>`;
  return { title: `${q || 'Search'} | ${SITE}`, description: `Manuals matching ${q}.`, body, noindex: true };
}

function docItem(entry, doc, primary) {
  const size = formatBytes(doc.bytes);
  const { title, langs } = splitTitleLanguages(doc.title);
  const names = [...new Set(langs.map(languageName))];
  const multi = names.length > 1;
  const meta = [TYPE_LABEL[doc.type], multi ? `${names.length} languages` : languageName(doc.lang), 'PDF', size].filter(Boolean).join(' · ');
  return `<li class="doc">
  <div class="doc__text">
    <h2 class="doc__name">${esc(title)}</h2>
    <p class="doc__meta">${esc(meta)}</p>
    ${multi ? `<p class="doc__meta">In ${esc(names.join(', '))}</p>` : ''}
    <p class="doc__file">Saves as <span class="fn">${esc(fileNameFor(entry, doc))}</span></p>
  </div>
  <div class="doc__actions">
    <a class="nk-btn ${primary ? 'nk-btn--primary' : 'nk-btn--secondary'}" href="${dlPath(entry, doc)}">Download PDF</a>
    <a class="nk-btn nk-btn--secondary" href="${viewPath(entry, doc)}">View</a>
    <a class="doc__maker" href="${esc(doc.url)}" rel="noopener noreferrer">Maker's link</a>
  </div>
</li>`;
}

export function model(entry) {
  const first = primaryDoc(entry);
  const items = entry.docs.map((d) => docItem(entry, d, d === first)).join('');
  const support = entry.supportUrl
    ? `<p class="support"><a href="${esc(entry.supportUrl)}" rel="noopener noreferrer"><span>${esc(entry.brand)} support page for ${esc(entry.model)}</span>${ARROW}</a></p>`
    : '';
  const body = `<section class="top">
  <p class="crumbs"><a href="/b/${entry.brandSlug}">${esc(entry.brand)}</a></p>
  <h1>${esc(entry.brand)} ${esc(entry.model)}</h1>
  ${entry.category ? `<p class="sub">${esc(entry.category)}</p>` : ''}
</section>
<section class="block">
  <ul class="docs">${items}</ul>
  ${support}
  <p class="sub">Files come from the maker when you ask for them. If the maker's server turns us away, you get the maker's own link instead.</p>
</section>`;
  return { title: `${entry.brand} ${entry.model} manual | ${SITE}`, description: `Download the ${entry.brand} ${entry.model} manual from ${entry.brand} as a PDF with a clear file name.`, body };
}

export function brandPage({ name, models }) {
  const body = `<section class="top">
  <p class="crumbs"><a href="/brands">All brands</a></p>
  <h1>${esc(name)}</h1>
  <p class="sub">${plural(models.length, 'model')}</p>
</section>
<section class="block">${rows(models.map(modelRow))}</section>`;
  return { title: `${name} manuals | ${SITE}`, description: `${name} manuals as PDFs, from ${name}'s own site.`, body };
}

export function brandsPage({ brands }) {
  const body = `<section class="top">
  <h1>All brands</h1>
  <p class="sub">${plural(brands.length, 'brand')}</p>
</section>
<section class="block">${brandList(brands)}</section>`;
  return { title: `All brands | ${SITE}`, description: 'Every brand in the catalog.', body, current: '/brands' };
}

const THEMES = [
  ['auto', 'Automatic', 'Follows your device'],
  ['light', 'Light', ''],
  ['dark', 'Dark', ''],
];

// theme: the saved choice ('light', 'dark' or null for automatic). saved: true right after a save.
export function settings({ theme = null, saved = false } = {}) {
  const picked = theme ?? 'auto';
  const options = THEMES.map(([value, label, hint]) => `<label class="choice"><input type="radio" name="theme" value="${value}"${value === picked ? ' checked' : ''}><span class="choice__label">${label}</span>${hint ? `<span class="choice__hint">${hint}</span>` : ''}</label>`).join('\n      ');
  const body = `<section class="top">
  <h1>Settings</h1>
</section>
<section class="block">
  <form class="settings" action="/settings" method="post">
    <fieldset class="choices">
      <legend>Light or dark</legend>
      ${options}
    </fieldset>
    <button class="nk-btn nk-btn--primary" type="submit">Save</button>
    ${saved ? '<p class="sub" role="status">Saved.</p>' : ''}
  </form>
  <p class="sub">Your choice is kept in a cookie for a year. The other hatethespurs sites use the same one.</p>
</section>`;
  return { title: `Settings | ${SITE}`, description: 'Choose light or dark, or follow your device.', body, noindex: true, current: '/settings' };
}

export function help() {
  const qa = [
    ['Find a manual', 'Type the brand or the model number in the search box, like <em>DDJ-FLX4</em> or <em>Sonos</em>. Or pick a brand from the list on the home page. Each model has a page with its manuals and guides.'],
    ['Download or view', '<strong>Download PDF</strong> saves the file under a clear name, like <em>Pioneer DJ DDJ-FLX4 - User manual (EN).pdf</em>. <strong>View</strong> opens the same file in your browser.'],
    ['Where the files come from', "Every file is the maker's own, fetched from the maker's site when you ask for it. We don't keep a library of PDFs. Cloudflare, which runs this site, may hold a copy for up to a day so the next download is quick. If the maker's server turns us away, you get the maker's own link instead."],
    ["My model isn't here", 'The catalog is put together by hand, so it has gaps. When a search finds nothing, the results page points to other places to look.'],
    ['Light or dark', 'The site follows your device. To pick one yourself, go to <a href="/settings">Settings</a>.'],
  ];
  const body = `<main id="main" class="nk-textpage">
  <h1>Help and FAQ</h1>
  <p class="nk-textpage__lede">Manuals finds the maker's own manual for a device and saves the PDF under a name you can find later.</p>
  ${qa.map(([q, a]) => `<section class="nk-textpage__section">\n    <h2>${q}</h2>\n    <p>${a}</p>\n  </section>`).join('\n  ')}
  <p><a class="nk-btn nk-btn--primary" href="/">Find a manual</a></p>
</main>`;
  return { title: `Help and FAQ | ${SITE}`, description: 'How Manuals works: search, download or view, and where the files come from.', body, current: '/help' };
}

export function notFound() {
  return { title: `Not found | ${SITE}`, description: 'Page not found.', body: siteNotFound({ name: SITE }), noindex: true };
}
