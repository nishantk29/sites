// Server-side HTML for the public pages. Plain template strings; every interpolated value goes through esc().
// Every page takes the public view from src/visible.js, never a raw data file, so a hidden item cannot leak.
// The top bar and footer are the family's shared markup; everything between them is this site's own
// (public/tokens.css and public/styles.css: Newsreader for headings, Public Sans for text and figures).
// No inline styles or scripts beyond the shared theme script (the CSP forbids them).
import { header as siteHeader, footer as siteFooter, notFound as siteNotFound, THEME_HEAD, EGG_SCRIPT } from '../../../packages/nk-design-system/chrome/chrome.mjs';
import { SECTIONS, esc, formatDate, formatShortDate, statusLabel } from './lib.js';
import { MIN_RULED, PROMISE_SECTIONS, STATUS_ORDER, dayOfTerm, ruleScore, stagedScore, termLength } from './score.js';

export const SITE_NAME = 'Policy Receipts';
export const SITE_ORIGIN = 'https://cityhall.hatethespurs.com';

const time = (iso, fmt = formatDate) => (iso ? `<time datetime="${esc(iso)}">${esc(fmt(iso))}</time>` : '');
const num = (n) => Number(n).toLocaleString('en-US');
const finite = (n) => Number.isFinite(n);
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

// ---------- small pieces ----------

const GLYPH = {
  kept: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5.5" fill="currentColor"/><path class="gl-cut" d="M3.4 6.2 5.2 8 8.7 4.3" stroke-width="1.6" fill="none"/></svg>',
  in_progress: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 1a5 5 0 0 1 0 10z" fill="currentColor"/></svg>',
  stalled: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 6h4" stroke="currentColor" stroke-width="1.6"/></svg>',
  broken: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5.5" fill="currentColor"/><path class="gl-cut" d="m4 4 4 4M8 4 4 8" stroke-width="1.6"/></svg>',
  not_started: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  unknown: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 1.6"/><path d="M4.6 4.9a1.4 1.4 0 1 1 2 1.3c-.4.2-.6.4-.6.8" fill="none" stroke="currentColor" stroke-width="1.1"/><circle cx="6" cy="8.4" r=".7" fill="currentColor"/></svg>',
};

/** Unknown reads the same on every promise, so it is written once here and not in each rule. */
export const UNKNOWN_RULE = 'An AI looked and found no public record that settles it either way.';

/** Status as glyph and word (never colour alone). */
export const statusMark = (status) =>
  `<span class="rc-status" data-s="${esc(status)}">${GLYPH[status] || ''}<span class="visually-hidden">Status: </span>${esc(statusLabel(status))}</span>`;

const NUMBER_PREFIX = /^(?:Emergency\s+)?(?:Executive\s+Order|EO|Int\.?|Intro\.?|Local\s+Law|Res\.?|Resolution|Bill)\s*(?:No\.?\s*)?\d[\d.-]*(?:\s+of\s+\d{4})?\s*(?:[:—–-]\s*)?/i;

/** Plain headline for a row: plainTitle, else the official title without a leading bill or order number. */
export function headline(item) {
  if (item.plainTitle) return item.plainTitle;
  const stripped = item.title.replace(NUMBER_PREFIX, '').trim();
  if (stripped && stripped !== item.title) return stripped.charAt(0).toUpperCase() + stripped.slice(1);
  if (!stripped) {
    const first = (item.summary || '').split(/(?<=[.!?])\s/)[0].trim();
    return first || item.title;
  }
  return item.title;
}

/** "promises", "actions" or "promises and actions", by what the list holds. */
export function listNoun(items) {
  const hasP = items.some((i) => PROMISE_SECTIONS.has(i.section));
  const hasA = items.some((i) => i.section === 'action');
  return hasP && hasA ? 'promises and actions' : hasA ? 'actions' : 'promises';
}

/** "1 promise", "2 promises", "1 promise and 2 actions". */
export function countPhrase(items) {
  const p = items.filter((i) => PROMISE_SECTIONS.has(i.section)).length;
  const a = items.length - p;
  const one = (n, w) => `${num(n)} ${n === 1 ? w : `${w}s`}`;
  return [p ? one(p, 'promise') : '', a ? one(a, 'action') : ''].filter(Boolean).join(' and ') || '0 items';
}

const RECORD_PAGE = {
  'rentguidelinesboard.cityofnewyork.us': 'the Rent Guidelines Board’s page for the order',
  'rules.cityofnewyork.us': 'the City’s rules page for it',
  'legistar.council.nyc.gov': 'the City Council’s page for the bill',
};
const hostOf = (u) => { try { return new URL(u).hostname; } catch { return ''; } };

