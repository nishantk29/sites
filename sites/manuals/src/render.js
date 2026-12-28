// Server-rendered pages. Plain HTML: search is a GET form, every download is a link, and the theme is a cookie the
// Worker reads, so nothing here needs a script. The one it has only moves the drawings.
import { TYPE_LABEL, manualFilename, formatBytes, languageName, splitTitleLanguages } from './lib/names.js';
import { GROUPS, LETTERS, groupOf, letterOf } from './groups.js';
import { HOW, howFor, howIndex, howPage, howTitle } from './how.js';
import { header, footer, notFound as siteNotFound, EGG_SCRIPT } from '../../../packages/nk-design-system/chrome/chrome.mjs';

const SITE = 'Manuals';
// The page ground in each theme (site.css --bg), for the browser's own bars.
const GROUND = { light: '#ffd21e', dark: '#372b00' };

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

// The family's one-row top bar: the name and one menu. Light or dark is a page here, not a button, so no script is needed.
// Away from the front page a search row sits under it, in the same band.
function top({ current, q = '', front = false }) {
  const bar = header({ name: SITE, help: { href: '/help' }, current, theme: false, settings: { href: '/settings', label: 'Settings' }, menu: true });
  return front ? bar : `${bar}\n<div class="finder">${searchForm({ q, compact: true })}</div>`;
}

