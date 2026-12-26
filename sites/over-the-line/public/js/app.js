// The page: takes a claim, asks the engine, and lays the answer out on the grass.
import { createScene, rest } from './scene.js';
import { rows } from './rows.js';
import { figure } from './charts.js';
import { term, has } from './glossary.js';
import { createEngine } from './ask.js';

const $ = (s) => document.querySelector(s), WORD = { yes: 'Yes', no: 'No', depends: 'It depends', unsure: 'Can’t check that yet' };
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const link = (q) => `/?q=${encodeURIComponent(q).replace(/%20/g, '+')}`;
const home = $('#home'), out = $('#answer'), opt = { football: 2, detail: 2 };
try { Object.assign(opt, JSON.parse(localStorage.getItem('over-the-line'))); } catch { /* private window, or nothing saved */ }

let engine = null, loading = null, last = null, turn = 0;
const json = async (n) => { const r = await fetch(`/data/${n}.json`); if (!r.ok) throw new Error(n); return r.json(); };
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
  if (!engine) { verdict.textContent = 'Checking'; verdict.dataset.v = 'unsure'; say.textContent = ''; $('#read').textContent = ''; $('#body').replaceChildren(); cam('#cam2').put(-1.15); }
  let a;
  try {
    a = await ask(q);
  } catch {
    if (mine !== turn) return;
    verdict.textContent = 'No connection'; verdict.dataset.v = 'unsure'; say.textContent = 'The match data did not load. Check your connection, then try again.'; $('#read').textContent = ''; return;
  }
  if (mine !== turn) return;
  last = { q, a };
  document.title = `${q}: ${WORD[a.verdict]} | Over the Line`;
  verdict.textContent = WORD[a.verdict]; verdict.dataset.v = a.verdict; say.textContent = a.say; $('#read').textContent = a.read && a.verdict !== 'unsure' ? `Checked as: ${a.read}` : '';
  const c = cam('#cam2'), to = a.verdict === 'unsure' ? -1.15 : rest(a.x);
  c.skin(a.red ? 'red' : 'orange');
  if (roll) c.roll(to, { from: -1.5 }); else c.put(to);
  body();
}

function body() {
  const { a } = last, ctx = { N: engine.N, L: engine.L }, short = opt.detail === 1, bands = [], band = (kind, ...kids) => bands.push(make('section', 'band', make('div', `in band__in ${kind}`, ...kids)));
  const charts = a.charts.slice(0, short ? 1 : opt.detail === 2 ? 3 : 9), facts = a.facts.filter((f) => f[0] <= opt.detail);
  const notes = make('div', 'stack');
  if (facts.length) notes.append(make('ul', 'facts', ...facts.map((f) => make('li', '', f[1]))));
  if (a.verdict !== 'unsure') { const b = make('button', 'plain', 'Send this answer'); b.type = 'button'; b.addEventListener('click', () => share(b)); notes.append(b); }
  if (charts.length || facts.length) band(charts.length ? 'band__in--lead' : '', ...(charts.length ? [figure(charts[0], ctx, { ...opt, hint: true })] : []), notes);
  for (let i = 1; i < charts.length; i += 2) band(charts[i + 1] ? 'band__in--two' : '', ...charts.slice(i, i + 2).map((c) => figure(c, ctx, opt)));
  const words = opt.football < 3 ? a.terms.filter(has) : [];
  if (words.length && (opt.football === 1 || opt.detail > 1)) band('', make('div', 'stack', make('h2', '', 'In plain words'), make('div', 'words', ...words.map(term))));
  const more = make('ul', 'rows', ...a.tries.map((t) => make('li', '', Object.assign(make('a', '', t), { href: link(t) }))));
  bands.push(make('section', 'line line--claims', make('i', 'paint'), make('h2', '', 'Check another'), more, make('i', 'corner')));
  rows(more, ask);
  $('#body').replaceChildren(...bands);
}

async function share(b) {
  const { q, a } = last, url = location.origin + link(q), text = `“${q}” ${WORD[a.verdict]}. ${a.say}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Over the Line', text, url });
    else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'Copied, ready to paste'; setTimeout(() => { b.textContent = 'Send this answer'; }, 2500); }
  } catch (e) { if (e.name !== 'AbortError') b.textContent = 'Copy the address bar to send this'; }
}

for (const list of home.querySelectorAll('.rows')) rows(list, ask);
let started = false;
function front() {
  turn++; out.hidden = true; home.hidden = false; document.title = 'Over the Line: check a football claim'; $('#q1').value = '';
  const c = cam('#cam1');
  if (!started) { started = true; const words = { yes: ['Over the line', 'The claim holds up.'], no: ['Short of the line', 'The claim is wrong.'], depends: ['On the line', 'It depends.'] }, call = $('#call'); c.hold((v) => { call.replaceChildren(make('b', '', words[v][0]), `. ${words[v][1]} Drag the ball.`); }); c.roll(rest(0.5), { from: -1.4 }); }
  load().then((e) => {
    if ($('#now').childElementCount) return;
    const { L, N, F } = e, ctx = { N, L }, rows = L.table(L.now), win = F.teams.map((t, i) => ({ t, n: Math.round(F.pos[i][0] / 10) })).filter((r) => r.n > 0).sort((x, y) => y.n - x.n).slice(0, 6);
    $('#now').append(figure({ type: 'table', title: `The table on ${new Date(`${L.through}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`, rows: rows.map((r) => ({ t: r.t, n: r.pts, p: r.p })), hi: [rows[0].t, rows.at(-1).t] }, ctx, opt), figure({ type: 'rank', title: 'Who wins it if the rest is played 100 times', rows: win.map((r, i) => ({ ...r, hi: !i })), unit: 'times in 100' }, ctx, opt));
  }).catch(() => {});
}

const route = (o) => { const q = new URLSearchParams(location.search).get('q')?.trim().slice(0, 160); if (q) show(q, o); else front(); };
const go = (q) => { history.pushState(null, '', link(q)); show(q); scrollTo(0, 0); $('#verdict').focus({ preventScroll: true }); };
for (const f of document.querySelectorAll('.ask')) f.addEventListener('submit', (e) => { e.preventDefault(); const i = f.querySelector('input'), q = i.value.trim() || (f.id === 'ask1' ? i.placeholder : ''); if (q) { i.blur(); go(q); } });
document.addEventListener('click', (e) => { const l = e.target.closest?.('a[href^="/?q="]'); if (!l || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(new URL(l.href).searchParams.get('q')); });
addEventListener('popstate', () => route({ roll: false }));
for (const i of document.querySelectorAll('.tune input')) { i.checked = opt[i.name] === +i.value; i.addEventListener('change', () => { opt[i.name] = +i.value; try { localStorage.setItem('over-the-line', JSON.stringify(opt)); } catch { /* not saved in a private window */ } if (last) body(); }); }
route();