/** What the program checks for an item, in words, from its criteria. */
export function ruleText(criteria) {
  if (!criteria) return '';
  const p = criteria.params || {};
  const by = criteria.deadline ? ` by ${formatDate(criteria.deadline)}` : '';
  if (criteria.kind === 'exists') {
    const where = RECORD_PAGE[hostOf(criteria.evidenceUrl)] || (criteria.source === 'nycgov-page' ? 'the City’s page for it on nyc.gov' : criteria.source === 'congress-gov-bill' ? 'its record on congress.gov' : 'the official record');
    const label = statusLabel(criteria.whenFound || 'kept');
    const phrase = String(p.phrase || '').replace(/\s+:/g, ':');
    return `${label} while ${where} is live${phrase ? ` and ${criteria.whenFound ? 'says' : 'names'} “${phrase}”` : ''}${by}. If the page goes away or stops ${criteria.whenFound ? 'saying so' : 'naming it'}, this item comes off the site until a person looks.`;
  }
  const cmp = criteria.comparator === 'lte' ? 'at or below' : 'at or above';
  const where = { 'nyc-open-data': 'NYC Open Data', 'ny-open-data': 'New York State Open Data', 'checkbook-nyc': 'Checkbook NYC' }[criteria.source] || 'the official data';
  return `Done when ${String(criteria.metric).replace(/-/g, ' ')} in ${where} is ${cmp} ${num(criteria.threshold)}${by}.`;
}