// Turns a page ({ title, description, body, noindex, current, q, hero }) into the full document.
export function page({ title, description, body, noindex = false, current = '', q = '', hero = '' }, theme = null) {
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
<link rel="preload" href="/fonts/atkinson-mono-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/jost-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${top({ current, q, front: !!hero })}
${hero}
${body.startsWith('<main') ? body : `<main id="main" class="page">\n${body}\n</main>`}
${footer({ credits: 'manuals' })}${EGG_SCRIPT}${`${hero}${body}`.includes('data-ink=') ? '\n<script type="module" src="/ink/play.js"></script>' : ''}${body.includes('data-how=') ? '\n<script type="module" src="/ink/how-play.js"></script>' : ''}
</body>
</html>`;
}

// names: brand and model names offered by the browser as you type (a plain datalist, so it works with scripts off).
function searchForm({ q = '', names = null, focus = false, compact = false } = {}) {
  const list = names ? `\n  <datalist id="names">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>` : '';
  const button = compact
    ? `<button class="find__go" type="submit" aria-label="Search">${MAGNIFIER}</button>`
    : '<button class="nk-btn nk-btn--primary" type="submit">Search</button>';
  return `<form class="find" action="/search" method="get" role="search">
  <label class="find__box"><span class="sr">Brand or model</span><input type="search" name="q" value="${esc(q)}" placeholder="${compact ? 'Brand, model' : 'DDJ-FLX4 or Sonos'}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="100"${names ? ' list="names"' : ''}${focus ? ' autofocus' : ''}></label>
  ${button}${list}
</form>`;
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
// Where you are, one tap back up each step. The last item is the page itself.
const trail = (items) => `<nav class="crumbs" aria-label="You are here">${items.map(([label, href]) => (href ? `<a href="${href}"><span>${esc(label)}</span></a>` : `<span aria-current="page">${esc(label)}</span>`)).join('')}</nav>`;
const kindRow = (href, label, n, note = '') => `<li><a class="row" href="${href}"><span class="row__name">${esc(label)}</span><span class="row__kind">${manuals(n)}${note}</span>${CHEVRON}</a></li>`;
const manuals = (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'manual' : 'manuals'}`;

// Other places to look, carrying the current search where the address allows it. The data layer can pass its own list.
const archivesFor = (q) => {
  const enc = encodeURIComponent(q);
  return [
    { name: q ? 'Internet Archive' : 'Internet Archive manuals', url: q ? `https://archive.org/search?query=${enc}&and%5B%5D=mediatype%3A%22texts%22` : 'https://archive.org/details/manuals' },
    ...(q ? [{ name: 'The web, for a PDF', url: `https://www.google.com/search?q=${enc}+manual+pdf` }] : []),
  ];
};

function searchElsewhere(q = '', archives = archivesFor(q)) {
  return `<section class="block elsewhere" aria-labelledby="else-h"><h2 id="else-h">Search elsewhere</h2><ul class="links">${archives.map((a) => `<li><a href="${esc(a.url)}" rel="noopener noreferrer">${esc(a.name)} ${ARROW}</a></li>`).join('')}</ul></section>`;
}

// Brands in a plain list: the name and how many models it has. The whole row is the link.
export function brandList(brands, kind = '') {
  return `<ul class="brands">${brands.map((b) => `<li><a href="/b/${b.slug}${kind ? `?kind=${encodeURIComponent(kind)}` : ''}"><span class="brands__name">${esc(b.name)}</span><span class="count">${b.count.toLocaleString('en-US')}</span></a></li>`).join('')}</ul>`;
}

// The thumb index down the side of a reference book: every letter, the ones with brands are links.
function letters(brands, current = '') {
  const have = new Set(brands.map((b) => letterOf(b.name)));
  return `<ul class="letters">${LETTERS.map((l) => {
    const label = l === '0-9' ? '#' : l.toUpperCase();
    return `<li>${have.has(l) ? `<a href="/brands/${l}"${l === current ? ' aria-current="page"' : ''} aria-label="Brands starting with ${l === '0-9' ? 'a number' : label}">${label}</a>` : `<span aria-hidden="true">${label}</span>`}</li>`;
  }).join('')}</ul>`;
}

// An ink drawing: the finished still from public/art, in the page's own ink. public/ink/play.js moves it.
const ink = (name, cls, w = 400, h = 300) => `<svg class="${cls}" data-ink="${name}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><use href="/art/${name}.svg#ink"/></svg>`;
const art = (slug) => ink(slug, 'art');

// The device types, each with its object. `types` is directory.typeSummary: manuals per type, catalog and library together.
function typePlate(types) {
  const tiles = GROUPS.filter((g) => g.slug !== 'other' && types.get(g.slug)?.count).map((g) => `<li><a href="/t/${g.slug}">${art(g.drawing)}<span class="types__name">${g.name.replace(' and ', ' and&nbsp;')}</span><span class="count">${manuals(types.get(g.slug).count)}</span></a></li>`).join('');
  // What we could not sort yet comes last and small: a plain line, not a picture.
  const rest = types.get('other')?.count;
  return `<ul class="types">${tiles}</ul>${rest ? `<p class="sub"><a href="/t/other">Not sorted yet</a>: ${manuals(rest)} that do not fit a group above. Search finds them too.</p>` : ''}`;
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

// Where a file comes from, said on every row.
export const sourceLabel = (entry) => (entry.docs.some((d) => d.source === 'internet-archive') ? 'Internet Archive scan' : "Maker's own");

// Some models carry their maker's name already ("Apple Watch"): don't say it twice.
export const fullName = ({ brand, model }) => (model.startsWith(`${brand} `) ? model : `${brand} ${model}`);

// One model as a row. The whole row opens the model's page, where the files are.
function modelRow(entry) {
  return `<li><a class="row" href="/m/${entry.brandSlug}/${entry.modelSlug}">
  <span class="row__name">${esc(fullName(entry))}</span>
  <span class="row__kind">${esc(entry.category)}</span>
  <span class="row__docs">${plural(entry.docs.length, 'file')}</span>
  <span class="row__from">${sourceLabel(entry)}</span>${CHEVRON}
</a></li>`;
}

function brandRow(b) {
  return `<li><a class="row" href="/b/${b.slug}">
  <span class="row__name">${esc(b.name)}</span>
  <span class="row__kind">Brand</span>
  <span class="row__docs">${manuals(b.count)}</span>${CHEVRON}
</a></li>`;
}

const rows = (items) => `<ul class="rows">${items.join('')}</ul>`;

// How big the whole collection is, the imported library and the catalog together. The hub's front page reads it too.
export const sizeWords = (library, entries, brands) => `${(library.total + entries.length).toLocaleString('en-US')} manuals from ${brands.length} brands`;

export function home({ entries, brands, library = null, types = new Map() }) {
  const names = [...brands.map((b) => b.name), ...entries.map((e) => `${e.brand} ${e.model}`)];
  const hero = `<div class="hero"><div class="hero__in">
  ${ink('hero', 'hero__art', 640, 400)}
  <div class="hero__words">
  <h1>Find the manual</h1>
  <p class="hero__lead">Type a brand or model. You get the maker's own PDF, saved with a name you can find later.</p>
  ${searchForm({ names, focus: true })}
  <p class="hero__count">${library ? `${sizeWords(library, entries, brands)}.` : `${entries.length} models from ${brands.length} brands.`}</p>
  </div>
</div></div>`;
  const body = `<section class="block" aria-labelledby="types-h">
  <h2 id="types-h">What is it?</h2>
  ${typePlate(types)}
</section>
<section class="block" aria-labelledby="brands-h">
  <h2 id="brands-h">Who made it?</h2>
  ${letters(brands)}
</section>
<section class="block how-home" aria-labelledby="how-h">
  <a class="how-home__art" href="/how/${HOW[0].slug}" aria-label="${howTitle(HOW[0])}"><svg viewBox="${HOW[0].view}" aria-hidden="true" focusable="false"><use href="/art/${HOW[0].art}.svg#ink"/></svg></a>
  <div><h2 id="how-h">How does it work?</h2>
  <p>Watch a machine come apart, with every part explained in plain words.</p>
  <ul class="links">${HOW.slice(0, 5).map((h) => `<li><a href="/how/${h.slug}">${h.title}</a></li>`).join('')}</ul>
  <p class="how-link"><a href="/how">See them all</a></p></div>
</section>
${searchElsewhere()}`;
  return { title: 'Manuals: the maker\'s PDF, named properly', description: 'Type a brand or model and download the maker\'s own manual as a PDF with a clear file name.', body, hero };
}

export function typePage({ group, kinds = [], entries, brands, count }) {
  const sorted = kinds.filter((k) => k.slug);
  const unsorted = kinds.find((k) => !k.slug);
  const lead = group.slug === 'other' ? 'Manuals we could not sort into a group yet. Search still finds them.' : count < 50 ? 'A small group so far.' : '';
  const kindRows = sorted.map((k) => kindRow(`/t/${group.slug}/${k.slug}`, k.label, k.count));
  if (unsorted && sorted.length) kindRows.push(kindRow(`/t/${group.slug}/other`, `Other ${group.name.toLowerCase()}`, unsorted.count, ' (not sorted into a kind yet)'));
  const body = `<section class="top top--art">
  <div>${trail([['Manuals', '/'], [group.name]])}<h1>${group.name}</h1>
  <p class="sub">${manuals(count)} from ${plural(brands.length, 'brand')}${lead ? `. ${lead}` : ''}</p></div>
  ${art(group.drawing)}
</section>
${kindRows.length ? `<section class="block" aria-labelledby="t-kinds"><h2 id="t-kinds">What kind?</h2><div class="narrow">${rows(kindRows)}</div></section>` : ''}
<section class="block" aria-labelledby="t-brands"><h2 id="t-brands">${kindRows.length ? 'Or pick a brand' : 'Brands'}</h2>${brandList(brands)}</section>
${!kindRows.length && entries.length ? `<section class="block" aria-labelledby="t-models"><h2 id="t-models">Models with the maker's own PDF</h2>${rows(entries.map(modelRow))}</section>` : ''}`;
  return { title: `${group.name} manuals | ${SITE}`, description: `${group.name} manuals: the maker's own PDFs and scans from the Internet Archive.`, body };
}

// One kind of device inside a group: its brands, the catalog models of that kind, and where to find the model number.
export function kindPage({ group, kind, brands, entries, count, how = null }) {
  const body = `<section class="top">
  ${trail([['Manuals', '/'], [group.name, `/t/${group.slug}`], [kind.label]])}
  <h1>${esc(kind.label)}</h1>
  <p class="sub">${manuals(count)} from ${plural(brands.length, 'brand')}${count < 50 ? '. A small group so far.' : ''}</p>
</section>
${kind.tip ? `<section class="block" aria-labelledby="k-find"><h2 id="k-find">Where to find the model number</h2><p>${esc(kind.tip)}</p>${how ? `<p><a href="${esc(how.href)}">${esc(how.title)}</a></p>` : ''}</section>` : ''}
<section class="block" aria-labelledby="k-brands"><h2 id="k-brands">Brands</h2>${brandList(brands, kind.slug)}</section>
${entries.length ? `<section class="block" aria-labelledby="k-models"><h2 id="k-models">Models with the maker's own PDF</h2>${rows(entries.map(modelRow))}</section>` : ''}`;
  return { title: `${kind.label} manuals | ${SITE}`, description: `${kind.label}: manuals by brand, with the maker's own PDFs and Internet Archive scans.`, body };
}

// Narrowing a long result: each choice is a link, the chosen one says how to undo it.
function filterRow(label, key, options, chosen, params) {
  if (options.length < 2 && !chosen) return '';
  const href = (value) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value); else p.delete(key);
    p.delete('page');
    return `/search?${esc(p.toString())}`;
  };
  const items = options.map((o) => (o.value === chosen
    ? `<li><a href="${href('')}" aria-current="true" aria-label="Remove filter ${esc(o.name)}">${esc(o.name)} <span aria-hidden="true">×</span></a></li>`
    : `<li><a href="${href(o.value)}">${esc(o.name)} <span class="count">${o.count}</span></a></li>`));
  return `<div class="filter"><span class="filter__label">${label}</span><ul>${items.join('')}</ul></div>`;
}

