// iOS-native official overview and promise pages. No inline styles (CSP).
import { SECTIONS, esc, formatDate, formatShortDate, lastUpdated, maxDate, statusLabel } from './lib.js';
import { ACTION_WEIGHT_SHARE_CAP, SCOPE_WEIGHT, STAGE_LABEL, STAGE_ORDER, formatScore, dayOfTerm, dateOfDay, promiseScore, stagedScore, termLength } from './score.js';
import { headline, ogTags, SITE_NAME, SITE_ORIGIN } from './render.js';

const chevron = '<svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const arrow = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const PHOTO_CREDIT = {
  '/img/mamdani-portrait.jpg': { credit: 'NYC Mayor’s Office, CC BY 4.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Mayor_Zohran_Mamdani_October_2026.jpg' },
  '/img/mamdani-inauguration.jpg': { credit: 'Nrbelex, CC BY 4.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Zohran_Mamdani_Inauguration.jpg' },
  '/img/adams-portrait.jpg': { credit: 'Kirsty O’Connor / Cabinet Office (UK Government), CC BY 2.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Eric_Adams_at_City_Hall_2023_(3x4_cropped).jpg' },
  '/img/deblasio-portrait.jpg': { credit: 'Gage Skidmore, CC BY-SA 3.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Bill_de_Blasio_by_Gage_Skidmore.jpg' },
  '/img/nyc-citi-bikes-42nd.jpg': { credit: 'Photograph by Mike Peel (www.mikepeel.net), CC BY-SA 4.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:At_New_York_City_2023_100_-_Citi_Bikes.jpg' },
  '/img/nyc-city-hall.jpg': { credit: 'Jared Kofsky, CC BY-SA 3.0, via Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:City_Hall_of_the_City_of_New_York.JPG' },
  '/img/nyc-lower-manhattan-from-brooklyn.jpg': { credit: 'King of Hearts / Wikimedia Commons, CC BY-SA 3.0', href: 'https://commons.wikimedia.org/wiki/File:Lower_Manhattan_from_Brooklyn_May_2015_panorama.jpg' },
};

// Photo for a seat holder comes from their politician file; no per-name table.
function personPhoto(pol, fallbackAlt) {
  const ph = pol && pol.photo;
  if (!ph) return null;
  const t = ph.thumb && ph.thumb.src ? ph.thumb : ph;
  return { src: t.src, alt: t.alt || ph.alt || fallbackAlt };
}

function creditLine(src, fallback) {
  const c = fallback || PHOTO_CREDIT[src];
  if (!c) return '';
  const href = c.href || c.sourceUrl;
  const label = c.credit;
  if (href) return `<p class="ios-credit">Photo: <a href="${esc(href)}" rel="noopener">${esc(label)}</a></p>`;
  return `<p class="ios-credit">Photo: ${esc(label)}</p>`;
}

function footer(updated) {
  return `<footer class="ios-footer">
  <div class="ios-footer-cols">
    <div><h2>Sources</h2>
      <a href="/methodology/#sources">How sources are chosen</a>
      <a href="/credits/">Photo credits</a>
      <a href="/methodology/#corrections">Corrections</a>
    </div>
    <div><h2>Method</h2>
      <a href="/about-the-score/">How the score works</a>
      <a href="/methodology/#score">Staged-credit method</a>
      <a href="/methodology/#weights">Weights and deductions</a>
      <a href="/methodology/#comparison">Comparison across mayors</a>
    </div>
    <div><h2>About</h2>
      <a href="/">People we track</a>
      <a href="/methodology/#about">Independence</a>
    </div>
  </div>
  <p class="sig">Made by Hate the Spurs. Independent. Not affiliated with any government, campaign or party. Every entry links to its source.${updated ? ` Last updated ${esc(formatDate(updated))}.` : ''}</p>
</footer>`;
}

