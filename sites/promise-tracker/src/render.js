// Server-side HTML rendering. Plain template strings; every interpolated
// value goes through esc(). Markup follows the approved redesign mockups and
// the shared design system classes in public/ds/ (nk-*). Site-only layout
// lives in public/styles.css. No inline styles (the CSP forbids them).
import { header as siteHeader, footer as siteFooter, search as siteSearch, notFound as siteNotFound , THEME_HEAD, EGG_SCRIPT } from '../../../packages/nk-design-system/chrome/chrome.mjs';
import { SECTIONS, STATUSES, esc, formatDate, formatShortDate, isoDay, lastUpdated, maxDate, statusLabel } from './lib.js';
import { LIST_STEP, hasFilters, itemMatches, searchText } from './filters.js';
import { ACTION_WEIGHT_SHARE_CAP, MIN_REVIEWED, PROMISE_SECTIONS, SCOPE_WEIGHT, STAGE_CREDIT, STAGE_LABEL, STATUS_LABEL, STATUS_ORDER, dateOfDay, dayOfTerm, inferredStage, promiseScore, stagedScore, termLength } from './score.js';
import { historyIsThin, monthlyProgress, progressOverTime, scoreBar, statusBar, topicBreakdown, topicRows } from './charts.js';

export const SITE_NAME = 'Policy Receipts';
export const SITE_ORIGIN = 'https://receipts.hatethespurs.com';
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

/** The shared search field (packages/nk-design-system) as a block inside a form the caller owns. */
export const searchRow = (opts) => siteSearch(opts).replace(/^<form class="nk-search" role="search"[^>]*>/, '<div class="nk-search">').replace(/<\/form>$/, '</div>');

/** A text page (help, credits, about, methodology): h1 and lede, then each h2 grouped with its text so a heading sits close to
 *  what it introduces and sections sit a gap apart (the shared .nk-textpage layout). */
export function textPage(inner, { cls = '' } = {}) {
  const [lead, ...groups] = inner.trim().split(/(?=<h2\b)/);
  return `<main id="main" class="nk-textpage${cls ? ` ${cls}` : ''}" tabindex="-1">\n${lead}\n${groups.map((g) => `<section class="nk-textpage__section">${g.trim()}</section>`).join('\n')}\n</main>`;
}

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

