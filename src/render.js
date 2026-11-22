// Server-side HTML rendering. Plain template strings; every interpolated
// value goes through esc().
import { SECTIONS, STATUSES, esc, formatDate, lastUpdated, maxDate, statusFilterLabel, statusLabel } from './lib.js';
import { hasFilters, itemMatches, searchText } from './filters.js';

export const SITE_NAME = 'Promise Tracker';
const FONTS = ['/fonts/newsreader-latin-wght-normal.woff2', '/fonts/public-sans-latin-wght-normal.woff2'];

const time = (iso) => (iso ? `<time datetime="${esc(iso)}">${esc(formatDate(iso))}</time>` : '');

export function layout({ title, description = '', body, updated, noindex = false, current = '' }) {
  const nav = [['/', 'Politicians'], ['/methodology/', 'Methodology']]
    .map(([href, label]) => `<a href="${href}"${current === href ? ' aria-current="page"' : ''}>${label}</a>`)
    .join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}${noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta name="color-scheme" content="light dark">
${FONTS.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="/styles.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script src="/theme.js"></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-head">
  <div class="wrap site-head-inner">
    <p class="site-name"><a href="/">${SITE_NAME}</a></p>
    <nav class="site-nav" aria-label="Site">${nav}</nav>
    <button type="button" class="theme-toggle" data-theme-toggle hidden aria-pressed="false" aria-label="Dark theme">Dark</button>
  </div>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer class="site-foot">
  <div class="wrap">
    <p>Independent project. Not affiliated with any government, campaign, or party.</p>
    ${updated ? `<p>Last updated ${time(updated)}.</p>` : ''}
  </div>
</footer>
<script src="/app.js" defer></script>
</body>
</html>`;
}

function counts(p) {
  const c = {};
  for (const s of SECTIONS) c[s.id] = Object.fromEntries(STATUSES.map((st) => [st, 0]));
  for (const i of p.items) c[i.section][i.status]++;
  return c;
}

const statusMark = (status, section, extraClass = '') =>
  `<p class="status${extraClass}" data-status="${esc(status)}"><span class="mark" aria-hidden="true"></span><span class="visually-hidden">Status: </span>${esc(statusLabel(status, section))}</p>`;

// ---------- index ----------

export function renderIndex(politicians) {
  const rows = politicians.map((p) => {
    const c = counts(p);
    const bySection = SECTIONS.map((s) => {
      const n = Object.values(c[s.id]).reduce((a, b) => a + b, 0);
      return `${n} ${esc(s.short.toLowerCase())}`;
    }).join(', ');
    return `<li class="roster-row">
      <h2 class="row-title"><a href="/${esc(p.id)}/">${esc(p.name)}</a></h2>
      <p class="roster-office">${esc(p.office)}</p>
      <p class="meta">Term began ${time(p.termStart)}<span class="sep" aria-hidden="true"> · </span>Last reviewed ${time(p.reviewedThrough)}</p>
      <p class="meta tabular">${p.items.length} tracked: ${bySection}</p>
    </li>`;
  }).join('\n');

  const body = `<div class="wrap narrow">
  <header class="masthead">
    <p class="kicker">Public record</p>
    <h1>What they promised, and what they did</h1>
    <p class="standfirst">Campaign platforms, promises made in office and actions taken, each with a status and links to the sources behind it. Statuses are set by a person and reviewed weekly.</p>
  </header>
  <section aria-labelledby="roster-h">
    <h2 id="roster-h" class="section-h">Tracked politicians</h2>
    <ol class="roster">${rows}</ol>
  </section>
  <p class="aside-note">How statuses are decided: <a href="/methodology/">read the methodology</a>.</p>
</div>`;
  return layout({
    title: `${SITE_NAME}: campaign promises and actions, with sources`,
    description: 'A non-partisan record of politicians\' campaign platforms, promises in office and actions taken, with cited sources.',
    body,
    updated: maxDate(politicians.map(lastUpdated)),
    current: '/',
  });
}

// ---------- tracker ----------

function tallyTable(p, c) {
  const head = SECTIONS.map((s) => `<th scope="col">${esc(s.short)}</th>`).join('');
  const rows = STATUSES.map((st) => `<tr><th scope="row"><span class="mark" data-status="${st}" aria-hidden="true"></span>${esc(statusLabel(st, 'platform'))}</th>${SECTIONS.map((s) => `<td>${c[s.id][st]}</td>`).join('')}</tr>`).join('');
  const totals = SECTIONS.map((s) => `<td>${Object.values(c[s.id]).reduce((a, b) => a + b, 0)}</td>`).join('');
  return `<table class="tally">
    <caption class="visually-hidden">Items by status and section</caption>
    <thead><tr><th scope="col"><span class="visually-hidden">Status</span></th>${head}</tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><th scope="row">Total</th>${totals}</tr></tfoot>
  </table>`;
}

function filterForm(p, f, idPrefix = 'f') {
  const opt = (value, label, sel) => `<option value="${esc(value)}"${sel === value ? ' selected' : ''}>${esc(label)}</option>`;
  return `<form class="filter-form" method="get" action="/${esc(p.id)}/" role="search" data-filter-form>
    <div class="field">
      <label for="${idPrefix}-q">Search</label>
      <input id="${idPrefix}-q" name="q" type="search" value="${esc(f.q)}" autocomplete="off" spellcheck="false">
    </div>
    <div class="field">
      <label for="${idPrefix}-topic">Topic</label>
      <select id="${idPrefix}-topic" name="topic">${opt('', 'All topics', f.topic)}${p.topics.map((t) => opt(t.id, t.label, f.topic)).join('')}</select>
    </div>
    <div class="field">
      <label for="${idPrefix}-status">Status</label>
      <select id="${idPrefix}-status" name="status">${opt('', 'All statuses', f.status)}${STATUSES.map((s) => opt(s, statusFilterLabel(s), f.status)).join('')}</select>
    </div>
    <div class="field">
      <label for="${idPrefix}-section">Section</label>
      <select id="${idPrefix}-section" name="section">${opt('', 'All sections', f.section)}${SECTIONS.map((s) => opt(s.id, s.label, f.section)).join('')}</select>
    </div>
    <div class="form-actions">
      <button type="submit" class="button">Apply</button>
      <a class="clear-link" href="/${esc(p.id)}/" data-clear>Clear filters</a>
    </div>
  </form>`;
}

function renderItem(item, p, byId, advancedBy, f) {
  const topics = item.topics.map((t) => p.topics.find((x) => x.id === t)?.label || t).join(', ');
  const dateBits = [];
  if (item.dates.promised) dateBits.push(`Promised ${time(item.dates.promised)}`);
  if (item.dates.taken) dateBits.push(`Taken ${time(item.dates.taken)}`);
  dateBits.push(`Updated ${time(item.dates.lastUpdated)}`);
  const link = (id) => `<a href="#${esc(id)}">${esc(byId.get(id)?.title || id)}</a>`;

  let relations = '';
  if (item.section === 'action' && item.advances?.length) {
    relations += `<p class="relations"><span class="label">Advances:</span> ${item.advances.map(link).join('; ')}</p>`;
  }
  if (item.relatedTo?.length) {
    relations += `<p class="relations"><span class="label">From the platform:</span> ${item.relatedTo.map(link).join('; ')}</p>`;
  }
  const follow = advancedBy.followUps?.get(item.id) || [];
  if (follow.length) {
    relations += `<p class="relations"><span class="label">Promises in office:</span> ${follow.map(link).join('; ')}</p>`;
  }
  const by = advancedBy.get(item.id) || [];
  if (item.section !== 'action') {
    relations += by.length
      ? `<p class="relations"><span class="label">Advanced by:</span> ${by.map(link).join('; ')}</p>`
      : '<p class="relations muted"><span class="label">Advanced by:</span> no recorded action yet</p>';
  }

  const sources = item.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.publisher)}</a>${s.date ? `, ${time(s.date)}` : ''}. <span class="source-title">${esc(s.title)}</span></li>`).join('');
  const visible = itemMatches(item, p, f);

  return `<li class="item" id="${esc(item.id)}" data-item data-section="${esc(item.section)}" data-status="${esc(item.status)}" data-topics="${esc(item.topics.join(' '))}" data-search="${esc(searchText(item, p))}"${visible ? '' : ' hidden'}>
      ${statusMark(item.status, item.section, ' item-status')}
      <div class="item-body">
        <h3 class="item-title"><a href="#${esc(item.id)}">${esc(item.title)}</a></h3>
        <p class="meta"><span class="topics">${esc(topics)}</span><span class="sep" aria-hidden="true"> · </span>${dateBits.join('<span class="sep" aria-hidden="true"> · </span>')}</p>
        <p class="summary">${esc(item.summary)}</p>
        <p class="rationale"><span class="label">Why this status:</span> ${esc(item.rationale)}</p>
        ${relations}
        <h4 class="visually-hidden">Sources</h4>
        <ol class="sources">${sources}</ol>
      </div>
    </li>`;
}