export function iosLayout({ title, description = '', body, updated, canonical = '', className = '', og = null, shellAttrs = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n` : ''}<meta name="color-scheme" content="light dark">
${ogTags(og)}<link rel="stylesheet" href="/ios.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body class="ios${className ? ` ${esc(className)}` : ''}">
<a class="skip" href="#main">Skip to content</a>
<div class="ios-shell" id="main"${shellAttrs}>
${body}
${footer(updated)}
</div>
<script src="/ios.js" defer></script>
</body>
</html>`;
}

function ladder(promiseRows) {
  const out = { none: 0, announced: 0, funded: 0, rolling_out: 0, in_effect: 0 };
  let tot = 0;
  for (const r of promiseRows) { out[r.stage] += r.weight; tot += r.weight; }
  return `<ul class="ios-ladder">${STAGE_ORDER.map((st) => {
    const w = out[st] || 0;
    const pct = tot ? Math.round((w / tot) * 100) : 0;
    return `<li><span>${esc(STAGE_LABEL[st])}</span><span class="ios-track"><i class="k-${esc(st)}" data-pct="${pct}"></i></span><b>${pct}%</b></li>`;
  }).join('')}</ul>`;
}

export function itemImage(item) {
  if (item.image && item.image.src) return { src: item.image.src, alt: item.image.alt || '' };
  if (item.id === 'act-citi-bike-member-cap') return { src: '/img/nyc-citi-bikes-42nd.jpg', alt: 'A row of Citi Bikes parked on a New York City street.' };
  if (item.id === 'act-empire-bin-rollout') return { src: '/img/nyc-city-hall.jpg', alt: 'New York City Hall.' };
  return null;
}

function stageOf(item) {
  if (item.stage) return item.stage;
  if (item.status === 'kept') return 'in_effect';
  if (item.status === 'in_progress') return 'rolling_out';
  if (item.status === 'stalled') return 'announced';
  return 'none';
}

function stageText(item) {
  const stage = stageOf(item);
  return STAGE_LABEL[stage] || statusLabel(item.status);
}

// Photo cards only: items with a real photo get the masonry treatment.
function card(item, p, { full = false } = {}) {
  const img = itemImage(item);
  const cls = `ios-card${full ? ' ios-card--full' : ''} vt-item-${item.id}`;
  return `<a class="${cls}" id="${esc(item.id)}" href="/${esc(p.id)}/${esc(item.id)}/">
    <img class="vt-item-${esc(item.id)}-img" src="${esc(img.src)}" alt="${esc(img.alt)}" width="${full ? 400 : 190}" height="${full ? 220 : 160}" loading="lazy">
    <div class="ios-card-body">
      <h3>${esc(headline(item))}</h3>
      <p class="ios-stage">${esc(stageText(item))}</p>
    </div>
  </a>`;
}

// Text-only items are plain rows: no box, one hairline, stage on the right.
function row(item, p) {
  return `<li><a class="ios-card-row" id="${esc(item.id)}" href="/${esc(p.id)}/${esc(item.id)}/"><h3>${esc(headline(item))}</h3><span class="ios-stage">${esc(stageText(item))}</span></a></li>`;
}

// Stage of each item as the score sees it (stageAsOf via stagedScore rows).
function stageMap(p, neu) {
  const m = new Map(neu.rows.map((r) => [r.id, r]));
  return (it) => m.get(it.id) || { stage: stageOf(it), status: it.status };
}

// Text rows are grouped by score stage, newest progress first. Each group is a
// <details>: collapsed by default (390), opened by ios.js at desktop widths.
const GROUP_ORDER = ['in_effect', 'rolling_out', 'funded', 'announced', 'none'];

function groupRow(item, p, ev) {
  const label = ev.stage === 'none' ? statusLabel(ev.status || item.status) : (STAGE_LABEL[ev.stage] || statusLabel(item.status));
  return `<li><a class="ios-card-row" id="${esc(item.id)}" href="/${esc(p.id)}/${esc(item.id)}/"><h3>${esc(headline(item))}</h3><span class="ios-stage">${esc(label)}</span></a></li>`;
}

function masonry(p, neu) {
  const photo = p.items.filter((i) => itemImage(i));
  const photoIds = new Set(photo.map((i) => i.id));
  const evOf = stageMap(p, neu);
  let html = '';
  if (photo.length) {
    html += '<div class="ios-masonry">';
    for (let i = 0; i < photo.length; ) {
      if (i % 3 === 0 || !photo[i + 1]) { html += card(photo[i], p, { full: true }); i += 1; continue; }
      html += `<div class="ios-row2">${card(photo[i], p)}${card(photo[i + 1], p)}</div>`;
      i += 2;
    }
    html += '</div>';
  }
  const rest = p.items.filter((i) => !photoIds.has(i.id));
  html += '<h2 class="ios-groups-title">All promises and actions by stage</h2><div class="ios-groups">';
  for (const st of GROUP_ORDER) {
    const list = rest.filter((i) => evOf(i).stage === st);
    if (!list.length) continue;
    const broken = st === 'none' ? list.filter((i) => evOf(i).status === 'broken').length : 0;
    html += `<details class="ios-group" data-group="${esc(st)}"><summary><h2 id="g-${esc(st)}">${esc(STAGE_LABEL[st])} <span class="ios-count">${list.length}</span></h2>${broken ? `<span class="ios-group-note">${broken} broken</span>` : ''}</summary><ul class="ios-rows">${list.map((it) => groupRow(it, p, evOf(it))).join('')}</ul></details>`;
  }
  html += '</div>';
  return html;
}

// Weight in each stage, counted exactly as the score counts it (rows incl. capped actions).
function stageWeights(neu) {
  const w = { none: 0, announced: 0, funded: 0, rolling_out: 0, in_effect: 0 };
  let tot = 0;
  for (const r of neu.rows) { w[r.stage] = (w[r.stage] || 0) + r.weight; tot += r.weight; }
  return { w, tot };
}

// Ring: one SVG circle per stage, drawn with stroke-dasharray attributes (no inline style).
function scoreRing(neu) {
  const { w, tot } = stageWeights(neu);
  const C = 100; // pathLength
  let off = 0;
  const order = ['in_effect', 'rolling_out', 'funded', 'announced', 'none'];
  const segs = order.map((st) => {
    const len = tot ? (w[st] / tot) * C : 0;
    const seg = len > 0 ? `<circle class="ring-seg k-${st}" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>` : '';
    off += len;
    return seg;
  }).join('');
  const legend = order.map((st) => {
    const pct = tot ? Math.round((w[st] / tot) * 100) : 0;
    return `<li><i class="ios-dot k-${st}" aria-hidden="true"></i><span>${esc(STAGE_LABEL[st])}</span><b>${pct}%</b></li>`;
  }).join('');
  const sr = order.map((st) => `${STAGE_LABEL[st]} ${tot ? Math.round((w[st] / tot) * 100) : 0}%`).join(', ');
  return `<div class="ios-score">
    <figure class="ios-ring" role="img" aria-label="Score ${esc(formatScore(neu))} out of 10. Share of weight by stage: ${esc(sr)}.">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring-bg" cx="60" cy="60" r="50"/><g transform="rotate(-90 60 60)">${segs}</g></svg>
      <figcaption><b class="ios-ring-num">${esc(formatScore(neu))}</b><span>${neu.score == null ? 'staged score' : 'out of 10'}</span></figcaption>
    </figure>
    <div class="ios-legend-block">
      <h2 class="ios-legend-title">Share of score credit</h2>
      <ul class="ios-legend">${legend}</ul>
    </div>
  </div>`;
}

function keyStats(p, neu, day) {
  const inEffect = neu.rows.filter((r) => r.stage === 'in_effect').length;
  const rolling = neu.rows.filter((r) => r.stage === 'rolling_out').length;
  const broken = neu.rows.filter((r) => r.status === 'broken').length;
  const len = p.termStart && p.termEnd ? termLength(p.termStart, p.termEnd) : null;
  const stats = [
    [p.items.length, 'items tracked'],
    [inEffect, 'in effect'],
    [rolling, 'rolling out'],
    [broken, 'broken'],
  ];
  const dayStat = day ? `<li class="ios-stat-day"><b>Day ${esc(day.toLocaleString('en-US'))}</b><span>${len ? `of ${esc(len.toLocaleString('en-US'))}` : 'in office'}</span></li>` : '';
  return `<ul class="ios-stats">${stats.map(([n, l]) => `<li><b>${esc(String(n))}</b><span>${esc(l)}</span></li>`).join('')}${dayStat}</ul>`;
}

function seatFor(p, seats) {
  return (seats || []).find((s) => (s.holders || []).some((h) => h.politicianId === p.id))
    || (seats || []).find((s) => s.id === p.seat);
}

function termSourceLabel(u) {
  if (u.includes('green-book-mayors')) return 'NYC Green Book, Mayors of the City of New York';
  if (u.includes('wikipedia.org/wiki/')) return decodeURIComponent(u.split('/wiki/')[1]).replace(/_/g, ' ') + ', Wikipedia';
  return u;
}

function predecessorScores(h, day, politicians) {
  const byId = new Map((politicians || []).map((x) => [x.id, x]));
  const pol = h.politicianId ? byId.get(h.politicianId) : null;
  const at = day && h.termStart ? dateOfDay(h.termStart, day) : null;
  if (!pol || !pol.items?.length) return { at, same: null, full: null };
  const same = at ? stagedScore(pol, { asOf: at }) : null;
  const full = stagedScore(pol, { asOf: pol.reviewedThrough });
  return { at, same, full, pol };
}

function cmpRow({ img, name, dates, score, scoreSub, note }) {
  return `<div class="ios-cmp">
      <img src="${esc(img.src)}" alt="${esc(img.alt)}" width="56" height="56">
      <div>
        <h3>${esc(name)}</h3>
        <p class="sub">${esc(dates)}</p>
        ${note ? `<p class="sub">${note}</p>` : ''}
      </div>
      <p class="ios-cmp-score"><b class="num">${esc(score)}</b><span>${esc(scoreSub)}</span></p>
    </div>`;
}

function yearSpan(h) {
  return `${String(h.termStart).slice(0, 4)}–${String(h.termEnd).slice(0, 4)}`;
}

function listNames(names) {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function comparisonPanel(p, neu, seats, politicians = []) {
  const day = p.termStart && neu.asOf ? dayOfTerm(p.termStart, neu.asOf) : null;
  const seat = seatFor(p, seats);
  const holders = seat ? seat.holders : [];
  const sources = [...new Set(holders.map((h) => h.termSource).filter(Boolean))];
  const byId = new Map((politicians || []).map((x) => [x.id, x]));
  const past = holders.filter((h) => h.politicianId !== p.id);
  if (!past.length) return '';
  const self = personPhoto(p, p.name) || { src: portraitOf(p), alt: p.name };
  const others = past.map((h) => {
    const pol = h.politicianId ? byId.get(h.politicianId) : null;
    const pic = personPhoto(pol, h.name) || { src: '/img/nyc-city-hall.jpg', alt: '' };
    const { at, same, full } = predecessorScores(h, day, politicians);
    const hasSame = same && same.score != null;
    const fullText = full && full.score != null ? `Full term: ${esc(formatScore(full))}` : (full ? 'Full term: not enough record yet' : '');
    return cmpRow({
      img: pic,
      name: h.name,
      dates: `${formatShortDate(h.termStart)} – ${formatShortDate(h.termEnd)}`,
      score: hasSame ? formatScore(same) : '—',
      scoreSub: hasSame ? `at day ${day}` : (at ? `no record by ${formatShortDate(at)}` : 'no record yet'),
      note: fullText,
    });
  }).join('');
  const sourceLine = sources.length
    ? `<p class="sub">Term dates: ${sources.map((u) => `<a class="ios-inline-link" href="${esc(u)}" rel="noopener">${esc(termSourceLabel(u))}</a>`).join(', ')}.</p>`
    : '';
  const pastLabel = (seat && seat.pastLabel) || 'past officeholders';
  const names = listNames(past.map((h) => `${h.name} (${yearSpan(h)})`));
  return `<section class="ios-panel" id="compare">
    <h2>Compared with ${esc(pastLabel)}</h2>
    <p>The same staged-credit rules apply to everyone. A score is published only when at least five campaign or in-office promises have an official-source status other than “Not started.” Records for ${esc(names)} are built from official campaign platforms, official plans, management reports and official releases.</p>
    <p>Each comparison uses day ${day ?? '—'} of that person’s term, so a first-year record is not judged against a full term. Full-term scores are shown as well. ${esc(p.name)} has been in office ${day ?? '—'} days as of ${esc(formatDate(neu.asOf))}.</p>
    <div class="ios-compare">
      ${cmpRow({ img: self, name: p.name, dates: `${formatShortDate(p.termStart)} – ${formatShortDate(p.termEnd)}`, score: formatScore(neu), scoreSub: `at day ${day ?? '—'}`, note: 'Full term: in progress' })}
      ${others}
    </div>
    ${sourceLine}
  </section>`;
}

function methodPanel(neu, old) {
  return `<section class="ios-panel" id="method">
    <h2>How the score is built</h2>
    <p>Each promise gets credit only for the latest stage an official source supports: no action 0%, announced 15%, funded or legislated 40%, rolling out 70%, in effect and measured 100%. Broken, reversed or dropped promises get 0% and still count in the denominator.</p>
    <p>Weights are 3 for a citywide or core campaign pledge, 2 for a major program, and 1 for a narrow or local item. Standalone actions count too, but their total weight is capped at ${Math.round(ACTION_WEIGHT_SHARE_CAP * 100)}% of the promise weight so announcements cannot inflate the score without bound.</p>
    <p class="ios-gap">Share of promise weight at each stage:</p>
    ${ladder(neu.promiseRows)}
    <p class="ios-gap">Previous formula: ${esc(formatScore(old))} out of 10. It counted kept and in-progress promises only.</p>
    <p class="ios-gap"><a class="ios-link" href="/methodology/">read the method</a></p>
    <p><a class="ios-link" href="/about-the-score/">How the score works</a></p>
  </section>`;
}

function channelsPanel(p) {
  const list = p.channels || [];
  if (!list.length) return '';
  const items = list.map((c) => `<li><span>${esc(c.kind)}</span><a href="${esc(c.url)}" rel="noopener">${esc(c.label)}</a></li>`).join('');
  return `<section class="ios-panel" id="channels">
    <h2>Official channels</h2>
    <ul class="ios-channels">${items}</ul>
  </section>`;
}

function portraitOf(p) {
  return (p.photo && p.photo.thumb && p.photo.thumb.src) || (p.photo && p.photo.src) || '';
}

function nextOfficial(p, seats, politicians) {
  const seat = seatFor(p, seats);
  const byId = new Map((politicians || []).map((x) => [x.id, x]));
  const h = (seat?.holders || []).find((x) => x.politicianId && x.politicianId !== p.id && byId.has(x.politicianId));
  return h ? { holder: h, pol: byId.get(h.politicianId) } : null;
}

function peekBlock(p, seats, politicians, day) {
  const next = nextOfficial(p, seats, politicians);
  if (!next) return '';
  const { holder, pol } = next;
  const firstIds = (pol.featured || []).concat(pol.items.map((i) => i.id));
  const seen = new Set();
  const firstTwo = firstIds.map((id) => pol.items.find((i) => i.id === id)).filter((i) => i && !seen.has(i.id) && seen.add(i.id)).slice(0, 2);
  const pic = personPhoto(pol, pol.name);
  const same = predecessorScores(holder, day, politicians).same;
  const scoreLine = same && same.score != null ? `${formatScore(same)} at day ${day}` : 'score not published yet';
  const tiles = firstTwo.map((it) => {
    const img = itemImage(it);
    return `<div class="ios-peek-tile">${img ? `<img src="${esc(img.src)}" alt="" width="190" height="80" loading="lazy">` : ''}<h3>${esc(headline(it))}</h3><p class="ios-stage">${esc(stageText(it))}</p></div>`;
  }).join('');
  return `<a class="ios-peek-wrap" href="/${esc(pol.id)}/" data-next>
    <p class="ios-next">Pull up for the next official</p>
    <p class="ios-peek-who">${pic ? `<img src="${esc(pic.src)}" alt="" width="32" height="32">` : ''}<span><b>${esc(pol.name)}</b> ${esc(yearSpan(holder))} · ${esc(scoreLine)}</span></p>
    <div class="ios-peek" aria-hidden="true">${tiles}</div>
  </a>`;
}

function photoCredits(srcs) {
  const seen = new Set();
  const parts = [];
  for (const src of srcs) {
    if (!src || seen.has(src)) continue;
    seen.add(src);
    const c = PHOTO_CREDIT[src];
    if (c) parts.push(esc(c.credit.replace(/, via Wikimedia Commons$/, '')));
  }
  if (!parts.length) return '';
  return `<p class="ios-credit ios-credit--grid">Photos: ${parts.join(' · ')} · <a href="/credits/">all credits</a></p>`;
}

export function renderIosTracker(p, { seats = [], politicians = [] } = {}) {
  const neu = stagedScore(p);
  const old = promiseScore(p);
  const portrait = portraitOf(p);
  const hero = (p.photo && p.photo.src) || portrait;
  const heroAlt = (p.photo && p.photo.alt) || p.name;
  const heroCredit = (p.photo && p.photo.credit)
    ? { credit: p.photo.credit, href: p.photo.sourceUrl }
    : PHOTO_CREDIT[hero];
  const day = p.termStart && neu.asOf ? dayOfTerm(p.termStart, neu.asOf) : null;
  const full = old.full;
  const scoreText = neu.score == null ? formatScore(neu) : `${formatScore(neu)} out of 10`;
  const sub = `${p.office} · score ${scoreText}`;
  const inOffice = p.termStart
    ? `In office since ${formatDate(p.termStart)}.${day && full ? ` Today is day ${day.toLocaleString('en-US')} of ${full.toLocaleString('en-US')} in this term.` : ''} Checked through ${formatDate(p.reviewedThrough)}.`
    : `Checked through ${formatDate(p.reviewedThrough)}.`;
  const seat = seatFor(p, seats);
  const pastPhotos = (seat?.holders || []).filter((h) => h.politicianId && h.politicianId !== p.id)
    .map((h) => (politicians || []).find((x) => x.id === h.politicianId)).map((pol) => personPhoto(pol, '')?.src);
  const credits = photoCredits([...p.items.map((i) => itemImage(i)?.src), portrait, ...pastPhotos]);
  const body = `
<header class="ios-header">
  <button type="button" class="ios-back" data-go-hero aria-label="Back">${chevron}</button>
  <div class="ios-header-text official-title">
    <div class="ios-nav-title">${esc(p.name)}</div>
    <div class="ios-nav-sub">${esc(sub)}</div>
  </div>
</header>
<section class="ios-hero">
  <img class="ios-hero-img official-photo" src="${esc(hero)}" alt="${esc(heroAlt)}" width="${p.photo?.width || 960}" height="${p.photo?.height || 1200}">
  <div class="ios-hero-text">
    <h1 class="official-title-hero">${esc(p.name)}</h1>
    <p class="sub">${esc(sub)}</p>
    ${scoreRing(neu)}
    ${keyStats(p, neu, day)}
    <p class="sub ios-inoffice">${esc(inOffice)}</p>
    ${creditLine(hero, heroCredit)}
  </div>
</section>
<div class="ios-grid" id="promises">
  <div class="ios-row2 ios-lead">
    <div class="ios-slot official-photo-slot"><img class="official-photo" src="${esc(hero)}" alt="${esc(heroAlt)}" width="480" height="600"></div>
    <div class="ios-scorecard">
      ${scoreRing(neu)}
      <p class="sub">${neu.score == null ? 'Staged-credit score' : `Staged-credit score at day ${day ?? '—'}`}. ${p.items.length} promises and actions, each with an official source.</p>
    </div>
  </div>
  <div class="ios-grid-body">
    ${masonry(p, neu)}
    ${credits}
    <div class="ios-panels">
      ${comparisonPanel(p, neu, seats, politicians)}
      ${methodPanel(neu, old)}
      ${channelsPanel(p)}
    </div>
    ${peekBlock(p, seats, politicians, day)}
  </div>
</div>
<a class="ios-pill ios-pill--hero" href="#promises" data-go-grid>
  ${portrait ? `<img src="${esc(portrait)}" alt="" width="48" height="48">` : ''}
  <span class="ios-pill-label">See promises</span>
  <span class="ios-pill-icon">${arrow}</span>
</a>
`;
  return iosLayout({
    title: `${p.name} | ${SITE_NAME}`,
    description: `${p.name}, ${p.office}. Staged-credit score ${formatScore(neu)}. Previous formula ${formatScore(old)}.`,
    body,
    updated: p.reviewedThrough,
    canonical: `${SITE_ORIGIN}/${p.id}/`,
    shellAttrs: ' data-view="hero"',
    og: {
      title: p.name,
      description: `${p.office}. Staged-credit score ${formatScore(neu)}.`,
      url: `${SITE_ORIGIN}/${p.id}/`,
      image: `${SITE_ORIGIN}/og/${p.id}.png`,
      alt: p.name,
    },
  });
}

export function renderIosItem(p, item) {
  const neu = stagedScore(p);
  const ev = neu.rows.find((r) => r.id === item.id);
  const stage = ev ? ev.stage : stageOf(item);
  const img = itemImage(item);
  const src = img?.src || ((p.photo && p.photo.src) || portraitOf(p));
  const alt = img ? img.alt : ((p.photo && p.photo.alt) || p.name);
  const portrait = portraitOf(p);
  const sources = (item.sources || []).map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>${s.date ? ` (${esc(formatShortDate(s.date))})` : ''} — ${esc(s.publisher)}</li>`).join('');
  const credit = img
    ? creditLine(src)
    : creditLine(src, (p.photo && p.photo.src === src && p.photo.credit) ? { credit: p.photo.credit, href: p.photo.sourceUrl } : null);
  const stageName = STAGE_LABEL[stage] || statusLabel(item.status);
  const subLine = `${stageName}${ev ? ` · counts for ${Math.round(ev.credit * 100)}% so far` : ''} · updated ${formatShortDate(item.dates.lastUpdated)}`;
  const body = `
<header class="ios-header">
  <a class="ios-back" href="/${esc(p.id)}/#promises" aria-label="Back">${chevron}</a>
  <div class="ios-header-text">
    <div class="ios-nav-title">${esc(headline(item))}</div>
    <div class="ios-nav-sub">${esc(stageName)}</div>
  </div>
</header>
<article class="ios-item">
  <img class="ios-hero-img vt-item-${esc(item.id)}-img" src="${esc(src)}" alt="${esc(alt)}" width="800" height="360">
  ${credit}
  <h1 data-title-watch>${esc(headline(item))}</h1>
  <p class="sub">${esc(subLine)}</p>
  <p class="prose">${esc(item.summary)}</p>
  ${item.forYou ? `<p class="prose">${esc(item.forYou)}</p>` : ''}
  ${item.rationale ? `<p class="prose">${esc(item.rationale)}</p>` : ''}
  <div class="ios-pop" id="src-pop" role="dialog" aria-labelledby="src-pop-h">
    <h4 id="src-pop-h">Official sources</h4>
    ${sources ? `<ol>${sources}</ol>` : '<p>No official source is linked yet.</p>'}
    <span class="caret" aria-hidden="true"></span>
  </div>
</article>
<a class="ios-pill" href="#src-pop" data-pop="src-pop" aria-controls="src-pop" aria-expanded="false">
  ${portrait ? `<img src="${esc(portrait)}" alt="" width="48" height="48">` : ''}
  <span class="ios-pill-label">See sources</span>
  <span class="ios-pill-icon">${arrow}</span>
</a>`;
  return iosLayout({
    title: `${headline(item)} · ${p.name} | ${SITE_NAME}`,
    description: item.summary,
    body,
    updated: item.dates.lastUpdated,
    canonical: `${SITE_ORIGIN}/${p.id}/${item.id}/`,
    shellAttrs: ' data-page="item"',
    og: {
      title: `${headline(item)} · ${p.name}`,
      description: item.summary,
      url: `${SITE_ORIGIN}/${p.id}/${item.id}/`,
      image: `${SITE_ORIGIN}/og/${p.id}.png`,
      alt: p.name,
    },
  });
}

export function renderCredits(politicians = []) {
  const items = Object.entries(PHOTO_CREDIT).map(([src, c]) => `<li><img src="${esc(src)}" alt="" width="120" height="80"><p><a href="${esc(c.href)}" rel="noopener">${esc(c.credit)}</a></p></li>`).join('');
  const body = `<header class="ios-header">
  <a class="ios-back" href="/" aria-label="Back">${chevron}</a>
  <div class="ios-header-text"><div class="ios-nav-title">Photo credits</div><div class="ios-nav-sub">Licensed photographs used on this site</div></div>
</header>
<div class="ios-item">
  <h1>Photo credits</h1>
  <p class="sub">Every photograph has a named author and a public licence. No generated images were used.</p>
  <ul class="ios-credit-list">${items}</ul>
</div>`;
  return iosLayout({
    title: `Photo credits | ${SITE_NAME}`,
    description: 'Licences and attribution for photographs used on Promise Tracker.',
    body,
    updated: maxDate(politicians.map(lastUpdated)),
    canonical: `${SITE_ORIGIN}/credits/`,
    shellAttrs: ' data-page="item"',
  });
}

export function usesIosChrome(p) {
  return p?.id === 'zohran-mamdani';
}
