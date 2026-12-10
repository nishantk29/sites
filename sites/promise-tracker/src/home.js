// Home page: hero (name search + ZIP lookup), featured scorecard, everyone we
// track grouped by position (Mayor, citywide officials, borough presidents,
// City Council), and how it works.
import { esc, formatDate, lastUpdated, maxDate } from './lib.js';
import { STATUS_LABEL, STATUS_ORDER, promiseScore, stagedScore } from './score.js';
import { STATUS_CLASS, statusBar } from './charts.js';
import { search as siteSearch } from '../../../packages/nk-design-system/chrome/chrome.mjs';
import { SITE_NAME, SITE_ORIGIN, layout, officeLine, searchRow } from './render.js';

const num = (n) => Number(n).toLocaleString('en-US');
const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const ARROW = '<svg class="btn-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

const TODAY = () => new Date().toISOString().slice(0, 10);
const isMayor = (p) => p.chamber === 'nyc-mayor' || (!p.chamber && p.seat === 'nyc-mayor');
const inOffice = (p, on = TODAY()) => !p.termEnd || p.termEnd >= on;

/**
 * Positions, in the order they appear on the page. test picks who belongs; heading is the section title.
 * Former mayors sit in their own group so the current mayor is the only one under "Mayor".
 */
export const POSITION_GROUPS = [
  { id: 'mayor', label: 'Mayor', heading: 'Mayor', test: (p) => isMayor(p) && inOffice(p) },
  { id: 'former-mayors', label: 'Former mayors', heading: 'Former mayors', test: (p) => isMayor(p) && !inOffice(p) },
  { id: 'citywide', label: 'Citywide', heading: 'Citywide officials', note: 'Public Advocate and Comptroller.', test: (p) => p.chamber === 'nyc-public-advocate' || p.chamber === 'nyc-comptroller' },
  { id: 'borough', label: 'Borough presidents', heading: 'Borough presidents', test: (p) => p.chamber === 'nyc-borough-president' },
  { id: 'council', label: 'City Council', heading: 'City Council', test: (p) => p.chamber === 'nyc-city-council' },
];
// Anyone a data file adds with another office still shows up, under their own heading, rather than vanishing.
const OTHER_GROUP = { id: 'other', label: 'Other', heading: 'Other officials', test: (p) => !POSITION_GROUPS.some((g) => g.test(p)) };
/** Filter tabs: All, then each position (former mayors ride along with Mayor). */
export const OFFICE_GROUPS = [
  ['all', 'All', () => true],
  ['mayor', 'Mayor', (p) => isMayor(p)],
  ['citywide', 'Citywide', POSITION_GROUPS[2].test],
  ['borough', 'Borough presidents', POSITION_GROUPS[3].test],
  ['council', 'City Council', POSITION_GROUPS[4].test],
];
const GROUP = new Map(OFFICE_GROUPS.map(([id, label, test]) => [id, { id, label, test }]));

/** Query params for the home page, validated and clamped. */
export function parseHomeQuery(sp) {
  const get = (k) => (sp && typeof sp.get === 'function' ? sp.get(k) : sp?.[k]) || '';
  const office = GROUP.has(get('office')) ? get('office') : 'all';
  return { q: String(get('q')).trim().slice(0, 80), zip: String(get('zip')).trim().slice(0, 10), office, scored: get('scored') === '1' };
}