export function ogTags(og) {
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

export function layout({ title, description = '', body, noindex = false, current = '', og = null, canonical = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}${noindex ? '<meta name="robots" content="noindex">\n' : ''}${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n` : ''}<meta name="color-scheme" content="light dark">
${ogTags(og)}<link rel="preload" href="/ds/fonts/geist-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/styles.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${siteHeader({ name: SITE_NAME, help: { href: '/methodology/', label: 'Method, sources and FAQ' }, current })}
${body.startsWith('<main') ? body : `<main id="main" tabindex="-1">\n${body}\n</main>`}
${siteFooter({ credits: 'promise-tracker' })}${EGG_SCRIPT}
<script src="/app.js" defer></script>
</body>
</html>`;
}

/** "Mayor of New York City" plus chamber / district / state when given. */
export function officeLine(p) {
  const bits = [p.office];
  const slug = String(p.chamber || '');
  const titleCase = (x) => String(x).replace(/-/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
  if (p.borough) { if (!new RegExp(titleCase(p.borough), 'i').test(p.office || '')) bits.push(titleCase(p.borough)); }
  else if (p.district && p.state && (p.district === 'AL' || /^\d+$/.test(String(p.district)))) {
    bits.push(p.district === 'AL' ? `${p.state} at large` : `${p.state}-${p.district}`);
  } else if (p.district && p.state) {
    bits.push(p.district, p.state);
  } else if (p.state && !slug.startsWith('nyc-') && p.seat !== 'nyc-mayor' && !(p.office || '').includes(p.state)) bits.push(p.state);
  else if (slug && !/^(senate|house|nyc-)/.test(slug) && !(p.office || '').includes(slug)) bits.push(p.chamber);
  return bits.filter(Boolean).join(', ');
}

const scoreText = (s) => (s.score == null ? 'Not enough data yet' : s.score.toFixed(1));

// ---------- home (src/home.js) ----------

export { renderIndex, searchPeople, lookupZip, parseHomeQuery } from './home.js';

// ---------- tracker ----------

const today = () => isoDay(Date.now());
const finite = (n) => Number.isFinite(n);
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** Where a person's term stands on a given day: 'before', 'during' or 'after'. */
export function termPhase(p, on) {
  if (!p.termStart) return 'during';
  if (on < p.termStart) return 'before';
  if (p.termEnd && on > p.termEnd) return 'after';
  return 'during';
}

/** Readable name for a term-date source. */
export function sourceLabel(u) {
  const url = String(u || '');
  if (url.includes('green-book-mayors')) return 'NYC Green Book, Mayors of the City of New York';
  if (url.includes('wikipedia.org/wiki/')) return `${decodeURIComponent(url.split('/wiki/')[1]).replace(/_/g, ' ')}, Wikipedia`;
  if (/nyc\.gov\/mayors-office\//.test(url)) return 'Office of the Mayor, nyc.gov';
  if (/nyc\.gov\/assets\/home\/downloads\/pdf\/schedules\/mayors_monthly_schedule_/.test(url)) return 'Mayor’s public schedule, nyc.gov (PDF)';
  return hostPath(url);
}

const hostPath = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname).replace(/\/$/, ''); } catch { return u; } };

function chipHref(p, f, status) {
  const sp = new URLSearchParams();
  for (const k of ['q', 'topic', 'section']) if (f[k]) sp.set(k, f[k]);
  if (status) sp.set('status', status);
  const qs = sp.toString();
  return `/${p.id}/${qs ? `?${qs}` : ''}#all`;
}

/** A closed disclosure row: title and a short teaser on one 52px line; the content opens on tap. */
function disc({ id, title, teaser = '', body, open = false, cls = '' }) {
  return `<details class="disc${cls ? ` ${cls}` : ''}"${id ? ` id="${esc(id)}"` : ''}${open ? ' open' : ''}><summary class="disc__sum"><span class="disc__t">${esc(title)}</span>${teaser ? `<span class="disc__s">${esc(teaser)}</span>` : ''}</summary><div class="disc__body">${body}</div></details>`;
}

function filterForm(p, f) {
  const opt = (value, label, sel) => `<option value="${esc(value)}"${sel === value ? ' selected' : ''}>${esc(label)}</option>`;
  const statuses = STATUSES.filter((s) => p.items.some((i) => i.status === s));
  const topics = p.topics.filter((t) => p.items.some((i) => i.topics.includes(t.id)));
  const sections = SECTIONS.filter((s) => p.items.some((i) => i.section === s.id));
  const chips = `<div class="filters__status"><span class="visually-hidden" id="f-status-l">Status</span><ul class="nk-filters" role="group" aria-labelledby="f-status-l"><li><a href="${esc(chipHref(p, f, ''))}" data-chip="" ${f.status ? '' : 'aria-current="true"'}>All <span class="num">${p.items.length}</span></a></li>${statuses.map((st) => `<li><a href="${esc(chipHref(p, f, st))}" data-chip="${esc(st)}" ${f.status === st ? 'aria-current="true"' : ''}>${esc(statusLabel(st))} <span class="num">${p.items.filter((i) => i.status === st).length}</span></a></li>`).join('')}</ul><input type="hidden" name="status" value="${esc(f.status)}"></div>`;
  const topicLabel = f.topic ? (p.topics.find((t) => t.id === f.topic)?.label || f.topic) : '';
  const sectionLabel = f.section ? (SECTIONS.find((x) => x.id === f.section)?.label || f.section) : '';
  const applied = [f.q ? `“${f.q}”` : '', topicLabel, sectionLabel].filter(Boolean);
  const teaser = applied.length ? applied.join(' · ') : `${topics.length ? `${topics.length} topics` : 'Search'}${sections.length > 1 ? ', by type' : ''}`;
  const fields = `<div class="filters__q">${searchRow({ id: 'f-q', label: 'Search', placeholder: 'Like rent or buses', value: f.q })}</div>
    <div class="nk-field"><label for="f-topic">Topic</label><select id="f-topic" name="topic">${opt('', 'All topics', f.topic)}${topics.map((t) => opt(t.id, t.label, f.topic)).join('')}</select></div>
    ${sections.length > 1 ? `<div class="nk-field"><label for="f-section">Type</label><select id="f-section" name="section">${opt('', 'Everything', f.section)}${sections.map((s) => opt(s.id, s.label, f.section)).join('')}</select></div>` : '<input type="hidden" name="section" value="">'}
    <div class="filters__actions"><button type="submit" class="nk-btn nk-btn--secondary" data-apply>Apply filters</button><a class="clear-link" href="/${esc(p.id)}/#all" data-clear${hasFilters(f) ? '' : ' hidden'}>Clear filters</a></div>`;
  return `<form class="filters" method="get" action="/${esc(p.id)}/#all" role="search" data-filter-form>
    ${chips}
    ${disc({ id: 'filters', title: 'Search and filter', teaser, body: `<div class="filters__fields">${fields}</div>`, open: applied.length > 0, cls: 'disc--filters' })}
  </form>`;
}

/** The stage an item counts at today, with its share of credit. */
function stageInfo(item, ctx) {
  const row = ctx.stages.get(item.id);
  if (row) return { stage: row.stage, credit: row.credit };
  const stage = item.status === 'broken' ? 'none' : (item.stage && STAGE_CREDIT[item.stage] != null ? item.stage : inferredStage(item.status));
  return { stage, credit: item.status === 'broken' ? 0 : STAGE_CREDIT[stage] };
}

/** Detail rows for an item. link(id) renders a link to another item. */
function detailRows(item, p, ctx, link) {
  const { advancedBy, followUps } = ctx;
  const st = stageInfo(item, ctx);
  const rows = [['Official title', esc(item.title)], ['What happened', esc(item.summary)], ['Why this status', esc(item.rationale)]];
  rows.push(['Score stage', `${esc(STAGE_LABEL[st.stage])}, counts for ${Math.round(st.credit * 100)}%`]);
  const dates = [];
  if (item.dates.promised) dates.push(`Promised ${time(item.dates.promised)}`);
  if (item.dates.taken) dates.push(`Action taken ${time(item.dates.taken)}`);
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
  if (item.history?.length) rows.push(['Status history', item.history.map((h) => `${time(h.date)}: ${esc(statusLabel(h.status))}${h.source ? ` (<a href="${esc(h.source)}" rel="noopener">${esc(sourceLabel(h.source))}</a>)` : ''}`).join('<br>')]);
  return rows;
}

const sourceList = (item) => `<ol class="sources">${item.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a> (${esc(s.publisher)}${s.date ? `, ${time(s.date, formatShortDate)}` : ''})</li>`).join('')}</ol>`;
const youLabel = (ctx) => (ctx.ended ? 'What it meant for you' : 'What this means for you');
const itemHref = (p, item) => `/${esc(p.id)}/${esc(item.id)}/`;

/** One promise as a compact row: title, status and a one-line summary; the rest opens on tap. */
function compactRow({ status, title, line, body }) {
  return `<details class="item-d"><summary class="item-d__sum"><span class="item-d__title">${esc(title)}</span><span class="item-d__line">${statusMark(status)}${line ? `<span class="item-d__text">${esc(line)}</span>` : ''}</span></summary><div class="item-d__body">${body}</div></details>`;
}

function renderItem(item, p, ctx, f, over = false) {
  const topics = item.topics.map((t) => p.topics.find((x) => x.id === t)?.label || t).join(', ');
  const link = (id) => `<a href="#${esc(id)}">${esc(ctx.byId.get(id) ? headline(ctx.byId.get(id)) : id)}</a>`;
  const rows = detailRows(item, p, ctx, link);
  rows.push(['Sources', sourceList(item)]);
  const visible = itemMatches(item, p, f) && !over;
  const body = `${item.forYou ? `<p class="nk-row__you"><b>${youLabel(ctx)}:</b> ${esc(item.forYou)}</p>` : ''}
      <p class="nk-row__meta">${topics ? `${esc(topics)} · ` : ''}Updated ${time(item.dates.lastUpdated, formatShortDate)}</p>
      <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      <p><a class="row-link" href="${itemHref(p, item)}">Open the full page</a></p>`;
  return `<li class="item nk-row item-row" id="${esc(item.id)}" data-item data-section="${esc(item.section)}" data-status="${esc(item.status)}" data-topics="${esc(item.topics.join(' '))}" data-search="${esc(searchText(item, p))}"${visible ? '' : ' hidden'}>
      ${compactRow({ status: item.status, title: headline(item), line: item.forYou || item.summary, body })}
    </li>`;
}

/** "promises", "actions" or "promises and actions", by what the list holds. */
export function listNoun(items) {
  const hasP = items.some((i) => PROMISE_SECTIONS.has(i.section));
  const hasA = items.some((i) => i.section === 'action');
  return hasP && hasA ? 'promises and actions' : hasA ? 'actions' : 'promises';
}

/** "1 promise", "2 promises". */
export function nOf(n, word) {
  return `${n.toLocaleString('en-US')} ${n === 1 ? word : `${word}s`}`;
}

/** "Showing 15 of 165 promises": rows on screen against the whole list. matches adds how many pass the filters when more than the screen shows. */
export function countText(shown, total, noun = 'promises', matches = shown) {
  const word = total === 1 ? noun.replace(/s$/, '') : noun;
  if (shown === total) return total === 1 ? `Showing the 1 ${word}.` : `Showing all ${total} ${word}.`;
  return `Showing ${shown} of ${total} ${word}.${matches > shown && matches < total ? ` ${matches} match.` : ''}`;
}

export function sectionCountText(shown, total) {
  return shown === total ? `${total}` : `${shown} of ${total}`;
}

/** The person's term as one line, tied to the date it was checked. */
export function termLine(p, on = today()) {
  if (!ISO_DAY.test(p.termStart || '')) return p.reviewedThrough ? `Checked through ${formatDate(p.reviewedThrough)}.` : '';
  const phase = termPhase(p, on);
  if (phase === 'before') return `Takes office ${formatDate(p.termStart)}.`;
  if (phase === 'after') {
    const checked = p.reviewedThrough && p.reviewedThrough < p.termEnd ? ` Checked through ${formatDate(p.reviewedThrough)}.` : '';
    return `In office from ${formatDate(p.termStart)} to ${formatDate(p.termEnd)}.${checked}`;
  }
  const asOf = p.reviewedThrough || on;
  const day = dayOfTerm(p.termStart, asOf);
  const full = p.termEnd ? termLength(p.termStart, p.termEnd) : NaN;
  const since = `In office since ${formatDate(p.termStart)}.`;
  if (!finite(day) || day < 1 || !finite(full)) return p.reviewedThrough ? `${since} Checked through ${formatDate(p.reviewedThrough)}.` : since;
  return p.reviewedThrough
    ? `${since} Checked through ${formatDate(p.reviewedThrough)}, day ${num(day)} of ${num(full)} in this term.`
    : `${since} Today is day ${num(day)} of ${num(full)} in this term.`;
}

// A small portrait beside the name, not a big photo: the page is about the record. People with no sourced
// promises get one line saying so here, instead of a whole empty section.
function photoCredit(p) {
  const photo = p.photo?.thumb || (p.photo?.src ? p.photo : null);
  return photo && (photo.sourceUrl || photo.credit)
    ? `<p class="foot">Photo${photo.sourceUrl ? `: <a href="${esc(photo.sourceUrl)}" rel="noopener">${esc(photo.credit || 'source')}</a>` : `: ${esc(photo.credit)}`}.</p>`
    : '';
}

// Name, office, the score and one sentence on what it means. The term line, term-date source and photo credit sit behind "Score and term".
function header(p, on, { unsourced = false, s = null, score = null, ended = false } = {}) {
  const photo = p.photo?.thumb || (p.photo?.src ? p.photo : null);
  const scored = !unsourced && s && score;
  return `<section class="hero"><div class="wrap hero__grid hero__grid--solo">
  <div class="stack">
    <div class="hero__who">${photo ? `<span class="hero__portrait"><img src="${esc(photo.src)}"${photo.width ? ` width="${photo.width}" height="${photo.height}"` : ''} alt="" fetchpriority="high"></span>` : ''}<h1 class="display">${esc(p.name)}</h1></div>
    <p class="hero__kicker">${esc(officeLine(p))}</p>
    ${scored ? `<div class="hero__score"><p class="hero__score-v">${score.score == null ? '<span class="hero__score-none">Not enough data yet</span>' : `<b class="num">${score.score.toFixed(1)}</b><small>/ 10</small>`}</p><p class="hero__score-t"><span class="hero__score-l">Promise score</span> ${esc(countsSentence(s.counts, s.total, { ended }))}</p></div>` : `<p class="lead">${esc(termLine(p, on))}</p>`}
    ${unsourced ? `<p class="hero__note"><b>Not scored yet.</b> ${NOT_SOURCED} <a href="/methodology/">How promises are sourced</a></p>` : ''}
    ${scored ? '' : `${termSource(p)}${photoCredit(p)}`}
  </div>
