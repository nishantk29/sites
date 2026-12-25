// City Hall Explained, the city guide: how New York City is run, and what each of the mayor's policies would take.
// Content is data/guide/*.json. Every statement carries the ids of the sources behind it.
// Each page has one picture, a river that runs from the furthest place with a say (Washington) down to your street.
// These functions write the words and say where the gates and the land are; public/guide.js draws the river from that.
import { esc, formatDate } from '../lib.js';
import { layout } from '../render.js';
import { WORDS, today } from '../../public/flow.js';

export const GUIDE_NAME = 'City Hall Explained';
const ORIGIN = 'https://cityhall.hatethespurs.com';

/** What every page of the guide shares: the settings and 404 pages (src/render.js) take it too. */
export const GUIDE_SITE = {
  name: GUIDE_NAME,
  help: { href: '/about/', label: 'Where this comes from' },
  styles: ['/upstream.css', '/guide.css'],
  bodyClass: 'rc up',
  preload: ['/fonts/source-serif-4-italic-var.woff2', '/fonts/schibsted-grotesk-var.woff2'],
};

// Where each plan stands is in data/guide/status.json.
// The places a decision can sit, furthest upstream first. Each has its own colour of land (public/upstream.css).
const PLACES = { washington: 'Washington', albany: 'Albany', authority: 'State authority', city: 'City Hall', neighborhood: 'Neighborhood', voters: 'Your street' };
const DISTANCE = Object.keys(PLACES);

// The front page's river tries a few plans with very different routes; the full list sits below it.
const FEATURED = { 'free-buses': 'Free buses', 'rent-freeze': 'Frozen rents', 'child-care': 'Free child care', 'grocery-stores': 'City grocery stores', jails: 'Closing Rikers', taxes: 'Taxing the wealthy' };

// Where each part of government sits along the river, for the front page's index and the colour of its own page.
const BANKS = [
  ['washington', 'Washington', ['washington']],
  ['albany', 'Albany', ['albany']],
  ['authority', 'Shared between them', ['authorities', 'transit', 'housing', 'schools', 'police', 'courts']],
  ['city', 'City Hall', ['mayor', 'council', 'budget', 'laws-and-rules', 'land-use', 'comptroller-advocate', 'agencies']],
  ['voters', 'Your street', ['borough-neighborhood', 'elections']],
];

const REACHES = [
  ['city', 'Decided in the city', 'The mayor, the Council and city bodies have a part. Nobody further up is on the route.'],
  ['albany', 'Up to Albany', 'These also need the governor, the State Legislature or a State body such as the MTA.'],
  ['washington', 'All the way to\u00a0Washington', 'Congress or a federal agency has a part in these.'],
];

// A date or an amount of money is never split across two lines, and a heading does not end on a lone word.
// Scripts and tags are left as they are.
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const whole = (html) => html.split(/(<script[\s\S]*?<\/script>|<[^>]*>)/).map((part, i) => (i % 2 ? part : part
  .replace(new RegExp(`(${MONTHS}) (\\d{1,2})(, )?(?=\\d{4})`, 'g'), (m, month, day, comma) => `${month}\u00a0${day}${comma ? ',\u00a0' : ''}`)
  .replace(new RegExp(`(${MONTHS}) (\\d{1,4})\\b`, 'g'), '$1\u00a0$2')
  .replace(/(\$[\d.,]+) (million|billion)/g, '$1\u00a0$2')
  .replace(/City Hall/g, 'City\u00a0Hall'))).join('')
  .replace(/(<h[123][^>]*>(?:<a [^>]*>)?[^<]* )([^ <]+) ([^ <]+)(?=(?:<\/a>)?<\/h[123]>)/g, (m, head, a, b) => (a.length + b.length < 20 ? `${head}${a}\u00a0${b}` : m));