export function results({ q, hits, brands = [], suggestions, elsewhere = [], filters = {}, chosen = {}, total = hits.length, page: at = 1, pages = 1, understood = '', best = null, library = [] }) {
  let list;
  const params = new URLSearchParams({ q, ...(chosen.type ? { type: chosen.type } : {}), ...(chosen.brand ? { brand: chosen.brand } : {}) });
  const narrow = filterRow('Type', 'type', filters.types ?? [], chosen.type, params) + filterRow('Brand', 'brand', filters.brands ?? [], chosen.brand, params);
  const step = (n, label) => { const p = new URLSearchParams(params); p.set('page', n); return `<a href="/search?${esc(p.toString())}">${label}</a>`; };
  const pager = pages > 1 ? `<nav class="pager" aria-label="Pages">${at > 1 ? step(at - 1, 'Previous') : ''}<span>Page ${at} of ${pages}</span>${at < pages ? step(at + 1, 'Next') : ''}</nav>` : '';
  if (hits.length || brands.length) {
    const found = [brands.length ? plural(brands.length, 'brand') : '', total ? plural(total, 'model') : ''].filter(Boolean).join(' and ');
    list = `${best ? `<p class="understood">Best place for this: <a href="${esc(best.url)}" rel="noopener noreferrer">${esc(best.name)}</a></p>` : ''}${understood ? `<p class="understood">Showing ${esc(understood)}</p>` : ''}<p class="sub">${found} found.</p>${narrow}${rows([...brands.map(brandRow), ...hits.map(modelRow)])}${pager}${library.length ? `<section class="block"><h2>More at the Internet Archive</h2><ul class="links">${library.map((r) => `<li><a href="/read/${esc(r.url.split('/details/')[1])}">${esc(r.title)}</a></li>`).join('')}</ul></section>` : ''}`;
  } else {
    const enc = encodeURIComponent(q);
    const sug = suggestions.length
      ? `<section class="block"><h2>Close matches</h2>${rows(suggestions.map(modelRow))}</section>`
      : '';
    const more = elsewhere.length
      ? `<section class="block"><h2>Found on Notice Facile</h2><p class="sub">Not checked by us. These open Notice Facile's own pages.</p><ul class="links">${elsewhere.map((e) => `<li><a href="${esc(e.url)}" rel="noopener noreferrer">${esc(e.title)} ${ARROW}</a></li>`).join('')}</ul></section>`
      : '';
    list = `<div class="empty"><p class="lead">No manual for "${esc(q)}" here yet.</p>
  <p>Check the model number on the label, or search elsewhere below.</p></div>${sug}${more}`;
  }
  const body = `<section class="top">
  <h1>${q ? `Results for ${esc(q)}` : 'Search'}</h1>
</section>
<section class="block">${q ? list : '<p class="lead">Type a brand or model above.</p>'}</section>
${q ? searchElsewhere(q) : ''}`;
  return { title: `${q || 'Search'} | ${SITE}`, description: `Manuals matching ${q}.`, body, noindex: true, q };
}

