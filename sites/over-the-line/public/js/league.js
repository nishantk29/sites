// The league itself: tables, runs, head to heads and season totals, all counted from the list of matches.
// Nothing here knows about claims or pages. A season is named by the year it starts in, so 2003 is 2003/04.

export const seasonName = (s) => `${s}/${String((s + 1) % 100).padStart(2, '0')}`;

export function createLeague(raw) {
  const { teams, seasons } = raw, now = seasons.at(-1), first = seasons[0], games = {};
  for (const s of seasons) {
    const m = raw.matches[s];
    games[s] = Array.from({ length: m.length / 8 }, (_, i) => {
      const [d, h, a, hg, ag, hh, ha, att] = m.slice(i * 8, i * 8 + 8);
      return { i, s, d, h, a, hg, ag, hh, ha, att };
    });
  }
  const docked = (s, t) => raw.docked.filter((d) => d[0] === s && d[1] === t).reduce((n, d) => n + d[2], 0);

  // side: 'home' or 'away' for half a table. until: days since 1 August.
  const cache = new Map();
  function table(s, { side = '', until = 999, half = false } = {}) {
    const key = `${s}|${side}|${until}|${half}`;
    if (cache.has(key)) return cache.get(key);
    const rows = new Map();
    const row = (t) => rows.get(t) || rows.set(t, { t, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, cs: 0, blank: 0 }).get(t);
    const count = (t, f, a) => {
      const r = row(t);
      r.p++; r.gf += f; r.ga += a;
      if (f > a) { r.w++; r.pts += 3; } else if (f === a) { r.d++; r.pts++; } else r.l++;
      if (!a) r.cs++;
      if (!f) r.blank++;
    };
    for (const g of games[s]) {
      row(g.h); row(g.a);
      if (g.d > until || (half && g.hh < 0)) continue;
      const [x, y] = half ? [g.hh, g.ha] : [g.hg, g.ag];
      if (side !== 'away') count(g.h, x, y);
      if (side !== 'home') count(g.a, y, x);
    }
    const out = [...rows.values()];
    if (!side && !half && until === 999) for (const r of out) r.pts -= docked(s, r.t);
    out.forEach((r) => { r.gd = r.gf - r.ga; });
    out.sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || teams[x.t].localeCompare(teams[y.t]));
    out.forEach((r, i) => { r.pos = i + 1; });
    cache.set(key, out);
    return out;
  }
  const row = (s, t, opt) => (games[s] ? table(s, opt).find((r) => r.t === t) : undefined);
  const inLeague = (s, t) => !!row(s, t);
  const done = seasons.filter((s) => s < now); // finished seasons
  const champion = (s) => table(s)[0].t;
  const down = (s) => (s < now ? table(s).filter((r) => !inLeague(s + 1, r.t)).map((r) => r.t) : []);
  const up = (s) => (s > first ? table(s).filter((r) => !inLeague(s - 1, r.t)).map((r) => r.t) : []);
  const titles = (t) => done.filter((s) => champion(s) === t);
  const oldTitles = (t) => raw.champions.filter((c) => c[1] === teams[t]).map((c) => c[0]);
  const played = (t, from = first, to = now) => seasons.filter((s) => s >= from && s <= to && inLeague(s, t));

  // every match of one club, oldest first, from its own side
  function list(t, { from = first, to = now, venue = '' } = {}) {
    const out = [];
    for (const s of seasons) {
      if (s < from || s > to) continue;
      for (const g of games[s]) {
        if (g.h !== t && g.a !== t) continue;
        const home = g.h === t;
        if ((venue === 'home' && !home) || (venue === 'away' && home)) continue;
        const f = home ? g.hg : g.ag, a = home ? g.ag : g.hg;
        out.push({ g, s, home, f, a, r: f > a ? 'W' : f === a ? 'D' : 'L', vs: home ? g.a : g.h });
      }
    }
    return out;
  }
  const RUNS = {
    unbeaten: (m) => m.r !== 'L', win: (m) => m.r === 'W', winless: (m) => m.r !== 'W', loss: (m) => m.r === 'L', draw: (m) => m.r === 'D',
    scoring: (m) => m.f > 0, clean: (m) => m.a === 0, goalless: (m) => m.f === 0,
  };
  function longest(t, kind, opt) {
    let best = { n: 0 }, start = null, n = 0;
    for (const m of list(t, opt)) {
      if (RUNS[kind](m)) { if (!n++) start = m; if (n > best.n) best = { n, t, first: start, last: m }; } else n = 0;
    }
    return best;
  }
  const longestOf = (kind, opt = {}) => teams.map((_, t) => ({ t, ...longest(t, kind, opt) })).filter((r) => r.n).sort((a, b) => b.n - a.n);
  function current(t, kind) {
    const l = list(t);
    let n = 0;
    while (n < l.length && RUNS[kind](l[l.length - 1 - n])) n++;
    return n;
  }
  function meetings(a, b, { from = first, to = now, venue = '' } = {}) {
    return list(a, { from, to, venue }).filter((m) => m.vs === b);
  }
  const date = (g) => new Date(Date.UTC(g.s, 7, 1) + g.d * 864e5);
  return { raw, teams, seasons, first, now, done, games, table, row, inLeague, champion, down, up, titles, oldTitles, played, list, longest, longestOf, current, meetings, date, docked, through: raw.through };
}

export const tally = (ms) => ({ p: ms.length, w: ms.filter((m) => m.r === 'W').length, d: ms.filter((m) => m.r === 'D').length, l: ms.filter((m) => m.r === 'L').length, gf: ms.reduce((n, m) => n + m.f, 0), ga: ms.reduce((n, m) => n + m.a, 0) });
