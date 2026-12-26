// City Hall Explained, the city guide: how New York City is run, and what each of the mayor's policies would take.
// Content is data/guide/*.json. Every statement carries the ids of the sources behind it.
// Each page has one picture, a river that runs from the furthest place with a say (Washington) down to your street.
// These functions write the words and say where the gates and the land are; public/guide.js draws the river from that.
import { esc, formatDate } from '../lib.js';
import { layout } from '../render.js';

const WORDS = { true: 'said yes', false: 'not yet', null: 'not confirmed' };

export const GUIDE_NAME = 'City Hall Explained';
const ORIGIN = 'https://cityhall.hatethespurs.com';

/** What every page of the guide shares: the settings and 404 pages (src/render.js) take it too. */
export const GUIDE_SITE = {
  name: GUIDE_NAME,
  help: { href: '/about/', label: 'Where this comes from' },
  styles: ['/upstream.css', '/guide.css'],
  bodyClass: 'rc up',
  preload: ['/fonts/gloock-400.woff2', '/fonts/libre-franklin-var.woff2'],
};

// Where each plan stands is in data/guide/status.json.
// The places a decision can sit, furthest upstream first. Each has its own colour of land (public/upstream.css).
const PLACES = { washington: 'Washington', albany: 'Albany', authority: 'State authority', city: 'City Hall', neighborhood: 'Neighborhood', voters: 'Your street' };
const DISTANCE = Object.keys(PLACES);

// The front page answers for a few plans with very different routes; the rest are listed below them, so none appears twice.
const FEATURED = ['free-buses', 'rent-freeze', 'child-care', 'grocery-stores', 'jails', 'taxes'];

// Who each body is, for someone who has never had to know.
const WHO = {
  legislature: 'State lawmakers in Albany, the State capital',
  governor: 'Runs New York State',
  mta: 'Runs the subways and buses, and answers to the State',
  'capital-board': 'A State panel that approves the MTA’s big spending plan',
  'rent-board': 'A City board that sets regulated rents',
  council: 'The City’s elected lawmakers',
  agencies: 'The City departments that do the work',
  mayor: 'Runs the City',
};

// Where each part of government sits along the river, for the front page's index and the colour of its own page.
const BANKS = [
  ['washington', 'Washington', ['washington']],
  ['albany', 'Albany', ['albany']],
  ['authority', 'Shared between them', ['authorities', 'transit', 'housing', 'schools', 'police', 'courts']],
  ['city', 'City Hall', ['mayor', 'council', 'budget', 'laws-and-rules', 'land-use', 'comptroller-advocate', 'agencies']],
  ['voters', 'Your street', ['borough-neighborhood', 'elections']],
];

const REACHES = [
  ['city', 'More plans the city can decide', 'The mayor, the City Council and City bodies. Nobody higher up has a say.'],
  ['albany', 'More plans that need New York State', 'These also need the governor, state lawmakers or a State body such as the MTA, which runs the subways and buses.'],
  ['washington', 'More plans that need Washington too', 'Congress or a federal agency has a part in these.'],
];

// Line breaks. A date, an amount or a place name is never split, the last two short words of a heading, paragraph or
// link stay together, and a source number stays on the line of the word it follows. Scripts and tags are left as they are.
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const ENDS = /^(<\/(p|li|a|h[1-4])>|<span class="up-cite">)/;
const whole = (html) => html.split(/(<script[\s\S]*?<\/script>|<[^>]*>)/).map((part, i, all) => {
  if (i % 2) return part;
  let text = part
    .replace(new RegExp(`(${MONTHS}) (\\d{1,2})(, )?(?=\\d{4})`, 'g'), (m, month, day, comma) => `${month}\u00a0${day}${comma ? ',\u00a0' : ''}`)
    .replace(new RegExp(`(${MONTHS}) (\\d{1,4})\\b`, 'g'), '$1\u00a0$2')
    .replace(/(\$[\d.,]+) (million|billion)/g, '$1\u00a0$2')
    .replace(/City Hall/g, 'City\u00a0Hall')
    .replace(/New York/g, 'New\u00a0York');
  if (ENDS.test(all[i + 1] ?? '')) text = text.replace(/([^ \n]+) ([^ \n]+)$/, (m, a, b) => (a.length + b.length < 20 ? `${a}\u00a0${b}` : m));
  return text;
}).join('').replace(/([^\s<>]+)(<span class="up-cite">(?:<a [^>]*>[^<]*<\/a> ?)*<\/span>)/g, '<span class="up-tie">$1$2</span>');