// Per-roster cache: score, search text and sort order are computed once per isolate.
const cache = new WeakMap();
function indexed(people) {
  let rows = cache.get(people);
  if (rows) return rows;
  rows = people.map((p) => {
    const hasItems = Boolean(p.items && p.items.length);
    const s = hasItems ? stagedScore(p) : null;
    return { p, s, score: s?.score ?? null, hay: fold(`${p.name} ${officeLine(p)} ${p.jurisdiction || ''} ${p.borough || ''} ${p.district ? `district ${p.district}` : ''} ${p.party || ''}`), key: fold(p.name) };
  });
  rows.sort((a, b) => {
    const sa = a.score ?? -1, sb = b.score ?? -1;
    if (sa !== sb) return sb - sa;
    const da = Number(a.p.district) || 0, db = Number(b.p.district) || 0;
    if (da !== db) return da - db;
    const oa = a.p.office || '', ob = b.p.office || '';
    if (oa !== ob) return oa < ob ? -1 : 1;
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

/** Borough of an NYC ZIP code, from the USPS ZIP ranges (100-102 Manhattan, 103 Staten Island, 104 Bronx, 112 Brooklyn, the rest Queens). */
export function boroughOfZip(zip) {
  const p = String(zip).slice(0, 3);
  if (['100', '101', '102'].includes(p)) return 'manhattan';
  if (p === '103') return 'staten-island';
  if (p === '104') return 'bronx';
  if (p === '112') return 'brooklyn';
  if (['110', '111', '113', '114', '116'].includes(p)) return 'queens';
  return null;
}

/**
 * ZIP lookup. An NYC ZIP points to the officials who serve it: the mayor, the
 * citywide officials, and the president of its borough. Whoever holds the seat
 * on the given day; former officeholders don't represent the ZIP. City Council
 * districts don't follow ZIP codes and we hold no district map, so the Council
 * member is not looked up.
 */
export function lookupZip(zip, { zips, politicians, on = TODAY() } = {}) {
  const z = String(zip || '').trim();
  if (!/^\d{5}$/.test(z)) return { kind: 'invalid', zip: z };
  if (!zips.includes(z)) return { kind: 'outside', zip: z };
  const borough = boroughOfZip(z);
  const serving = (p) => (!p.termStart || p.termStart <= on) && (!p.termEnd || p.termEnd >= on);
  const pick = (test) => politicians.filter((p) => test(p) && serving(p));
  return {
    kind: 'nyc',
    zip: z,
    borough,
    mayor: pick(isMayor),
    citywide: pick((p) => p.chamber === 'nyc-public-advocate' || p.chamber === 'nyc-comptroller'),
    boroughPresident: pick((p) => p.chamber === 'nyc-borough-president' && p.borough === borough),
  };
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

function homeHref(state, patch = {}) {
  const s = { ...state, ...patch };
  const sp = new URLSearchParams();
  if (s.q) sp.set('q', s.q);
  if (s.office && s.office !== 'all') sp.set('office', s.office);
  if (s.scored) sp.set('scored', '1');
  const qs = sp.toString();
  return `/${qs ? `?${qs}` : ''}#people`;
}

const BOROUGH_NAME = { manhattan: 'Manhattan', bronx: 'the Bronx', brooklyn: 'Brooklyn', queens: 'Queens', 'staten-island': 'Staten Island' };

function zipResult(zip, opts) {
  if (!zip) return '';
  const r = lookupZip(zip, opts);
  if (r.kind === 'invalid') return '<p class="find-result" role="status">Type a 5-digit ZIP code, like 11372.</p>';
  if (r.kind === 'outside') return `<p class="find-result" role="status">${esc(r.zip)} isn’t a New York City ZIP code. We only cover New York City so far.</p>`;
  const rows = [
    ...r.mayor.map((p) => [p, 'Mayor of New York City']),
    ...r.citywide.map((p) => [p, p.office]),
    ...r.boroughPresident.map((p) => [p, p.office]),
  ];
  const where = r.borough ? ` in ${BOROUGH_NAME[r.borough]}` : '';
  return `<div class="find-result" role="status"><p>${esc(r.zip)} is in New York City${where}. These officials serve it:</p>${rows.length ? `<ul class="plain-list">${rows.map(([p, title]) => `<li><a href="/${esc(p.id)}/">${esc(p.name)}</a>, ${esc(title)}</li>`).join('')}</ul>` : ''}<p class="foot">Your City Council member depends on your address, not your ZIP code. Find them at <a href="https://council.nyc.gov/districts/" rel="noopener">council.nyc.gov/districts</a>.</p></div>`;
}

// The hero is words and the two ways in (name, ZIP). The featured mayor's score lives in the scorecard below, not here.
function hero({ q, zip, zipOpts }) {
  return `<section class="hero hero--home"><div class="wrap grid">
  <div class="hero__copy">
    <h1 class="display">What did they promise? <span class="hero__accent">What got done?</span></h1>
    <p class="lead hero__lead">See what New York politicians promised and what they did, with a source for every item. Search a name, or enter an NYC ZIP code to see your mayor, citywide officials and borough president.</p>
  </div>
  <div class="hero__find">
    ${siteSearch({ id: 'name-q', label: 'Search by name', placeholder: 'Zohran Mamdani', value: q, action: '/#people', button: 'Search' }).replace('class="nk-search"', 'class="nk-search hero__search"')}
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

function positionSection(group, rows) {
  const scored = rows.filter((r) => r.score != null);
  const plain = rows.filter((r) => r.score == null);
  const count = rows.length;
  return `<div class="people__group" aria-labelledby="pos-${group.id}"><h3 class="title3 people__group-h" id="pos-${group.id}">${esc(group.heading)}${count > 1 ? ` <span class="people__count num">${num(count)}</span>` : ''}</h3>${group.note ? `<p class="sub">${esc(group.note)}</p>` : ''}${scored.length ? `<ul class="people__grid" data-people>${scored.map(card).join('')}</ul>` : ''}${plain.length ? `<ul class="people__grid people__grid--plain" data-people>${plain.map(card).join('')}</ul>` : ''}</div>`;
}

function peopleBlock(people, state) {
  const rows = indexed(people);
  const terms = fold(state.q).split(/\s+/).filter(Boolean);
  const test = GROUP.get(state.office).test;
  const matched = rows.filter((r) => test(r.p) && (!state.scored || r.score != null) && terms.every((t) => r.hay.includes(t)));
  const total = matched.length;
  const sections = [...POSITION_GROUPS, OTHER_GROUP].map((g) => [g, matched.filter((r) => g.test(r.p))]).filter(([, list]) => list.length);

  const intro = `<span class="num">${num(people.length)}</span> New York City officials: the mayor, citywide officials, borough presidents and the City Council. Scores appear as each record is sourced; anyone listed without one is not scored yet because we haven’t sourced enough of their promises.`;
  const filters = OFFICE_GROUPS.map(([id, label]) => `<li><a href="${esc(homeHref(state, { office: id }))}"${id === state.office ? ' aria-current="true"' : ''}>${label}</a></li>`).join('');
  const match = state.q
    ? `<p class="people__match" role="status">${total === 0 ? `No one we track matches “${esc(state.q)}”${state.office !== 'all' || state.scored ? ' with these filters' : ''}. <a href="${esc(homeHref(state, { q: '' }))}">Clear the search</a>.` : `${total === 1 ? 'One person matches' : `${num(total)} people match`} “${esc(state.q)}”.`}</p>`
    : total === 0 ? '<p class="people__match" role="status">No one matches these filters.</p>' : '';
  const showing = !total ? 'No one to show' : total === 1 ? 'Showing the only match' : `Showing all <span class="num">${num(total)}</span>`;

  const credits = [];
  for (const r of matched) {
    const ph = cardPhoto(r.p);
    if (ph?.src?.startsWith('/') && ph.credit) credits.push(`Photo of ${esc(r.p.name)}: ${ph.sourceUrl ? `<a href="${esc(ph.sourceUrl)}" rel="noopener">${esc(ph.credit)}</a>` : esc(ph.credit)}.`);
  }

  return `<section class="section people" id="people" aria-labelledby="people-h"><div class="wrap">
  <div class="sec-h"><h2 class="title1" id="people-h">People we track</h2><p class="lead">${intro}</p></div>
  <div class="people__ctl">
    <form class="people__form" method="get" action="/#people" role="search" data-people-form>
      ${searchRow({ id: 'people-q', label: 'Filter by name or office', labelHidden: true, placeholder: 'Filter by name or office', value: state.q, button: 'Filter' })}
      ${state.office !== 'all' ? `<input type="hidden" name="office" value="${esc(state.office)}">` : ''}
      <label class="people__scored"><input type="checkbox" name="scored" value="1"${state.scored ? ' checked' : ''} data-autosubmit> Scored only</label>
    </form>
    <nav class="people__filters" aria-label="Filter by position"><ul class="nk-filters">${filters}</ul></nav>
  </div>
  <div class="people__meta"><p class="sub" data-people-count>${showing}</p></div>
  ${match}
  ${sections.map(([g, list]) => positionSection(g, list)).join('')}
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
 * opts: parsed query ({ q, zip, office, scored }) plus zips.
 */
export function renderIndex(people, { q = '', zip = '', office = 'all', scored = false, zips = [] } = {}) {
  const state = { q: String(q).trim().slice(0, 80), office: GROUP.has(office) ? office : 'all', scored: Boolean(scored) };
  const sourced = people.filter((p) => p.items && p.items.length);
  const mayors = sourced.filter((p) => p.seat === 'nyc-mayor');
  const featured = mayors.sort((a, b) => (b.termStart || '').localeCompare(a.termStart || ''))[0] || sourced[0] || null;
  const fs = featured ? promiseScore(featured) : null;
  const neu = featured ? stagedScore(featured) : null;
  const body = [
    hero({ q: state.q, zip: String(zip).slice(0, 10), zipOpts: { zips, politicians: people } }),
    featuredBlock(featured, fs, neu),
    peopleBlock(people, state),
    howBlock(),
  ].join('\n');
  return layout({
    title: `${SITE_NAME}: what they promised and what got done`,
    description: 'What New York City politicians promised and what they did, with a source for every item.',
    body,
    updated: maxDate(sourced.map(lastUpdated)),
    current: '/',
    canonical: `${SITE_ORIGIN}/`,
  });
}
