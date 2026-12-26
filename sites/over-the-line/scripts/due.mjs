// Is there a finished round, or a newer week of player numbers, that the site does not have yet? The refresh workflow asks this every morning before doing any work.
//   node scripts/due.mjs [raw folder, default .raw]     prints the answer, and hands it to the workflow
import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixturesOf } from './fixtures.mjs';
import { due, fresher } from './rounds.mjs';
import { readCsv } from './csv.mjs';

const here = dirname(fileURLToPath(import.meta.url)), raw = process.argv[2] || join(here, '../.raw');
const { teams, matches } = JSON.parse(readFileSync(join(here, '../public/data/league.json')));
const season = Math.max(...readCsv(join(raw, 'results/League_Results_Additional.csv')).filter((r) => r.Tier === '1').map((r) => +r.Season.slice(0, 4)));
const known = new Set(), had = matches[season] || [];
for (let i = 0; i < had.length; i += 8) known.add(`${teams[had[i + 1]]}|${teams[had[i + 2]]}`);
const weekly = readCsv(join(raw, 'nightly/player-match-xg.csv')).filter((r) => r.competition === 'Premier League' && +r.season === season).map((r) => r.date_uk).sort().at(-1);
const { form } = JSON.parse(readFileSync(join(here, '../public/data/people.json')));
const { go, why, late = [] } = fresher(due(fixturesOf(raw, season), known, new Date().toISOString().slice(0, 10)), weekly, form?.through);
const line = `${go ? 'Refresh' : 'Leave as it is'}: ${why}${go && late.length ? `; ${late.length} still without a result` : ''}`;
console.log(line);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `go=${go}\n`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`);