// The site's own menu: the same four places on every page, with the one you are in marked.
const MENU = [['/#government', 'Who runs it'], ['/government/budget/', 'Money'], ['/government/laws-and-rules/', 'Laws'], ['/#promises', 'Promises']];
const here = (path) => {
  if (path.startsWith('/policies/')) return '/#promises';
  if (!path.startsWith('/government/')) return '';
  return MENU.some(([href]) => href === path) ? path : '/#government';
};
const menu = (path) => `<nav class="up-nav" aria-label="Sections"><ul>${MENU.map(([href, label]) => `<li><a href="${href}"${here(path) === href ? ` aria-current="${href === path ? 'page' : 'true'}"` : ''}>${label}</a></li>`).join('')}</ul></nav>`;
// Settings and the not-found page are built by ../render.js, which adds this menu above them.
GUIDE_SITE.nav = menu('');

// The front page's five starting points, each in the words someone would ask it.
const QUESTIONS = [
  ['#government', 'Who runs the city?'],
  ['/government/budget/', 'Where does the money go?'],
  ['/government/laws-and-rules/', 'How does a law get made?'],
  ['#promises', 'What has the mayor promised?'],
  ['/government/borough-neighborhood/', 'Who speaks for my neighborhood?'],
];

const page = ({ title, description, path, body, current, river = true }) => layout({
  ...GUIDE_SITE, title: path === '/' ? title : `${title} | ${GUIDE_NAME}`, description, body: whole(menu(path) + body), current, canonical: `${ORIGIN}${path}`,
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
    return `<li id="src-${i + 1}"><a href="${esc(s.url)}" rel="noopener"><span>${esc(s.title)}</span> <small>${esc(s.publisher)}${s.date ? `, ${esc(formatDate(s.date))}` : ''}</small></a></li>`;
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
/** One stretch of a page beside the river: a first column and, on a wide screen, a second. The river stays on the left. */
const stretch = (land, left, right, { cls = '', attrs = '' } = {}) => `<section class="up-sec${cls}" data-zone="${land}"${attrs}>${left ? `<div class="is-l">${left}</div>` : ''}${right ? `<div class="is-r">${right}</div>` : ''}</section>`;

const KEY = 'Yes means they have agreed or done their part. Not yet means they have not. Not confirmed means we found no record either way.';

/** Who has to agree: the bodies with a yes, then the ones it is still waiting on. The nearest comes first, so the mayor,
 *  who made the promise, leads. h is the heading level of a body's name; more adds what a plan's page says about it. */
function agree(route, h, more = () => '') {
  const near = [...route].reverse();
  const row = (r) => `<li><h${h}>${esc(r.name)}</h${h}>${WHO[r.body] ? `<p class="up-who">${esc(WHO[r.body])}</p>` : ''}${more(r)}${r.note ? `
<p><b>${WORDS[r.yes].replace(/^./, (c) => c.toUpperCase())}.</b> ${esc(r.note)}</p>` : ''}${r.url ? `<a class="up-source" href="${esc(r.url)}" rel="noopener">Source: ${esc(r.from)}</a>` : ''}</li>`;
  const group = (cls, title, list) => (list.length ? `<div class="up-group ${cls}">${title ? `<p class="up-group__h">${title}</p>` : ''}<ul>${list.map(row).join('')}</ul></div>` : '');
  if (route[0].yes === undefined) return group('', '', near);
  return group('is-yes', 'Said yes', near.filter((r) => r.yes === true)) + group('is-wait', 'Still needed', near.filter((r) => r.yes !== true));
}

const tally = (route) => {
  const yes = route.filter((r) => r.yes === true).length;
  return yes < route.length ? `${yes}\u00a0of\u00a0${route.length} ${yes === 1 ? 'has' : 'have'} said yes` : `All ${route.length} have said yes`;
};

/** One plan's answer on the front page. */
function answer(guide, id, i) {
  const route = standing(guide, id, downstream(guide, guide.policyPages[id].route));
  return `<div class="up-answer" data-answer="${id}"${i ? ' hidden' : ''}>
<h3>${esc(guide.policies.find((p) => p.id === id).title)}: ${tally(route)}</h3>
<p class="up-now">${esc(guide.status.plans[id].now)}</p>
${agree(route, 4)}
<p class="up-more"><a href="/policies/${id}/">What it would take</a> <span>Checked <time datetime="${esc(guide.status.checked)}">${esc(formatDate(guide.status.checked))}</time></span></p></div>`;
}

export function renderHome(guide) {
  const featured = FEATURED.filter((id) => guide.policyPages[id]);
  const name = (id) => guide.policies.find((p) => p.id === id).title;
  const written = guide.policies.filter((p) => guide.policyPages[p.id]);
  const reachOf = (p) => { const f = furthest(guide, guide.policyPages[p.id]); return f === 'washington' ? f : distance(f) < distance('city') ? 'albany' : 'city'; };
  const body = `<section class="up-hero"><div class="up-wrap up-hero__in">
  <div class="up-ask"><h1>How New York City works</h1>
    <p>Who decides what, in plain words. What do you want to know?</p></div>
  <ul class="up-questions">${QUESTIONS.map(([href, q]) => `<li><a href="${href}">${q}</a></li>`).join('')}</ul>
</div></section>
<section class="up-promises" id="promises"><div class="up-wrap up-promises__in">
  <div class="up-ask"><h2>Can the mayor just do it?</h2>
    <p>Usually not. Pick something New York City’s mayor promised, and see who else has to agree.</p>
    <p class="up-key">${KEY}</p>
    <ul class="up-picks" aria-label="Pick a promise">${featured.map((id, i) => `<li><a href="/policies/${id}/" data-plan="${id}"${i ? '' : ' aria-current="true"'}>${esc(name(id))}</a></li>`).join('')}</ul></div>
  <div class="up-answers" aria-live="polite">${featured.map((id, i) => answer(guide, id, i)).join('')}</div>
</div></section>
<div id="policies">${REACHES.map(([land, title, line]) => `<section class="up-reach" data-land="${land}"><div class="up-wrap"><div><h2>${title}</h2><p>${line}</p></div>
  <ul class="up-plans">${written.filter((p) => reachOf(p) === land && !featured.includes(p.id)).map((p) => `<li><a href="/policies/${p.id}/">${esc(p.title)}</a></li>`).join('')}</ul></div></section>`).join('')}</div>
<section class="up-intro" id="government"><div class="up-wrap"><h2>Who runs the city</h2><p class="up-lead">From Washington down to your own street.</p></div></section>
<div class="up-levels">${BANKS.map(([land, title, ids]) => `<section class="up-level" data-land="${land}"><div class="up-wrap"><h3>${title}</h3>
  <ul class="up-parts">${ids.map((id) => guide.parts.find((p) => p.id === id)).map((p) => `<li><a href="/government/${p.id}/">${esc(p.title)}</a><p>${esc(p.line)}</p></li>`).join('')}</ul></div></section>`).join('')}</div>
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
  const body = [
    stretch(top, `${back('/#promises', 'All the plans')}<h1>${esc(meta.title)}</h1>`, `${lead(cite, d.what)}<p>${esc(d.line)}</p>`, { cls: ' up-top' }),
    stretch(top, block('Who has to agree', `${known ? `<p class="up-now">${tally(route)}, as checked on ${esc(formatDate(guide.status.checked))}.</p><p class="up-key">${KEY}</p>` : '<p>Each of these has to say yes or do its part.</p>'}`) + agree(route, 3, (r) => `<p>${esc(r.does)}${cite.mark(r.s)}</p>`), '', { cls: ' up-agree' }),
    stretch(land, block(`Where it stood on <time datetime="${esc(d.now.asOf)}">${esc(formatDate(d.now.asOf))}</time>`, lead(cite, d.now)), ''),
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
  const steps = d.steps ? stretch(land, `<h2>${esc(d.steps.h)}</h2>`, `<ol class="up-steps">${d.steps.items.map((x) => `<li><p class="up-when">${esc(x.when)}</p><h3>${esc(x.who)}</h3><p>${esc(x.text)}${cite.mark(x.s)}</p></li>`).join('')}</ol>`) : '';
  const blocks = d.sections.map((s) => block(esc(s.h), items(cite, s.items)));
  const plans = (d.policies || []).map((pid) => guide.policies.find((p) => p.id === pid)).filter((p) => p && guide.policyPages[p.id]);
  if (plans.length) blocks.push(block('Plans that depend on it', links(plans.map((p) => [`/policies/${p.id}/`, p.title]))));
  const rows = [];
  for (let i = 0; i < blocks.length; i += 2) rows.push(stretch(land, blocks[i], blocks[i + 1]));
  const top = stretch(land, `${back('/#government', 'How the city is run')}<h1>${esc(meta.title)}</h1>${figure}`, lead(cite, d.intro), { cls: ' up-top' });
  const n = after(BANKS.flatMap(([, , ids]) => ids).map((x) => ({ id: x })), id);
  return page({ title: meta.title, description: meta.line, path: `/government/${id}/`, body: `${course(id, `${top}${steps}${rows.join('')}`)}${next('Next page', `/government/${n.id}/`, guide.parts.find((p) => p.id === n.id).title)}${cite.list(d.checked)}` });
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
    ['Who has to agree', 'A blue bar runs beside those who have said yes and stops at a red mark. Those below it have not, or we could not confirm it. They are listed from the nearest to you to the furthest, which is not always the order they act in. The river on the pages inside is decoration.'],
    ['Who runs this', 'This is an independent project. It is not affiliated with any government, campaign or party.'],
  ],
});

export const renderGuideCredits = () => textPage({
  title: 'Credits', path: '/credits/',
  lede: 'The river is drawn by this site’s own code. There are no photos.',
  sections: [
    ['Type', 'Headings are set in <a href="https://github.com/duartp/gloock" rel="noopener">Gloock</a> by Duarte Pinto. Text is set in <a href="https://github.com/impallari/Libre-Franklin" rel="noopener">Libre Franklin</a> by Impallari Type. Both are used under the SIL Open Font License 1.1.'],
    ['Records', 'Each page lists the laws, reports and news stories it rests on.'],
  ],
});
