// How good is the forecast? Stand at the same point of every past season, forecast it with only what was known then, and
// compare with what happened. Writes public/data/record.json, which /method/ and /simulations/ show.
//   node scripts/backtest.mjs [raw folder] [--tune]     --tune tries other settings and prints their scores, writing nothing
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCsv } from './csv.mjs';
import { club } from './known.mjs';
import { fit, playOut, SETTINGS } from '../public/js/model.js';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), tune = args.includes('--tune');
const raw = args.find((a) => !a.startsWith('--')) || join(here, '../.raw');
const RUNS = tune ? 1500 : 5000, STAGE = 0.42; // about 16 matches each, where the season is at Christmas

const all = readCsv(join(raw, 'results/League_Results.csv')).filter((r) => r.Expunged !== '1' && +r.Tier <= 2 && r.Season >= '1989')
  .map((r) => ({ s: +r.Season.slice(0, 4), t: +r.Tier, d: Date.parse(r.Date) / 864e5, h: r.HomeTeam, a: r.AwayTeam, hg: +r.hGoal, ag: +r.aGoal }))
  .sort((x, y) => x.d - y.d);
const last = all.at(-1).s;

function run(settings) {
  const pairs = { title: [], top4: [], down: [] }, titles = [];
  let titleLoss = 0, seasons = 0;
  for (let s = 1995; s < last; s++) {
    const season = all.filter((g) => g.s === s && g.t === 1), clubs = [...new Set(season.map((g) => g.h))];
    const cut = Math.round(season.length * STAGE), played = season.slice(0, cut), today = season[cut].d;
    const ratings = fit(all.filter((g) => g.d < today && g.d > today - 1095), today, settings);
    const pos = clubs.map(() => Array(clubs.length).fill(0));
    playOut({ clubs, played, ratings, runs: RUNS, seed: s, wobble: settings.wobble, each: (order) => order.forEach((c, p) => pos[c][p]++) });
    const truth = [];
    playOut({ clubs, played: season, ratings, runs: 1, seed: 1, each: (order) => truth.push(...order) });
    const place = clubs.map((_, i) => truth.indexOf(i)), sum = (i, a, b) => pos[i].slice(a, b).reduce((x, y) => x + y, 0) / RUNS;
    clubs.forEach((_, i) => {
      pairs.title.push([sum(i, 0, 1), +(place[i] === 0)]);
      pairs.top4.push([sum(i, 0, 4), +(place[i] < 4)]);
      pairs.down.push([sum(i, clubs.length - 3), +(place[i] >= clubs.length - 3)]);
    });
    const chance = pos.map((p) => p[0]), pick = chance.indexOf(Math.max(...chance));
    titles.push([s, club(clubs[pick]), Math.round((chance[pick] / RUNS) * 100), club(clubs[truth[0]])]); // season, favourite, its chance in 100, champion
    titleLoss -= Math.log(Math.max(1 / RUNS, sum(truth[0], 0, 1))); seasons++;
  }
  const all3 = [...pairs.title, ...pairs.top4, ...pairs.down];
  const loss = (ps) => -ps.reduce((n, [p, y]) => { const q = Math.min(1 - 1e-3, Math.max(1e-3, p)); return n + Math.log(y ? q : 1 - q); }, 0) / ps.length;
  return { pairs, titles, all3, seasons, title: titleLoss / seasons, loss: loss(all3) };
}

if (tune) {
  for (const halfLife of [360, 520]) for (const prior of [2, 4]) for (const wobble of [0.08]) {
    const r = run({ halfLife, prior, wobble });
    console.log(halfLife, prior, wobble, r.loss.toFixed(4), r.title.toFixed(3));
  }
} else {
  const r = run(SETTINGS), edges = [0, 0.02, 0.1, 0.25, 0.5, 0.75, 0.9, 1.0001];
  const bins = edges.slice(0, -1).map((lo, i) => {
    const inside = r.all3.filter(([p]) => p >= lo && p < edges[i + 1]), n = inside.length;
    return { n, said: inside.reduce((x, [p]) => x + p, 0) / n, came: inside.reduce((x, [, y]) => x + y, 0) / n };
  });
  const out = { seasons: r.seasons, from: 1995, to: last - 1, favourites: r.titles.filter(([, pick, , won]) => pick === won).length, titles: r.titles, bins: bins.map((b) => ({ n: b.n, said: +b.said.toFixed(3), came: +b.came.toFixed(3) })) };
  writeFileSync(join(here, '../public/data/record.json'), JSON.stringify(out));
  console.log(r.loss.toFixed(4), r.title.toFixed(3), JSON.stringify(out, null, 1));
}
