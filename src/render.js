// Server-side HTML rendering. Plain template strings; every interpolated
// value goes through esc(). Markup follows the approved redesign mockups and
// the shared design system classes in public/ds/ (nk-*). Site-only layout
// lives in public/styles.css. No inline styles (the CSP forbids them).
import { SECTIONS, STATUSES, esc, formatDate, formatShortDate, lastUpdated, maxDate, statusLabel } from './lib.js';
import { hasFilters, itemMatches, searchText } from './filters.js';
import { PROMISE_SECTIONS, dateOfDay, promiseScore } from './score.js';
import { compareChart, gauge, historyIsThin, monthlyProgress, progressOverTime, statusBar, topicBreakdown, topicRows } from './charts.js';

export const SITE_NAME = 'Promise Tracker';
export const SITE_ORIGIN = 'https://promises.hatethespurs.com';
export const NOT_GATHERED = 'We haven’t gathered and checked this person’s promises yet.';
export const NOT_SOURCED = 'We haven’t sourced this person’s promises yet.';

const time = (iso, fmt = formatDate) => (iso ? `<time datetime="${esc(iso)}">${esc(fmt(iso))}</time>` : '');
const num = (n) => Number(n).toLocaleString('en-US');

// ---------- small pieces ----------

const GLYPH = {
  kept: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5.5" fill="currentColor"/><path class="gl-cut" d="M3.4 6.2 5.2 8 8.7 4.3" stroke-width="1.6" fill="none"/></svg>',
  in_progress: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 1a5 5 0 0 1 0 10z" fill="currentColor"/></svg>',
  stalled: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 6h4" stroke="currentColor" stroke-width="1.6"/></svg>',
  broken: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5.5" fill="currentColor"/><path class="gl-cut" d="m4 4 4 4M8 4 4 8" stroke-width="1.6"/></svg>',
  not_started: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
};
const SEARCH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

/** Status as glyph + word (never a pill, never colour alone). */
export const statusMark = (status) =>
  `<span class="nk-status" data-s="${esc(status)}">${GLYPH[status] || ''}<span class="visually-hidden">Status: </span>${esc(statusLabel(status))}</span>`;

const NUMBER_PREFIX = /^(?:Emergency\s+)?(?:Executive\s+Order|EO|Int\.?|Intro\.?|Local\s+Law|Res\.?|Resolution|Bill)\s*(?:No\.?\s*)?\d[\d.-]*(?:\s+of\s+\d{4})?\s*(?:[:—–-]\s*)?/i;

/**
 * Plain headline for a row: plainTitle when present; otherwise the official
 * title with a leading bill / order number removed (the number stays in the
 * details). A title that is only a number falls back to the summary's first sentence.
 */
export function headline(item) {
  if (item.plainTitle) return item.plainTitle;
  const stripped = item.title.replace(NUMBER_PREFIX, '').trim();
  if (stripped && stripped !== item.title) return stripped.charAt(0).toUpperCase() + stripped.slice(1);
  if (!stripped) {
    const first = (item.summary || '').split(/(?<=[.!?])\s/)[0].trim();
    return first.length > 140 ? first.slice(0, 137).trimEnd() + '…' : first || item.title;
  }
  return item.title;
}

const ogTags = (og) => {
  if (!og) return '';
  const tags = [
    `<meta property="og:type" content="profile">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:title" content="${esc(og.title)}">`,
    `<meta property="og:description" content="${esc(og.description)}">`,
    `<meta property="og:url" content="${esc(og.url)}">`,
  ];
  if (og.image) {
    tags.push(
      `<meta property="og:image" content="${esc(og.image)}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:alt" content="${esc(og.alt || '')}">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:image" content="${esc(og.image)}">`,
    );
  } else {
    tags.push(`<meta name="twitter:card" content="summary">`);
  }
  tags.push(
    `<meta name="twitter:title" content="${esc(og.title)}">`,
    `<meta name="twitter:description" content="${esc(og.description)}">`,
  );
  return tags.join('\n') + '\n';
};

