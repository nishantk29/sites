// The city guide: how New York City is run, and what each of the mayor's policies would take.
// Content is data/guide/*.json. Every statement carries the ids of the sources behind it.
import { esc, formatDate } from '../lib.js';
import { layout } from '../render.js';

export const GUIDE_NAME = 'How New York Runs';
const ORIGIN = 'https://receipts.hatethespurs.com';

const LEVELS = [
  ['washington', 'Washington'],
  ['albany', 'Albany'],
  ['authority', 'State authorities'],
  ['city', 'City Hall'],
  ['neighborhood', 'Borough and block'],
  ['voters', 'You'],
];

// The home picture shows a few plans with very different routes; the full list sits below it.
const FEATURED = ['rent-freeze', 'free-buses', 'child-care', 'jails', 'grocery-stores', 'taxes'];

const page = ({ title, description, path, body, current }) => layout({
  title: path === '/' ? title : `${title} | ${GUIDE_NAME}`, description, body, current, canonical: `${ORIGIN}${path}`,
  name: GUIDE_NAME, help: { href: '/about/', label: 'Where this comes from' }, styles: ['/guide.css'], scripts: path === '/' ? ['/guide.js'] : [],
});

/** Numbers each source in the order a page first cites it, and prints the marks. */
function citer(sources) {
  const order = [];
  const mark = (ids = []) => `<span class="gd-cite">${ids.map((id) => {
    if (!sources[id]) throw new Error(`unknown source ${id}`);
    if (!order.includes(id)) order.push(id);
    const n = order.indexOf(id) + 1;
    return `<a href="#src-${n}" aria-label="Source ${n}">${n}</a>`;
  }).join('')}</span>`;
  const list = () => `<section class="gd-band" aria-labelledby="sources"><div class="wrap"><h2 class="rc-h2" id="sources">Sources</h2><ol class="rc-sources">${order.map((id, i) => {
    const s = sources[id];
    return `<li id="src-${i + 1}"><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a><span class="rc-sources__by">${esc(s.publisher)}${s.date ? `, ${esc(formatDate(s.date))}` : ''}</span></li>`;
  }).join('')}</ol></div></section>`;
  return { mark, list };
}

const said = (cite) => (item) => `<li><p>${esc(item.text)}${cite.mark(item.s)}</p></li>`;
const bodyName = (guide, id) => guide.bodies.find((b) => b.id === id)?.name || id;

/** The home page's picture: each level of government and who sits in it. public/guide.js lights a policy's route. */
function ladder(guide) {
  return `<ol class="gd-ladder">${LEVELS.map(([level, label]) => `<li class="gd-level" data-level="${level}"><h3>${label}</h3><ul>${guide.bodies.filter((b) => b.level === level).map((b) => `<li data-body="${b.id}"><span class="gd-step" aria-hidden="true"></span>${esc(b.name)}</li>`).join('')}</ul></li>`).join('')}</ol>`;
}

export function renderHome(guide) {
  const featured = FEATURED.map((id) => guide.policies.find((p) => p.id === id)).filter((p) => p && guide.policyPages[p.id]);
  const topics = [...new Set(guide.policies.map((p) => p.topic))];
  const body = `<section class="rc-hero"><div class="wrap gd-hero">
  <div class="rc-hero__words">
    <h1 class="rc-h1">Who has the power in New York City?</h1>
    <p class="rc-lede">The mayor cannot do most things alone. Pick one of the mayor’s plans to see who else has to agree.</p>
    <ul class="gd-picks" data-picks>${featured.map((p) => `<li><a href="/policies/${p.id}/" data-route="${esc(guide.policyPages[p.id].route.map((r) => r.body).join(' '))}">${esc(p.title)}</a></li>`).join('')}</ul>
    <p class="rc-fine"><a href="#policies">All ${guide.policies.length} plans</a></p>
    <p class="rc-fine" data-pick-note role="status"></p>
  </div>
  ${ladder(guide)}
</div></section>
<section class="gd-band" aria-labelledby="parts"><div class="wrap"><h2 class="rc-h2" id="parts">How the city is run</h2>
  <ul class="gd-index">${guide.parts.map((p) => entry(`/government/${p.id}/`, p.title, p.line, guide.partPages[p.id])).join('')}</ul></div></section>
<section class="gd-band" aria-labelledby="policies"><div class="wrap"><h2 class="rc-h2" id="policies">What the mayor wants to do</h2>
  <div class="gd-topics">${topics.map((t) => `<section><h3 class="rc-h3">${esc(t)}</h3><ul class="gd-index">${guide.policies.filter((p) => p.topic === t).map((p) => entry(`/policies/${p.id}/`, p.title, '', guide.policyPages[p.id])).join('')}</ul></section>`).join('')}</div></div></section>`;
  return page({ title: `${GUIDE_NAME}: who has the power in New York City`, description: 'How New York City is governed, and what each of the mayor’s policies would take.', path: '/', body, current: '/' });
}

/** A line in an index: a link when the page is written, plain text while it is being written. */
function entry(href, title, line, written) {
  const name = written ? `<a href="${href}">${esc(title)}</a>` : `<span>${esc(title)}</span> <small>being written</small>`;
  return `<li>${name}${line ? `<p>${esc(line)}</p>` : ''}</li>`;
}