/** Readable name for a source link. */
export function sourceLabel(u) {
  const url = String(u || '');
  if (url.includes('green-book-mayors')) return 'NYC Green Book, Mayors of the City of New York';
  if (url.includes('legistar.council.nyc.gov')) return 'New York City Council legislation';
  if (url.includes('rentguidelinesboard.')) return 'NYC Rent Guidelines Board';
  if (url.includes('rules.cityofnewyork.us')) return 'NYC Rules';
  if (url.includes('wikipedia.org/wiki/')) return `${decodeURIComponent(url.split('/wiki/')[1]).replace(/_/g, ' ')}, Wikipedia`;
  if (/nyc\.gov\/mayors-office\//.test(url)) return 'Office of the Mayor, nyc.gov';
  try { const x = new URL(url); return (x.hostname.replace(/^www\./, '') + x.pathname).replace(/\/$/, ''); } catch { return url; }
}

/** "Mayor of New York City". */
export const officeLine = (p) => p.office || '';

/** Where the term stands, as one sentence, counted to the day of the last check (never today's clock). */
export function termLine(p) {
  if (!ISO_DAY.test(p.termStart || '')) return '';
  if (p.closed) return `In office from ${formatDate(p.termStart)} to ${formatDate(p.termEnd)}.`;
  const since = `In office since ${formatDate(p.termStart)}.`;
  const day = dayOfTerm(p.termStart, p.lastChecked);
  const full = p.termEnd ? termLength(p.termStart, p.termEnd) : NaN;
  if (!finite(day) || day < 1 || !finite(full)) return since;
  return `${since} The last check fell on day ${num(day)} of ${num(full)} in this term.`;
}

const portrait = (p) => p.photo?.thumb || (p.photo?.src ? p.photo : null);

function ogTags(og, siteName) {
  if (!og) return '';
  const tags = [
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${esc(siteName)}">`,
    `<meta property="og:title" content="${esc(og.title)}">`,
    `<meta property="og:description" content="${esc(og.description)}">`,
    `<meta property="og:url" content="${esc(og.url)}">`,
  ];
  if (og.image) {
    tags.push(`<meta property="og:image" content="${esc(og.image)}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
      `<meta property="og:image:alt" content="${esc(og.alt || '')}">`, '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:image" content="${esc(og.image)}">`);
  } else tags.push('<meta name="twitter:card" content="summary">');
  tags.push(`<meta name="twitter:title" content="${esc(og.title)}">`, `<meta name="twitter:description" content="${esc(og.description)}">`);
  return `${tags.join('\n')}\n`;
}

export function layout({ title, description = '', body, noindex = false, current = '', og = null, canonical = '', name = SITE_NAME, help = { href: '/methodology/', label: 'How items are checked' }, styles = [], modules = [], bodyClass = 'rc', preload = ['/fonts/public-sans-var.woff2', '/fonts/newsreader-var.woff2'] }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}${noindex ? '<meta name="robots" content="noindex">\n' : ''}${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n` : ''}<meta name="color-scheme" content="light dark">
${ogTags(og, name)}${preload.map((h) => `<link rel="preload" href="${h}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/tokens.css">
<link rel="stylesheet" href="/styles.css">
${styles.map((h) => `<link rel="stylesheet" href="${h}">`).join('')}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
${siteHeader({ name, help, current, theme: false, menu: true, settings: { href: '/settings/', label: 'Settings' } })}
<main id="main" tabindex="-1">
${body}
</main>
${siteFooter({ credits: 'promise-tracker' })}${EGG_SCRIPT}
<script src="/app.js" defer></script>${modules.map((h) => `<script type="module" src="${h}"></script>`).join('')}
</body>
</html>`;
}

/** A text page: h1 and lede, then each h2 grouped with its text (the shared .nk-textpage layout). */
function textPage(inner) {
  const [lead, ...groups] = inner.trim().split(/(?=<h2\b)/);
  return `<div class="nk-textpage rc-text">\n${lead}\n${groups.map((g) => `<section class="nk-textpage__section">${g.trim()}</section>`).join('\n')}\n</div>`;
}

// ---------- the ledger ----------

const itemHref = (p, item) => `/${esc(p.id)}/${esc(item.id)}/`;

/** The dated line under a row: the program's check date, or the day an AI set the status. */
function checkedLine(p, item, fmt = formatShortDate) {
  if (p.closed) return `Set by AI, ${time(item.dates.lastUpdated, fmt)}`;
  if (item.basis === 'hand') return `Set by AI on ${time(item.rule.setOn, fmt)}`;
  return `Last checked ${time(item.check.checkedAt, fmt)}`;
}

/** One line per item: title, status, date. Used on the home page. */
function shortRow(p, item) {
  return `<li class="rc-row"><a class="rc-row__link" href="${itemHref(p, item)}"><span class="rc-row__title">${esc(headline(item))}</span><span class="rc-row__meta">${statusMark(item.status)}<span class="rc-row__date">${checkedLine(p, item)}</span></span></a></li>`;
}

/** The full row on a person page: title, status, what it means, the rule and the date. */
function fullRow(p, item) {
  const line = item.forYou || item.summary;
  const rule = p.closed ? '' : item.rule ? `<p class="rc-entry__rule"><b>Counts as done.</b> ${esc(item.rule.kept)}</p>${item.rule.needsState ? `<p class="rc-entry__rule">${esc(item.rule.needsState)}</p>` : ''}` : item.criteria ? `<p class="rc-entry__rule"><b>Rule.</b> ${esc(ruleText(item.criteria))}</p>` : '';
  return `<li class="rc-entry" id="${esc(item.id)}" data-topics="${esc(item.topics.join(' '))}">
  <h3 class="rc-entry__title"><a href="${itemHref(p, item)}">${esc(headline(item))}</a></h3>
  <p class="rc-entry__meta">${statusMark(item.status)}<span class="rc-row__date">${checkedLine(p, item)}</span></p>
  <details class="rc-entry__more"><summary>Details</summary><p class="rc-entry__text">${esc(line)}</p>${rule}</details>
</li>`;
}

/** Find a promise by word or topic. public/app.js shows it and filters the list; without JavaScript it stays hidden. */
function finder(p) {
  const used = new Set(p.items.flatMap((i) => i.topics));
  const topics = (p.topics || []).filter((t) => used.has(t.id));
  return `<form class="rc-find" data-find hidden role="search">
    <div class="nk-field"><label for="find-q">Find by word</label><input id="find-q" type="search" autocomplete="off"></div>
    <div class="nk-field"><label for="find-topic">Topic</label><select id="find-topic"><option value="">All topics</option>${topics.map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}</select></div>
    <p class="rc-fine" data-find-count role="status"></p>
  </form>`;
}

function facts(rows) {
  return `<dl class="rc-facts">${rows.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

/** The score line for a closed record, or '' when there is no score. */
function scoreValue(p) {
  const s = stagedScore(p);
  return s.score == null ? '' : `<span class="num">${s.score.toFixed(1)}</span> out of 10`;
}

const isPromise = (i) => PROMISE_SECTIONS.has(i.section);
const byStatus = (items, st) => items.filter((i) => isPromise(i) && i.status === st);
const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;

function personFacts(p) {
  if (p.closed) {
    const score = scoreValue(p);
    return facts([
      ['On file', esc(countPhrase(p.items))],
      score ? ['Score at the end of the term', score] : null,
      ['Record closed', time(p.termEnd)],
    ]);
  }
  const s = ruleScore(p.items);
  const checked = p.items.filter((i) => i.basis === 'checked').length;
  const hand = p.items.length - checked;
  return facts([
    ['Shown', esc(countPhrase(p.items))],
    s.score == null ? null : ['Score', `<span class="num">${s.score.toFixed(1)}</span> out of 10`],
    checked ? ['Checked by program', `${num(checked)}, last on ${time(p.lastChecked, formatShortDate)}`] : null,
    hand ? ['Set by AI', `${num(hand)}, each dated`] : null,
    ['Held back', p.heldBack ? `${num(p.heldBack)} with no written rule yet` : 'None'],
  ]);
}

/** Promises by status: the count for every status, zero included, each linked to its list on the person page. */
function tally(p) {
  const rows = STATUS_ORDER.map((st) => `<li><a href="/${esc(p.id)}/#s-${st}">${statusMark(st)}<b class="num">${num(byStatus(p.items, st).length)}</b></a></li>`);
  return `<nav class="rc-tally" aria-label="Promises by status"><ul>${rows.join('')}</ul></nav>`;
}

// ---------- the picture ----------

const WALL_COLS = 12;
const CELL = 40;

/** One block per promise, coloured by where it stands. A picture only: the status list beside it says the same thing in
    words and opens each list. */
function wall(p) {
  const promises = STATUS_ORDER.flatMap((st) => byStatus(p.items, st));
  if (!promises.length) return '';
  const rows = Math.ceil(promises.length / WALL_COLS);
  const label = `${plural(promises.length, 'block', 'blocks')}, one for each promise: ${STATUS_ORDER.map((st) => `${byStatus(p.items, st).length} ${statusLabel(st).toLowerCase()}`).join(', ')}.`;
  const block = (i, n) => {
    const x = (n % WALL_COLS) * CELL + 2;
    const y = Math.floor(n / WALL_COLS) * CELL + 2;
    return `<g data-s="${esc(i.status)}"><rect class="rc-wall__lip" x="${x}" y="${y + 6}" width="35" height="30" rx="8"/><rect class="rc-wall__face" x="${x}" y="${y}" width="35" height="30" rx="8"/><rect class="rc-wall__shine" x="${x + 5}" y="${y + 4}" width="25" height="5" rx="2.5"/></g>`;
  };
  return `<svg class="rc-wall" viewBox="0 0 ${WALL_COLS * CELL} ${rows * CELL + 2}" width="${WALL_COLS * CELL}" height="${rows * CELL + 2}" role="img" aria-label="${esc(label)}">${promises.map(block).join('')}</svg><p class="rc-caption">${plural(promises.length, 'promise', 'promises')}, one block each</p>`;
}

function identity(p, { tag = 'h2', link = false } = {}) {
  const ph = portrait(p);
  const name = link ? `<a href="/${esc(p.id)}/">${esc(p.name)}</a>` : esc(p.name);
  return `<div class="rc-who">${ph ? `<span class="rc-who__photo"><img src="${esc(ph.src)}" width="${Number(ph.width) || 640}" height="${Number(ph.height) || 800}" alt="" decoding="async"></span>` : ''}<div class="rc-who__text"><${tag} class="rc-who__name">${name}</${tag}><p class="rc-who__office">${esc(officeLine(p))}</p></div></div>`;
}

// ---------- home ----------

function openRecord(p, how = '') {
  const byId = new Map(p.items.map((i) => [i.id, i]));
  const big = (p.featured || []).map((id) => byId.get(id)).filter(Boolean);
  const rows = (big.length ? big : p.items).map((i) => shortRow(p, i)).join('');
  return `<section class="rc-section" aria-labelledby="rec-${esc(p.id)}"><div class="wrap rc-split">
  <div class="rc-split__side">
    ${identity(p, { link: true }).replace('class="rc-who__name"', `class="rc-who__name" id="rec-${esc(p.id)}"`)}
    <p class="rc-note">${esc(termLine(p))}</p>
    ${personFacts(p)}
    ${how ? `<p class="rc-note">${esc(how)}</p>` : ''}
  </div>
  <div class="rc-split__main">
    ${big.length ? `<h2 class="rc-h2" id="big-${esc(p.id)}">The biggest campaign promises</h2>
    <ol class="rc-ledger" aria-labelledby="big-${esc(p.id)}">${rows}</ol>` : `<ol class="rc-ledger">${rows}</ol>`}
  </div>
</div></section>`;
}

const scoreBlock = (score) => `<p class="rc-score"><b class="num">${score.toFixed(1)}</b> out of 10</p>
    <p class="rc-fine">A done promise counts 1, one being worked on half. <a href="/methodology/#score">How the score works</a></p>`;

/** The first screen: the picture of the record, what it is, and the way into all of it. */
function hero(p, h1, lede) {
  const score = ruleScore(p.items).score;
  const promises = p.items.filter(isPromise);
  return `<section class="rc-hero"><div class="wrap rc-hero__in">
  <div class="rc-hero__art">${wall(p)}</div>
  <div class="rc-hero__words">
    <h1 class="rc-h1">${esc(h1)}</h1>
    ${score == null ? '' : scoreBlock(score)}
    <p class="rc-lede">${esc(lede)}</p>
    <p class="rc-hero__go"><a class="nk-btn nk-btn--primary" href="/${esc(p.id)}/">Read all ${esc(plural(promises.length, 'promise', 'promises'))}</a></p>
  </div>
  <div class="rc-hero__tally">${promises.length ? tally(p) : ''}</div>
</div></section>`;
}

function closedRecords(list) {
  if (!list.length) return '';
  const row = (p) => {
    const score = scoreValue(p);
    return `<li class="rc-row"><a class="rc-row__link" href="/${esc(p.id)}/"><span class="rc-row__title">${esc(p.name)}</span><span class="rc-row__meta"><span>${esc(officeLine(p))}, ${esc(p.termStart.slice(0, 4))} to ${esc(p.termEnd.slice(0, 4))}</span>${score ? `<span class="rc-row__date">${score}</span>` : ''}</span></a></li>`;
  };
  return `<section class="rc-section" aria-labelledby="closed-h"><div class="wrap rc-split">
  <div class="rc-split__side"><h2 class="rc-h2" id="closed-h">Closed records</h2><p class="rc-note">Terms that have ended. These statuses were set by AI from the linked sources when each term ended. Nothing rechecks them.</p></div>
  <div class="rc-split__main"><ol class="rc-ledger">${list.map(row).join('')}</ol></div>
</div></section>`;
}

/** people: the public view (src/visible.js). */
export function renderIndex(people) {
  const open = people.filter((p) => !p.closed);
  const closed = people.filter((p) => p.closed);
  const lead = open[0];
  const role = lead ? `${(lead.office || '').split(' of ')[0]} ${lead.name.split(' ').pop()}` : '';
  const h1 = lead ? `${role}’s promises, checked against the record` : 'Public promises, checked against the record';
  const checked = lead ? lead.items.filter((i) => i.basis === 'checked').length : 0;
  const hand = lead ? lead.items.length - checked : 0;
  const how = lead ? [
    checked ? `A program rechecks ${num(checked)} of them against the public record${lead.lastChecked ? ` and last ran on ${formatDate(lead.lastChecked)}` : ''}.` : '',
    hand ? `An AI set the status of the other ${num(hand)} from the record each rule names, and each page gives the date.` : '',
  ].filter(Boolean).join(' ') : '';
  const lede = lead
    ? `${countPhrase(lead.items)} by ${lead.name}, each with a written rule and its sources.`
    : 'Nothing is listed right now. An item appears here once it has a written rule.';
  const held = open.reduce((n, p) => n + p.heldBack, 0);
  const top = lead ? hero(lead, h1, lede) : `<section class="rc-mast"><div class="wrap">
  <h1 class="rc-h1">${esc(h1)}</h1>
  <p class="rc-lede">${esc(lede)}</p>
</div></section>`;
  const body = `${top}
${open.map((p) => openRecord(p, p === lead ? how : '')).join('\n')}
${held ? `<section class="rc-section" aria-labelledby="held-h"><div class="wrap rc-split">
  <div class="rc-split__side"><h2 class="rc-h2" id="held-h">What is held back</h2></div>
  <div class="rc-split__main rc-prose"><p>${num(held)} more items are on file, mostly announcements and smaller actions. They are not shown because nobody has written a rule for them yet. Each one comes back when it has a rule.</p><p><a href="/methodology/">How items are checked</a></p></div>
</div></section>` : ''}
${closedRecords(closed)}`;
  const description = lead ? personDescription(lead) : 'Public promises, checked against the record.';
  return layout({ title: `${SITE_NAME}: ${h1}`, description, body, current: '/', canonical: `${SITE_ORIGIN}/`, og: lead ? { title: h1, description, url: `${SITE_ORIGIN}/`, image: `${SITE_ORIGIN}/og/${lead.id}.png`, alt: `${lead.name}, ${lead.office}.` } : null });
}

// ---------- one person ----------

export function personDescription(p) {
  if (p.closed) {
    const s = stagedScore(p);
    return `${p.name}, ${p.office}, ${p.termStart.slice(0, 4)} to ${p.termEnd.slice(0, 4)}. ${countPhrase(p.items)} on file${s.score == null ? '' : `, scored ${s.score.toFixed(1)} out of 10 at the end of the term`}. A closed record.`;
  }
  const s = ruleScore(p.items);
  const tallyText = s.counted ? ` ${STATUS_ORDER.filter((st) => s.counts[st]).map((st) => `${s.counts[st]} ${statusLabel(st).toLowerCase()}`).join(', ')}.` : '';
  return `${p.name}, ${p.office}. ${countPhrase(p.items)}, each with a written rule.${tallyText}${s.score == null ? '' : ` Score ${s.score.toFixed(1)} out of 10.`}`;
}

export function renderPerson(p) {
  const notice = p.closed
    ? `<p class="rc-notice"><b>This record is closed.</b> The term ended on ${esc(formatDate(p.termEnd))}. The statuses were set by AI from the linked sources at that point, and nothing rechecks them. <a href="/methodology/#closed">How closed records are scored</a></p>`
    : p.heldBack ? `<p class="rc-notice"><b>${num(p.heldBack)} more are held back.</b> They are on file for ${esc(p.name)} but have no written rule yet, so they are not shown. <a href="/methodology/#held">Why</a></p>` : '';
  const group = (id, label, items) => (items.length
    ? `<section class="rc-group" data-g="${id}" aria-labelledby="${id}"><h2 class="rc-h2" id="${id}">${esc(label)} <span class="rc-count num">${items.length}</span></h2><ol class="rc-entries">${items.map((i) => fullRow(p, i)).join('\n')}</ol></section>` : '');
  const groups = p.closed
    ? SECTIONS.map((s) => group(`g-${s.id}`, s.label, p.items.filter((i) => i.section === s.id))).join('\n')
    : [...STATUS_ORDER.map((st) => group(`s-${st}`, `Promises: ${statusLabel(st).toLowerCase()}`, byStatus(p.items, st))),
      group('g-action', 'Orders and other actions', p.items.filter((i) => !isPromise(i)))].join('\n');
  const ph = portrait(p);
  const promisesShown = !p.closed && p.items.some(isPromise);
  const score = p.closed ? null : ruleScore(p.items).score;
  const body = `<section class="rc-hero rc-hero--person"><div class="wrap rc-hero__in">
  <div class="rc-hero__art">${promisesShown ? wall(p) : ''}</div>
  <div class="rc-hero__words">
    <p class="rc-back"><a href="/">Home</a></p>
    ${identity(p, { tag: 'h1' })}
    ${score == null ? '' : scoreBlock(score)}
    <p class="rc-note">${esc(termLine(p))}</p>
  </div>
  <div class="rc-hero__tally">${promisesShown ? tally(p) : ''}</div>
</div></section>
<section class="rc-section"><div class="wrap rc-split">
  <div class="rc-split__side">
    ${personFacts(p)}
    ${notice}
    <p class="rc-fine"><a href="/${esc(p.id)}/data.json">This page as data (JSON)</a></p>
    ${p.termStartSource ? `<p class="rc-fine">Term dates: <a href="${esc(p.termStartSource)}" rel="noopener">${esc(sourceLabel(p.termStartSource))}</a></p>` : ''}
    ${ph && (ph.credit || ph.sourceUrl) ? `<p class="rc-fine">Photo: ${ph.sourceUrl ? `<a href="${esc(ph.sourceUrl)}" rel="noopener">${esc(ph.credit || 'source')}</a>` : esc(ph.credit)}</p>` : ''}
  </div>
  <div class="rc-split__main">${finder(p)}<div class="rc-groups">${groups}</div></div>
</div></section>`;
  const description = personDescription(p);
  return layout({
    title: `${p.name}: ${listNoun(p.items)} on the record | ${SITE_NAME}`,
    description,
    body,
    canonical: `${SITE_ORIGIN}/${p.id}/`,
    og: { title: `${p.name}: ${listNoun(p.items)} on the record`, description, url: `${SITE_ORIGIN}/${p.id}/`, image: `${SITE_ORIGIN}/og/${p.id}.png`, alt: `${p.name}, ${p.office}.` },
  });
}

// ---------- one item ----------

// Source titles are quoted from the publisher; a long dash in one is shown as a colon, the way the rest of the site is written.
const plainDash = (text) => String(text || '').replace(/\s*[\u2014\u2013]\s*/g, ': ');
const sourceList = (item) => `<ol class="rc-sources">${item.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(plainDash(s.title))}</a><span class="rc-sources__by">${esc(s.publisher)}${s.date ? `, ${time(s.date, formatShortDate)}` : ''}</span></li>`).join('')}</ol>`;

export function renderItemPage(p, item) {
  const section = SECTIONS.find((s) => s.id === item.section);
  const topics = item.topics.map((t) => (p.topics || []).find((x) => x.id === t)?.label || t).join(', ');
  const open = !p.closed;
  const hand = item.basis === 'hand';
  const dates = [
    item.dates.promised ? ['Promised', time(item.dates.promised)] : null,
    item.dates.taken ? ['Action taken', time(item.dates.taken)] : null,
    !open ? ['Status set', time(item.dates.lastUpdated)] : hand ? ['Set by AI', time(item.rule.setOn)] : ['Last checked', time(item.check.checkedAt)],
  ];
  const checkedBy = open && !hand ? `<p class="rc-fine">A program rechecks this. ${esc(ruleText(item.criteria))} Checked against <a href="${esc(item.check.url)}" rel="noopener">${esc(sourceLabel(item.check.url))}</a></p>` : '';
  const rule = !open
    ? `<div class="rc-rule"><h2 class="rc-h3">A closed record</h2><p>This status was set by AI from the sources listed on this page when the term ended on ${esc(formatDate(p.termEnd))}. Nothing rechecks it.</p></div>`
    : item.rule
      ? `<div class="rc-rule"><h2 class="rc-h3">The rule</h2>
      <dl class="rc-rulelist">${STATUS_ORDER.map((st) => `<div${st === item.status ? ' class="is-now"' : ''}><dt>${statusMark(st)}${st === item.status ? '<span class="rc-now">Where it stands</span>' : ''}</dt><dd>${esc(st === 'unknown' ? UNKNOWN_RULE : item.rule[st])}</dd></div>`).join('')}</dl>
      ${item.rule.needsState ? `<p class="rc-rule__state">${esc(item.rule.needsState)}</p>` : ''}
      <p class="rc-fine">The record that decides it: <a href="${esc(item.rule.source.url)}" rel="noopener">${esc(plainDash(item.rule.source.title))}</a></p>
      ${hand ? `<p class="rc-fine">An AI read that record and set this status on ${time(item.rule.setOn)}. No program rechecks it.</p>` : checkedBy}</div>`
      : `<div class="rc-rule"><h2 class="rc-h3">The rule</h2><p>${esc(ruleText(item.criteria))}</p><p class="rc-fine">Checked against <a href="${esc(item.check.url)}" rel="noopener">${esc(sourceLabel(item.check.url))}</a></p></div>`;
  const moves = (item.advancesTitles || []).length
    ? `<h2 class="rc-h3">The promise this moves forward</h2><ul class="rc-plain">${item.advancesTitles.map((t) => `<li>${t.shown ? `<a href="/${esc(p.id)}/${esc(t.id)}/">${esc(t.title)}</a>` : esc(t.title)}</li>`).join('')}</ul>${item.advancesTitles.some((t) => !t.shown) ? '<p class="rc-fine">A promise listed without a link has no written rule yet, so it has no status here.</p>' : ''}` : '';
  const body = `<section class="rc-mast rc-mast--item" data-s="${esc(item.status)}"><div class="wrap">
  <p class="rc-back"><a href="/${esc(p.id)}/#${esc(item.id)}">${esc(p.name)}</a></p>
  <p class="rc-kicker">${esc(section ? section.label : '')}${topics ? ` · ${esc(topics)}` : ''}</p>
  <h1 class="rc-h1 rc-h1--item">${esc(headline(item))}</h1>
  <p class="rc-entry__meta">${statusMark(item.status)}<span class="rc-row__date">${checkedLine(p, item, formatDate)}</span></p>
</div></section>
<section class="rc-section"><div class="wrap rc-split rc-split--item">
  <div class="rc-split__main rc-prose">
    <p class="rc-lede">${esc(item.summary)}</p>
    ${item.forYou ? `<h2 class="rc-h3">${p.closed ? 'What it meant for you' : 'What this means for you'}</h2><p>${esc(item.forYou)}</p>` : ''}
    ${item.rationale ? `<h2 class="rc-h3">Why this status</h2><p>${esc(item.rationale)}</p>` : ''}
    ${moves}
    <h2 class="rc-h3" id="sources">Sources</h2>
    ${item.sources.length ? sourceList(item) : '<p>No source is linked yet.</p>'}
  </div>
  <div class="rc-split__side">
    ${rule}
    ${facts([['Official title', esc(item.title)], ...dates])}
  </div>
</div></section>`;
  return layout({
    title: `${headline(item)}: ${p.name} | ${SITE_NAME}`,
    description: item.summary,
    body,
    canonical: `${SITE_ORIGIN}/${p.id}/${item.id}/`,
    og: { title: `${headline(item)}: ${p.name}`, description: item.summary, url: `${SITE_ORIGIN}/${p.id}/${item.id}/`, image: `${SITE_ORIGIN}/og/${p.id}.png`, alt: `${p.name}, ${p.office}.` },
  });
}

// ---------- how items are checked ----------

export function renderMethodology(people) {
  const open = people.filter((p) => !p.closed);
  const closed = people.filter((p) => p.closed);
  const all = open.flatMap((p) => p.items);
  const shown = all.length;
  const checked = all.filter((i) => i.basis === 'checked').length;
  const hand = shown - checked;
  const held = open.reduce((n, p) => n + p.heldBack, 0);
  const last = open.map((p) => p.lastChecked).filter(Boolean).sort()[0];
  const scores = open.map((p) => [p, ruleScore(p.items)]);
  const def = (st, text) => `<li><span>${statusMark(st)}</span><p>${text}</p></li>`;
  const credit = (st, text) => `<li><span>${statusMark(st)}</span><p>${text}</p></li>`;
  const body = textPage(`<h1>How items are checked</h1>
  <p class="nk-textpage__lede">An item is on this site only when a rule written in advance says what each status would take and names the public record that decides it. ${last ? `The program that rechecks records last ran on ${time(last)}.` : ''}</p>

  <h2 id="shown">What is shown</h2>
  <p>Today ${num(shown)} ${shown === 1 ? 'item has' : 'items have'} a written rule. A program rechecks ${num(checked)} of them. An AI set the status of the other ${num(hand)}.</p>
  <p>The rule is printed on the item’s page. It says what counts as Done, Working on it, Stuck, Broken and Not started, and links the record that decides it: a City Council bill, an executive order, a Rent Guidelines Board order, a City rule, a budget document, a City dataset or a state bill.</p>
  <p>Some promises cannot be kept by the City alone, because they need a state law, state money or a vote of the MTA board. The rule says so on those items.</p>

  <h2 id="check">Checked by program</h2>
  <p>Where the deciding record is a page that either says a thing or does not, a small program reads it. An executive order is Done while the City’s page for it is live and names the order. The rent freeze is Done while the Rent Guidelines Board’s order shows 0% for one-year leases. The program uses no AI and no paid service.</p>
  <p>These items say “Last checked” with the date of the last run. If the program cannot reach a source, it saves nothing, so a failed run never moves a date forward. If a source is reached and no longer agrees with the published status, the item comes off the site until a person looks.</p>

  <h2 id="hand">Set by AI</h2>
  <p>Most rules need the record to be read: whether a budget line went up, whether a bill is still in committee, whether a program opened. For these an AI read the record the rule names, set the status, and wrote down the date. The page says “Set by AI on” with that date, and no program rechecks it.</p>
  <p>A status set by AI can be wrong or out of date. The date tells you how old the reading is, and the linked sources let you check it.</p>

  <h2 id="statuses">Statuses</h2>
  <p>Each rule spells these out for its own promise. In general:</p>
  <ul class="nk-links score-table">
    ${def('kept', 'The record shows the promise was delivered in full.')}
    ${def('in_progress', 'The record shows a real step, and the promise is not yet delivered.')}
    ${def('stalled', 'A record names something blocking the promise, such as the State saying no. Finding no news is not enough.')}
    ${def('broken', 'The record shows the opposite was done, or the pledge was dropped.')}
    ${def('not_started', 'A record shows the work has not begun.')}
    ${def('unknown', 'An AI looked and found no record that settles it either way.')}
  </ul>

  <h2 id="score">The score</h2>
  <p>The score counts promises only. Executive orders and other actions are left out.</p>
  <ul class="nk-links score-table">
    ${credit('kept', '1 point')}
    ${credit('in_progress', 'Half a point')}
    ${credit('stalled', '0')}
    ${credit('broken', '0')}
    ${credit('not_started', '0')}
    ${credit('unknown', 'Left out')}
  </ul>
  <p>Add the points, divide by the number of promises counted, and multiply by 10. Every promise counts the same, except that one marked Unknown is left out. No score is shown until at least ${MIN_RULED} promises have a rule.</p>
  ${scores.filter(([, sc]) => sc.score != null).map(([p, sc]) => `<p>For ${esc(p.name)} today: ${STATUS_ORDER.map((st) => `${num(sc.counts[st])} ${esc(statusLabel(st).toLowerCase())}`).join(', ')}. That is ${num(sc.counts.kept)} plus half of ${num(sc.counts.in_progress)}, over ${num(sc.counted)} promises, times 10, which gives <b class="num">${sc.score.toFixed(1)}</b>.</p>`).join('')}
  <p>The score includes statuses set by AI, so it is only as current as those readings. A promise that is half done and one that has barely started both earn half a point.</p>

  <h2 id="held">What is held back</h2>
  <p>${held ? `${num(held)} more items are on file without a rule, mostly announcements and smaller actions.` : 'Nothing is held back right now.'} They are not shown and do not count toward the score. An item returns when someone writes a rule for it.</p>
${closed.length ? `
  <h2 id="closed">Closed records</h2>
  <p>${closed.map((p) => `<a href="/${esc(p.id)}/">${esc(p.name)}</a>`).join(' and ')} ${closed.length === 1 ? 'is a closed record' : 'are closed records'}. A closed record covers a term that has ended. Its statuses were set by AI when the term ended, and nothing rechecks them.</p>
` : ''}
  <h2 id="sources">Sources</h2>
  <p>Rules point at official records: nyc.gov, the City Council’s legislation pages, the Rent Guidelines Board, NYC Rules, NYC Open Data, City budget documents and state bill records. Campaign platforms are cited from archived copies so the text cannot change later. Where the City has published nothing that settles it, a status can rest on a news report, and the item’s page lists that report.</p>

  <h2 id="corrections">Corrections</h2>
  <p>Every item links to its sources. If a status is wrong, the fix is a change to the data file with a new date.</p>

  <h2 id="about">Who runs this</h2>
  <p>This is an independent project. It is not affiliated with any government, campaign or party. <a href="/credits/">Photo and type credits</a></p>`);
  return layout({ title: `How items are checked | ${SITE_NAME}`, description: 'What is shown on Policy Receipts, the rule behind each item, which items a program rechecks, which are set by AI, and how the score is worked out.', body, current: '/methodology/', canonical: `${SITE_ORIGIN}/methodology/` });
}

// ---------- settings ----------

/** site: the name, styles and help link of the site this page belongs to (the guide passes its own). */
export function renderSettings(site = {}) {
  const name = site.name || SITE_NAME;
  const opt = (value, label, hint) => `<label class="rc-choice"><input type="radio" name="appearance" value="${value}"${value === 'auto' ? ' checked' : ''} data-appearance><span class="rc-choice__text"><span class="rc-choice__label">${label}</span><span class="rc-choice__hint">${hint}</span></span></label>`;
  const size = (value, label, hint) => `<label class="rc-choice"><input type="radio" name="text" data-text-choice="${value}"${value === 'standard' ? ' checked' : ''}><span class="rc-choice__text"><span class="rc-choice__label">${label}</span><span class="rc-choice__hint">${hint}</span></span></label>`;
  const body = textPage(`<h1>Settings</h1>
  <p class="nk-textpage__lede">Two settings, kept on this device.</p>
  <h2 id="appearance">Appearance</h2>
  <form class="rc-choices" data-appearance-form>
    <fieldset><legend class="visually-hidden">Appearance</legend>
    ${opt('auto', 'Automatic', 'Follows your device.')}
    ${opt('light', 'Light', 'Always light.')}
    ${opt('dark', 'Dark', 'Always dark.')}
    </fieldset>
  </form>
  <h2 id="text-size">Text size</h2>
  <form class="rc-choices">
    <fieldset><legend class="visually-hidden">Text size</legend>
    ${size('standard', 'Standard', 'The size your device uses.')}
    ${size('large', 'Large', 'A little bigger.')}
    ${size('largest', 'Largest', 'Bigger still.')}
    </fieldset>
  </form>
  <p class="rc-fine" data-appearance-note>Changing this needs JavaScript. Without it the site follows your device.</p>`);
  return layout({ ...site, title: `Settings | ${name}`, description: `Choose light, dark or automatic appearance for ${name}.`, body: (site.nav || '') + body, current: '/settings/', canonical: `${SITE_ORIGIN}/settings/` });
}

// ---------- credits ----------

export function renderCredits(people) {
  const photos = people.map((p) => [p, portrait(p)]).filter(([, ph]) => ph && ph.src);
  const items = photos.map(([p, ph]) => `<li><img src="${esc(ph.src)}" alt="" width="${Number(ph.width) || 640}" height="${Number(ph.height) || 800}" loading="lazy"><p>${esc(p.name)}. ${ph.sourceUrl ? `<a href="${esc(ph.sourceUrl)}" rel="noopener">${esc(ph.credit || 'Source')}</a>` : esc(ph.credit || '')}</p></li>`).join('');
  const body = textPage(`<h1>Credits</h1>
  <p class="nk-textpage__lede">Every photo here has a named author and a public licence. No photos were generated.</p>
  <h2>Photos</h2>
  ${items ? `<ul class="rc-credits">${items}</ul>` : '<p>No photos are in use.</p>'}
  <h2>Type</h2>
  <p>Headings are set in <a href="https://github.com/productiontype/Newsreader" rel="noopener">Newsreader</a> by Production Type. Text and figures are set in <a href="https://github.com/uswds/public-sans" rel="noopener">Public Sans</a> by the United States Web Design System. Both are used under the SIL Open Font License 1.1.</p>
  <h2>Records</h2>
  <p>Executive orders and press releases come from the Office of the Mayor at nyc.gov. Bills come from the City Council’s legislation pages, rent orders from the Rent Guidelines Board and proposed rules from NYC Rules. Each item links to the pages it rests on.</p>`);
  return layout({ title: `Credits | ${SITE_NAME}`, description: 'Photo, type and data credits for Policy Receipts.', body, current: '/credits/', canonical: `${SITE_ORIGIN}/credits/` });
}

// ---------- 404 ----------

export function renderNotFound(site = {}) {
  const name = site.name || SITE_NAME;
  return layout({ ...site, title: `Page not found | ${name}`, body: (site.nav || '') + siteNotFound({ name }).replace(/^<main\b[^>]*class="([^"]*)">/, '<div class="$1 rc-404 rc-text">').replace(/<\/main>$/, '</div>'), noindex: true });
}

export { STATUS_ORDER };
