// Builds dist/, the files the live site serves: public/, a page for every station, and the redirects. Only live data
// (/api) runs the Worker, so a page view doesn't count toward the account's daily request limit (docs/deploying.md).
// The pages are the ones src/worker.js would write; wrangler runs this before every dev run and deploy.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stationPage } from '../src/lib/station-page.js';

const app = join(import.meta.dirname, '..'), dist = join(app, 'dist');
const json = (f) => JSON.parse(readFileSync(join(app, f), 'utf8'));

rmSync(dist, { recursive: true, force: true });
cpSync(join(app, 'public'), dist, { recursive: true });

const { stations, checked } = json('src/data/station-pages.json');
const routes = Object.fromEntries(json('public/data/routes.json').routes.filter((r) => r.sys === 'subway').map((r) => [r.id, r]));
const shell = readFileSync(join(dist, 'learn/station.html'), 'utf8');
rmSync(join(dist, 'learn/station.html')); // the bare shell is nobody's page
mkdirSync(join(dist, 'learn/stations'), { recursive: true });
for (const s of stations) writeFileSync(join(dist, `learn/stations/${s.slug}.html`), stationPage(shell, s, { routes, checked }));

// Every line shares line.html. The live card links a station by its stop id; the ones with a colon (path:, lirr:) go
// through the Worker, because a colon means something else in a _redirects file.
const id = (s) => s.id.replace('sub:', '');
writeFileSync(join(dist, '_redirects'), [
  '# Built by scripts/build-dist.mjs.',
  ...json('public/data/lines.json').lines.flatMap(({ key }) => [`/line/${key} /line 200`, `/line/${key}/ /line 200`]),
  ...stations.filter((s) => !id(s).includes(':')).map((s) => `/learn/stations/${id(s)} /learn/stations/${s.slug} 302`),
].join('\n') + '\n');
console.log(`dist: ${stations.length} station pages`);