export function countText(shown, total) {
  return shown === total ? `Showing all ${total} items.` : `Showing ${shown} of ${total} items.`;
}

export function sectionCountText(shown, total) {
  const noun = total === 1 ? 'item' : 'items';
  return shown === total ? `${total} ${noun}` : `${shown} of ${total} ${noun}`;
}

export function renderTracker(p, f) {
  const byId = new Map(p.items.map((i) => [i.id, i]));
  const advancedBy = new Map();
  for (const i of p.items) for (const t of i.advances || []) advancedBy.set(t, [...(advancedBy.get(t) || []), i.id]);
  const followUps = new Map();
  for (const i of p.items) for (const t of i.relatedTo || []) followUps.set(t, [...(followUps.get(t) || []), i.id]);
  advancedBy.followUps = followUps;

  const c = counts(p);
  const shown = p.items.filter((i) => itemMatches(i, p, f)).length;
  const sortItems = (a, b) => (b.dates.taken || b.dates.promised || b.dates.lastUpdated).localeCompare(a.dates.taken || a.dates.promised || a.dates.lastUpdated) || a.title.localeCompare(b.title);

  const sections = SECTIONS.map((s) => {
    const items = p.items.filter((i) => i.section === s.id).sort(sortItems);
    const anyVisible = items.some((i) => itemMatches(i, p, f));
    const hideBlock = f.section && f.section !== s.id;
    return `<section class="tracker-section" id="section-${s.id}" data-section-block="${s.id}" aria-labelledby="h-${s.id}"${hideBlock ? ' hidden' : ''}>
      <h2 id="h-${s.id}" class="section-h"><span class="kicker">${esc(s.kicker)}</span> ${esc(s.label)} <span class="section-count tabular" data-section-count>${sectionCountText(items.filter((i) => itemMatches(i, p, f)).length, items.length)}</span></h2>
      ${items.length ? `<ol class="items">${items.map((i) => renderItem(i, p, byId, advancedBy, f)).join('\n')}</ol>` : ''}
      <p class="empty" data-empty${items.length && anyVisible ? ' hidden' : ''}>${items.length ? 'No items in this section match the current filters.' : 'Nothing recorded in this section yet.'}</p>
    </section>`;
  }).join('\n');

  const updated = lastUpdated(p);
  const body = `<div class="wrap">
  <header class="masthead">
    <p class="kicker">${esc(p.jurisdiction)}</p>
    <h1>${esc(p.name)}</h1>
    <p class="office">${esc(p.office)}${p.party ? `<span class="sep" aria-hidden="true"> · </span>${esc(p.party)}` : ''}</p>
    <p class="dateline">Term began <a href="${esc(p.termStartSource)}" rel="noopener">${time(p.termStart)}</a><span class="sep" aria-hidden="true"> · </span>Last reviewed ${time(p.reviewedThrough)}</p>
  </header>
  <div class="tracker-layout">
    <aside class="rail" aria-label="Tally and filters">
      <section class="rail-block" aria-labelledby="tally-h">
        <h2 id="tally-h" class="rail-h">The tally</h2>
        ${tallyTable(p, c)}
        <p class="rail-note">Actions use their own labels: Done, Under way, Stalled, Reversed, Announced.</p>
      </section>
      <details class="rail-block filters" data-filters${hasFilters(f) ? ' open' : ''}>
        <summary class="rail-h">Search and filter</summary>
        ${filterForm(p, f)}
      </details>
    </aside>
    <div class="tracker-main">
      <p class="result-count" data-result-count role="status" aria-live="polite">${countText(shown, p.items.length)}</p>
      ${sections}
      <p class="data-link"><a href="/${esc(p.id)}/data.json">Download this page's data (JSON)</a></p>
    </div>
  </div>
</div>`;
  return layout({
    title: `${p.name}: promises and actions | ${SITE_NAME}`,
    description: `Campaign platform, promises in office and actions taken by ${p.name}, ${p.office}, with a status and cited sources for each.`,
    body,
    updated,
  });
}