export function layout({ title, description = '', body, updated, noindex = false, current = '', og = null, canonical = '' }) {
  const links = [['/', 'People', ''], ['/about-the-score/', 'How the score works', ' class="hide-s"'], ['/methodology/', 'Method', ' class="hide-s"']]
    .map(([href, label, cls]) => `<li${cls}><a href="${href}"${current === href ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}${noindex ? '<meta name="robots" content="noindex">\n' : ''}${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n` : ''}<meta name="color-scheme" content="light dark">
${ogTags(og)}<link rel="preload" href="/ds/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/styles.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script src="/theme.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nk-nav">
  <nav class="wrap nk-nav__in" aria-label="Site">
    <a class="nk-nav__brand" href="/">${SITE_NAME}</a>
    <ul class="nk-nav__links">${links}</ul>
    <button type="button" class="nk-nav__theme" data-theme-toggle hidden aria-pressed="false" aria-label="Dark theme">Dark</button>
  </nav>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer class="nk-footer">
  <div class="wrap nk-footer__in">
    <p class="nk-footer__sig">Made by Nishant.</p>
    <ul class="nk-footer__links"><li><a href="/">People</a></li><li><a href="/about-the-score/">How the score works</a></li><li><a href="/methodology/">Method and sources</a></li></ul>
    <p class="nk-footer__fine">Independent. Not affiliated with any government, campaign or party. Every entry links to its source.${updated ? ` Last updated ${time(updated)}.` : ''}</p>
  </div>
</footer>
<script src="/app.js" defer></script>
</body>
</html>`;
}

/** "Mayor of New York City" plus chamber / district / state when given. */
export function officeLine(p) {
  const bits = [p.office];
  const slug = String(p.chamber || '');
  if (p.borough) bits.push(p.borough);
  else if (p.district && p.state && (p.district === 'AL' || /^\d+$/.test(String(p.district)))) {
    bits.push(p.district === 'AL' ? `${p.state} at large` : `${p.state}-${p.district}`);
  } else if (p.district && p.state) {
    bits.push(p.district, p.state);
  } else if (p.state && !(p.office || '').includes(p.state)) bits.push(p.state);
  else if (slug && !/^(senate|house|nyc-)/.test(slug) && !(p.office || '').includes(slug)) bits.push(p.chamber);
  return bits.filter(Boolean).join(', ');
}

const scoreText = (s) => (s.score == null ? 'Not enough data yet' : s.score.toFixed(1));

// ---------- home ----------

const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** People whose name or office matches every word of the query. */
export function searchPeople(politicians, q) {
  const terms = fold(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return politicians.filter((p) => { const hay = fold(`${p.name} ${officeLine(p)} ${p.jurisdiction}`); return terms.every((t) => hay.includes(t)); });
}

/**
 * ZIP lookup. Only citywide offices are known: an NYC ZIP points to the
 * people holding a citywide seat (the mayor). Never guesses beyond that.
 */
export function lookupZip(zip, { zips, politicians, citywideSeats = ['nyc-mayor'], zctaCd = null } = {}) {
  const z = String(zip || '').trim();
  if (!/^\d{5}$/.test(z)) return { kind: 'invalid', zip: z };
  if (!zips.includes(z)) return { kind: 'outside', zip: z };
  const people = politicians.filter((p) => citywideSeats.includes(p.seat));
  const districts = zctaCd?.[z] || [];
  const house = [];
  for (const d of districts) {
    const m = politicians.find((p) => p.chamber === 'house' && p.state === d.state && String(p.district) === String(d.district));
    if (m && !people.some((x) => x.id === m.id) && !house.some((x) => x.id === m.id)) house.push(m);
  }
  return { kind: 'nyc', zip: z, people, house, districts };
}

function personRow(p) {
  const s = promiseScore(p);
  const items = p.items || [];
  const promises = items.filter((i) => PROMISE_SECTIONS.has(i.section)).length;
  const thumb = p.photo?.thumb;
  const meta = [officeLine(p), items.length ? `${promises} promises` : 'Promises not sourced yet', p.reviewedThrough ? `checked through ${formatShortDate(p.reviewedThrough)}` : ''].filter(Boolean).join(' · ');
  return `<li class="nk-row person" data-person data-name="${esc(fold(`${p.name} ${officeLine(p)}`))}">
    ${thumb ? `<div class="thumb"><img src="${esc(thumb.src)}" width="${thumb.width}" height="${thumb.height}" alt="" loading="lazy"></div>` : '<div class="thumb thumb--none" aria-hidden="true"></div>'}
    <div><h3 class="nk-row__title"><a class="person__link" href="/${esc(p.id)}/">${esc(p.name)}</a></h3><p class="nk-row__meta">${esc(meta)}</p></div>
    ${items.length ? `<div class="nk-stat person__score"><b>${esc(scoreText(s))}</b><span>Promise score</span></div>` : '<div></div>'}
  </li>`;
}

function boroughMap(boroughs, mayor) {
  if (!boroughs) return '';
  const paths = Object.entries(boroughs.boroughs).map(([name, d]) => {
    const path = `<path d="${esc(d)}"><title>${esc(name)}</title></path>`;
    return mayor
      ? `<a href="/${esc(mayor.id)}/" aria-label="${esc(`${name}: see ${mayor.name}, ${mayor.office}, who represents all five boroughs`)}">${path}</a>`
      : path;
  }).join('');
  return `<div class="map"><svg viewBox="0 0 ${boroughs.w} ${boroughs.h}" role="group" aria-label="Map of New York City’s five boroughs">${paths}</svg></div>`;
}

export function renderIndex(politicians, { q = '', zip = '', address = '', zips = [], boroughs = null, zctaCd = null, homePeople = null } = {}) {
  const query = String(q).trim().slice(0, 80);
  const mayor = politicians.find((p) => p.seat === 'nyc-mayor');
  let searchResult = '';
  if (query) {
    const found = searchPeople(politicians, query);
    searchResult = `<div class="find-result" role="status">${found.length
      ? `<p class="sub">${found.length === 1 ? 'One person matches' : `${found.length} people match`} “${esc(query)}”:</p><ul class="plain-list">${found.map((p) => `<li><a href="/${esc(p.id)}/">${esc(p.name)}</a>, ${esc(officeLine(p))}</li>`).join('')}</ul>`
      : `<p>No one we track matches “${esc(query)}”. So far we track ${politicians.length} current official${politicians.length === 1 ? '' : 's'}.</p>`}</div>`;
  }

  let zipResult = '';
  if (zip) {
    const r = lookupZip(zip, { zips, politicians, zctaCd });
    zipResult = r.kind === 'invalid'
      ? '<p class="find-result" role="status">Type a 5-digit ZIP code, like 11372.</p>'
      : r.kind === 'outside'
        ? `<p class="find-result" role="status">${esc(r.zip)} isn’t a New York City ZIP code. We only cover New York City so far.</p>`
        : `<div class="find-result" role="status"><p class="sub">${esc(r.zip)} is in New York City. The mayor represents the whole city:</p>${r.people.length || r.house?.length ? `<ul class="plain-list">${[...r.people, ...(r.house || [])].map((p) => `<li><a href="/${esc(p.id)}/">${esc(p.name)}</a>, ${esc(p.office)}</li>`).join('')}</ul>` : '<p>No citywide office is tracked yet.</p>'}<p class="foot">${r.house?.length ? 'The House member is from the Census ZCTA with this number, which often but does not always match a USPS ZIP code. City Council lookup by ZIP is not built yet.' : 'City Council, state and federal lookups by ZIP aren’t built yet.'}</p></div>`;
  } else if (address) {
    zipResult = '<p class="find-result" role="status">Looking up a street address isn’t built yet. Please type your ZIP code instead.</p>';
  }

  const listed = homePeople ?? politicians;

  const body = `<section class="hero"><div class="wrap hero__home">
  <h1 class="display">What did they promise? What got done?</h1>
  <p class="lead">Look up an elected official and see each promise in plain words, where it stands, and the record behind it.</p>
  <form class="name-search" role="search" method="get" action="/" data-name-search>
    <label class="nk-search"><span class="visually-hidden">Search by name</span>${SEARCH_ICON}<input type="search" name="q" id="name-q" value="${esc(query)}" placeholder="Search by name, like Zohran Mamdani" autocomplete="off" spellcheck="false"></label>
    <button type="submit" class="visually-hidden">Search</button>
  </form>
  ${searchResult}
</div></section>
<section class="section alt" id="find"><div class="wrap entry">
  <div class="stack">
    <h2 class="title2">Find yours by ZIP code</h2>
    <p class="sub">Type a New York City ZIP code to see who represents you.</p>
    <form class="zip-form" method="get" action="/#find">
      <div class="nk-field"><label for="zip">ZIP code</label><input id="zip" name="zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" pattern="[0-9]{5}" value="${esc(zip)}"></div>
      <button class="nk-btn nk-btn--primary" type="submit">Look up</button>
    </form>
    ${zipResult}
    <form class="zip-form" method="get" action="/#find">
      <div class="nk-field"><label for="address">Street address</label><input id="address" name="address" autocomplete="street-address" aria-describedby="address-note" value="${esc(String(address).slice(0, 120))}"></div>
      <button class="nk-btn nk-btn--secondary" type="submit">Look up</button>
    </form>
    <p class="foot" id="address-note">Address lookup isn’t built yet, so please use your ZIP code. For now, lookups cover citywide offices only.</p>
  </div>
  <div class="stack">
    <h2 class="title2">Or pick a borough</h2>
    ${boroughMap(boroughs, mayor)}
    <p class="foot">Every borough has the same mayor. Map: NYC Open Data, Borough Boundaries.</p>
  </div>
</div></section>
<section class="section people"><div class="wrap">
  <div class="nk-head"><h2 class="title1">People we track</h2><p>${listed.length === 1 && politicians.length === 1 ? 'One official so far.' : politicians.length > listed.length ? `We track ${politicians.length} current officials: every U.S. senator, House member and delegate, plus New York City’s mayor, citywide officials, borough presidents and Council. Search by name above. Officials whose promises have been sourced are listed here.` : `${listed.length} official${listed.length === 1 ? '' : 's'} so far.`}</p></div>
  <ul class="nk-rows" data-people>${listed.map(personRow).join('')}</ul>
  <p class="foot people__none" data-people-none hidden>No one we track matches that name.</p>
  ${listed.filter((p) => p.photo?.thumb?.credit && p.photo?.thumb?.sourceUrl).map((p) => `<p class="nk-credit">Photo of ${esc(p.name)}: <a href="${esc(p.photo.thumb.sourceUrl)}" rel="noopener">${esc(p.photo.thumb.credit)}</a>.</p>`).join('')}
</div></section>
<section class="section alt"><div class="wrap two">
  <h2 class="title1">How it works</h2>
  <ol class="steps"><li><span>We list what they ran on and what they promised in office, with the source for each.</span></li><li><span>A person checks official records each week and sets a status: Done, Working on it, Stuck, Broken or Not started.</span></li><li><span>The score adds it up the same way for everyone. <a href="/about-the-score/">See how it works</a>.</span></li></ol>
</div></section>`;
  return layout({
    title: `${SITE_NAME}: what they promised and what got done`,
    description: 'Look up an elected official and see each promise in plain words, where it stands, and the sources behind it.',
    body,
    updated: maxDate(politicians.map(lastUpdated)),
    current: '/',
    canonical: `${SITE_ORIGIN}/`,
  });
}

// ---------- tracker ----------

function filterForm(p, f) {
  const opt = (value, label, sel) => `<option value="${esc(value)}"${sel === value ? ' selected' : ''}>${esc(label)}</option>`;
  return `<form class="filters" method="get" action="/${esc(p.id)}/#all" role="search" data-filter-form>
    <div class="filters__q"><label class="nk-search" for="f-q"><span class="visually-hidden">Search promises</span>${SEARCH_ICON}<input id="f-q" name="q" type="search" value="${esc(f.q)}" placeholder="Search, like rent or buses" autocomplete="off" spellcheck="false"></label></div>
    <div class="nk-field"><label for="f-status">Status</label><select id="f-status" name="status">${opt('', 'Any status', f.status)}${STATUSES.map((s) => opt(s, statusLabel(s), f.status)).join('')}</select></div>
    <div class="nk-field"><label for="f-topic">Topic</label><select id="f-topic" name="topic">${opt('', 'All topics', f.topic)}${p.topics.map((t) => opt(t.id, t.label, f.topic)).join('')}</select></div>
    <div class="nk-field"><label for="f-section">Kind</label><select id="f-section" name="section">${opt('', 'Promises and actions', f.section)}${SECTIONS.map((s) => opt(s.id, s.label, f.section)).join('')}</select></div>
    <div class="filters__actions"><button type="submit" class="nk-btn nk-btn--secondary">Apply</button><a class="clear-link" href="/${esc(p.id)}/#all" data-clear>Clear filters</a></div>
  </form>`;
}

function renderItem(item, p, ctx, f) {
  const { byId, advancedBy, followUps } = ctx;
  const topics = item.topics.map((t) => p.topics.find((x) => x.id === t)?.label || t).join(', ');
  const section = SECTIONS.find((s) => s.id === item.section);
  const link = (id) => `<a href="#${esc(id)}">${esc(byId.get(id) ? headline(byId.get(id)) : id)}</a>`;
  const rows = [['Official title', esc(item.title)], ['What happened', esc(item.summary)], ['Why this status', esc(item.rationale)]];
  const dates = [];
  if (item.dates.promised) dates.push(`Promised ${time(item.dates.promised)}`);
  if (item.dates.taken) dates.push(`Taken ${time(item.dates.taken)}`);
  dates.push(`Updated ${time(item.dates.lastUpdated)}`);
  rows.push(['Dates', dates.join('<br>')]);
  if (item.section === 'action' && item.advances?.length) rows.push(['Moves forward', item.advances.map(link).join('<br>')]);
  if (item.relatedTo?.length) rows.push(['From the campaign', item.relatedTo.map(link).join('<br>')]);
  const follow = followUps.get(item.id) || [];
  if (follow.length) rows.push(['Promises in office', follow.map(link).join('<br>')]);
  if (item.section !== 'action') {
    const by = advancedBy.get(item.id) || [];
    rows.push(['Moved forward by', by.length ? by.map(link).join('<br>') : 'No recorded action yet']);
  }
  if (item.history?.length) rows.push(['Status history', item.history.map((h) => `${time(h.date)}: ${esc(statusLabel(h.status))}${h.source ? ` (<a href="${esc(h.source)}" rel="noopener">source</a>)` : ''}`).join('<br>')]);
  rows.push(['Sources', `<ol class="sources">${item.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a> (${esc(s.publisher)}${s.date ? `, ${time(s.date, formatShortDate)}` : ''})</li>`).join('')}</ol>`]);
  const visible = itemMatches(item, p, f);

  return `<li class="item nk-row" id="${esc(item.id)}" data-item data-section="${esc(item.section)}" data-status="${esc(item.status)}" data-topics="${esc(item.topics.join(' '))}" data-search="${esc(searchText(item, p))}"${visible ? '' : ' hidden'}>
      ${statusMark(item.status)}
      <h4 class="nk-row__title"><a class="row-link" href="#${esc(item.id)}">${esc(headline(item))}</a></h4>
      ${item.forYou ? `<p class="nk-row__you"><b>What this means for you:</b> ${esc(item.forYou)}</p>` : ''}
      <p class="nk-row__meta">${esc(section.label)} · ${esc(topics)} · Updated ${time(item.dates.lastUpdated, formatShortDate)}</p>
      <details class="nk-more"><summary>See the details</summary><div class="nk-more__body"><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div></details>
    </li>`;
}

