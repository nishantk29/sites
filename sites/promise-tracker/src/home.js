// Home page: hero (name search + ZIP lookup), featured scorecard, the
// browsable roster of everyone we track, and how it works. Server-renders one
// page of cards from query params so the Worker never renders all 598.
import { esc, formatDate, lastUpdated, maxDate } from './lib.js';
import { STATUS_LABEL, STATUS_ORDER, promiseScore, stagedScore } from './score.js';
import { STATUS_CLASS, statusBar } from './charts.js';
import { SITE_NAME, SITE_ORIGIN, layout, officeLine } from './render.js';

export const HOME_PAGE_SIZE = 12;
const num = (n) => Number(n).toLocaleString('en-US');
const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const SEARCH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const ARROW = '<svg class="btn-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

/** Office groups for the people filter. */
export const OFFICE_GROUPS = [
  ['all', 'All', () => true],
  ['senate', 'Senate', (p) => p.chamber === 'senate'],
  ['house', 'House', (p) => p.chamber === 'house'],
  ['citywide', 'Citywide', (p) => ['nyc-mayor', 'nyc-comptroller', 'nyc-public-advocate'].includes(p.chamber) || (!p.chamber && p.seat === 'nyc-mayor')],
  ['borough', 'Borough', (p) => p.chamber === 'nyc-borough-president'],
  ['council', 'Council', (p) => p.chamber === 'nyc-city-council'],
];
const GROUP = new Map(OFFICE_GROUPS.map(([id, label, test]) => [id, { id, label, test }]));

/** Query params for the home page, validated and clamped. */
export function parseHomeQuery(sp) {
  const get = (k) => (sp && typeof sp.get === 'function' ? sp.get(k) : sp?.[k]) || '';
  const office = GROUP.has(get('office')) ? get('office') : 'all';
  const page = Math.max(1, Math.min(10000, parseInt(get('page'), 10) || 1));
  return { q: String(get('q')).trim().slice(0, 80), zip: String(get('zip')).trim().slice(0, 10), office, scored: get('scored') === '1', page };
}

// Full names so "new york" or "texas" finds members listed by postal code.
const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky',
  LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
  SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', DC: 'District of Columbia', PR: 'Puerto Rico', GU: 'Guam',
  VI: 'U.S. Virgin Islands', AS: 'American Samoa', MP: 'Northern Mariana Islands',
};