</div></section>`;
}

const termSource = (p) => (p.termStartSource ? `<p class="foot term-source">Term dates: <a href="${esc(p.termStartSource)}" rel="noopener">${esc(sourceLabel(p.termStartSource))}</a></p>` : '');

const STATUS_RANK = (st) => { const i = STATUS_ORDER.indexOf(st); return i < 0 ? 99 : i; };
const PRESENT = { kept: 'done', in_progress: 'being worked on', stalled: 'stuck', broken: 'broken', not_started: 'not started' };
const PAST = { kept: ['was done', 'were done'], in_progress: ['was being worked on', 'were being worked on'], stalled: ['was stuck', 'were stuck'], broken: ['was broken', 'were broken'], not_started: ['hadn’t started', 'hadn’t started'] };
const joinList = (parts) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);

/** "83 promises: 4 done, 55 being worked on and 24 not started." Zero counts are left out. */
export function countsSentence(counts, total, { ended = false } = {}) {
  const noun = total === 1 ? 'promise' : 'promises';
  const present = STATUS_ORDER.filter((s) => counts[s]);
  if (!present.length) return `${total} ${noun}.`;
  if (ended) return `${total} ${noun}. When the term ended, ${joinList(present.map((s) => `${counts[s]} ${PAST[s][counts[s] === 1 ? 0 : 1]}`))}.`;
  return `${total} ${noun}: ${joinList(present.map((s) => `${counts[s]} ${PRESENT[s]}`))}.`;
}

/** Where the record comes from, as one sentence. */
function mixSentence(p) {
  const n = (sec) => p.items.filter((i) => i.section === sec).length;
  const parts = [];
  if (n('platform')) parts.push(`${n('platform')} from the campaign`);
  if (n('promise')) parts.push(`${n('promise')} made in office`);
  const a = n('action');
  const head = parts.length ? `${joinList(parts)}` : '';
  if (!a) return head ? `${head.charAt(0).toUpperCase()}${head.slice(1)}.` : '';
  const acts = `${a} ${a === 1 ? 'action' : 'actions'} on record`;
  return head ? `${head.charAt(0).toUpperCase()}${head.slice(1)}, plus ${acts}.` : `${acts.charAt(0).toUpperCase()}${acts.slice(1)}.`;
}

/** Day line under the score. */
function scoreDayLine(p, ended) {
  if (!p.termStart || !p.reviewedThrough) return p.reviewedThrough ? `Checked through ${formatDate(p.reviewedThrough)}` : '';
  const day = dayOfTerm(p.termStart, p.reviewedThrough);
  const full = p.termEnd ? termLength(p.termStart, p.termEnd) : NaN;
  if (ended && p.reviewedThrough >= p.termEnd) return 'Scored over the whole term';
  if (!finite(day) || day < 1) return '';
  return finite(full) ? `Scored at day ${num(day)} of ${num(full)}` : `Scored at day ${num(day)}`;
}

function scoreDisc(p, s, score, ended, on) {
  const sb = statusBar(s.counts, { label: 'Campaign and in-office promises by status' });
  const dayLine = scoreDayLine(p, ended);
  const mix = mixSentence(p);
  const term = termLine(p, on);
  const day = dayLine && !/^Checked through/.test(dayLine) ? dayLine : '';
  const body = `<div class="score-grid">
  <div class="nk-score">
    <p class="nk-score__label">Promise score</p>
    ${score.score == null ? '<p class="nk-score__none">Not enough data yet</p>' : `<p class="nk-score__value">${score.score.toFixed(1)}<small>/ 10</small></p>`}
    <div class="score-bar">${scoreBar(score.score)}</div>
    ${dayLine ? `<p class="foot">${esc(dayLine)}.</p>` : ''}
    <a class="nk-link-more" href="/about-the-score/">How the score works</a>
  </div>
  <div class="stack">
    <h2 class="title3" id="summary-h">${esc(countsSentence(s.counts, s.total, { ended }))}</h2>
    <div class="nk-bar">${sb.svg}${sb.legend}</div>
    ${mix ? `<p class="muted">${esc(mix)}</p>` : ''}
  </div>
