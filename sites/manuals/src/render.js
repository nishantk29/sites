// Server-rendered pages. Plain HTML, no client JavaScript: search is a GET form and every download is a link.
import { TYPE_LABEL, manualFilename, formatBytes, languageName, splitTitleLanguages } from './lib/names.js';
import { header, footer, notFound as siteNotFound , THEME_HEAD, EGG_SCRIPT } from '../../../packages/nk-design-system/chrome/chrome.mjs';

const SITE = 'Manuals';

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const ARROW = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const MAGNIFIER = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';

function layout({ title, description, body, noindex = false, current = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="light dark">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header({ name: SITE, help: { href: '/help', label: 'Help and FAQ' }, current })}
${body.startsWith('<main') ? body : `<main id="main">\n${body}\n</main>`}
${footer({ credits: 'manuals' })}${EGG_SCRIPT}
</body>
</html>`;
}

function searchForm(q = '', big = false, button = true) {
  return `<form class="find${big ? ' find--big' : ''}${button ? '' : ' find--bare'}" action="/search" method="get" role="search">
  <label class="nk-search"><span class="sr">Brand or model</span>${MAGNIFIER}<input type="search" name="q" value="${esc(q)}" placeholder="Brand or model, like DDJ-FLX4" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="100"${big ? ' autofocus' : ''}></label>
  ${button ? '<button class="nk-btn nk-btn--primary" type="submit">Find manual</button>' : ''}
</form>`;
}

// Brands grouped by first letter: a jump row, then one collapsed group per letter so a long catalog is not one long column.
export function letterOf(name) {
  const c = String(name ?? '').trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
}

export function brandGroups(brands) {
  const groups = new Map();
  for (const b of brands) {
    const k = letterOf(b.name);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(b);
  }
  const keys = [...groups.keys()].sort((a, b) => (a === '#') - (b === '#') || a.localeCompare(b));
  const jump = `<nav class="jump" aria-label="Jump to a letter"><ul>${keys.map((k) => `<li><a href="#brands-${k === '#' ? 'other' : k}" aria-label="Brands starting with ${k === '#' ? 'a number or symbol' : k}">${k}</a></li>`).join('')}</ul></nav>`;
  const sections = keys.map((k) => {
    const list = groups.get(k);
    const n = list.length;
    return `<details class="letter"><summary><span class="letter__mark">${k}</span><span class="count">${n} ${n === 1 ? 'brand' : 'brands'}</span></summary>
  <ul class="brandlist" id="brands-${k === '#' ? 'other' : k}">${list.map((b) => `<li><a href="/b/${b.slug}">${esc(b.name)}</a> <span class="count">${b.count}</span></li>`).join('')}</ul>
</details>`;
  }).join('\n');
  return `${jump}\n<div class="letters">${sections}</div>`;
}

// The doc a "Download" button on a result row points at: English user manual first, then any English doc, then the first doc.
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

function hit(entry) {
  const doc = primaryDoc(entry);
  const n = entry.docs.length;
  const meta = [entry.category, `${n} ${n === 1 ? 'document' : 'documents'}`].filter(Boolean).join(' · ');
  return `<li class="hit">
  <div class="hit__text"><a class="hit__name" href="/m/${entry.brandSlug}/${entry.modelSlug}">${esc(entry.brand)} ${esc(entry.model)}</a><span class="hit__meta">${esc(meta)}</span></div>
  <a class="nk-btn nk-btn--secondary" href="${viewPath(entry, doc)}">View ${esc((TYPE_LABEL[doc.type] ?? 'manual').toLowerCase())}</a>
</li>`;
}

export function home({ entries, brands }) {
  const body = `<section class="hero"><div class="wrap narrow">
  <h1 class="display">Find your manual</h1>
  <p class="lead">Type a brand or model. You get the maker's own PDF, saved with a name you can find later.</p>
  ${searchForm('', true)}
  <p class="sub">${entries.length} models from ${brands.length} brands so far.</p>
</div></section>
<section class="section"><div class="wrap narrow">
  <h2 class="title3">Browse by brand</h2>
  ${brandGroups(brands)}
</div></section>`;
  return layout({ title: 'Manuals: official PDFs, named properly', description: 'Find the maker\'s own manual for your device and download it with a clean file name. No ads, no sign-up.', body });
}

export function results({ q, hits, suggestions, elsewhere = [] }) {
  let list;
  if (hits.length) {
    list = `<p class="sub">${hits.length} ${hits.length === 1 ? 'model' : 'models'} found.</p><ul class="hits">${hits.map(hit).join('')}</ul>`;
  } else {
    const enc = encodeURIComponent(q);
    const sug = suggestions.length
      ? `<h2 class="title3">Did you mean</h2><ul class="hits">${suggestions.map(hit).join('')}</ul>`
      : '';
    const more = elsewhere.length
      ? `<h2 class="title3">Found on Notice Facile</h2><p class="sub">Not checked by us. These open Notice Facile's own pages.</p><ul class="links">${elsewhere.map((e) => `<li><a href="${esc(e.url)}" rel="noopener noreferrer">${esc(e.title)} ${ARROW}</a></li>`).join('')}</ul>`
      : '';
    list = `<div class="empty"><p class="lead">No manual for "${esc(q)}" here yet.</p>
  <p>Check the model number on the label. These sites may have it:</p>
  <ul class="links">
    <li><a href="https://archive.org/search?query=${enc}&amp;and%5B%5D=mediatype%3A%22texts%22" rel="noopener noreferrer">Search the Internet Archive manuals</a></li>
    <li><a href="https://www.google.com/search?q=${enc}+manual+pdf" rel="noopener noreferrer">Search the web for the PDF</a></li>
  </ul></div>${more}${sug}`;
  }
  const body = `<section class="hero hero--tight"><div class="wrap narrow">
  <h1 class="title1">${q ? `Results for ${esc(q)}` : 'Search'}</h1>
  ${searchForm(q)}
</div></section>
<section class="section"><div class="wrap narrow">${q ? list : '<p class="lead">Type a brand or model above.</p>'}</div></section>`;
  return layout({ title: `${q || 'Search'} | ${SITE}`, description: `Manuals matching ${q}.`, body, noindex: true });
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
    <p class="doc__file">Download saves as <span class="doc__fn">${esc(fileNameFor(entry, doc))}</span></p>
  </div>
  <div class="doc__actions">
    <a class="nk-btn ${primary ? 'nk-btn--primary' : 'nk-btn--secondary'}" href="${viewPath(entry, doc)}">View PDF</a>
    <a class="nk-btn nk-btn--secondary" href="${dlPath(entry, doc)}">Download</a>
    <a class="doc__maker" href="${esc(doc.url)}" rel="noopener noreferrer">On the maker's site</a>
  </div>
