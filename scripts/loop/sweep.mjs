// Visits many apps in one run, three at a time, sites first.
//   PW_DIR=<dir with playwright> node scripts/loop/sweep.mjs --out DIR [--seed N] [app ...]
// With no apps named, every live app. Each app's pictures and findings go to DIR/<name>; DIR/summary.json counts them.
// Manuals gets only a few screens: its pages read a database with a daily allowance.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { apps } from '../repo-files.mjs';
import { liveHost } from '../layout-ci.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const out = path.resolve(opt('out', 'loop-sweep'));
const seed = opt('seed', '0');
const list = (args.length ? args : apps()).filter((a) => liveHost(a)).sort((a, b) => b.startsWith('sites/') - a.startsWith('sites/') || a.localeCompare(b));
const summary = [];

async function one(app) {
  const dir = path.join(out, app.split('/')[1]);
  const states = app === 'sites/manuals' ? '3' : '10';
  try {
    await promisify(execFile)(process.execPath, [path.join(here, 'visit.mjs'), '--out', dir, '--seed', seed, '--states', states, `https://${liveHost(app)}/`], { timeout: 600000, maxBuffer: 1 << 26 });
    summary.push({ app, findings: JSON.parse(fs.readFileSync(path.join(dir, 'findings.json'), 'utf8')).length });
  } catch (e) { summary.push({ app, failed: String(e.stderr || e.message).slice(-300) }); }
  fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1));
  console.log(app, JSON.stringify(summary.at(-1)));
}

fs.mkdirSync(out, { recursive: true });
const queue = [...list];
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await one(queue.shift()); }));
console.log(`${summary.length} apps visited`);
