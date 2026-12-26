// The page that shows the simulations: the same program that makes the forecast (model.js), run here in front of the reader.
import { createLeague } from './league.js';
import { namer, nth, pct } from './tools.js';
import { figure } from './charts.js';
import { paintBall } from './scene.js';
import { seasons, poisson, rng, odds, setUp } from './model.js';

const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)');
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const json = async (n) => { const r = await fetch(`/data/${n}.json`); if (!r.ok) throw new Error(n); return r.json(); };
const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const some = (n) => n.toLocaleString('en-GB'), SEED = 1886; // the seed the published forecast uses, so the first run lands on its numbers

function page(raw, F, R) {
  const L = createLeague(raw), N = namer(L), ctx = { L, N }, opt = { football: 2, detail: 3 }, season = setUp(raw, F), { clubs, ratings } = season;
  const show = (id, chart) => $(id).replaceChildren(figure(chart, ctx, opt));
  const chances = clubs.map((t, i) => ({ t, i, n: F.pos[i][0] })).sort((a, b) => b.n - a.n), top = chances[0], runners = chances.filter((c) => c.n >= 10).slice(0, 5);
  $('now').textContent = `Right now ${N(top.t)} win the league in ${pct(top.n / 1000)} of every 100 seasons it plays. That uses results up to ${day(F.through)}.`;

  // ---- the race: every season sends one club's ball a little further
  const lanes = runners.map((c) => lane(N(c.t))), other = lane('Anyone else'), all = [...lanes, other], at = new Map(runners.map((c, k) => [c.i, lanes[k]]));
  $('lanes').append(...all.map((l) => l.li));
  let turn = 0, seed = SEED;
  const place = (n) => { for (const l of all) l.put(n ? l.won / n : 0, n); };
  const race = () => {
    const mine = ++turn, play = seasons({ ...season, seed }), pace = calm.matches ? Infinity : 1; seed += 1;
    let n = 0, last = null, t0 = performance.now(), slow = 0;
    for (const l of all) l.won = 0;
    const one = () => { last = play(); n++; (at.get(last.order[0]) || other).won++; };
    const tell = () => { $('count').textContent = n < F.runs ? `Season ${some(n)}: ${N(clubs[last.order[0]])} win it with ${last.pts[last.order[0]]} points.` : `${some(n)} seasons played.`; };
    if (pace === Infinity) { while (n < F.runs) one(); place(n); tell(); return; }
    place(0); $('count').textContent = 'Playing the first season';
    const step = (now) => {
      if (mine !== turn) return;
      const t = (now - t0) / 1000, want = Math.min(F.runs, Math.floor(t < 3 ? t * 2 : 6 + (t - 3) ** 3 * 160)); // six slow ones to follow, then faster and faster
      const until = performance.now() + 14; while (n < want && performance.now() < until) one();
      if (n) { place(n); if (now - slow > (n < 8 ? 0 : 120) || n === F.runs) { slow = now; tell(); } }
      if (n < F.runs) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  for (const [k, l] of lanes.entries()) l.won = runners[k].n; other.won = 1000 - runners.reduce((a, c) => a + c.n, 0);
  const rest = () => { place(1000); $('count').textContent = `${some(F.runs)} seasons played.`; };
  rest();
  new ResizeObserver(() => { for (const l of all) l.fit(); }).observe($('lanes'));
  $('again').addEventListener('click', race);
  if (!calm.matches) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); race(); } }, { threshold: 0.6 }).observe($('lanes'));

  // ---- one season, step by step
  const mean = (m) => clubs.reduce((a, t) => a + m.get(t), 0) / clubs.length, each = (ratings.base * (1 + ratings.home)) / 2, A = mean(ratings.att), D = mean(ratings.def);
  show('rate', { type: 'gap', title: 'Goals in a match, against an average side', a: 'Would score', b: 'Would let in', rows: clubs.map((t) => ({ t, a: each * ratings.att.get(t) * D, b: each * ratings.def.get(t) * A })).sort((p, q) => q.a - q.b - p.a + p.b) });

  const next = seasons({ ...season, seed: 7 }), strong = chances.map((c) => c.i), rank = ([h, a]) => strong.indexOf(h) + strong.indexOf(a), [h, a] = [...next.left].sort((p, q) => rank(p) - rank(q))[0];
  const hg = ratings.base * ratings.home * F.att[h] * F.def[a], ag = ratings.base * F.att[a] * F.def[h], o = odds(hg, ag), dice = rng(Date.now());
  const kick = () => { $('score').replaceChildren(make('span', '', N(clubs[h])), make('b', '', `${poisson(dice, hg)}–${poisson(dice, ag)}`), make('span', '', N(clubs[a]))); };
  kick(); $('kick').addEventListener('click', kick);
  show('odds', { type: 'split', title: 'If they played it 100 times', parts: [{ label: `${N(clubs[h])} win`, n: o.w, hi: true }, { label: 'Draw', n: o.d }, { label: `${N(clubs[a])} win`, n: o.l }], note: '' });

  const finish = () => { const s = next(), w = clubs[s.order[0]]; show('table', { type: 'table', title: `${N(w)} win it with ${s.pts[s.order[0]]} points`, rows: s.order.map((i) => ({ t: clubs[i], n: s.pts[i] })), hi: [w] }); };
  $('left').textContent = `Play all ${next.left.length} matches still to come and add them to the points already won. That gives one way the season could end. Play another and it changes.`;
  finish(); $('season').addEventListener('click', finish);

  // ---- counted up
  const today = L.table(L.now), pick = $('club');
  pick.append(...[...clubs].sort((p, q) => N(p).localeCompare(N(q))).map((t) => new Option(N(t), t)));
  const where = () => { const t = +pick.value, probs = F.pos[clubs.indexOf(t)], best = probs.indexOf(Math.max(...probs)); show('finish', { type: 'finish', title: `${N(t)} most often finish ${nth(best + 1)}`, probs, now: today.findIndex((r) => r.t === t) + 1 }); };
  pick.value = top.t; where(); pick.addEventListener('change', where);

  // ---- its record
  const name = (t) => N(L.teams.indexOf(t)), miss = R.titles.filter((r) => r[1] !== r[3]);
  $('record').textContent = `We ran it on ${R.seasons} past seasons, at this stage of each, using only what was known then. Its favourite went on to win ${R.favourites} of them.`;
  $('past').prepend(figure({ type: 'past', title: `Right ${R.favourites} times in ${R.seasons}`, rows: R.titles.map((r) => [r[0], r[1] === r[3]]) }, ctx, opt));
  $('wrong').textContent = `The ${miss.length} it got wrong`;
  $('misses').append(...miss.map(([s, said, , won]) => make('li', '', make('b', '', `${s}/${String((s + 1) % 100).padStart(2, '0')}`), ` ${name(won)} won, not ${name(said)}`)));
}