</div>
<div class="stack-s">${term ? `<p>${esc(term)}</p>` : ''}${termSource(p)}${photoCredit(p)}</div>`;
  return disc({ id: 'score', title: 'Score and term', teaser: `${score.score == null ? 'Not enough data yet' : `${score.score.toFixed(1)} out of 10`}${day ? ` · ${day.replace(/^Scored at /, '')}` : ''}`, body });
}

const BIG_SHOWN = 4;

function bigPromises(p, ctx) {
  const items = (p.featured || []).map((id) => ctx.byId.get(id)).filter(Boolean);
  if (!items.length) return '';
  const li = (it) => {
    const src = it.sources[it.sources.length - 1];
    const body = `${it.forYou ? `<p class="nk-row__you"><b>${youLabel(ctx)}:</b> ${esc(it.forYou)}</p>` : ''}<p class="nk-row__meta">Updated ${time(it.dates.lastUpdated, formatShortDate)}${src ? ` · <a href="${esc(src.url)}" rel="noopener">${esc(src.publisher)}</a>` : ''}</p><p><a class="row-link" href="${itemHref(p, it)}">Open the full page</a></p>`;
    return `<li class="nk-row item-row">${compactRow({ status: it.status, title: headline(it), line: it.forYou || it.summary, body })}</li>`;
  };
  const rest = items.slice(BIG_SHOWN);
  return `<section class="section big" aria-labelledby="big-h"><div class="wrap">
  <div class="nk-head nk-head--tight"><h2 class="title2" id="big-h">The big promises</h2><p>Where each one stands. Tap one to open it.</p></div>
  <ul class="nk-rows big__grid">${items.slice(0, BIG_SHOWN).map(li).join('')}</ul>
  ${rest.length ? disc({ id: 'big-more', title: `${rest.length} more big ${rest.length === 1 ? 'promise' : 'promises'}`, teaser: '', body: `<ul class="nk-rows big__grid">${rest.map(li).join('')}</ul>`, cls: 'disc--flush' }) : ''}
</div></section>`;
}

const tableRegion = (label, table) => `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(label)}">${table}</div>`;

function progressDisc(p, s, ended) {
  const months = monthlyProgress(p);
  const progressLabel = 'Promises by status at the end of each month';
  const prog = progressOverTime(months, { label: progressLabel });
  const legend = statusBar({ ...s.counts, not_started: 0 }).legend;
  const thin = historyIsThin(p);
  const body = `<p class="muted">How many promises were done, being worked on, stuck or broken at the end of each month.</p>
  ${months.length ? `${prog.svg}${legend}` : '<p class="muted">No months checked yet.</p>'}
  <p class="chart-note">${thin
    ? 'The history here is thin. Most promises only have the date of their latest update, so each one counts from that date and the early months look emptier than they were.'
    : 'Each promise counts from the dates its status changed.'}</p>
  ${months.length ? `<details class="nk-more"><summary>Show the numbers</summary><div class="nk-more__body">${tableRegion(progressLabel, prog.table)}</div></details>` : ''}`;
  const teaser = months.length ? `${months.length} ${months.length === 1 ? 'month' : 'months'} checked` : 'No months checked yet';
  return disc({ id: 'progress', title: ended ? 'Progress over the term' : 'Progress over time', teaser, body });
}

function topicDisc(p) {
  const all = topicRows(p);
  if (!all.length) return '';
  const rows = all.slice(0, 10);
  const topicLabel = 'Promises by topic and status';
  const topic = topicBreakdown(rows, { label: topicLabel });
  const body = `<p class="muted">Promises by topic, the largest first. A promise can have more than one topic.</p>${topic.svg}<details class="nk-more"><summary>Show the numbers</summary><div class="nk-more__body">${tableRegion(topicLabel, topic.table)}</div></details>`;
  return disc({ id: 'topics', title: 'By topic', teaser: `${all.length} topics, most: ${all[0].label}`, body });
}

/** Singular role noun from a seat's pastLabel: "past mayors" -> "mayor". */
function roleNoun(seat) {
  const m = /^(?:past|previous|earlier|other)\s+([a-z]+?)s?$/i.exec(seat.pastLabel || '');
  return m ? m[1].toLowerCase() : 'holder';
}

/** Tag for a seat holder, from their term dates against today. */
export function holderTag(h, seat, on = today()) {
  const noun = roleNoun(seat);
  const phase = termPhase(h, on);
  if (noun === 'holder') return phase === 'before' ? 'Takes office next' : phase === 'after' ? 'Held this seat before' : 'In office now';
  const cap = noun.charAt(0).toUpperCase() + noun.slice(1);
  return phase === 'before' ? `Incoming ${noun}` : phase === 'after' ? `Former ${noun}` : `${cap} now`;
}

/**
 * Every holder with checked promises, scored on one rule: at day D of their
 * term (D is the day this page's record was checked through), or at their own
 * latest checked day when they haven't reached day D.
 */
export function compareHolders(p, seat, politicians, { on = today() } = {}) {
  const day = p.termStart && p.reviewedThrough ? dayOfTerm(p.termStart, p.reviewedThrough) : NaN;
  const byId = new Map(politicians.map((x) => [x.id, x]));
  const rows = [];
  for (const h of seat.holders) {
    const pol = h.politicianId === p.id ? p : (h.politicianId ? byId.get(h.politicianId) : null);
    if (!pol || !pol.items?.length || !pol.reviewedThrough || !h.termStart) continue;
    const own = Math.min(dayOfTerm(h.termStart, pol.reviewedThrough), h.termEnd ? termLength(h.termStart, h.termEnd) : Infinity);
    if (!finite(own) || own < 1) continue;
    const at = finite(day) ? Math.min(day, own) : own;
    const result = stagedScore(pol, { asOf: dateOfDay(h.termStart, at) });
    const whole = h.termEnd && pol.reviewedThrough >= h.termEnd ? stagedScore(pol, { asOf: h.termEnd }) : null;
    rows.push({ holder: h, isSelf: h.politicianId === p.id, day: at, short: finite(day) && own < day, result, whole, phase: termPhase(h, on) });
  }
  return { day, rows };
}