export function countText(shown, total) {
  return shown === total ? `Showing all ${total} items.` : `Showing ${shown} of ${total} items.`;
}

export function sectionCountText(shown, total) {
  const noun = total === 1 ? 'item' : 'items';
  return shown === total ? `${total} ${noun}` : `${shown} of ${total} ${noun}`;
}

/** Two layouts of the same chart; CSS shows one by container width. */
const responsive = (wide, narrow) => `<div class="chart"><div class="chart__wide">${wide}</div><div class="chart__narrow">${narrow}</div></div>`;

function termLine(p, s) {
  const bits = [];
  if (p.termStart) {
    if (s.day != null && s.day < 1) bits.push(`Takes office ${formatDate(p.termStart)}.`);
    else if (p.termEnd && s.day > s.full) bits.push(`In office from ${formatDate(p.termStart)} to ${formatDate(p.termEnd)}.`);
    else bits.push(`In office since ${formatDate(p.termStart)}.${p.termEnd ? ` Today is day ${num(s.day)} of ${num(s.full)} in this term.` : ''}`);
  }
  if (p.reviewedThrough) bits.push(`Checked through ${formatDate(p.reviewedThrough)}.`);
  return bits.join(' ');
}

function header(p, s) {
  const photo = p.photo;
  return `<section class="hero"><div class="wrap hero__grid${photo ? '' : ' hero__grid--solo'}">
  <div class="stack">
    <p class="hero__kicker">${esc(officeLine(p))}</p>
    <h1 class="display">${esc(p.name)}</h1>
    <p class="lead">${esc(termLine(p, s))}</p>
    ${p.termStartSource ? `<p class="foot">Term start: <a href="${esc(p.termStartSource)}" rel="noopener">source</a>.</p>` : ''}
  </div>
  ${photo ? `<figure class="hero__photo"><div class="nk-media"><img src="${esc(photo.src)}"${photo.width ? ` width="${photo.width}" height="${photo.height}"` : ''} alt="${esc(photo.alt || p.name)}" fetchpriority="high"></div>${photo.sourceUrl || photo.credit || photo.caption ? `<figcaption class="nk-credit">${photo.caption ? `${esc(photo.caption)} ` : ''}Photo${photo.sourceUrl ? `: <a href="${esc(photo.sourceUrl)}" rel="noopener">${esc(photo.credit || 'source')}</a>` : photo.credit ? `: ${esc(photo.credit)}` : ''}.</figcaption>` : ''}</figure>` : ''}
</div></section>`;
}