function docItem(entry, doc, primary) {
  const size = formatBytes(doc.bytes);
  const { title, langs } = splitTitleLanguages(doc.title);
  const names = [...new Set(langs.map(languageName))];
  const multi = names.length > 1;
  const meta = [TYPE_LABEL[doc.type], multi ? `${names.length} languages` : languageName(doc.lang), ['PDF', size?.replace(' ', '\u00a0')].filter(Boolean).join('\u00a0·\u00a0')].filter(Boolean).join(' · ');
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
    ? `<p class="support"><a href="${esc(entry.supportUrl)}" rel="noopener noreferrer"><span>${esc(entry.brand)} support page ${entry.model.length < 20 ? 'for&nbsp;' : 'for '}${esc(entry.model)}</span>${ARROW}</a></p>`
    : '';
  const group = groupOf(entry);
  const how = howFor(entry.category);
  const body = `<section class="top top--art">
  <div><p class="crumbs"><a href="/b/${entry.brandSlug}"><span>${esc(entry.brand)}</span></a> <a href="/t/${group.slug}"><span>${group.name}</span></a></p>
  <h1>${esc(fullName(entry))}</h1>
  <p class="sub">${esc([entry.category, sourceLabel(entry)].filter(Boolean).join('. '))}</p></div>
  ${art(group.slug)}
</section>
<section class="block">
  <ul class="docs">${items}</ul>
  ${support}
  ${how ? `<p class="how-link"><a href="/how/${how.slug}">${howTitle(how)} ${ARROW}</a></p>` : ''}
  <p class="sub">Files come from the maker when you ask for them. If the maker's server turns us away, you get the maker's own link instead.</p>
</section>
${searchElsewhere(fullName(entry))}`;
  return { title: `${fullName(entry)} manual | ${SITE}`, description: `Download the ${fullName(entry)} manual from ${entry.brand} as a PDF with a clear file name.`, body };
}