/** "past mayors" on the newest holder's page; "other mayors" once a later holder is listed too. */
function compareLabel(p, seat) {
  const label = seat.pastLabel || 'earlier holders of this office';
  const later = seat.holders.some((h) => h.politicianId !== p.id && h.termStart > p.termStart);
  return later ? label.replace(/^(past|previous|earlier) /, 'other ') : label;
}

const years = (h) => `<time datetime="${esc(h.termStart)}">${esc(formatShortDate(h.termStart))}</time> to ${h.termEnd ? `<time datetime="${esc(h.termEnd)}">${esc(formatShortDate(h.termEnd))}</time>` : 'now'}`;

function compareBlock(p, seat, politicians, on) {
  if (!seat) return '';
  const { day, rows } = compareHolders(p, seat, politicians, { on });
  if (!finite(day) || day < 1 || rows.filter((r) => r.result.score != null).length < 2) return '';
  const row = (r) => {
    const h = r.holder;
    const tag = `${holderTag(h, seat, on)}${r.isSelf ? ' (this page)' : ''}`;
    const name = r.isSelf ? esc(h.name) : `<a href="/${esc(h.politicianId)}/">${esc(h.name)}</a>`;
    const score = r.result.score == null ? '<b class="cmp__val">Not enough data yet</b>' : `<b class="cmp__val num">${r.result.score.toFixed(1)}</b> <span class="sub">/ 10</span>`;
    const second = r.short
      ? `${h.name} hasn’t reached day ${num(day)} yet. ${r.phase === 'during' && h.termEnd ? `The term runs to ${formatDate(h.termEnd)}.` : ''}`.trim()
      : r.whole ? `Whole term: ${r.whole.score == null ? 'not enough data yet' : `${r.whole.score.toFixed(1)} / 10`}.`
        : h.termEnd ? `The term runs to ${formatDate(h.termEnd)}.` : '';
    return `<li class="cmp__row">
      <div class="cmp__who"><p class="sub cmp__tag">${esc(tag)}</p><h3 class="title3">${name}</h3><p class="foot">${years(h)}</p></div>
      <div class="cmp__bar">${scoreBar(r.result.score)}</div>
      <div class="cmp__score"><p>${score}</p><p class="foot">At day ${num(r.day)}. ${esc(second)}</p></div>
    </li>`;
  };
  const sources = [...new Set(seat.holders.map((h) => h.termSource).filter(Boolean))];
  const body = `<h2 class="visually-hidden" id="cmp-h">Compared with ${esc(compareLabel(p, seat))}</h2><p class="muted">Everyone is scored at day ${num(day)} of their term, the day this page is checked through. Anyone who hasn’t reached that day yet is scored at their latest checked day.</p><ol class="cmp">${rows.map(row).join('')}</ol>${sources.length ? `<p class="chart-note">Term dates: ${sources.map((u) => `<a href="${esc(u)}" rel="noopener">${esc(sourceLabel(u))}</a>`).join(', ')}.</p>` : ''}`;
  return disc({ id: 'compare', title: `Compared with ${compareLabel(p, seat)}`, teaser: `${rows.length} people at day ${num(day)}`, body });
}

function channelsBlock(p) {
  const list = p.channels || [];
  if (!list.length) return '';
  const groups = [
    ['office', 'Office'],
    ['campaign', 'Campaign (archived)'],
    [undefined, 'Links'],
  ].map(([g, label]) => [label, list.filter((c) => c.group === g)]).filter(([, l]) => l.length);
  const verified = (l) => [...new Set(l.map((c) => c.verifiedBy).filter(Boolean))];
  const isArchive = (u) => u.startsWith('https://web.archive.org/');
  const body = `<h2 class="visually-hidden" id="ch-h">Official channels</h2><p class="muted">Each link was checked against the page named under its list.</p><div class="stack">${groups.map(([label, l]) => `<div class="stack-s"><h3 class="title3">${esc(label)}</h3><ul class="nk-links">${l.map((c) => `<li><span>${esc(c.kind)}</span><a href="${esc(c.url)}" rel="noopener">${esc(c.label)}</a></li>`).join('')}</ul>
    ${verified(l).length ? `<p class="foot">Checked against ${verified(l).map((u) => `<a href="${esc(u)}" rel="noopener">${esc(isArchive(u) ? 'the archived campaign site' : sourceLabel(u))}</a>`).join(', ')}.</p>` : ''}</div>`).join('')}</div>`;
  return disc({ id: 'channels', title: 'Official channels', teaser: `${list.length} ${list.length === 1 ? 'link' : 'links'}`, body });
}

function showAllHref(p, f, sectionId) {
  const sp = new URLSearchParams();
  for (const k of ['q', 'topic', 'status', 'section']) if (f[k]) sp.set(k, f[k]);
  sp.set('show', 'all');
  return `/${p.id}/?${sp}#section-${sectionId}`;
}