function summaryBlock(p, s) {
  const sb = statusBar(s.counts, { label: 'Campaign and in-office promises by status' });
  const n = (sec) => p.items.filter((i) => i.section === sec).length;
  return `<section class="section alt" aria-labelledby="summary-h"><div class="wrap score-grid">
  <div class="nk-score">
    <p class="nk-score__label">Promise score</p>
    ${s.score == null ? '<p class="nk-score__none">Not enough data yet</p>' : `<p class="nk-score__value">${s.score.toFixed(1)}<small>/ 10</small></p>`}
    <div class="gauge">${gauge(s.score)}</div>
    <a class="nk-link-more" href="/about-the-score/">How the score works</a>
  </div>
  <div class="stack">
    <h2 class="title2" id="summary-h">${s.total} promises. ${s.counts.kept} done, ${s.counts.in_progress} being worked on.</h2>
    <div class="nk-bar">${sb.svg}${sb.legend}</div>
    <div class="stats"><div class="nk-stat"><b>${n('platform')}</b><span>from the campaign</span></div><div class="nk-stat"><b>${n('promise')}</b><span>made in office</span></div><div class="nk-stat"><b>${n('action')}</b><span>actions on record</span></div></div>
  </div>
</div></section>`;
}

function bigPromises(p, byId) {
  const items = (p.featured || []).map((id) => byId.get(id)).filter(Boolean);
  if (!items.length) return '';
  return `<section class="section big" aria-labelledby="big-h"><div class="wrap">
  <div class="nk-head"><h2 class="title1" id="big-h">The big promises</h2><p>What was promised, in plain words, and where each one stands.</p></div>
  <ul class="nk-rows">${items.map((it) => {
    const src = it.sources[it.sources.length - 1];
    return `<li class="nk-row">${statusMark(it.status)}<h3 class="nk-row__title"><a class="row-link" href="#${esc(it.id)}">${esc(headline(it))}</a></h3>${it.forYou ? `<p class="nk-row__you"><b>What this means for you:</b> ${esc(it.forYou)}</p>` : ''}<p class="nk-row__meta">Updated ${time(it.dates.lastUpdated, formatShortDate)} · <a href="${esc(src.url)}" rel="noopener">${esc(src.publisher)}</a></p></li>`;
  }).join('')}</ul>
</div></section>`;
}

