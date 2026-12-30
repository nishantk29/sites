// The page: takes a claim, asks the engine, and lays the answer out on the grass.
import { createScene, rest } from './scene.js';
import { rows, rule } from './rows.js';
import { figure } from './charts.js';
import { term, has } from './glossary.js';
import { createEngine } from './ask.js';

const $ = (s) => document.querySelector(s), WORD = { yes: 'Yes', no: 'No', depends: 'It depends', unsure: 'Can’t check that yet' };
const MEANS = { yes: 'The ball is over the line, so the answer is yes.', no: 'The ball is short of the line, so the answer is no.', depends: 'The ball is on the line, so it depends.', unsure: '' };
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const link = (q) => `/?q=${encodeURIComponent(q).replace(/%20/g, '+')}`;
const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
// a number stays on the same line as the word it counts
const tie = (t) => t.replace(/(\d) (times?) in (\d)/g, '$1\u00a0$2\u00a0in\u00a0$3').replace(/(\d) (?=[a-z])/g, '$1\u00a0');
const home = $('#home'), out = $('#answer'), opt = { football: 2, detail: 2 };
try { Object.assign(opt, JSON.parse(localStorage.getItem('over-the-line'))); } catch { /* private window, or nothing saved */ }

let engine = null, loading = null, last = null, turn = 0;
const get = async (n) => { const r = await fetch(`/data/${n}.json`); if (!r.ok) throw new Error(n); return r.json(); };
// a dropped connection often comes straight back, so each file is asked for twice before the page says it cannot load
const json = (n) => get(n).catch(() => new Promise((ok) => { setTimeout(ok, 800); }).then(() => get(n)));
const load = () => (loading ??= Promise.all(['league', 'people', 'forecast'].map(json)).then(([league, people, forecast]) => (engine = createEngine({ league, people, forecast }))).catch((e) => { loading = null; throw e; }));

const cams = {};
const cam = (id) => (cams[id] ??= createScene($(id), { paint: $(id).parentElement.querySelector('.paint'), say: $(id).parentElement.querySelector('.top__say') }));

// Highbury, 2003/04. No crest, just a red ball and a season nobody else has had.
const RED = /\b(invincibles?|coyg|north london is red|north london forever|49 undefeated)\b/i;

async function ask(q) {
  await load();
  const red = RED.test(q), text = red && !/\b(were|was|won|lost|never|games?|\d\d\/?\d\d)\b/i.test(q) ? 'Arsenal went a whole season unbeaten' : q;
  let a = engine.ask(text);
  if (a.needs === 'pitch') { engine.usePitch(await json('pitch')); a = engine.ask(text); }
  return Object.assign(a, { red });
}

async function show(q, { roll = true } = {}) {
  const mine = ++turn;
  home.hidden = true; out.hidden = false; $('#q2').value = q; document.title = `${q} | Over the Line`;
  const verdict = $('#verdict'), say = $('#say');
  if (!engine) { verdict.textContent = 'Checking'; verdict.dataset.v = 'unsure'; say.textContent = ''; $('#read').textContent = $('#means').textContent = ''; $('#body').replaceChildren(); cam('#cam2').put(-1.15); }
  let a;
  try {
    a = await ask(q);
  } catch {
    if (mine !== turn) return;
    verdict.textContent = 'No connection'; verdict.dataset.v = 'unsure'; say.textContent = 'The match data did not load. Check your connection, then try again.'; $('#read').textContent = $('#means').textContent = ''; return;
  }
  if (mine !== turn) return;
  last = { q, a };
  document.title = `${q}: ${WORD[a.verdict]} | Over the Line`;
  verdict.textContent = WORD[a.verdict]; verdict.dataset.v = a.verdict; say.textContent = tie(a.say); $('#means').textContent = MEANS[a.verdict]; $('#read').textContent = a.read && a.verdict !== 'unsure' ? `Checked as: ${a.read}` : '';
  const c = cam('#cam2'), to = a.verdict === 'unsure' ? -1.15 : rest(a.x);
  c.skin(a.red ? 'red' : 'orange');
  if (roll) c.roll(to, { from: -1.5 }); else c.put(to);
  body();
}

