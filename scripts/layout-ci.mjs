// The layout check on every change (owner ask 2026-12-26): each changed app is started with `wrangler dev --local` and its
// pages are opened by scripts/layout-check.mjs on an iPhone (Safari's bars showing) and then a laptop, in WebKit and
// Chromium. A finding that is not in the app's list in scripts/layout-known/ fails the run. So does a listed finding that
// is gone: the lists only shrink. One file per app, so two changes to two apps never touch the same file.
//   PW_DIR=<dir with playwright> node scripts/layout-ci.mjs [--out DIR] games/<name> sites/<name> [...]
// Live data is off, so the same code gives the same answer twice.
//   node scripts/layout-ci.mjs --live games/<name> [...]   after a release: the live front page, iPhone only, one load an app
// (the shared daily request limit). Live data differs run to run, so only a finding not on the list fails.
// Pages per app: scripts/impeccable-pages.json for sites, / and /help for games. SHARD=i/n takes every n-th app.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startApp } from './start-app.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

// Arabic pages of the translated apps, so a right-to-left layout is measured too.
export const RTL = { 'games/hub': ['/ar/'], 'sites/battles': ['/ar/malta/', '/ar/midway/'], 'sites/manuals': ['/ar'], 'sites/phone-help': ['/?lang=ar'], 'sites/sites-hub': ['/ar/', '/ar/help/'] };

export const pagesFor = (app, listed = readJson('scripts/impeccable-pages.json')) => [...(listed[app] || (app.startsWith('games/') ? ['/', '/help'] : ['/'])), ...(RTL[app] || [])];

// One key per fault: the page, the kind and the element. Sizes and counts differ between engines, so numbers become N.
export const keyOf = (page, kind, what) => `${page} | ${kind} | ${what.replace(/\d+(\.\d+)?/g, 'N')}`;

export const knownFile = (app) => `scripts/layout-known/${app.replace('/', '-')}.json`;
export const knownFor = (app) => (fs.existsSync(path.join(ROOT, knownFile(app))) ? readJson(knownFile(app)) : []);

// The app's own address: the first route in its wrangler.jsonc. An app on workers.dev only has none.
export const liveHost = (app) => fs.readFileSync(path.join(ROOT, app, 'wrangler.jsonc'), 'utf8').match(/"pattern":\s*"([^"/*]+)/)?.[1] ?? null;

export const liveArgs = (host) => ['--engines', 'webkit', '--sizes', 'phone', `https://${host}/`];

// The Manuals library's database has a free daily read limit; past it, count.json answers 503 until it resets and the
// homepage's fetch of it logs an error. That is the library resting, not a layout fault.
export const COUNT = 'manuals.hatethespurs.com/count.json';
export const withoutResting = (found, status) => (status === 503 ? found.filter((f) => !f.key.includes(COUNT)) : found);

export function compare(found, known) {
  return { fresh: found.filter((k) => !known.includes(k)), gone: known.filter((k) => !found.includes(k)) };
}

// The iPhone is the deciding view, so it goes first.
const localArgs = (app, base) => ['--no-live', '--engines', 'webkit,chromium', '--sizes', 'phone,laptop', ...pagesFor(app).map((p) => base + p)];

function check(out, args, base) {
  const json = path.join(out, 'findings.json');
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/layout-check.mjs'), '--out', out, '--json', json, '--no-sheets', '--schemes', 'light', ...args], { stdio: 'inherit' });
  return JSON.parse(fs.readFileSync(json, 'utf8')).map(([url, kind, what, where]) => ({ key: keyOf(url.slice(base.length), kind, what), what, where }));
}

async function findings(app, out, live) {
  if (live) return check(out, liveArgs(liveHost(app)), `https://${liveHost(app)}`);
  const cwd = path.join(ROOT, app);
  if (readJson(`${app}/package.json`).scripts?.build) execFileSync('npm', ['run', 'build'], { cwd, stdio: 'ignore' });
  // A site's build writes its pages without the shared header and footer; put them back, as a release does.
  if (app.startsWith('sites/')) execFileSync('npm', ['run', 'sync-ds'], { cwd: ROOT, stdio: 'ignore' });
  const { base, stop } = await startApp(cwd);
  try { return check(out, localArgs(app, base), base); } finally { stop(); }
}

async function main(args) {
  const live = args.includes('--live');
  args = args.filter((a) => a !== '--live');
  const i = args.indexOf('--out');
  const out = path.resolve(i < 0 ? 'layout-shots' : args.splice(i, 2)[1]);
  const [shard, shards] = (process.env.SHARD || '0/1').split('/').map(Number);
  const apps = args.filter((a) => fs.existsSync(path.join(ROOT, a, 'wrangler.jsonc'))).filter((_, n) => n % shards === shard);
  let failed = 0;
  for (const app of apps) {
    if (live && !liveHost(app)) { console.log(`\n== ${app}: no address of its own, skipped`); continue; }
    console.log(`\n== ${app}`);
    const dir = path.join(out, app.replace('/', '-'));
    fs.mkdirSync(dir, { recursive: true });
    let found;
    try { found = await findings(app, dir, live); } catch (e) { console.log(`::error title=Layout::${app}: ${e.message.split('\n')[0]}`); failed++; continue; }
    if (live && found.some((f) => f.key.includes(COUNT))) {
      const status = await fetch(`https://${COUNT}`).then((r) => r.status, () => 0);
      if (status === 503) console.log('Manuals library resting (count.json answers 503): its error is not counted.');
      found = withoutResting(found, status);
    }
    const { fresh, gone: unseen } = compare([...new Set(found.map((f) => f.key))], knownFor(app));
    const gone = live ? [] : unseen; // one page on one engine cannot show that a listed fault is fixed
    for (const key of fresh) {
      const f = found.find((x) => x.key === key);
      console.log(`::error title=Layout ${app}::${key} (${f.what}; ${f.where.join(', ')})`);
    }
    for (const key of gone) console.log(`::error title=Layout ${app}::fixed but still listed, remove it from ${knownFile(app)}: ${key}`);
    // The lines to paste into the list, printed so a run's log is enough.
    if (fresh.length || gone.length) console.log(`LAYOUT-FOUND ${JSON.stringify({ app, keys: [...new Set(found.map((f) => f.key))].sort() })}`);
    failed += fresh.length + gone.length;
  }
  if (failed) console.log(`\n${failed} layout problem(s). The full-size iPhone pictures are in the layout-* artifact: open them.`);
  return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