function chartsBlock(p, s) {
  const months = monthlyProgress(p);
  const wide = progressOverTime(months); const narrow = progressOverTime(months, { narrow: true });
  const rows = topicRows(p).slice(0, 10);
  const tw = topicBreakdown(rows); const tn = topicBreakdown(rows, { narrow: true });
  const legend = statusBar(s.counts).legend.replace(/<li><i class="sw st-not_started"><\/i>[^<]*<b>\d+<\/b><\/li>/, '');
  const thin = historyIsThin(p);
  return `<section class="section alt" aria-label="Charts"><div class="wrap two">
  <div><div class="nk-head nk-head--tight"><h2 class="title2">Progress so far</h2><p>Promises marked done, being worked on, stuck or broken, by month.</p></div>
  ${responsive(wide.svg, narrow.svg)}${legend}
  <p class="chart-note">${thin
    ? 'The history here is thin. Most promises only have the date of their latest update, so each one counts from that date and the early months look emptier than they were.'
    : 'Each promise counts from the dates its status changed.'}</p>
  <details class="nk-more"><summary>Show the numbers</summary><div class="nk-more__body">${wide.table}</div></details></div>
  <div><div class="nk-head nk-head--tight"><h2 class="title2">By topic</h2><p>The ${rows.length === 10 ? 'ten' : rows.length} topics with the most promises. A promise can have more than one topic.</p></div>
  ${responsive(tw.svg, tn.svg)}
  <details class="nk-more"><summary>Show the numbers</summary><div class="nk-more__body">${tw.table}</div></details></div>
</div></section>`;
}

const termDates = (h) => `${formatShortDate(h.termStart)} – ${formatShortDate(h.termEnd)}`;

/** Score each holder of the seat at the same day of their term; only holders with data get a number. */
export function compareHolders(p, seat, politicians) {
  const day = promiseScore(p).day;
  const byId = new Map(politicians.map((x) => [x.id, x]));
  return seat.holders.map((h) => {
    const pol = h.politicianId ? byId.get(h.politicianId) : null;
    const isSelf = h.politicianId === p.id;
    if (!pol || !pol.items.length) return { holder: h, isSelf, result: null };
    const asOf = isSelf ? p.reviewedThrough : dateOfDay(h.termStart, day);
    if (!isSelf && asOf > pol.reviewedThrough) return { holder: h, isSelf, result: null, note: `Only checked through ${formatDate(pol.reviewedThrough)}.` };
    return { holder: h, isSelf, result: promiseScore(pol, { asOf }) };
  });
}

function compareBlock(p, seat, politicians) {
  if (!seat) return '';
  const rows = compareHolders(p, seat, politicians);
  const day = promiseScore(p).day;
  const sources = [...new Set(seat.holders.map((h) => h.termSource))];
  const cell = (r) => {
    const h = r.holder;
    const res = r.result;
    const body = !res
      ? `<p class="muted">${esc(r.note || NOT_GATHERED)}</p>`
      : `<b class="num cmp__score">${esc(scoreText(res))}${res.score != null ? ' <span class="sub">/ 10</span>' : ''}</b><p class="foot">${res.counts.kept} done, ${res.counts.in_progress} being worked on, ${res.counts.not_started} not started</p>`;
    return `<div><p class="sub">${r.isSelf ? 'Now' : 'Before'}</p><h3 class="title3">${esc(h.name)}</h3><p class="foot">${esc(termDates(h))}</p>${body}</div>`;
  };
  const chartRows = rows.map((r) => ({ name: r.holder.name, score: r.result?.score ?? null, note: r.result ? 'Not enough data yet' : 'Not gathered yet' }));
  return `<section class="section" aria-labelledby="cmp-h"><div class="wrap">
  <div class="nk-head"><h2 class="title1" id="cmp-h">Compared with ${esc(seat.pastLabel || 'earlier holders of this office')}</h2><p>Each score is from day ${num(day)} of that person’s term, counting only promises we’ve checked against sources.</p></div>
  <div class="cmp">${rows.map(cell).join('')}</div>
  <div class="cmp__chart">${responsive(compareChart(chartRows), compareChart(chartRows, { narrow: true }))}</div>
  <p class="chart-note">Term dates: ${sources.map((u) => `<a href="${esc(u)}" rel="noopener">${esc(u.includes('wikipedia.org/wiki/') ? decodeURIComponent(u.split('/wiki/')[1]).replace(/_/g, ' ') + ', Wikipedia' : u)}</a>`).join(', ')}.</p>
</div></section>`;
}