function body() {
  const { a } = last, ctx = { N: engine.N, L: engine.L }, short = opt.detail === 1, bands = [], band = (kind, ...kids) => bands.push(make('section', 'band', make('div', `in band__in ${kind}`, ...kids)));
  const charts = a.charts.slice(0, short ? 1 : opt.detail === 2 ? 2 : 9), facts = a.facts.filter((f) => f[0] <= opt.detail);
  const notes = make('div', 'stack');
  if (facts.length) notes.append(make('ul', 'facts', ...facts.map((f) => make('li', '', tie(f[1])))));
  if (a.verdict !== 'unsure') notes.append(based(a));
  if (a.verdict !== 'unsure') { const b = make('button', 'plain', 'Send this answer'); b.type = 'button'; b.addEventListener('click', () => share(b)); notes.append(b); }
  if (charts.length || facts.length) band(charts.length ? 'band__in--lead' : '', ...(charts.length ? [figure(charts[0], ctx, { ...opt, hint: true })] : []), notes);
  for (let i = 1; i < charts.length; i += 2) band(charts[i + 1] ? 'band__in--two' : '', ...charts.slice(i, i + 2).map((c) => figure(c, ctx, opt)));
  const words = opt.football < 3 ? a.terms.filter(has) : [];
  if (words.length && (opt.football === 1 || opt.detail > 2)) band('', make('div', 'stack', make('h2', '', 'Football words, explained'), make('div', 'words', ...words.map(term))));
  const more = make('ul', 'rows', ...a.tries.map((t) => make('li', '', Object.assign(make('a', '', t), { href: link(t) }))));
  // nothing to read yet, so the examples come first, up beside "Can't check that yet", with the tip under them
  const lost = a.verdict === 'unsure';
  bands[lost ? 'unshift' : 'push'](make('section', 'line line--claims', make('i', 'paint'), make('h2', '', lost ? 'Try one of these' : 'Check another claim'), more, ...(lost && !charts.length && facts.length ? [notes] : []), make('i', 'corner')));
  if (lost && !charts.length && facts.length) bands.splice(1, 1);
  rows(more, ask);
  $('#body').replaceChildren(...bands);
}

// where the answer comes from, in a sentence, with the way to the whole of it
function based(a) {
  const to = day(engine.L.through), model = a.terms.includes('forecast'), next = a.charts[0]?.type === 'split';
  return make('p', 'based-on', a.asof ? `Counted from this season’s player numbers up to ${day(a.asof)}. ` : !model ? `Counted from the match records up to ${to}. ` : next ? `Worked out from both clubs’ results up to ${to}. ` : `From 10,000 simulations of the matches left, run by this site’s own program on results up to ${to}. `,
    Object.assign(make('a', 'plain', model ? 'How that works' : 'See the sources'), { href: model ? '/simulations/' : '/method/' }));
}

async function share(b) {
  const { q, a } = last, url = location.origin + link(q), text = `“${q}” ${WORD[a.verdict]}. ${a.say}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Over the Line', text, url });
    else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'Copied, ready to paste'; setTimeout(() => { b.textContent = 'Send this answer'; }, 2500); }
  } catch (e) { if (e.name !== 'AbortError') b.textContent = 'Copy the address bar to send this'; }
}

for (const list of home.querySelectorAll('.rows')) rows(list, ask);
rule($('.rule'));
let started = false;
function front() {
  turn++; document.documentElement.classList.remove('asked'); out.hidden = true; home.hidden = false; document.title = 'Over the Line: check a football claim'; $('#q1').value = '';
  const c = cam('#cam1');
  if (!started) { started = true; let first = true; c.hold((v) => { if (first) { first = false; return; } for (const li of $('.rule').children) li.classList.toggle('on', li.dataset.v === v); }); c.roll(rest(1), { from: -1.4 }); }
  load().then((e) => {
    if ($('#now').childElementCount) return;
    const { L, N, F } = e, ctx = { N, L }, rows = L.table(L.now), win = F.teams.map((t, i) => ({ t, n: Math.round(F.pos[i][0] / 10) })).filter((r) => r.n > 0).sort((x, y) => y.n - x.n).slice(0, 6);
    const top = win[0];
    $('#asof').textContent = `If the season were played out from here 100 times, ${N(top.t)} would win ${top.n} of them. Results up to ${day(L.through)}.`;
    $('#now').append(figure({ type: 'rank', title: 'League wins in 100 simulated seasons', rows: win.map((r, i) => ({ ...r, hi: !i })), unit: 'in 100' }, ctx, opt), figure({ type: 'table', title: 'Points so far', rows: rows.map((r) => ({ t: r.t, n: r.pts, p: r.p })), hi: [top.t] }, ctx, opt));
  }).catch(() => {});
}

const route = (o) => { const q = new URLSearchParams(location.search).get('q')?.trim().slice(0, 160); if (q) show(q, o); else front(); };
const go = (q) => { history.pushState(null, '', link(q)); show(q); scrollTo(0, 0); $('#verdict').focus({ preventScroll: true }); };
for (const f of document.querySelectorAll('.ask')) f.addEventListener('submit', (e) => { e.preventDefault(); const i = f.querySelector('input'), q = i.value.trim() || (f.id === 'ask1' ? i.placeholder : ''); if (q) { i.blur(); go(q); } });
document.addEventListener('click', (e) => { const l = e.target.closest?.('a[href^="/?q="]'); if (!l || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(new URL(l.href).searchParams.get('q')); });
addEventListener('popstate', () => route({ roll: false }));
for (const i of document.querySelectorAll('.tune input')) { i.checked = opt[i.name] === +i.value; i.addEventListener('change', () => { opt[i.name] = +i.value; try { localStorage.setItem('over-the-line', JSON.stringify(opt)); } catch { /* not saved in a private window */ } if (last) body(); }); }
route();
