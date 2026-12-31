// TEMPORARY. "sql" writes the SQL for the committed sample; "check" runs the real search and reading pages against the
// remote database.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { group } from './group.mjs';
import { toSql } from './sync.mjs';
import worker from '../src/worker.js';

if (process.argv[2] === 'sql') {
  const rows = ['internet-archive', 'lg-washers'].flatMap((f) => JSON.parse(readFileSync(new URL(`./sample/${f}.json`, import.meta.url))).map((r) => ({ source: 'internet-archive', ...r })));
  const lines = toSql(group(rows).products, new Set());
  writeFileSync('sample.sql', `${lines.join('\n')}\n`);
  console.log('sample rows', lines.length);
} else {
  const quote = (v) => (typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
  const run = (sql) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'manuals-library', '--remote', '--json', '--command', sql], { encoding: 'utf8' }))[0].results;
  const DB = { prepare: (sql) => ({ bind: (...a) => {
    const full = sql.replace(/\?(\d)/g, (_, n) => quote(a[n - 1]));
    return { all: async () => ({ results: run(full) }), first: async () => run(full)[0] ?? null };
  } }) };
  const env = { DB, ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
  const get = async (path) => { const res = await worker.fetch(new Request(`https://m.example${path}`), env); return [res.status, await res.text()]; };
  console.log('rows', run('SELECT SUM(n) AS n FROM brand_stats')[0].n);
  let link;
  for (const q of ['roland juno-60', 'lg wm2487hwma', 'sony kv-27fs320', 'dyson dc35']) {
    const [status, text] = await get(`/search?q=${encodeURIComponent(q)}`);
    const links = [...text.matchAll(/href="(\/read\/[^"]+)">([^<]+)/g)];
    console.log(q, status, links.length, links.slice(0, 2).map((m) => m[2]).join(' ; '));
    link ??= links[0]?.[1];
  }
  if (!link) process.exit(1);
  const [status, text] = await get(link);
  console.log('read', link, status, text.includes('class="first-page"'), text.includes('<iframe'));
  const picture = await fetch(/class="first-page" src="([^"]+)"/.exec(text)[1]);
  console.log('page one picture', picture.status, picture.headers.get('content-type'));
  if (status !== 200 || !picture.ok) process.exit(1);
}