const page = ({ title, description, path, body, current, river = true }) => layout({
  ...GUIDE_SITE, title: path === '/' ? title : `${title} | ${GUIDE_NAME}`, description, body: whole(body), current, canonical: `${ORIGIN}${path}`,
  og: { title, description, url: `${ORIGIN}${path}`, image: `${ORIGIN}/img/upstream.jpg`, alt: 'A blue river with red gates across yellow land.' },
  modules: river ? ['/guide.js'] : [],
});

/** Numbers each source in the order a page first cites it, and prints the marks. */
function citer(sources) {
  const order = [];
  const mark = (ids = []) => `<span class="up-cite">${ids.map((id) => {
    if (!sources[id]) throw new Error(`unknown source ${id}`);
    if (!order.includes(id)) order.push(id);
    const n = order.indexOf(id) + 1;
    return `<a href="#src-${n}" aria-label="Source ${n}">${n}</a>`;
  }).join(' ')}</span>`;
  const list = (checked) => `<section class="up-end" aria-labelledby="sources"><div class="up-wrap"><h2 id="sources">Sources</h2>
<p class="up-checked">Checked <time datetime="${esc(checked)}">${esc(formatDate(checked))}</time>. An AI wrote this page from these sources.</p>
<ol class="up-sources">${order.map((id, i) => {
    const s = sources[id];
    return `<li id="src-${i + 1}"><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>${esc(s.publisher)}${s.date ? `, ${esc(formatDate(s.date))}` : ''}</li>`;
  }).join('')}</ol></div></section>`;
  return { mark, list };
}

const bodyOf = (guide, id) => guide.bodies.find((b) => b.id === id);
const distance = (level) => DISTANCE.indexOf(level);
/** A plan's route with the furthest body first: water has to pass every gate to reach you. */
const downstream = (guide, route) => route.map((r) => ({ ...r, ...bodyOf(guide, r.body) })).sort((a, b) => distance(a.level) - distance(b.level));
const furthest = (guide, d) => downstream(guide, d.route)[0].level;

/** A plan's gates with what each body has done, where status.json has it. */
function standing(guide, id, route) {
  const known = guide.status.plans[id];
  if (!known) return null;
  return route.map((r) => {
    const g = known.gates[r.body];
    if (!g) throw new Error(`status.json: ${id} has no gate for ${r.body}`);
    const from = g.url ? `${g.by}${g.date ? `, ${formatDate(g.date)}` : ''}` : '';
    return { ...r, yes: g.yes, note: g.note, url: g.url, from };
  });
}

const canvas = '<div class="up-bed" aria-hidden="true"><div class="up-fix"><canvas class="up-river"></canvas></div></div>';
const course = (id, body) => `<div class="up-course" data-course="${esc(id)}">${canvas}<div class="up-land">${body}</div></div>`;
/** One stretch of river: words on the left bank, the right bank, or both. beside: on a phone the river runs alongside it. */
const stretch = (land, left, right, { cls = '', beside = false, attrs = '' } = {}) => `<section class="up-sec${cls}${beside ? ' up-beside' : ''}" data-zone="${land}"${attrs}>${left ? `<div class="is-l">${left}</div>` : ''}${right ? `<div class="is-r">${right}</div>` : ''}</section>`;
/** On a phone the river moves to the very edge here, so the longer reading below it gets more width. */
const LEAVE = (land) => `<div class="up-leave" data-zone="${land}"></div>`;