export const how = (entry, models) => howPage(entry, models, esc);
export { howIndex };

// One library manual as a row: the whole row opens its reading page.
const readHref = (url) => `/read/${esc(url.split('/details/')[1])}`;
const libraryRow = (r) => `<li><a class="row" href="${readHref(r.url)}">
  <span class="row__name">${esc(r.title)}</span>
  <span class="row__kind">${esc(TYPE_LABEL[r.kind] ?? r.kind)}</span>
  <span class="row__from">Internet Archive scan</span>${CHEVRON}
</a>${r.also?.length ? `<p class="also">Also for this model: ${r.also.map((d) => `<a href="${readHref(d.url)}">${esc(TYPE_LABEL[d.kind] ?? d.kind)}</a>`).join(' ')}</p>` : ''}</li>`;

// library: { rows, next } is the library's share for this brand (null when it has none), `slug` for the next-page link.
// kinds: [{ slug, label, count }] the brand makes; kind: the one chosen ({ slug, label }) or null.
export function brandPage({ name, slug, models, library = null, docs = 0, kinds = [], kind = null, all = null, jumps = [] }) {
  const total = models.length + docs;
  const whole = all ?? total;
  const q = kind ? `kind=${encodeURIComponent(kind.slug)}&` : '';
  const more = library?.next ? `<p class="more"><a class="nk-btn nk-btn--secondary" href="/b/${esc(slug)}?${q}after=${encodeURIComponent(library.next)}">Show more</a></p>` : '';
  const chips = kinds.length > 1 ? `<section class="block" aria-labelledby="b-kinds"><h2 id="b-kinds">What kind?</h2><ul class="chips">${[
    `<li><a href="/b/${esc(slug)}"${kind ? '' : ' aria-current="page"'}>All <span class="count">${whole.toLocaleString('en-US')}</span></a></li>`,
    ...kinds.map((k) => `<li><a href="/b/${esc(slug)}?kind=${encodeURIComponent(k.slug || 'other')}"${kind && (kind.slug || 'other') === (k.slug || 'other') ? ' aria-current="page"' : ''}>${esc(k.label)} <span class="count">${k.count.toLocaleString('en-US')}</span></a></li>`),
  ].join('')}</ul></section>` : '';
  const jump = jumps.length > 1 ? `<section class="block" aria-labelledby="b-jump"><h2 id="b-jump">Jump to a model line</h2><ul class="chips">${jumps.map((j) => `<li><a href="/b/${esc(slug)}?${q}after=${encodeURIComponent(`${slug}/${j.prefix}`)}">${esc(j.prefix.toUpperCase())} <span class="count">${j.n.toLocaleString('en-US')}</span></a></li>`).join('')}</ul></section>` : '';
  const body = `<section class="top">
  ${trail(kind ? [['Manuals', '/'], ['All brands', '/brands'], [name, `/b/${slug}`], [kind.label]] : [['Manuals', '/'], ['All brands', '/brands'], [name]])}
  <h1>${esc(name)}${kind ? `: ${esc(kind.label)}` : ''}</h1>
  <p class="sub">${kind ? 'Just this kind. ' : ''}${manuals(total)}${models.length && docs ? `: ${plural(models.length, 'model')} with the maker's own PDF, ${docs.toLocaleString('en-US')} Internet Archive scans` : ''}</p>
</section>
${chips}
${jump}
${models.length ? `<section class="block"><h2>With the maker's own PDF</h2>${rows(models.map(modelRow))}</section>` : ''}
${library?.rows.length ? `<section class="block"><h2>From the Internet Archive</h2>${rows(library.rows.map(libraryRow))}${more}</section>` : ''}`;
  return { title: `${name}${kind ? ` ${kind.label.toLowerCase()}` : ''} manuals | ${SITE}`, description: `${name} manuals: the maker's own PDFs and scans from the Internet Archive.`, body, noindex: Boolean(library?.after) || Boolean(kind) };
}