const hostPath = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname).replace(/\/$/, ''); } catch { return u; } };

function channelsBlock(p) {
  const list = p.channels || [];
  if (!list.length) return '';
  const groups = [
    ['office', 'Office'],
    ['campaign', 'Campaign (archived)'],
    [undefined, 'Links'],
  ].map(([g, label]) => [label, list.filter((c) => c.group === g)]).filter(([, l]) => l.length);
  const verified = (l) => [...new Set(l.map((c) => c.verifiedBy))];
  const isArchive = (u) => u.startsWith('https://web.archive.org/');
  return `<section class="section" aria-labelledby="ch-h"><div class="wrap two">
  <div class="nk-head"><h2 class="title2" id="ch-h">Official channels</h2><p>Each link was checked against the page named under its list.</p></div>
  <div class="stack">${groups.map(([label, l]) => `<div class="stack-s"><h3 class="title3">${esc(label)}</h3><ul class="nk-links">${l.map((c) => `<li><span>${esc(c.kind)}</span><a href="${esc(c.url)}" rel="noopener">${esc(c.label)}</a></li>`).join('')}</ul>
    <p class="foot">Checked against ${verified(l).map((u) => `<a href="${esc(u)}" rel="noopener">${esc(isArchive(u) ? 'the archived campaign site' : hostPath(u))}</a>`).join(', ')}.</p></div>`).join('')}</div>
</div></section>`;
}

function fullList(p, f, ctx) {
  const shown = p.items.filter((i) => itemMatches(i, p, f)).length;
  const sortItems = (a, b) => (b.dates.taken || b.dates.promised || b.dates.lastUpdated).localeCompare(a.dates.taken || a.dates.promised || a.dates.lastUpdated) || a.title.localeCompare(b.title);
  const promises = p.items.filter((i) => PROMISE_SECTIONS.has(i.section)).length;
  const actions = p.items.length - promises;
  const sections = SECTIONS.map((s) => {
    const items = p.items.filter((i) => i.section === s.id).sort(sortItems);
    const visible = items.filter((i) => itemMatches(i, p, f)).length;
    const hideBlock = f.section && f.section !== s.id;
    return `<section class="list-block" id="section-${s.id}" data-section-block="${s.id}" aria-labelledby="h-${s.id}"${hideBlock ? ' hidden' : ''}>
      <h3 id="h-${s.id}" class="title3 list-block__h">${esc(s.label)} <span class="list-block__count num" data-section-count>${sectionCountText(visible, items.length)}</span></h3>
      ${items.length ? `<ul class="nk-rows">${items.map((i) => renderItem(i, p, ctx, f)).join('\n')}</ul>` : ''}
      <p class="empty" data-empty${items.length && visible ? ' hidden' : ''}>${items.length ? 'Nothing here matches. Try fewer filters.' : 'Nothing recorded here yet.'}</p>
    </section>`;
  }).join('\n');
  return `<section class="section alt" id="all" aria-labelledby="all-h"><div class="wrap">
  <div class="nk-head"><h2 class="title1" id="all-h">Every promise</h2><p>${promises} promises and ${actions} actions. Search or narrow the list.</p></div>
  ${filterForm(p, f)}
  <p class="result-count" data-result-count role="status" aria-live="polite">${countText(shown, p.items.length)}</p>
  ${sections}
</div></section>`;
}

export function votesDetails(votes) {
  if (!votes?.length) return '';
  const rows = votes.map((v) => `<li><time datetime="${esc(v.date || '')}">${esc(v.date || '')}</time> — ${esc(v.position)}. ${v.question ? `On “${esc(v.question)}.” ` : ''}${v.result ? `${esc(v.result)}. ` : ''}${v.sourceUrl ? `<a href="${esc(v.sourceUrl)}" rel="noopener">Official roll call</a>` : ''}</li>`).join('');
  return `<section class="section" aria-labelledby="votes-h"><div class="wrap">
  <div class="nk-head"><h2 class="title2" id="votes-h">Votes in the 119th Congress</h2><p>How they voted, using the official wording of each roll call.</p></div>
  <details class="nk-more"><summary>See the details</summary><div class="nk-more__body"><ol class="plain-list record-list">${rows}</ol></div></details>
</div></section>`;
}

export function billsDetails(bills) {
  const sponsor = bills?.sponsor || [];
  const cosponsor = bills?.cosponsor || [];
  if (!sponsor.length && !cosponsor.length) return '';
  const row = (b) => `<li><a href="${esc(b.url)}" rel="noopener">${esc(b.title || b.id)}</a>${b.latestActionDate ? ` — latest action ${esc(b.latestActionDate)}` : ''}${b.latestAction ? `: ${esc(b.latestAction)}` : ''}${b.summary ? `<details class="nk-more"><summary>See the details</summary><div class="nk-more__body"><p>${esc(b.summary)}</p><p class="foot">CRS summary${b.summarySource ? `, ${esc(b.summarySource)}` : ''}.</p></div></details>` : ''}</li>`;
  const block = (title, list) => list.length ? `<h3 class="title3">${esc(title)}</h3><ol class="plain-list record-list">${list.map(row).join('')}</ol>` : '';
  return `<section class="section" aria-labelledby="bills-h"><div class="wrap">
  <div class="nk-head"><h2 class="title2" id="bills-h">Bills in the 119th Congress</h2><p>Sponsored and cosponsored legislation, with official titles and CRS summaries when one exists. Nothing is invented.</p></div>
  <details class="nk-more"><summary>See the details</summary><div class="nk-more__body">${block('Sponsored', sponsor)}${block('Cosponsored', cosponsor)}</div></details>
</div></section>`;
}