function fullList(p, f, ctx) {
  const matched = p.items.filter((i) => itemMatches(i, p, f)).length;
  let shown = 0;
  const rank = (i) => (i.status === 'not_started' ? 1 : 0);
  const sortItems = (a, b) => rank(a) - rank(b) || STATUS_RANK(a.status) - STATUS_RANK(b.status) || (b.dates.taken || b.dates.promised || b.dates.lastUpdated).localeCompare(a.dates.taken || a.dates.promised || a.dates.lastUpdated) || a.title.localeCompare(b.title);
  const noun = listNoun(p.items);
  const collapseNS = !f.status && !f.q && !f.all;
  const sections = SECTIONS.map((s) => {
    const items = p.items.filter((i) => i.section === s.id).sort(sortItems);
    if (!items.length) return '';
    const matching = items.filter((i) => itemMatches(i, p, f));
    const visible = matching.length;
    const hideBlock = (f.section && f.section !== s.id) || !visible;
    // Rows done or underway come first; "Not started" rows wait behind their own button. A long section shows its first rows and a Show more link; the rest stay in the page, hidden.
    const active = collapseNS ? matching.filter((i) => i.status !== 'not_started') : matching;
    const parked = collapseNS ? matching.filter((i) => i.status === 'not_started') : [];
    const over = new Set([...(f.all ? [] : active.slice(LIST_STEP)), ...parked].map((i) => i.id));
    shown += matching.length - over.size;
    const more = [
      active.length > LIST_STEP && !f.all ? `<a class="nk-btn nk-btn--secondary" href="${esc(showAllHref(p, f, s.id))}" data-more>Show ${Math.min(LIST_STEP, active.length - LIST_STEP)} more</a>` : '',
      parked.length ? `<a class="nk-btn nk-btn--secondary" href="${esc(showAllHref(p, f, s.id))}" data-ns>Show ${parked.length} not started</a>` : '',
    ].filter(Boolean);
    const moreHtml = more.length ? `<p class="list-more">${more.join('')}</p>` : '';
    return `<section class="list-block" id="section-${s.id}" data-section-block="${s.id}" aria-labelledby="h-${s.id}"${hideBlock ? ' hidden' : ''}>
      <h3 id="h-${s.id}" class="title3 list-block__h">${esc(s.label)} <span class="list-block__count num" data-section-count>${sectionCountText(visible, items.length)}</span></h3>
      <ul class="nk-rows">${items.map((i) => renderItem(i, p, ctx, f, over.has(i.id))).join('\n')}</ul>
      ${moreHtml}
    </section>`;
  }).join('\n');
  const intro = noun === 'promises and actions'
    ? `${nOf(p.items.filter((i) => PROMISE_SECTIONS.has(i.section)).length, 'promise')} and ${nOf(p.items.filter((i) => i.section === 'action').length, 'action')}.`
    : 'Search the list or filter it by status and topic.';
  return `<section class="section alt" id="all" aria-labelledby="all-h"><div class="wrap">
  <div class="nk-head nk-head--tight"><h2 class="title2" id="all-h">${noun === 'promises and actions' ? 'Every promise and action' : 'Every promise'}</h2><p>${intro}</p></div>
  ${filterForm(p, f)}
  <p class="result-count" data-result-count data-step="${f.all ? 0 : LIST_STEP}" data-noun="${esc(noun)}" role="status" aria-live="polite">${countText(shown, p.items.length, noun, matched)}</p>
  ${sections}
  <p class="empty" data-empty${matched ? ' hidden' : ''}>Nothing matches these filters. <a href="/${esc(p.id)}/#all" data-clear-empty>Clear filters</a> to see every one.</p>
</div></section>`;
}

/** Lookups shared by the person page and the item page. */
function itemContext(p, on) {
  const byId = new Map(p.items.map((i) => [i.id, i]));
  const advancedBy = new Map();
  for (const i of p.items) for (const t of i.advances || []) advancedBy.set(t, [...(advancedBy.get(t) || []), i.id]);
  const followUps = new Map();
  for (const i of p.items) for (const t of i.relatedTo || []) followUps.set(t, [...(followUps.get(t) || []), i.id]);
  const score = stagedScore(p);
  const stages = new Map(score.rows.map((r) => [r.id, r]));
  return { byId, advancedBy, followUps, score, stages, ended: termPhase(p, on) === 'after' };
}

export function renderTracker(p, f, { seats = [], politicians = [p], today: on = today() } = {}) {
  if (!Array.isArray(p.items)) p = { ...p, items: [] };
  if (!Array.isArray(p.topics)) p = { ...p, topics: [] };
  const ctx = itemContext(p, on);
  const s = promiseScore(p);
  const seat = p.seat ? seats.find((x) => x.id === p.seat) : null;
  const all = politicians.some((x) => x.id === p.id) ? politicians : [p, ...politicians];
  const hasItems = p.items.length > 0;
  const score = ctx.score;

  const dataLink = `<p class="disc-group__link"><a class="nk-link-more" href="/${esc(p.id)}/data.json">Download this page’s data (JSON)</a></p>`;
  const rows = [
    hasItems ? scoreDisc(p, s, score, ctx.ended, on) : '',
    hasItems ? progressDisc(p, s, ctx.ended) : '',
    hasItems ? topicDisc(p) : '',
    compareBlock(p, seat, all, on),
    channelsBlock(p),
  ].filter(Boolean);
  const body = [
    header(p, on, { unsourced: !hasItems, s, score, ended: ctx.ended }),
    hasItems ? bigPromises(p, ctx) : '',
    rows.length ? `<section class="section disc-group" aria-label="More about this record"><div class="wrap">${rows.join('\n')}${dataLink}</div></section>` : '',
    hasItems ? fullList(p, f, ctx) : '',
    rows.length ? '' : `<section class="section"><div class="wrap">${dataLink}</div></section>`,
  ].filter(Boolean).join('\n');

  const desc = hasItems
    ? `${p.name}, ${p.office}. ${countsSentence(s.counts, s.total, { ended: ctx.ended })} Promise score ${scoreText(score)}${score.score != null ? ' out of 10' : ''}. Every entry links to its source.`
    : `${p.name}, ${p.office}. ${NOT_SOURCED}`;
  return layout({
    title: `${p.name}: promises and what got done | ${SITE_NAME}`,
    description: desc,
    body,
    updated: lastUpdated(p),
    canonical: `${SITE_ORIGIN}/${p.id}/`,
    og: { title: `${p.name}: what was promised, what got done`, description: desc, url: `${SITE_ORIGIN}/${p.id}/`, ...(hasItems ? { image: `${SITE_ORIGIN}/og/${p.id}.png`, alt: `${p.name}, ${p.office}. Promise score ${scoreText(score)}.` } : { alt: `${p.name}, ${p.office}. ${NOT_SOURCED}` }) },
  });
}

// ---------- one promise ----------

/** Licensed photos stored on this site, with their credits (shown on /credits/). */
export const PHOTO_CREDIT = {
  '/img/mamdani-portrait.jpg': { credit: 'NYC Mayor’s Office, CC BY 4.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Mayor_Zohran_Mamdani_October_2026.jpg' },
  '/img/mamdani-inauguration.jpg': { credit: 'Nrbelex, CC BY 4.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Zohran_Mamdani_Inauguration.jpg' },
  '/img/adams-portrait.jpg': { credit: 'Kirsty O’Connor / Cabinet Office (UK Government), CC BY 2.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Eric_Adams_at_City_Hall_2023_(3x4_cropped).jpg' },
  '/img/deblasio-portrait.jpg': { credit: 'Gage Skidmore, CC BY-SA 3.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Bill_de_Blasio_by_Gage_Skidmore.jpg' },
  '/img/nyc-citi-bikes-42nd.jpg': { credit: 'Photograph by Mike Peel (www.mikepeel.net), CC BY-SA 4.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:At_New_York_City_2023_100_-_Citi_Bikes.jpg' },
  '/img/nyc-city-hall.jpg': { credit: 'Jared Kofsky, CC BY-SA 3.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:City_Hall_of_the_City_of_New_York.JPG' },
  '/img/nyc-lower-manhattan-from-brooklyn.jpg': { credit: 'King of Hearts / Wikimedia Commons, CC BY-SA 3.0', href: 'https://commons.wikimedia.org/wiki/File:Lower_Manhattan_from_Brooklyn_May_2015_panorama.jpg' },
};