export function renderHome(guide) {
  const featured = Object.keys(FEATURED).filter((id) => guide.policyPages[id]);
  const plans = Object.fromEntries(featured.map((id) => {
    const d = guide.policyPages[id];
    const route = standing(guide, id, downstream(guide, d.route)).map(({ name, level, yes, note, url, from }) => ({ name, place: PLACES[level], yes, note, url, from }));
    return [id, { title: guide.policies.find((p) => p.id === id).title, href: `/policies/${id}/`, now: guide.status.plans[id].now, checked: formatDate(guide.status.checked), route }];
  }));
  const first = plans[featured[0]];
  const firstNow = today(first.route);
  const word = (r) => (r.yes ? `<a href="${esc(r.url)}" rel="noopener">${WORDS.true}</a>` : WORDS[r.yes]);
  const written = guide.policies.filter((p) => guide.policyPages[p.id]);
  const reachOf = (p) => { const f = furthest(guide, guide.policyPages[p.id]); return f === 'washington' ? f : distance(f) < distance('city') ? 'albany' : 'city'; };
  const body = `<section class="up-hero" data-hero>
<canvas class="up-river" aria-hidden="true"></canvas>
<div class="up-wrap up-hero__in">
  <div class="up-hero__words"><h1>Who has to say yes?</h1>
    <p>The river is a plan from New York City’s mayor. Each red gate is someone who has to agree. Open gates have said yes. Tap a shut one to try it.</p></div>
  <ul class="up-picks" aria-label="Pick a plan">${featured.map((id) => `<li><a href="/policies/${id}/" data-plan="${id}">${FEATURED[id]}</a></li>`).join('')}</ul>
  <div class="up-space"></div>
  <ol class="up-gates" data-gates aria-label="Who has to agree">${first.route.map((r) => `<li${r.yes ? ' class="is-yes"' : ''}><span>${esc(r.name)}<small>${esc(r.place)}: ${word(r)}</small></span></li>`).join('')}</ol>
  <p class="up-street" data-street><b>Your street</b><small>The plan arrives when every gate is open</small></p>
  <div class="up-told" data-told role="status"><b>${esc(firstNow.title)}</b><p>${esc(`${first.now} ${firstNow.also}`.trim())} Checked ${esc(first.checked)}.</p></div>
</div></section>
<script type="application/json" id="plans-data">${JSON.stringify(plans).replace(/</g, '\\u003c')}</script>
<div id="policies">${REACHES.map(([land, title, line]) => `<section class="up-reach" data-land="${land}"><div class="up-wrap"><div><h2>${title}</h2><p>${line}</p></div>
  <ul class="up-plans">${written.filter((p) => reachOf(p) === land).map((p) => `<li><a href="/policies/${p.id}/">${esc(p.title)}</a></li>`).join('')}</ul></div></section>`).join('')}</div>
<section class="up-intro" id="government"><div class="up-wrap"><h2>How the city is run</h2><p class="up-lead">From the furthest away to the closest.</p></div></section>
${course('home', BANKS.map(([land, title, ids], i) => {
    const list = `<ul class="up-list">${ids.map((id) => guide.parts.find((p) => p.id === id)).map((p) => `<li class="up-links"><a href="/government/${p.id}/">${esc(p.title)}</a><p>${esc(p.line)}</p></li>`).join('')}</ul>`;
    const head = `<h3>${title}</h3>`;
    return i % 2 ? stretch(land, list, head, { beside: true, cls: ' up-bank up-bank--turned' }) : stretch(land, head, list, { beside: true, cls: ' up-bank' });
  }).join(''))}
<section class="up-compass" data-compass hidden><div class="up-wrap">
  <button class="up-north" type="button" data-north aria-pressed="false" aria-label="North"><svg viewBox="0 0 64 84" aria-hidden="true"><path d="M32 6l13 52-13-9-13 9z" fill="currentColor"/><path d="M25 80V64l14 16V64" fill="none" stroke="currentColor" stroke-width="3.5"/></svg></button>
  <p data-north-says role="status">Which way is north?</p>
</div></section>`;
  return page({ title: `${GUIDE_NAME}: who decides what in New York City`, description: 'A guide to who decides what in New York, and what the mayor’s plans would take.', path: '/', body, current: '/' });
}

const items = (cite, list) => `<ul class="up-list">${list.map((x) => `<li><p>${esc(x.text)}${cite.mark(x.s)}</p></li>`).join('')}</ul>`;
const block = (title, body) => `<h2>${title}</h2>${body}`;
const lead = (cite, x) => `<p class="up-lead">${esc(x.text)}${cite.mark(x.s)}</p>`;
const back = (href, label) => `<p class="up-back"><a href="${href}">${label}</a></p>`;
const links = (list) => `<ul class="up-links">${list.map(([href, title, line]) => `<li><a href="${href}">${esc(title)}</a>${line ? `<p>${esc(line)}</p>` : ''}</li>`).join('')}</ul>`;