export function brandsPage({ brands, letter = '' }) {
  const shown = letter ? brands.filter((b) => letterOf(b.name) === letter) : [];
  const name = letter === '0-9' ? 'a number' : letter.toUpperCase();
  const body = `<section class="top">
  <h1>${letter ? `Brands starting with ${name}` : 'All brands'}</h1>
  <p class="sub">${plural(letter ? shown.length : brands.length, 'brand')}</p>
</section>
<section class="block">${letters(brands, letter)}${letter ? brandList(shown) : ''}</section>`;
  return { title: `${letter ? `Brands: ${name}` : 'All brands'} | ${SITE}`, description: 'Every brand, by first letter.', body, current: letter ? '' : '/brands' };
}

const TEXT_SIZES = [['standard', 'Standard'], ['large', 'Large'], ['largest', 'Largest']];

const THEMES = [
  ['auto', 'Automatic', 'Follows your device'],
  ['light', 'Light', ''],
  ['dark', 'Dark', ''],
];

// theme: the saved choice ('light', 'dark' or null for automatic). saved: true right after a save.
export function settings({ theme = null, text = null, saved = false } = {}) {
  const sizes = TEXT_SIZES.map(([value, label]) => `<label class="choice"><input type="radio" name="text" value="${value}"${value === (text ?? 'standard') ? ' checked' : ''}><span class="choice__label">${label}</span></label>`).join('\n      ');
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
    <fieldset class="choices">
      <legend>Text size</legend>
      ${sizes}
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