/** A photo for an item page, when one is on file. */
export function itemImage(item) {
  if (item.image && item.image.src) return { src: item.image.src, alt: item.image.alt || '' };
  if (item.id === 'act-citi-bike-member-cap') return { src: '/img/nyc-citi-bikes-42nd.jpg', alt: 'A row of Citi Bikes parked on a New York City street.' };
  if (item.id === 'act-empire-bin-rollout') return { src: '/img/nyc-city-hall.jpg', alt: 'New York City Hall.' };
  return null;
}

export function renderItemPage(p, item, { today: on = today() } = {}) {
  if (!Array.isArray(p.topics)) p = { ...p, topics: [] };
  const ctx = itemContext(p, on);
  const link = (id) => (ctx.byId.get(id) ? `<a href="${itemHref(p, ctx.byId.get(id))}">${esc(headline(ctx.byId.get(id)))}</a>` : esc(id));
  const rows = detailRows(item, p, ctx, link).filter(([k]) => k !== 'What happened' && k !== 'Why this status');
  const topics = item.topics.map((t) => p.topics.find((x) => x.id === t)?.label || t).join(', ');
  const section = SECTIONS.find((s) => s.id === item.section);
  const img = itemImage(item);
  const credit = img && PHOTO_CREDIT[img.src];
  const body = `<section class="hero hero--page"><div class="wrap prose">
  <p><a class="back-link" href="/${esc(p.id)}/#${esc(item.id)}">All of ${esc(p.name)}’s promises</a></p>
  <h1 class="title1">${esc(headline(item))}</h1>
  <p class="hero__kicker">${esc(section ? section.label : '')}${topics ? ` · ${esc(topics)}` : ''}</p>
  ${statusMark(item.status)}
  <p class="lead">${esc(item.summary)}</p>
</div></section>
<section class="section"><div class="wrap prose">
  ${img ? `<figure class="item-photo"><div class="nk-media"><img src="${esc(img.src)}" alt="${esc(img.alt)}" width="800" height="450" loading="lazy"></div>${credit ? `<figcaption class="nk-credit">Photo: <a href="${esc(credit.href)}" rel="noopener">${esc(credit.credit)}</a>.</figcaption>` : ''}</figure>` : ''}
  ${item.forYou ? `<h2 class="title2">${youLabel(ctx)}</h2><p>${esc(item.forYou)}</p>` : ''}
  ${item.rationale ? `<h2 class="title2">Why this status</h2><p>${esc(item.rationale)}</p>` : ''}
  <h2 class="title2">Details</h2>
  <dl class="item-dl">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
  <h2 class="title2" id="sources">Sources</h2>
  ${item.sources.length ? sourceList(item) : '<p>No source is linked yet.</p>'}
</div></section>`;
  return layout({
    title: `${headline(item)}: ${p.name} | ${SITE_NAME}`,
    description: item.summary,
    body,
    updated: item.dates.lastUpdated,
    canonical: `${SITE_ORIGIN}/${p.id}/${item.id}/`,
    og: { title: `${headline(item)}: ${p.name}`, description: item.summary, url: `${SITE_ORIGIN}/${p.id}/${item.id}/`, image: `${SITE_ORIGIN}/og/${p.id}.png`, alt: `${p.name}, ${p.office}.` },
  });
}

// ---------- photo credits ----------

export function renderCredits(politicians = []) {
  const items = Object.entries(PHOTO_CREDIT).map(([src, c]) => `<li><img src="${esc(src)}" alt="" width="120" height="80" loading="lazy"><p><a href="${esc(c.href)}" rel="noopener">${esc(c.credit)}</a></p></li>`).join('');
  const updated = maxDate(politicians.map(lastUpdated));
  const body = textPage(`<h1>Photo credits</h1>
  <p class="nk-textpage__lede">Every photo stored on this site has a named author and a public license. No photos were generated.</p>
  <h2>Photos</h2>
  <ul class="credit-list">${items}</ul>
  <p>Each person page names the source of its photo.</p>
  <h2>About this site</h2>
  <p>Independent. Not affiliated with any government, campaign or party. Every entry links to its source.${updated ? ` Last updated ${time(updated)}.` : ''}</p>`);
  return layout({
    title: `Photo credits | ${SITE_NAME}`,
    description: 'Licenses and credits for the photos used on Policy Receipts.',
    body,
    updated: maxDate(politicians.map(lastUpdated)),
    canonical: `${SITE_ORIGIN}/credits/`,
  });
}

// ---------- about the score ----------

const fix = (n, d = 1) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Worked example from live numbers, as plain sentences, for the published (staged) score. */
export function workedExample(p) {
  const s = stagedScore(p);
  const P = s.promiseRows.length;
  const pNum = s.promiseRows.reduce((a, r) => a + r.num, 0);
  const A = s.actionRows.length;
  const aRaw = s.actionRows.reduce((a, r) => a + r.num / (r.scale || 1), 0);
  const aNum = s.actionRows.reduce((a, r) => a + r.num, 0);
  const aDen = s.actionRows.reduce((a, r) => a + r.den, 0);
  const lines = [
    `On ${formatDate(s.asOf)}, ${p.name} had ${P} campaign and in-office ${P === 1 ? 'promise' : 'promises'} with a total weight of ${fix(s.promiseWeight, 0)}, and ${A} ${A === 1 ? 'action' : 'actions'} on record.`,
    `The promises earned ${fix(pNum)} of ${fix(s.promiseWeight, 0)} points from the stages they reached.`,
  ];
  if (A) {
    lines.push(s.actionWeight > s.actionCap
      ? `The actions earned ${fix(aRaw)} of ${fix(s.actionWeight, 0)} points. Their weight is capped at ${Math.round(ACTION_WEIGHT_SHARE_CAP * 100)}% of the promise weight, so they count as ${fix(aNum)} of ${fix(aDen)}.`
      : `The actions earned ${fix(aNum)} of ${fix(aDen, 0)} points, under the cap of ${fix(s.actionCap)}, so they count in full.`);
  }
  lines.push(s.score == null ? 'That is not enough checked promises for a score yet.' : `Score: 10 × ${fix(s.num)} ÷ ${fix(s.den)} = ${s.score.toFixed(1)} out of 10.`);
  return { s, lines };
}