// ---------- methodology ----------

export function renderMethodology(politicians) {
  const def = (st, text) => `<div class="def"><dt>${statusMark(st, 'platform', ' def-status')}<span class="def-alt">Actions: ${esc(statusLabel(st, 'action'))}</span></dt><dd>${text}</dd></div>`;
  const body = `<div class="wrap narrow prose">
  <header class="masthead">
    <p class="kicker">How this works</p>
    <h1>Methodology</h1>
    <p class="standfirst">Every status on this site is set by a person, checked against the sources linked under it, and reviewed weekly.</p>
  </header>

  <h2 class="section-h">What we track</h2>
  <p>For each politician we keep three lists. <strong>Campaign platform</strong>: what they said they would do while running. <strong>Promises in office</strong>: commitments made after taking office. <strong>Actions taken</strong>: things that actually happened on the record, such as executive orders, signed laws, votes and launched programmes. Actions are linked to the platform items and promises they move forward.</p>

  <h2 class="section-h">Statuses</h2>
  <p>We are conservative. When the evidence is partial, the status is the lower one.</p>
  <dl class="defs">
    ${def('kept', 'There is evidence on the record that the promise has been fully delivered. Partial delivery is not enough.')}
    ${def('in_progress', 'There is evidence of real, partial progress: a bill introduced, a programme funded or started, a first phase done.')}
    ${def('stalled', 'Work started but has stopped: a bill stuck in committee, funding withdrawn or delayed, no movement for months.')}
    ${def('broken', 'Used only when there is an explicit reversal or abandonment on the record, such as a public statement dropping the promise or an action that does the opposite.')}
    ${def('not_started', 'We have found no evidence of progress yet. This is the default for every new item.')}
  </dl>

  <h2 class="section-h">The weekly check</h2>
  <p>Once a week an automated job reads official sources (for example the Mayor's press releases and executive orders, and council legislation records) and matches new documents against the items on each page by keyword. It only <em>suggests</em>: its findings go to a private review queue. It never changes a status or an item. A person reads each suggestion, follows the source, and decides whether anything on the page should change.</p>

  <h2 class="section-h">How sources are chosen</h2>
  <p>Primary official sources come first: official government sites, press releases, executive orders, and legislative records such as Legistar, Congress.gov and Open States. Campaign platforms are cited from archived copies so that the text cannot change later. Major news outlets are used when no primary source exists, or to add context. Every source linked here was fetched and read before it was cited.</p>

  <h2 class="section-h">Corrections</h2>
  <p>Corrections: see the source links; this page is updated weekly.</p>

  <h2 class="section-h">Independence</h2>
  <p>This is an independent project. It is not affiliated with any government, campaign, or party, and it applies the same rules to every politician it tracks.</p>
</div>`;
  return layout({
    title: `Methodology | ${SITE_NAME}`,
    description: 'How statuses are defined, how sources are chosen and how the weekly check works.',
    body,
    updated: maxDate(politicians.map(lastUpdated)),
    current: '/methodology/',
  });
}

// ---------- 404 ----------

export function renderNotFound(politicians) {
  const body = `<div class="wrap narrow">
  <header class="masthead">
    <p class="kicker">Error 404</p>
    <h1>Page not found</h1>
    <p class="standfirst">There is nothing at this address. It may have moved, or the link may be mistyped.</p>
  </header>
  <p><a href="/">Go to the list of tracked politicians</a> or <a href="/methodology/">read the methodology</a>.</p>
</div>`;
  return layout({ title: `Page not found | ${SITE_NAME}`, body, updated: maxDate(politicians.map(lastUpdated)) });
}