// Per-roster cache: score, search text and sort order are computed once per isolate.
const cache = new WeakMap();
function indexed(people) {
  let rows = cache.get(people);
  if (rows) return rows;
  rows = people.map((p) => {
    const hasItems = Boolean(p.items && p.items.length);
    const s = hasItems ? stagedScore(p) : null;
    return { p, s, score: s?.score ?? null, hay: fold(`${p.name} ${officeLine(p)} ${p.jurisdiction || ''} ${STATE_NAMES[p.state] || ''} ${p.party || ''}`), key: fold(p.name) };
  });
  rows.sort((a, b) => {
    const sa = a.score ?? -1, sb = b.score ?? -1;
    if (sa !== sb) return sb - sa;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
  cache.set(people, rows);
  return rows;
}

/** People whose name or office matches every word of the query. */
export function searchPeople(politicians, q) {
  const terms = fold(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return indexed(politicians).filter((r) => terms.every((t) => r.hay.includes(t))).map((r) => r.p);
}

/**
 * ZIP lookup. An NYC ZIP points to the people holding a citywide seat (the
 * mayor), plus the House member for the matching Census ZCTA when known.
 */
export function lookupZip(zip, { zips, politicians, citywideSeats = ['nyc-mayor'], zctaCd = null, on = new Date().toISOString().slice(0, 10) } = {}) {
  const z = String(zip || '').trim();
  if (!/^\d{5}$/.test(z)) return { kind: 'invalid', zip: z };
  if (!zips.includes(z)) return { kind: 'outside', zip: z };
  // Only whoever holds the seat on this day; former and incoming mayors don't represent the ZIP.
  const people = politicians.filter((p) => citywideSeats.includes(p.seat) && (!p.termStart || p.termStart <= on) && (!p.termEnd || p.termEnd >= on));
  const districts = zctaCd?.[z] || [];
  const house = [];
  for (const d of districts) {
    const m = politicians.find((p) => p.chamber === 'house' && p.state === d.state && String(p.district) === String(d.district));
    if (m && !people.some((x) => x.id === m.id) && !house.some((x) => x.id === m.id)) house.push(m);
  }
  return { kind: 'nyc', zip: z, people, house, districts };
}

// ---------- pieces ----------

/** Score ring (.nk-ring). Size comes from a class, never an inline style. */
function ring(score, size) {
  const r = 44, c = 2 * Math.PI * r;
  const f = score == null ? 0 : Math.max(0, Math.min(1, score / 10));
  const label = score == null ? 'Promise score: not enough data yet' : `Promise score ${score.toFixed(1)} out of 10`;
  return `<div class="nk-ring ring--${size}" role="img" aria-label="${label}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring__track" cx="50" cy="50" r="${r}" fill="none" stroke-width="9"/>${f > 0 ? `<circle class="ring__value" cx="50" cy="50" r="${r}" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(2)} ${c.toFixed(2)}"/>` : ''}</svg><div class="nk-ring__value" aria-hidden="true"><b>${score == null ? '–' : score.toFixed(1)}</b><span>out of 10</span></div></div>`;
}

const initials = (name) => {
  const w = String(name || '').replace(/[.,]/g, ' ').split(/\s+/).filter((x) => x && !/^(jr|sr|ii|iii|iv)$/i.test(x));
  return ((w[0]?.[0] || '') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};

const cardPhoto = (p) => p.photo?.thumb || (p.photo?.src ? p.photo : null);

// Scored people get the full card. Everyone else gets a compact one under a single "Not scored yet" heading,
// so the grid isn't hundreds of cards that each repeat the same empty line.
function card({ p, score, s }) {
  const ph = cardPhoto(p);
  const scored = score != null;
  const avatar = ph
    ? `<span class="nk-official__photo"><img src="${esc(ph.src)}" data-initials="${esc(initials(p.name))}" width="${Number(ph.width) || 450}" height="${Number(ph.height) || 550}" alt="" loading="lazy" decoding="async"></span>`
    : `<span class="nk-official__initials" aria-hidden="true">${esc(initials(p.name))}</span>`;
  if (!scored) {
    const meta = `${esc(officeLine(p))}${p.party ? ` · <span class="official__party">${esc(p.party)}</span>` : ''}`;
    return `<li><a class="nk-official official official--plain" href="/${esc(p.id)}/">${avatar}<span class="official__text"><span class="nk-official__name">${esc(p.name)}</span><span class="nk-official__meta">${meta}</span>${s ? '<span class="nk-official__meta">Not enough data yet</span>' : ''}</span></a></li>`;
  }
  return `<li><a class="nk-official official official--scored" href="/${esc(p.id)}/">${avatar}<span class="official__text"><span class="nk-official__name">${esc(p.name)}</span><span class="nk-official__meta">${esc(officeLine(p))}</span>${p.party ? `<span class="nk-official__meta official__party">${esc(p.party)}</span>` : ''}</span><span class="nk-official__score official__score--on"><b class="num">${score.toFixed(1)}</b> <span class="sub">/ 10</span></span></a></li>`;
}

function cardGroups(shown) {
  const scored = shown.filter((r) => r.score != null);
  const rest = shown.filter((r) => r.score == null);
  return [
    scored.length ? `<ul class="people__grid" data-people>${scored.map(card).join('')}</ul>` : '',
    rest.length ? `<div class="people__rest"><h3 class="title3 people__group">Not scored yet</h3><p class="sub">We haven’t sourced enough of their promises to score them.</p><ul class="people__grid people__grid--plain" data-people>${rest.map(card).join('')}</ul></div>` : '',
  ].join('');
}

function homeHref(state, patch = {}) {
  const s = { ...state, ...patch };
  const sp = new URLSearchParams();
  if (s.q) sp.set('q', s.q);
  if (s.office && s.office !== 'all') sp.set('office', s.office);
  if (s.scored) sp.set('scored', '1');
  if (s.page > 1) sp.set('page', String(s.page));
  const qs = sp.toString();
  return `/${qs ? `?${qs}` : ''}#people`;
}

function pager(state, page, pages) {
  if (pages <= 1) return '';
  const want = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const nums = [...want].sort((a, b) => a - b);
  const out = [];
  if (page > 1) out.push(`<li><a href="${esc(homeHref(state, { page: page - 1 }))}" rel="prev">Previous</a></li>`);
  let prev = 0;
  for (const n of nums) {
    if (n - prev > 1) out.push('<li class="pager__gap" aria-hidden="true">…</li>');
    out.push(n === page
      ? `<li><a href="${esc(homeHref(state, { page: n }))}" aria-current="page" class="num"><span class="visually-hidden">Page </span>${n}<span class="pager__of"> of ${pages}</span></a></li>`
      : `<li class="pager__n"><a href="${esc(homeHref(state, { page: n }))}" class="num"><span class="visually-hidden">Page </span>${n}</a></li>`);
    prev = n;
  }
  if (page < pages) out.push(`<li><a href="${esc(homeHref(state, { page: page + 1 }))}" rel="next">Next ${ARROW}</a></li>`);
  return `<ul class="nk-pager">${out.join('')}</ul>`;
}

function zipResult(zip, opts) {
  if (!zip) return '';
  const r = lookupZip(zip, opts);
  if (r.kind === 'invalid') return '<p class="find-result" role="status">Type a 5-digit ZIP code, like 11372.</p>';
  if (r.kind === 'outside') return `<p class="find-result" role="status">${esc(r.zip)} isn’t a New York City ZIP code. We only cover New York City so far.</p>`;
  const list = [...r.people, ...r.house];
  const lead = r.people.length
    ? `The mayor represents the whole city${r.house.length ? `, and ${r.house.length === 1 ? 'this House member represents' : 'these House members represent'} this ZIP code` : ''}:`
    : r.house.length ? `${r.house.length === 1 ? 'This House member represents' : 'These House members represent'} this ZIP code:` : 'We don’t have its representatives on record yet.';
  return `<div class="find-result" role="status"><p>${esc(r.zip)} is in New York City. ${lead}</p>${list.length ? `<ul class="plain-list">${list.map((p) => `<li><a href="/${esc(p.id)}/">${esc(p.name)}</a>, ${esc(p.chamber === 'house' ? officeLine(p) : p.office)}</li>`).join('')}</ul>` : ''}${r.house.length ? `<p class="foot">The House ${r.house.length === 1 ? 'member comes' : 'members come'} from the Census area with this number, which usually matches the postal ZIP code but not always.</p>` : ''}</div>`;
}

// The hero is words and the two ways in (name, ZIP). The featured mayor's score lives in the scorecard below, not here.
function hero({ q, zip, zipOpts }) {
  return `<section class="hero hero--home"><div class="wrap grid">
  <div class="hero__copy">
    <h1 class="display">What did they promise? <span class="hero__accent">What got done?</span></h1>
    <p class="lead hero__lead">See what New York politicians promised and what they did, with a source for every item. Search a name, or enter an NYC ZIP code to see who represents you.</p>
  </div>
  <div class="hero__find">
    <form class="hero__search" role="search" method="get" action="/#people" data-name-search>
      <label class="hero__label" for="name-q">Search by name</label>
      <div class="nk-field-row">${SEARCH_ICON}<input type="search" name="q" id="name-q" value="${esc(q)}" placeholder="Zohran Mamdani" autocomplete="off" spellcheck="false"><button type="submit" class="nk-btn nk-btn--primary">Search</button></div>
    </form>
    <form class="hero__zip" method="get" action="/#find" id="find">
      <div class="nk-field"><label for="zip">Or enter your NYC ZIP code</label><input id="zip" name="zip" class="num" inputmode="numeric" autocomplete="postal-code" maxlength="5" pattern="[0-9]{5}" placeholder="11372" value="${esc(zip)}"></div>
      <button class="nk-btn nk-btn--secondary" type="submit">Look up</button>
    </form>
    ${zipResult(zip, zipOpts)}
  </div>
</div></section>`;
}

function featuredBlock(p, s, neu = s) {
  if (!p) return '';
  const c = s.counts;
  const max = Math.max(1, ...STATUS_ORDER.map((k) => c[k]));
  const bars = STATUS_ORDER.map((k) => `<li><span class="bars__l">${STATUS_LABEL[k]}</span><svg class="bars__t" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="c-fill" width="100" height="10"/>${c[k] ? `<rect class="${STATUS_CLASS[k]}" width="${Math.max(1.5, (100 * c[k]) / max).toFixed(1)}" height="10"/>` : ''}</svg><span class="bars__n num">${c[k]}</span></li>`).join('');
  const n = (sec) => p.items.filter((i) => i.section === sec).length;
  const thumb = p.photo?.thumb;
  const sb = statusBar(c, { label: `Where the ${s.total} promises stand` });
  const weight = s.day != null && s.full ? ` Day <span class="num">${num(Math.max(0, Math.min(s.day, s.full)))}</span> of <span class="num">${num(s.full)}</span> in this term.` : '';
  return `<section class="section alt feat" aria-labelledby="feat-h"><div class="wrap">
  <div class="sec-h"><h2 class="title1" id="feat-h">The first full scorecard</h2><p class="lead"><span class="num">${s.total}</span> promises, each checked against official records every week.</p></div>
  <article class="fcard">
    <div class="fcard__who">
      <div class="fcard__id">${thumb ? `<img src="${esc(thumb.src)}" width="${Number(thumb.width)}" height="${Number(thumb.height)}" alt="" loading="lazy">` : ''}<div><h3 class="title3">${esc(p.name)}</h3><p class="sub">${esc(officeLine(p))}${p.party ? ` · ${esc(p.party)}` : ''}</p></div></div>
      ${ring(neu.score, 'lg')}
      <p class="fcard__note">${p.reviewedThrough ? `Checked through ${esc(formatDate(p.reviewedThrough))}.` : ''}${weight}</p>
      <a class="nk-btn nk-btn--secondary" href="/${esc(p.id)}/">See all ${s.total} promises ${ARROW}</a>
    </div>
    <div class="fcard__data">
      <h3 class="fcard__h">Where the <span class="num">${s.total}</span> promises stand</h3>
      <div class="nk-bar fcard__stack">${sb.svg}</div>
      <ul class="bars">${bars}</ul>
      <div class="stats fcard__stats"><div class="nk-stat"><b>${n('platform')}</b><span>from the campaign</span></div><div class="nk-stat"><b>${n('promise')}</b><span>made in office</span></div><div class="nk-stat"><b>${n('action')}</b><span>actions on record</span></div></div>
      <p class="fcard__more"><a class="nk-link-more" href="/about-the-score/">How the score works</a></p>
      ${thumb?.credit ? `<p class="nk-credit">Portrait: ${thumb.sourceUrl ? `<a href="${esc(thumb.sourceUrl)}" rel="noopener">${esc(thumb.credit)}</a>` : esc(thumb.credit)}</p>` : ''}
    </div>
  </article>
</div></section>`;
}

function peopleBlock(people, state, isRoster) {
  const rows = indexed(people);
  const terms = fold(state.q).split(/\s+/).filter(Boolean);
  const test = GROUP.get(state.office).test;
  const matched = rows.filter((r) => test(r.p) && (!state.scored || r.score != null) && terms.every((t) => r.hay.includes(t)));
  const total = matched.length;
  const pages = Math.max(1, Math.ceil(total / HOME_PAGE_SIZE));
  const page = Math.min(state.page, pages);
  const start = (page - 1) * HOME_PAGE_SIZE;
  const shown = matched.slice(start, start + HOME_PAGE_SIZE);
  const st = { ...state, page };

  const intro = isRoster
    ? `<span class="num">${num(people.length)}</span> sitting officials: every U.S. senator, House member and delegate, plus New York City’s mayor, citywide officials, borough presidents and Council. Scores appear as each record is sourced.`
    : `${people.length === 1 ? 'One official' : `${num(people.length)} officials`} so far.`;
  const filters = OFFICE_GROUPS.map(([id, label]) => `<li><a href="${esc(homeHref(st, { office: id, page: 1 }))}"${id === state.office ? ' aria-current="true"' : ''}>${label}</a></li>`).join('');
  const match = state.q
    ? `<p class="people__match" role="status">${total === 0 ? `No one we track matches “${esc(state.q)}”${state.office !== 'all' || state.scored ? ' with these filters' : ''}. <a href="${esc(homeHref(st, { q: '', page: 1 }))}">Clear the search</a>.` : `${total === 1 ? 'One person matches' : `${num(total)} people match`} “${esc(state.q)}”.`}</p>`
    : total === 0 ? '<p class="people__match" role="status">No one matches these filters.</p>' : '';
  const range = shown.length === 1 ? num(start + 1) : `${num(start + 1)} to ${num(start + shown.length)}`;
  const showing = !total ? 'No one to show' : total === 1 ? 'Showing the only match' : `Showing <span class="num">${range}</span> of <span class="num">${num(total)}</span>`;

  const credits = [];
  if (shown.some((r) => /^https:\/\/unitedstates\.github\.io\//.test(cardPhoto(r.p)?.src || ''))) credits.push('Portraits of members of Congress: U.S. Government Publishing Office, public domain, via the <a href="https://github.com/unitedstates/images" rel="noopener">unitedstates/images</a> project.');
  for (const r of shown) {
    const ph = cardPhoto(r.p);
    if (ph?.src?.startsWith('/') && ph.credit) credits.push(`Photo of ${esc(r.p.name)}: ${ph.sourceUrl ? `<a href="${esc(ph.sourceUrl)}" rel="noopener">${esc(ph.credit)}</a>` : esc(ph.credit)}.`);
  }

  return `<section class="section people" id="people" aria-labelledby="people-h"><div class="wrap">
  <div class="sec-h"><h2 class="title1" id="people-h">People we track</h2><p class="lead">${intro}</p></div>
  <div class="people__ctl">
    <form class="people__form" method="get" action="/#people" role="search" data-people-form>
      <div class="nk-field-row people__q"><label class="visually-hidden" for="people-q">Filter by name or office</label>${SEARCH_ICON}<input type="search" name="q" id="people-q" value="${esc(state.q)}" placeholder="Filter by name or office" autocomplete="off" spellcheck="false"><button type="submit" class="nk-btn nk-btn--secondary">Filter</button></div>
      ${state.office !== 'all' ? `<input type="hidden" name="office" value="${esc(state.office)}">` : ''}
      <label class="people__scored"><input type="checkbox" name="scored" value="1"${state.scored ? ' checked' : ''} data-autosubmit> Scored only</label>
    </form>
    <nav class="people__filters" aria-label="Filter by office"><ul class="nk-filters">${filters}</ul></nav>
  </div>
  <div class="people__meta"><p class="sub" data-people-count>${showing}</p><p class="sub people__sort">Sorted by score, then name</p></div>
  ${match}
  ${cardGroups(shown)}
  <nav class="people__pager" aria-label="Pages of people"><p class="sub">${showing}</p>${pager(st, page, pages)}</nav>
  ${credits.length ? `<div class="people__credits">${credits.map((c) => `<p class="nk-credit">${c}</p>`).join('')}</div>` : ''}
</div></section>`;
}

function howBlock() {
  const legend = `<ul class="nk-legend">${STATUS_ORDER.map((k) => `<li><i class="sw ${STATUS_CLASS[k]}"></i>${STATUS_LABEL[k]}</li>`).join('')}</ul>`;
  return `<section class="section alt how" id="how" aria-labelledby="how-h"><div class="wrap grid">
  <h2 class="title1 how__h" id="how-h">How it works</h2>
  <ol class="how__steps">
    <li><span class="how__n num" aria-hidden="true">1</span><div><h3 class="title3">We list the promises</h3><p>What they ran on and what they promised in office, each with a link to where they said it.</p></div></li>
    <li><span class="how__n num" aria-hidden="true">2</span><div><h3 class="title3">We check the record every week</h3><p>Official records decide each status: Done, Working on it, Stuck, Broken or Not started.</p>${legend}</div></li>
    <li><span class="how__n num" aria-hidden="true">3</span><div><h3 class="title3">One score, same rules for everyone</h3><p>Out of 10. A promise earns more credit at each stage it reaches, from announced to in effect. <a href="/about-the-score/">See how the score works</a>.</p></div></li>
  </ol>
</div></section>`;
}

/**
 * people: everyone we track (roster merged with sourced politician files).
 * opts: parsed query ({ q, zip, office, scored, page }) plus zips / zctaCd.
 */
export function renderIndex(people, { q = '', zip = '', office = 'all', scored = false, page = 1, zips = [], zctaCd = null, isRoster = null } = {}) {
  const state = { q: String(q).trim().slice(0, 80), office: GROUP.has(office) ? office : 'all', scored: Boolean(scored), page: Math.max(1, Number(page) || 1) };
  const sourced = people.filter((p) => p.items && p.items.length);
  const mayors = sourced.filter((p) => p.seat === 'nyc-mayor');
  const featured = mayors.sort((a, b) => (b.termStart || '').localeCompare(a.termStart || ''))[0] || sourced[0] || null;
  const fs = featured ? promiseScore(featured) : null;
  const neu = featured ? stagedScore(featured) : null;
  const roster = isRoster ?? people.some((p) => p.chamber === 'senate' || p.chamber === 'house');
  const body = [
    hero({ q: state.q, zip: String(zip).slice(0, 10), zipOpts: { zips, politicians: people, zctaCd } }),
    featuredBlock(featured, fs, neu),
    peopleBlock(people, state, roster),
    howBlock(),
  ].join('\n');
  return layout({
    title: `${SITE_NAME}: what they promised and what got done`,
    description: 'What New York politicians promised and what they did, with a source for every item.',
    body,
    updated: maxDate(sourced.map(lastUpdated)),
    current: '/',
    canonical: `${SITE_ORIGIN}/`,
  });
}