export function renderAboutScore(politicians) {
  const withData = politicians.filter((p) => p.items?.length);
  const examples = withData.map((p) => { const { lines } = workedExample(p); return `<div class="example"><h3 class="title3"><a href="/${esc(p.id)}/">${esc(p.name)}</a></h3><ol class="example__steps">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ol></div>`; }).join('');
  const stageRow = (st) => `<li><span>${esc(STAGE_LABEL[st])}</span><p>${Math.round(STAGE_CREDIT[st] * 100)}%</p></li>`;
  const mapRow = (status) => `<li><span>${statusMark(status)}</span><p>${status === 'broken' ? 'No credit, and it still counts against the score' : `Starts at ${esc(STAGE_LABEL[inferredStage(status)].toLowerCase())}`}</p></li>`;
  const body = textPage(`<h1>How the promise score works</h1>
  <p class="nk-textpage__lede">The score runs from 0 to 10. It is worked out the same way for everyone, from the official sources linked on each page. A promise earns credit in stages, not only when it is finished.</p>
  <h2 id="stages">Credit in stages</h2>
  <p>Each promise earns credit for the latest stage an official source supports:</p>
  <ul class="nk-links score-table">${['none', 'announced', 'funded', 'rolling_out', 'in_effect'].map(stageRow).join('')}</ul>
  <p>A promise that is broken, reversed or dropped earns nothing and still counts, so it brings the score down.</p>
  <h2 id="statuses">How statuses map to stages</h2>
  <p>Every promise has one of five statuses. Each status starts at a stage. When an official source shows a different stage, that stage is used instead.</p>
  <ul class="nk-links score-table">${STATUS_ORDER.map(mapRow).join('')}</ul>
  <h2 id="weights">Weights</h2>
  <p>Not every promise is the same size. A citywide or core campaign pledge has a weight of ${SCOPE_WEIGHT.citywide}, a major program ${SCOPE_WEIGHT.major}, and a narrow or local item ${SCOPE_WEIGHT.narrow}.</p>
  <p>Actions on record count too, but their total weight is capped at ${Math.round(ACTION_WEIGHT_SHARE_CAP * 100)}% of the promise weight, so a run of announcements can’t lift the score on its own.</p>
  <p>The score is the points earned out of the total weight, times 10, rounded to one decimal.</p>
  <h2 id="comparison">Comparing people</h2>
  <p>The same rules apply to everyone. When people who held the same office are compared, each one is scored at the same day of their term, so a first year isn’t judged against a full term. Anyone who hasn’t reached that day yet is scored at their latest checked day, and the page says so.</p>
  <h2>Worked example, with today’s numbers</h2>
  ${examples || '<p>No one has enough checked promises for an example yet.</p>'}
  <h2 id="no-score">When there’s no score</h2>
  <p>A score is shown only once at least ${MIN_REVIEWED} campaign or in-office promises have a status other than Not started. Until then the page says “Not enough data yet.”</p>
  <h2>Where the statuses come from</h2>
  <p>A person sets every status from the sources linked under it, and the score uses the statuses published on each page as of the date it was last checked. <a href="/methodology/">Read the method</a>.</p>`);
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
  const body = textPage(`<h1>Method and sources</h1>
  <p class="nk-textpage__lede">A person sets every status on this site, checks it against the sources linked under it, and reviews it every week.</p>
  <h2>What we track</h2>
  <p>For each person we keep three lists. <strong>From the campaign</strong>: what they said they would do while running. <strong>Promised in office</strong>: commitments made after taking office. <strong>Actions on record</strong>: things that actually happened, such as executive orders, signed laws, votes and new programs. Actions are linked to the promises they move forward.</p>
  <p>Each promise has a short headline in plain words. The official wording, bill or order number, dates and every source are under “See the details”, and on the promise’s own page.</p>

  <h2>Statuses</h2>
  <p>When the evidence is partial, we choose the lower status.</p>
  <ul class="nk-links score-table">
    ${def('kept', 'The record shows it was fully delivered. Partial delivery is not enough.')}
    ${def('in_progress', 'The record shows real, partial progress: a bill introduced, a program funded or started, a first phase done.')}
    ${def('stalled', 'Work started but stopped: a bill stuck in committee, funding withdrawn or delayed, or no movement for months.')}
    ${def('broken', 'The record shows a clear reversal or abandonment, such as a public statement dropping the promise or an action that does the opposite.')}
    ${def('not_started', 'We have found no progress yet. Every new promise starts here.')}
  </ul>
  <p>The promise score adds these up the same way for everyone. <a href="/about-the-score/">How the score works</a>.</p>

  <h2>The weekly check</h2>
  <p>Once a week an automated job reads official sources, such as the Mayor’s press releases and executive orders and City Council records, and matches new documents to the promises on each page by keyword. It only <em>suggests</em>: its findings go to a private review queue. It also checks some of the links on each page and flags any that stopped working. It never changes a status, a promise or a link. A person reads each suggestion, follows the source and decides whether anything should change.</p>

  <h2 id="sources">How sources are chosen</h2>
  <p>Official sources come first: government sites, press releases, executive orders, and legislative records such as Legistar (City Council) and Open States. Campaign platforms are cited from archived copies, so the text can’t change later. Major news outlets are used when there is no official source, or to add context, but a news story alone can’t mark a promise as in effect. Every source linked here was read before it was cited.</p>

  <h2 id="score">Credit in stages</h2>
  <p>The score gives partial credit as a promise moves from being announced to being funded, rolling out and taking effect, and only when an official source supports that stage. Broken or dropped promises earn nothing and still count against the score. <a href="/about-the-score/">How the score works</a> has the weights and the cap on actions.</p>

  <h2 id="weights">Weights and deductions</h2>
  <p>Citywide or core campaign pledges have a weight of 3, major programs 2, and narrow items 1. Actions on record share a cap of 25% of the promise weight. A promise is marked broken only with an official source or a clear record of the reversal.</p>

  <h2 id="comparison">Comparing people in the same office</h2>
  <p>Everyone is scored the same way. A comparison scores each person at the same day of their term. Anyone who hasn’t reached that day yet is scored at their latest checked day, and the page says so. If someone’s record is too thin, the page says “Not enough data yet” instead of a score.</p>

  <h2 id="corrections">Corrections</h2>
  <p>Every status links to the sources behind it. Each page is checked again every week, and a status changes when a source shows it should.</p>

  <h2 id="about">Independence</h2>
  <p>This is an independent project. It is not affiliated with any government, campaign or party, and it applies the same rules to everyone it tracks.</p>`);
  return layout({
    title: `Method and sources | ${SITE_NAME}`,
    description: 'How statuses are set, how sources are chosen and how the weekly check works.',
    body,
    updated: maxDate(politicians.map(lastUpdated)),
    current: '/methodology/',
    canonical: `${SITE_ORIGIN}/methodology/`,
  });
}

// ---------- 404 ----------

export function renderNotFound(politicians) {
  const body = siteNotFound({ name: SITE_NAME });
  return layout({ title: `Page not found | ${SITE_NAME}`, body, updated: maxDate(politicians.map(lastUpdated)), noindex: true });
}