// one stripe of grass: the ball rolls along it and leaves a chalk line behind
function lane(name) {
  const ball = make('canvas', 'ball'), trail = make('i', 'trail'), track = make('div', 'track', trail, ball), num = make('span', 'lane__n'), li = make('li', '', make('span', 'lane__t', name), num, track);
  ball.setAttribute('aria-hidden', 'true');
  let share = 0, painted = -99;
  const l = { li, won: 0, fit() { const d = ball.clientWidth; if (!d) return; const x = share * (track.clientWidth - d); ball.style.transform = `translateX(${x}px)`; trail.style.transform = `scaleX(${(x + d / 2) / track.clientWidth})`; if (Math.abs(x - painted) > 0.7) { painted = x; paintBall(ball, (d / 2) * Math.min(2, devicePixelRatio || 1), -x / (d / 2)); } },
    put(s, n) { share = s; num.textContent = !n ? '' : n < 1000 ? `${some(l.won)} of ${some(n)}` : s > 0 && s < 0.0095 ? 'under 1 in 100' : `${Math.round(Math.round(s * 1000) / 10)} in 100`; l.fit(); } };
  return l;
}

Promise.all(['league', 'forecast', 'record'].map(json)).then((d) => page(...d)).catch((e) => { console.error(e); $('now').textContent = 'The match data did not load. Check your connection, then open the page again.'; $('again').hidden = true; }).finally(() => { $('main').dataset.ready = ''; });