</li>`;
}

export function model(entry) {
  const first = primaryDoc(entry);
  const items = entry.docs.map((d) => docItem(entry, d, d === first)).join('');
  const support = entry.supportUrl
    ? `<p class="support"><a href="${esc(entry.supportUrl)}" rel="noopener noreferrer"><span>${esc(entry.brand)} support page for ${esc(entry.model)}</span>${ARROW}</a></p>`
    : '';
  const body = `<section class="hero hero--tight"><div class="wrap narrow">
  <p class="crumbs"><a href="/b/${entry.brandSlug}">${esc(entry.brand)}</a></p>
  <h1 class="title1">${esc(entry.brand)} ${esc(entry.model)}</h1>
  ${entry.category ? `<p class="lead">${esc(entry.category)}</p>` : ''}
</div></section>
<section class="section"><div class="wrap narrow">
  <ul class="docs">${items}</ul>
  ${support}
  <p class="sub">The download button saves the file under the name shown, straight from the maker. If it can't, you land on the maker's own file instead.</p>
</div></section>`;
  return layout({ title: `${entry.brand} ${entry.model} manual | ${SITE}`, description: `Download the official ${entry.brand} ${entry.model} manual as a PDF.`, body });
}

export function brandPage({ name, slug, models }) {
  const body = `<section class="hero hero--tight"><div class="wrap narrow">
  <p class="crumbs"><a href="/brands">All brands</a></p>
  <h1 class="title1">${esc(name)}</h1>
  ${searchForm('', false, false)}
</div></section>
<section class="section"><div class="wrap narrow"><ul class="hits">${models.map(hit).join('')}</ul></div></section>`;
  return layout({ title: `${name} manuals | ${SITE}`, description: `Official ${name} manuals as PDFs.`, body });
}

export function brandsPage({ brands }) {
  const body = `<section class="hero hero--tight"><div class="wrap narrow">
  <h1 class="title1">All brands</h1>
</div></section>
<section class="section"><div class="wrap narrow">${brandGroups(brands)}</div></section>`;
  return layout({ title: `All brands | ${SITE}`, description: 'Every brand in the catalog.', body, current: '/brands' });
}

export function help() {
  const qa = [
    ['Find a manual', 'Type the brand or model in the search box, like <em>DDJ-FLX4</em> or <em>Pioneer</em>, or pick a brand from the list on the home page. Each model page lists its manuals and guides.'],
    ['View PDF or Download?', '<strong>View PDF</strong> opens the file in your browser. <strong>Download</strong> saves it under a clean name, like <em>Pioneer DJ DDJ-FLX4 - User manual (EN).pdf</em>, so you can find it later.'],
    ['Where do the files come from?', "Every file comes straight from the maker's own site. Nothing is stored here. If the maker's server refuses the download, you land on the maker's own file instead."],
    ["My model isn't here", 'The catalog is still growing. When a search finds nothing, the results page links to other places to look.'],
    ['Do I need an account?', 'No. There are no ads and no sign-up, and the pages work without JavaScript.'],
  ];
  const body = `<main id="main" class="nk-textpage">
  <h1>Help and FAQ</h1>
  <p class="nk-textpage__lede">Manuals finds a device's official manual and saves the PDF under a name you can find later.</p>
  ${qa.map(([q, a]) => `<section class="nk-textpage__section">\n    <h2>${q}</h2>\n    <p>${a}</p>\n  </section>`).join('\n  ')}
  <p><a class="nk-btn nk-btn--primary" href="/">Find a manual</a></p>
</main>`;
  return layout({ title: `Help and FAQ | ${SITE}`, description: 'How Manuals works: search, view or download, and where the files come from.', body, current: '/help' });
}

export function notFound() {
  return layout({ title: `Not found | ${SITE}`, description: 'Page not found.', body: siteNotFound({ name: SITE }), noindex: true });
}