/** The page after this one in the same list. */
const next = (label, href, title) => `<nav class="up-next" aria-label="${label}"><div class="up-wrap"><p>${label}</p><h2><a href="${href}">${esc(title)}</a></h2></div></nav>`;
const after = (list, id) => list[(list.findIndex((x) => x.id === id) + 1) % list.length];

export function renderPolicy(guide, id) {
  const meta = guide.policies.find((p) => p.id === id);
  const d = guide.policyPages[id];
  if (!meta || !d) return null;
  const cite = citer(d.sources);
  const plain = downstream(guide, d.route);
  const route = standing(guide, id, plain) ?? plain;
  const known = guide.status.plans[id];
  const top = route[0].level;
  const land = route.at(-1).level;
  const gate = (r, i) => {
    const now = known ? `<p class="up-state"><b>${WORDS[r.yes].replace(/^./, (c) => c.toUpperCase())}.</b> ${esc(r.note)}${r.url ? ` <a href="${esc(r.url)}" rel="noopener">Source: ${esc(r.from)}</a>` : ''}</p>` : '';
    const words = `<h3>${esc(r.name)}</h3><p>${esc(r.does)}${cite.mark(r.s)}</p>${now}`;
    return `<li class="up-sec up-stop up-beside" data-gate${r.yes ? ' data-yes' : ''} data-zone="${r.level}"><div class="${i % 2 ? 'is-r' : 'is-l'}">${words}</div></li>`;
  };
  const body = [
    stretch(top, `${back('/#policies', 'All the plans')}<h1>${esc(meta.title)}</h1>`, `${lead(cite, d.what)}<p>${esc(d.line)}</p>`, { cls: ' up-top', beside: true }),
    stretch(top, block('Who has to agree', `<p>Each red gate is someone who has to say yes. They run from the furthest away to the closest.${known ? ` An open gate has said yes, as checked on ${esc(formatDate(guide.status.checked))}.` : ''}</p>`), '', { beside: true, cls: ' up-say' }),
    `<ol>${route.map(gate).join('')}</ol>`,
    LEAVE(land),
    stretch(land, '', block(`Where it stood on <time datetime="${esc(d.now.asOf)}">${esc(formatDate(d.now.asOf))}</time>`, lead(cite, d.now))),
    d.split ? stretch(land, ...d.split.slice(0, 2).map((x) => `<p><span class="up-big">${esc(x.value)}</span> ${esc(x.label)}${cite.mark(x.s)}</p>`), { cls: ' up-split', attrs: ` data-share="${(d.split[0].amount / (d.split[0].amount + d.split[1].amount)).toFixed(3)}"` }) : '',
    stretch(land, block('What it costs, and who pays', items(cite, d.money)), d.trial ? block('What has been tried', items(cite, [d.trial])) : ''),
    stretch(land, block('The case for', items(cite, d.for)), block('The case against', items(cite, d.against))),
    stretch(land, block('What is not settled', items(cite, d.unclear)), block('Learn the parts', links(d.parts.map((pid) => guide.parts.find((p) => p.id === pid)).map((p) => [`/government/${p.id}/`, p.title, p.line])))),
  ].join('');
  const n = after(guide.policies.filter((p) => guide.policyPages[p.id]), id);
  return page({ title: meta.title, description: d.line, path: `/policies/${id}/`, body: `${course(id, body)}${next('Next plan', `/policies/${n.id}/`, n.title)}${cite.list(d.checked)}` });
}

const landOf = (id) => BANKS.find(([, , ids]) => ids.includes(id))[0];

