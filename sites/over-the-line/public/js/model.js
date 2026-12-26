// The forecast's arithmetic, kept apart from the data so it can be tested on past seasons (scripts/backtest.mjs).
// Each club has an attack and a defence number, fitted to every top-two-division result of the last three years with
// recent matches counting most. The rest of the season is then played out many times, goal by goal.

export function rng(seed) { // mulberry32: the same seed always gives the same season
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const normal = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export function poisson(r, mean) {
  const limit = Math.exp(-mean);
  let k = 0, p = r();
  while (p > limit) { k++; p *= r(); }
  return k;
}

export const SETTINGS = { halfLife: 520, prior: 2, wobble: 0.08 };

// games: [{ d: day number, h, a, hg, ag }] with club names. Returns { base, home, att: Map, def: Map }.
export function fit(games, today, { halfLife, prior } = SETTINGS) {
  const w = games.map((g) => 0.5 ** ((today - g.d) / halfLife));
  const clubs = [...new Set(games.flatMap((g) => [g.h, g.a]))], ix = new Map(clubs.map((c, i) => [c, i]));
  const H = games.map((g) => ix.get(g.h)), A = games.map((g) => ix.get(g.a));
  let sw = 0, sh = 0, sa = 0;
  games.forEach((g, i) => { sw += w[i]; sh += w[i] * g.hg; sa += w[i] * g.ag; });
  const base = sa / sw, home = sh / sa;
  let att = clubs.map(() => 1), def = clubs.map(() => 1);
  for (let round = 0; round < 60; round++) {
    const gf = clubs.map(() => prior), xf = clubs.map(() => prior), ga = clubs.map(() => prior), xa = clubs.map(() => prior);
    games.forEach((g, i) => {
      const h = H[i], a = A[i];
      gf[h] += w[i] * g.hg; xf[h] += w[i] * base * home * def[a];
      gf[a] += w[i] * g.ag; xf[a] += w[i] * base * def[h];
    });
    att = gf.map((g, i) => g / xf[i]);
    games.forEach((g, i) => {
      const h = H[i], a = A[i];
      ga[a] += w[i] * g.hg; xa[a] += w[i] * base * home * att[h];
      ga[h] += w[i] * g.ag; xa[h] += w[i] * base * att[a];
    });
    def = ga.map((g, i) => g / xa[i]);
  }
  return { base, home, att: new Map(clubs.map((c, i) => [c, att[i]])), def: new Map(clubs.map((c, i) => [c, def[i]])) };
}

// clubs: names in the league. played: [{h,a,hg,ag}] this season. docked: { club: points }. Returns a function that plays the
// rest of the season once each time it is called: { order, pts, scores: [[home, away, goals, goals]] } with clubs as places in `clubs`.
export function seasons({ clubs, played, docked = {}, ratings, seed, wobble = SETTINGS.wobble }) {
  const n = clubs.length, ix = new Map(clubs.map((c, i) => [c, i])), r = rng(seed);
  const pts0 = clubs.map((c) => -(docked[c] || 0)), gd0 = clubs.map(() => 0), gf0 = clubs.map(() => 0), done = new Set();
  for (const g of played) {
    const h = ix.get(g.h), a = ix.get(g.a);
    done.add(h * n + a);
    pts0[h] += g.hg > g.ag ? 3 : g.hg === g.ag ? 1 : 0; pts0[a] += g.ag > g.hg ? 3 : g.hg === g.ag ? 1 : 0;
    gd0[h] += g.hg - g.ag; gd0[a] += g.ag - g.hg; gf0[h] += g.hg; gf0[a] += g.ag;
  }
  const left = [];
  for (let h = 0; h < n; h++) for (let a = 0; a < n; a++) if (h !== a && !done.has(h * n + a)) left.push([h, a]);
  const att = clubs.map((c) => ratings.att.get(c) ?? 0.8), def = clubs.map((c) => ratings.def.get(c) ?? 1.25);
  const play = () => {
    // nobody's strength is known exactly, and it moves over a season, so each run nudges every club a little
    const A = att.map((x) => x * Math.exp(wobble * normal(r))), D = def.map((x) => x * Math.exp(wobble * normal(r)));
    const pts = pts0.slice(), gd = gd0.slice(), gf = gf0.slice(), scores = [];
    for (const [h, a] of left) {
      const hg = poisson(r, ratings.base * ratings.home * A[h] * D[a]), ag = poisson(r, ratings.base * A[a] * D[h]);
      if (hg > ag) pts[h] += 3; else if (ag > hg) pts[a] += 3; else { pts[h]++; pts[a]++; }
      gd[h] += hg - ag; gd[a] += ag - hg; gf[h] += hg; gf[a] += ag; scores.push([h, a, hg, ag]);
    }
    return { order: pts.map((_, i) => i).sort((x, y) => pts[y] - pts[x] || gd[y] - gd[x] || gf[y] - gf[x]), pts, scores };
  };
  return Object.assign(play, { left });
}

// The same, `runs` times over. each(order, pts) sees every run.
export function playOut({ runs, each, ...season }) {
  const play = seasons(season);
  for (let k = 0; k < runs; k++) { const { order, pts } = play(); each(order, pts); }
  return { left: play.left.length };
}

/** Chances of a home win, a draw and an away win when each side's goals follow the model. */
export function odds(h, a) {
  const p = (m) => { const out = [Math.exp(-m)]; for (let k = 1; k < 15; k++) out.push((out[k - 1] * m) / k); return out; }, H = p(h), A = p(a);
  let w = 0, d = 0, l = 0;
  H.forEach((x, i) => A.forEach((y, j) => { if (i > j) w += x * y; else if (i === j) d += x * y; else l += x * y; }));
  return { w, d, l };
}

/** What the forecast file says, in the shape the model takes. */
export function setUp(raw, F) {
  const M = raw.matches[F.season], clubs = F.teams, played = [], pair = (v) => new Map(clubs.map((t, i) => [t, v[i]]));
  for (let i = 0; i < M.length; i += 8) played.push({ h: M[i + 1], a: M[i + 2], hg: M[i + 3], ag: M[i + 4] });
  const docked = Object.fromEntries(raw.docked.filter((d) => d[0] === F.season).map((d) => [d[1], d[2]]));
  return { clubs, played, docked, ratings: { base: F.base, home: F.home, att: pair(F.att), def: pair(F.def) } };
}

/** How the saved predictions did. One made too late (`at` is null) is never counted. */
export function tallyUp(matches) {
  const done = matches.filter((m) => m.g && m.at), end = (g) => (g[0] > g[1] ? 0 : g[0] === g[1] ? 1 : 2);
  return { n: done.length, right: done.filter((m) => m.p.indexOf(Math.max(...m.p)) === end(m.g)).length, exact: done.filter((m) => m.s[0] === m.g[0] && m.s[1] === m.g[1]).length };
}
