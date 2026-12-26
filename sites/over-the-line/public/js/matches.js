// The latest round and what comes next, from round.json and predictions.json (scripts/rounds.mjs).
import { namer, list } from './tools.js';
import { figure } from './charts.js';
import { tallyUp } from './model.js';

const $ = (id) => document.getElementById(id);
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const json = async (n) => { const r = await fetch(`/data/${n}.json`); if (!r.ok) throw new Error(n); return r.json(); };
const date = (iso, o) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('en-GB', { timeZone: 'Europe/London', ...o });
const LONG = { day: 'numeric', month: 'long' }, SHORT = { weekday: 'short', day: 'numeric', month: 'short' }, YEAR = { ...LONG, year: 'numeric' };
// 29 to 30 December, or 30 January to 1 February
const span = (from, to) => { const a = date(from, LONG), b = date(to, LONG); return a === b ? a : `${date(from, { month: 'long' }) === date(to, { month: 'long' }) ? date(from, { day: 'numeric' }) : a} to ${b}`; };
const score = (g) => `${g[0]}–${g[1]}`, end = (g) => (g[0] > g[1] ? 0 : g[0] === g[1] ? 1 : 2);

function page(R, P) {
  const N = namer(R), ctx = { N }, opt = { football: 2, detail: 2 }, ms = R.matches, days = ms.map((m) => m.d).sort();
  $('when').textContent = `Week ${R.week} of 38, played ${days[0] === days.at(-1) ? `on ${date(days[0], LONG)}` : `from ${span(days[0], days.at(-1))}`}. Results up to ${date(R.through, YEAR)}.${R.missing.length ? ` Still to be played: ${list(R.missing.map(([h, a]) => `${N(h)} v ${N(a)}`))}.` : ''}`;
  const change = (id, rows, title, none) => { const r = rows.slice(0, 5).map(([t, a, b]) => ({ t, a, b })); $(id).replaceChildren(r.length ? figure({ type: 'shift', title, rows: r }, ctx, opt) : make('div', 'stack', make('h3', '', title), make('p', '', none))); };
  change('title', R.title, 'What the round did to the title race', 'No club’s chance of winning the league moved by a whole point.');
  change('down', R.down, 'What the round did to relegation', 'No club’s chance of going down moved by a whole point.');

  // ---- the results
  const chance = (m) => m.p[end(m.g)], result = (m) => (m.g[0] === m.g[1] ? 'a draw' : `${N(m.g[0] > m.g[1] ? m.h : m.a)} to win`);
  const s = ms[R.surprise];
  $('shock').replaceChildren(make('span', '', N(s.h)), make('b', '', score(s.g)), make('span', '', N(s.a)));
  $('shock-why').textContent = `Before the round the program gave ${result(s)} ${chance(s)} chances in 100, the lowest of any result this time.`;
  const goals = (m, side) => { const by = new Map(); for (const [q, name, min, kind] of m.who) if (q === side) { const k = (name || 'Goal') + (kind === 2 ? ' (own goal)' : ''); by.set(k, [...(by.get(k) || []), `${min}${kind === 1 ? ' pen' : ''}`]); } return [...by].map(([k, v]) => `${k} ${v.join(', ')}`).join('; '); };
  const effect = ([kind, t, a, b]) => `${N(t)} to ${kind === 'title' ? 'win the title' : 'go down'}: ${a || 'under 1'} to ${b || 'under 1'} in 100.`;
  const better = (m) => { if (!m.xg) return ''; const d = m.xg[0] - m.xg[1], w = m.g[0] - m.g[1]; return Math.abs(d) > 0.7 && Math.sign(d) !== Math.sign(w) ? `${N(d > 0 ? m.h : m.a)} had the better chances.` : ''; };
  $('results').append(...ms.map((m) => make('li', '', row(N, m, score(m.g), date(m.d, SHORT)),
    make('ul', 'games__said', ...[`Before kick-off, ${result(m)} was ${chance(m)} in 100.`, m.at ? `The saved prediction was ${score(m.s)}.` : '', better(m), ...m.moved.map(effect)].filter(Boolean).map((x) => make('li', '', x.replace(/(\S+) in 100/g, '$1\u00a0in\u00a0100')))),
    make('div', 'games__who', ...[[m.h, goals(m, 0)], [m.a, goals(m, 1)]].filter((x) => x[1]).map(([t, x]) => make('p', '', `${N(t)}: ${x}`))))));

  // ---- what comes next
  const all = P.matches, left = all.filter((m) => !m.g), t = tallyUp(all), first = left.find((m) => m.at);
  $('tally').textContent = t.n ? `So far it has called ${t.right} of ${t.n} results right${t.exact ? `, ${t.exact === 1 ? 'one' : t.exact} with the exact score` : ''}.` : first ? `None of its saved predictions has been played yet. Counting starts with ${N(first.h)} v ${N(first.a)} on ${date(first.k, LONG)}.` : '';
  if (first) $('tally').append(` The predictions below were made on ${date(left.map((m) => m.at || '').sort().at(-1), LONG)}.`);
  const pick = $('club'), clubs = [...new Set(left.flatMap((m) => [m.h, m.a]))].sort((a, b) => N(a).localeCompare(N(b)));
  pick.append(...clubs.map((c) => new Option(N(c), c)));
  const want = new URLSearchParams(location.search).get('club'), found = want && clubs.find((c) => N(c).toLowerCase() === want.toLowerCase());
  if (found !== undefined && found !== null && want) pick.value = found;
  const next = () => {
    const c = pick.value === '' ? null : +pick.value, mine = c === null ? left : left.filter((m) => m.h === c || m.a === c), weeks = [...new Set(mine.map((m) => m.w))].sort((a, b) => a - b);
    if (c !== null) { $('next').replaceChildren(make('h2', '', `${N(c)}: ${mine.length} matches left`), games(mine)); return; }
    $('next').replaceChildren(...weeks.map((w, i) => {
      const g = mine.filter((m) => m.w === w), d = make('details', 'week', make('summary', '', make('b', '', `Week ${w}`), ` ${span(g[0].k, g.at(-1).k)}`), ...(g.every((m) => m.at) ? [] : [make('p', 'week__n', 'Predictions marked “not counted” were made less than two hours before kick-off, so they stay out of the record.')]), games(g)); d.open = i === 0; return d;
    }));
  };
  const games = (g) => make('ul', 'games', ...g.map((m) => make('li', '', row(N, m, score(m.s), `${date(m.k, SHORT)}, likely score${m.at ? '' : ' (not counted)'}`), bar(N, m))));
  next(); pick.addEventListener('change', next);
}

const row = (N, m, mid, when) => make('div', 'games__row', make('span', 'games__h', N(m.h)), make('b', '', mid), make('span', 'games__a', N(m.a)), make('span', 'games__d', when));
function bar(N, m) {
  const top = m.p.indexOf(Math.max(...m.p)), names = [`${N(m.h)} win`, 'draw', `${N(m.a)} win`], b = make('div', 'odds', ...m.p.map((n, i) => { const e = make('span', i === top ? 'odds--top' : '', `${n}`); e.style.flexGrow = n; return e; }));
  b.setAttribute('role', 'img'); b.setAttribute('aria-label', `In 100: ${m.p.map((n, i) => `${names[i]} ${n}`).join(', ')}`);
  return b;
}

Promise.all(['round', 'predictions'].map(json)).then((d) => page(...d)).catch((e) => { console.error(e); $('when').textContent = 'The match data did not load. Check your connection, then open the page again.'; }).finally(() => { $('main').dataset.ready = ''; });