export function renderTracker(p, f, { seats = [], politicians = [p], votes = [], bills = null } = {}) {
  if (!Array.isArray(p.items)) p = { ...p, items: [] };
  const byId = new Map(p.items.map((i) => [i.id, i]));
  const advancedBy = new Map();
  for (const i of p.items) for (const t of i.advances || []) advancedBy.set(t, [...(advancedBy.get(t) || []), i.id]);
  const followUps = new Map();
  for (const i of p.items) for (const t of i.relatedTo || []) followUps.set(t, [...(followUps.get(t) || []), i.id]);
  const ctx = { byId, advancedBy, followUps };
  const s = promiseScore(p);
  const seat = p.seat ? seats.find((x) => x.id === p.seat) : null;
  const all = politicians.some((x) => x.id === p.id) ? politicians : [p, ...politicians];
  const hasItems = p.items.length > 0;

  const body = [
    header(p, s),
    hasItems ? summaryBlock(p, s) : `<section class="section alt"><div class="wrap"><div class="nk-head"><h2 class="title2">${NOT_SOURCED}</h2><p>When we do, each promise will be listed here in plain words, with its status and the sources behind it.</p></div></div></section>`,
    hasItems ? bigPromises(p, byId) : '',
    hasItems ? chartsBlock(p, s) : '',
    compareBlock(p, seat, all),
    channelsBlock(p),
    votesDetails(votes),
    billsDetails(bills),
    hasItems ? fullList(p, f, ctx) : '',
    `<section class="section"><div class="wrap"><p>How statuses are decided and where the sources come from: <a href="/methodology/">read the method</a>. How the score is worked out: <a href="/about-the-score/">how the score works</a>. <a href="/${esc(p.id)}/data.json">Download this page’s data (JSON)</a>.</p></div></section>`,
  ].join('\n');

  const desc = hasItems
    ? `${p.name}, ${p.office}: ${s.total} promises, ${s.counts.kept} done, ${s.counts.in_progress} being worked on. Promise score ${scoreText(s)}${s.score != null ? ' out of 10' : ''}. Every entry links to its source.`
    : `${p.name}, ${p.office}. ${NOT_SOURCED}`;
  return layout({
    title: `${p.name}: promises and what got done | ${SITE_NAME}`,
    description: desc,
    body,
    updated: lastUpdated(p),
    canonical: `${SITE_ORIGIN}/${p.id}/`,
    og: { title: `${p.name}: what was promised, what got done`, description: desc, url: `${SITE_ORIGIN}/${p.id}/`, ...(hasItems ? { image: `${SITE_ORIGIN}/og/${p.id}.png`, alt: `${p.name}, ${p.office}. Promise score ${scoreText(s)}.` } : { alt: `${p.name}, ${p.office}. ${NOT_SOURCED}` }) },
  });
}

// ---------- about the score ----------

const fix = (n, d = 1) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Worked example from live numbers, as plain sentences. */
export function workedExample(p) {
  const s = promiseScore(p);
  const c = s.counts;
  const lines = [
    `On ${formatDate(s.asOf)}, ${p.name} had ${c.kept} done, ${c.in_progress} being worked on, ${c.stalled} stuck, ${c.broken} broken and ${c.not_started} not started.`,
  ];
  if (s.full) lines.push(`That was day ${num(s.day)} of ${num(s.full)} in the term, so each promise not started yet counts as ${num(s.day)} ÷ ${num(s.full)} = ${fix(s.w, 3)} of a promise.`);
  lines.push(`Points: ${c.kept} × 1 + ${c.in_progress} × ½ = ${fix(s.num)}.`);
  lines.push(`Out of: ${c.kept} + ${c.in_progress} + ${c.stalled} + ${c.broken} + ${fix(s.w, 3)} × ${c.not_started} = ${fix(s.den)}.`);
  lines.push(s.score == null ? 'That is not enough checked promises to give a score yet.' : `Score: 10 × ${fix(s.num)} ÷ ${fix(s.den)} = ${s.score.toFixed(1)} out of 10.`);
  return { s, lines };
}