export function renderPart(guide, id) {
  const meta = guide.parts.find((p) => p.id === id);
  const d = guide.partPages[id];
  if (!meta || !d) return null;
  const cite = citer(d.sources);
  const land = landOf(id);
  const figure = d.figure ? `<p class="up-figure"><span class="up-big">${esc(d.figure.value)}</span> ${esc(d.figure.label)}${cite.mark(d.figure.s)}</p>` : '';
  const steps = d.steps ? `${stretch(land, `<h2>${esc(d.steps.h)}</h2><p>Each red gate is a step. Someone has to act there before it goes further.</p>`, '', { beside: true, cls: ' up-say' })}<ol>${d.steps.items.map((s, i) => `<li class="up-sec up-stop up-beside" data-gate data-zone="${land}"><div class="${i % 2 ? 'is-r' : 'is-l'}"><p class="up-when">${esc(s.when)}</p><h3>${esc(s.who)}</h3><p>${esc(s.text)}${cite.mark(s.s)}</p></div></li>`).join('')}</ol>` : '';
  const blocks = d.sections.map((s) => block(esc(s.h), items(cite, s.items)));
  const plans = (d.policies || []).map((pid) => guide.policies.find((p) => p.id === pid)).filter((p) => p && guide.policyPages[p.id]);
  if (plans.length) blocks.push(block('Plans that depend on it', links(plans.map((p) => [`/policies/${p.id}/`, p.title]))));
  const rows = [];
  for (let i = 0; i < blocks.length; i += 2) rows.push(stretch(land, blocks[i], blocks[i + 1]));
  const top = stretch(land, `${back('/#government', 'How the city is run')}<h1>${esc(meta.title)}</h1>${figure}`, lead(cite, d.intro), { cls: ' up-top', beside: true });
  const n = after(BANKS.flatMap(([, , ids]) => ids).map((x) => ({ id: x })), id);
  return page({ title: meta.title, description: meta.line, path: `/government/${id}/`, body: `${course(id, `${top}${steps}${LEAVE(land)}${rows.join('')}`)}${next('Next page', `/government/${n.id}/`, guide.parts.find((p) => p.id === n.id).title)}${cite.list(d.checked)}` });
}

const textPage = ({ title, lede, sections, path }) => page({
  title, description: lede, path, current: path, river: false,
  body: `<div class="nk-textpage rc-text">
<h1>${title}</h1>
<p class="nk-textpage__lede">${lede}</p>
${sections.map(([h, text]) => `<section class="nk-textpage__section"><h2>${h}</h2><p>${text}</p></section>`).join('\n')}
</div>`,
});

export const renderAbout = () => textPage({
  title: 'Where this comes from', path: '/about/',
  lede: 'Every statement about how the city works carries a number that leads to its source.',
  sections: [
    ['Which sources', 'Laws, the City Charter and official reports come first. News reports are used for what someone said and for events with no official record.'],
    ['Dates', 'Each page shows the day it was checked. Anything likely to change is dated where it appears. An AI wrote these pages from the linked sources, so follow the link before you rely on a detail.'],
    ['How to read the river', 'The river is a plan on its way to you. A red gate is a person or body that has to agree or has a job to do, and an open gate means a yes. On the front page, and on the pages for those plans, a gate drawn open has said yes and links to where that is recorded. A shut gate has not, or we could not confirm it. You can open shut gates on the front page to try it; those are drawn hollow and do not show what has happened. Gates are placed by how far they are from you, from Washington down to your street. That is not always the order they act in.'],
    ['Who runs this', 'This is an independent project. It is not affiliated with any government, campaign or party.'],
  ],
});

export const renderGuideCredits = () => textPage({
  title: 'Credits', path: '/credits/',
  lede: 'The river is drawn by this site’s own code. There are no photos.',
  sections: [
    ['Type', 'Headings are set in <a href="https://github.com/adobe-fonts/source-serif" rel="noopener">Source Serif 4</a> by Frank Grießhammer for Adobe. Text is set in <a href="https://github.com/schibsted/schibsted-grotesk" rel="noopener">Schibsted Grotesk</a> by Bakken &amp; Bæck and Henrik Kongsvoll. Both are used under the SIL Open Font License 1.1.'],
    ['Records', 'Each page lists the laws, reports and news stories it rests on.'],
  ],
});
