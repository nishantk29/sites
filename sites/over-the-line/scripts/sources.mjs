// The open data this site is built from. Both are published under CC BY 4.0 and credited on /method/ and in app.json.
//   node scripts/sources.mjs <folder>     download the raw files into <folder> (default .raw/, which git ignores)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RAW = 'https://raw.githubusercontent.com/';
export const SOURCES = {
  results: { // Sean Elvidge: every league result, updated nightly
    base: `${RAW}seanelvidge/England-football-results/main/`,
    files: ['League_Results.csv', 'League_Results_Additional.csv', 'Club_Points_Adjustments.csv', 'Club_Honours.csv'],
  },
  nightly: { // Matchday Nightly: goals, cards, squads, managers and referees, updated weekly
    base: `${RAW}nightlydata-official/english-football-analytics-open-data/main/data/`,
    files: ['goals.csv', 'squads.csv', 'results-archive.csv', 'matches.csv', 'manager-spells.csv', 'referees.csv',
      'referee-clubs.csv', 'player-xg.csv', 'player-percentiles.csv', 'player-match-xg.csv', 'match-xg.csv'],
  },
};

export async function download(dir) {
  for (const [name, { base, files }] of Object.entries(SOURCES)) {
    for (const f of files) {
      const res = await fetch(base + f);
      if (!res.ok) throw new Error(`${base + f} answered ${res.status}`);
      const out = join(dir, name, f);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, Buffer.from(await res.arrayBuffer()));
      console.log(`${name}/${f}`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await download(process.argv[2] || '.raw');