export function renderAboutScore(politicians) {
  const withData = politicians.filter((p) => p.items.length);
  const examples = withData.map((p) => { const { lines } = workedExample(p); return `<div class="example"><h3 class="title3"><a href="/${esc(p.id)}/">${esc(p.name)}</a></h3><ol class="example__steps">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ol></div>`; }).join('');
  const body = `<section class="hero hero--page"><div class="wrap prose">
  <p class="hero__kicker">How the score works</p>
  <h1 class="title1">One number for how many promises got done</h1>
  <p class="lead">The promise score runs from 0 to 10. It is worked out the same way for everyone, from the statuses shown on each page.</p>
</div></section>
<section class="section"><div class="wrap prose">
  <h2 class="title2">What counts</h2>
  <p>Only promises count: what they ran on, and what they promised once in office. Actions, like a signed order or a new program, don’t count on their own. They already move forward the promise they belong to.</p>
  <h2 class="title2">Points for each promise</h2>
  <ul class="nk-links score-table">
    <li><span>${statusMark('kept')}</span><p>1 point</p></li>
    <li><span>${statusMark('in_progress')}</span><p>½ point</p></li>
    <li><span>${statusMark('stalled')}</span><p>0 points</p></li>
    <li><span>${statusMark('broken')}</span><p>0 points</p></li>
    <li><span>${statusMark('not_started')}</span><p>0 points, and it only partly counts against them early on</p></li>
  </ul>
  <p>The score is the points earned out of the promises that count, times 10. A promise that hasn’t started counts a little on day one and fully by the last day of the term, so a new official isn’t marked down for promises there hasn’t been time to start.</p>
  <h2 class="title2">Worked example, with today’s numbers</h2>
  ${examples || '<p>No one has enough checked promises for an example yet.</p>'}
  <h2 class="title2">When there’s no score</h2>
  <p>If fewer than 5 promises have a status other than Not started, the page says “Not enough data yet” instead of a number.</p>
  <h2 class="title2">Where the statuses come from</h2>
  <p>Only from the published statuses on each page, as of the date the page was last checked. A person sets every status from the sources linked under it. Nothing from the private review queue is counted. The score only changes when the page is checked again. <a href="/methodology/">Read the method</a>.</p>
  <details class="nk-more"><summary>The formula</summary><div class="nk-more__body"><p class="num">score = 10 × (Done + ½ × Working on it) ÷ (Done + Working on it + Stuck + Broken + w × Not started), where w = days in office so far ÷ days in the full term, at most 1. Rounded to one decimal.</p></div></details>
</div></section>`;
  return layout({
    title: `How the promise score works | ${SITE_NAME}`,
    description: 'The promise score runs from 0 to 10 and is worked out the same way for everyone. Here is how, with a worked example from today’s numbers.',
    body,
    updated: maxDate(politicians.map(lastUpdated)),
    current: '/about-the-score/',
    canonical: `${SITE_ORIGIN}/about-the-score/`,
  });
}

// ---------- methodology ----------

export function renderMethodology(politicians) {
  const def = (st, text) => `<li><span>${statusMark(st)}</span><p>${text}</p></li>`;
  const body = `<section class="hero hero--page"><div class="wrap prose">
  <p class="hero__kicker">How this works</p>
  <h1 class="title1">Method and sources</h1>
  <p class="lead">Every status on this site is set by a person, checked against the sources linked under it, and reviewed weekly.</p>
</div></section>
<section class="section"><div class="wrap prose">
  <h2 class="title2">What we track</h2>
  <p>For each person we keep three lists. <strong>From the campaign</strong>: what they said they would do while running. <strong>Promised in office</strong>: commitments made after taking office. <strong>Actions on record</strong>: things that actually happened, such as executive orders, signed laws, votes and new programs. Actions are linked to the promises they move forward.</p>
  <p>Each promise has a short plain-English headline. The official wording, bill or order number, dates and every source are under “See the details”.</p>

  <h2 class="title2">Statuses</h2>
  <p>We are careful. When the evidence is partial, the status is the lower one.</p>
  <ul class="nk-links score-table">
    ${def('kept', 'There is evidence on the record that it has been fully delivered. Partial delivery is not enough.')}
    ${def('in_progress', 'There is evidence of real, partial progress: a bill introduced, a program funded or started, a first phase done.')}
    ${def('stalled', 'Work started but has stopped: a bill stuck in committee, funding withdrawn or delayed, no movement for months.')}
    ${def('broken', 'Used only when there is an explicit reversal or abandonment on the record, such as a public statement dropping the promise or an action that does the opposite.')}
    ${def('not_started', 'We have found no evidence of progress yet. This is where every new item starts.')}
  </ul>
  <p>The promise score adds these up the same way for everyone. <a href="/about-the-score/">How the score works</a>.</p>

  <h2 class="title2">The weekly check</h2>
  <p>Once a week an automated job reads official sources (for example the Mayor’s press releases and executive orders, and City Council records) and matches new documents against the items on each page by keyword. It only <em>suggests</em>: its findings go to a private review queue. It also checks a few of the links on each page and flags any that have stopped working. It never changes a status, an item or a link. A person reads each suggestion, follows the source, and decides whether anything should change.</p>

  <h2 class="title2">How sources are chosen</h2>
  <p>Official sources come first: government sites, press releases, executive orders, and legislative records such as Legistar, Congress.gov and Open States. Campaign platforms are cited from archived copies so the text can’t change later. Major news outlets are used when there is no official source, or to add context. Every source linked here was fetched and read before it was cited.</p>

  <h2 class="title2">Corrections</h2>
  <p>Corrections: see the source links; this page is updated weekly.</p>

  <h2 class="title2">Independence</h2>
  <p>This is an independent project. It is not affiliated with any government, campaign or party, and it applies the same rules to everyone it tracks.</p>
</div></section>`;
  return layout({
    title: `Method and sources | ${SITE_NAME}`,
    description: 'How statuses are defined, how sources are chosen and how the weekly check works.',
    body,
    updated: maxDate(politicians.map(lastUpdated)),
    current: '/methodology/',
    canonical: `${SITE_ORIGIN}/methodology/`,
  });
}

// ---------- 404 ----------

export function renderNotFound(politicians) {
  const body = `<section class="hero hero--page"><div class="wrap prose">
  <p class="hero__kicker">Error 404</p>
  <h1 class="title1">Page not found</h1>
  <p class="lead">There’s nothing at this address. It may have moved, or the link may be mistyped.</p>
  <p><a href="/">Find a person</a> or <a href="/methodology/">read the method</a>.</p>
</div></section>`;
  return layout({ title: `Page not found | ${SITE_NAME}`, body, updated: maxDate(politicians.map(lastUpdated)) });
}