const hero = (kicker, title, lede, checked, extra = '') => `<section class="rc-mast"><div class="wrap">
  <p class="rc-back"><a href="/">${kicker}</a></p>
  <h1 class="rc-h1">${esc(title)}</h1>
  <p class="rc-lede">${lede}</p>
  <p class="rc-fine">Checked <time datetime="${esc(checked)}">${esc(formatDate(checked))}</time></p>${extra}
</div></section>`;

export function renderPolicy(guide, id) {
  const meta = guide.policies.find((p) => p.id === id);
  const d = guide.policyPages[id];
  if (!meta || !d) return null;
  const cite = citer(d.sources);
  const li = said(cite);
  const top = hero(esc(meta.topic), meta.title, esc(d.line), d.checked);
  const main = `<section class="gd-band"><div class="wrap gd-two">
  <div><h2 class="rc-h2">What it would do</h2><p class="gd-lead">${esc(d.what.text)}${cite.mark(d.what.s)}</p>
    <h2 class="rc-h2">Who has to say yes</h2>
    <ol class="gd-route">${d.route.map((r) => `<li><b>${esc(bodyName(guide, r.body))}</b><p>${esc(r.does)}${cite.mark(r.s)}</p></li>`).join('')}</ol></div>
  <div><h2 class="rc-h2">What it costs, and who pays</h2><ul class="gd-list">${d.money.map(li).join('')}</ul></div>
</div></section>
<section class="gd-band gd-band--now"><div class="wrap gd-two">
  <div><h2 class="rc-h2">Where it stood on <time datetime="${esc(d.now.asOf)}">${esc(formatDate(d.now.asOf))}</time></h2><p class="gd-lead">${esc(d.now.text)}${cite.mark(d.now.s)}</p></div>
  ${d.trial ? `<div><h2 class="rc-h2">What has been tried</h2><p>${esc(d.trial.text)}${cite.mark(d.trial.s)}</p></div>` : ''}
</div></section>
<section class="gd-band"><div class="wrap gd-two">
  <div><h2 class="rc-h2">The case for</h2><ul class="gd-list">${d.for.map(li).join('')}</ul></div>
  <div><h2 class="rc-h2">The case against</h2><ul class="gd-list">${d.against.map(li).join('')}</ul></div>
</div></section>
<section class="gd-band"><div class="wrap gd-two">
  <div><h2 class="rc-h2">What is not settled</h2><ul class="gd-list">${d.unclear.map(li).join('')}</ul></div>
  <div><h2 class="rc-h2">Learn the parts</h2><ul class="gd-list">${d.parts.map((pid) => { const p = guide.parts.find((x) => x.id === pid); return `<li><p><a href="/government/${pid}/">${esc(p.title)}</a>: ${esc(p.line)}</p></li>`; }).join('')}</ul></div>
</div></section>`;
  return page({ title: meta.title, description: d.line, path: `/policies/${id}/`, body: `${top}${main}${cite.list()}` });
}

export function renderPart(guide, id) {
  const meta = guide.parts.find((p) => p.id === id);
  const d = guide.partPages[id];
  if (!meta || !d) return null;
  const cite = citer(d.sources);
  const li = said(cite);
  const figure = d.figure ? `\n  <p class="gd-figure"><b class="num">${esc(d.figure.value)}</b> ${esc(d.figure.label)}${cite.mark(d.figure.s)}</p>` : '';
  const top = hero('How the city is run', meta.title, `${esc(d.intro.text)}${cite.mark(d.intro.s)}`, d.checked, figure);
  const steps = d.steps ? `<section class="gd-band"><div class="wrap"><h2 class="rc-h2">${esc(d.steps.h)}</h2>
  <ol class="gd-year">${d.steps.items.map((s) => `<li><p class="gd-when">${esc(s.when)}</p><div><b>${esc(s.who)}</b><p>${esc(s.text)}${cite.mark(s.s)}</p></div></li>`).join('')}</ol></div></section>` : '';
  const sections = `<section class="gd-band"><div class="wrap gd-three">${d.sections.map((s) => `<div><h2 class="rc-h2">${esc(s.h)}</h2><ul class="gd-list">${s.items.map(li).join('')}</ul></div>`).join('')}</div></section>`;
  const uses = (d.policies || []).map((pid) => guide.policies.find((p) => p.id === pid)).filter(Boolean);
  const where = uses.length ? `<section class="gd-band"><div class="wrap"><h2 class="rc-h2">Where this matters</h2><ul class="gd-picks">${uses.map((p) => `<li><a href="/policies/${p.id}/">${esc(p.title)}</a></li>`).join('')}</ul></div></section>` : '';
  return page({ title: meta.title, description: meta.line, path: `/government/${id}/`, body: `${top}${steps}${sections}${where}${cite.list()}` });
}

export function renderAbout() {
  const body = `<div class="nk-textpage rc-text">
<h1>Where this comes from</h1>
<p class="nk-textpage__lede">Every statement about how the city works carries a number that leads to its source.</p>
<section class="nk-textpage__section"><h2>Which sources</h2><p>Laws, the City Charter and official reports come first. News reports are used for what someone said and for events with no official record.</p></section>
<section class="nk-textpage__section"><h2>Dates</h2><p>Each page shows the day it was checked. Anything likely to change is dated where it appears. An AI wrote these pages from the linked sources, so follow the link before you rely on a detail.</p></section>
<section class="nk-textpage__section"><h2>Who runs this</h2><p>This is an independent project. It is not affiliated with any government, campaign or party.</p></section>
</div>`;
  return page({ title: 'Where this comes from', description: 'The sources and dates behind the guide.', path: '/about/', body, current: '/about/' });
}
