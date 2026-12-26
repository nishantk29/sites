// The quick checks: the cheap ones that catch most red PRs (docs/deploying.md, "Precheck"). CI runs them first in the
// `quick` job, and the slow browser jobs wait for it, so a red PR goes red in about a minute. Run the same set before you push:
//
//   npm run precheck                     apps changed vs origin/main (commits, staged, unstaged and new files)
//   npm run precheck -- --base <ref>     compare with another ref
//   npm run precheck -- --apps "games/hub sites/power"
//   npm run precheck -- --checks-only    everything but the apps' unit tests (CI's quick job)
//   npm run precheck -- --unit-only      only the changed apps' unit tests (CI's unit job, beside the browser jobs)
//   npm run precheck -- --fix-stamps     restamp the stale service workers it finds, then check again (games that still
//                                        commit their stamp; build-time-stamped games need nothing)
//
// Every check runs even after one fails, and the end lists each failure with the command that fixes it.
// It never edits files unless --fix-stamps is given (the stamp check restores sw.js after comparing).
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const fixStamps = args.includes('--fix-stamps');
const checksOnly = args.includes('--checks-only');
const unitOnly = args.includes('--unit-only');
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();

// Repo test files that check registration and markers (credits, security headers, theme head script, kit and design
// tokens, cache policy, the shared chrome). Each runs in well under a second. The rest of `npm test` runs in CI's checks job.
const MARKER_TESTS = {
  'scripts/kit.test.mjs': 'npm run sync-kit (then commit the copies and the restamped sw.js)',
  'scripts/stamp-assets.test.mjs': 'keep const VERSION = \'dev\'; in public/sw.js and the stamp-assets build step in wrangler.jsonc (docs/deploying.md, "Service-worker stamps")',
  'scripts/credits.test.mjs': 'add "credits" to the app\'s app.json, then npm run build-registry and npm run sync-kit',
  'scripts/registry.test.mjs': 'edit the app\'s app.json, then npm run build-registry',
  'scripts/security-headers.test.mjs': 'add the baseline headers to the app (public/_headers or the Worker), or list it in scripts/security-headers-known.json with a reason',
  'scripts/theme-toggle.test.mjs': 'put the theme head script before any stylesheet and the light/dark button once (npm run sync-ds for sites, npm run sync-kit for games)',
  'scripts/foundation.test.mjs': 'npm run sync-foundation, then npm run sync-kit and npm run sync-ds',
  'scripts/cache-policy.test.mjs': 'drop the positive max-age, or list it in scripts/cache-policy-known.json with why it is safe',
  'scripts/design-standard.test.mjs': 'follow docs/design-standard.md for the listed page',
  'scripts/site-chrome.test.mjs': 'use the shared top bar and footer: npm run sync-ds',
  'scripts/logo-tiles.test.mjs': 'npm run sync-logos',
  'scripts/banned-names.test.mjs': 'remove the banned game name, or list the file in scripts/banned-names-known.json with a reason',
  'scripts/secrets.test.mjs': 'remove and rotate the secret, or list a false positive in scripts/secrets-known.json',
  'scripts/logo-distinct.test.mjs': 'give each game its own favicon.svg (a different glyph, not a recolour)',
  'scripts/coyg.test.mjs': 'npm run sync-kit / sync-ds, import ./egg.js once in play.js, or carry the egg script tag once per page',
  'scripts/skip-link.test.mjs': 'add the shared skip link (<a class="skip" href="#main">) and an id="main" target to the page template',
  'scripts/rules-md.test.mjs': 'add a RULES.md (at least five lines) to the game',
};
const DRIFT = [
  ['registry lists (app.json)', ['scripts/registry.mjs', '--check'], 'npm run build-registry'],
  ['meta hostnames (canonical, og:url, og:image)', ['scripts/check-meta-hosts.mjs'], 'point the page\'s canonical, og:url, og:image and twitter:image at the host in its app.json'],
  ['deploy names (unique Worker name and route per app)', ['scripts/check-deploy-names.mjs'], 'give each app its own Worker name and route in wrangler.jsonc; never copy another app\'s'],
  ['requirements ledger (docs/requirements/)', ['scripts/requirements.mjs', '--check'], 'fix the entry file it names'],
  ['kit copies', ['scripts/sync-kit.mjs', '--check'], 'npm run regen   (runs sync-kit and the rest in order)'],
  ['design-system copies', ['scripts/sync-ds.mjs', '--check'], 'npm run regen   (runs sync-ds and the rest in order)'],
  ['foundation copies', ['scripts/sync-foundation.mjs', '--check'], 'npm run regen   (foundation, then kit and ds copies)'],
  ['service workers (shared core and precache lists)', ['scripts/sync-sw.mjs', '--check'], 'npm run regen   (runs sync-sw)'],
  ['logo copies', ['scripts/logos.mjs', '--check'], 'npm run regen   (runs sync-logos)'],
];

function changedFiles(base) {
  const out = new Set(git('diff', '--name-only', `${base}...HEAD`).split('\n'));
  if (!process.env.CI) { // locally, also what is not committed yet
    for (const f of git('diff', '--name-only', 'HEAD').split('\n')) out.add(f);
    for (const f of git('ls-files', '--others', '--exclude-standard').split('\n')) out.add(f);
  }
  out.delete('');
  return [...out];
}

// Same rule as the plan job in ci.yml: an app is games/<x> or sites/<x> with a wrangler.jsonc.
export function appsOf(files) {
  const apps = new Set();
  for (const f of files) {
    const p = f.split('/');
    if ((p[0] === 'games' || p[0] === 'sites') && p.length > 2) apps.add(`${p[0]}/${p[1]}`);
  }
  return [...apps].filter((a) => existsSync(join(root, a, 'wrangler.jsonc'))).sort();
}

const failures = [];
const fail = (what, fix) => failures.push({ what, fix });
const run = (title, cmd, cmdArgs, cwd = root) => {
  console.log(`\n== ${title}`);
  const t = Date.now();
  const r = spawnSync(cmd, cmdArgs, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const out = (r.stdout || '') + (r.stderr || '');
  if (r.status !== 0) console.log(out.split('\n').filter((l) => /✖|not ok|Error|problem|drift|stale|^- /.test(l)).slice(0, 40).join('\n') || out.slice(-4000));
  console.log(`${r.status === 0 ? 'ok' : 'FAILED'} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  return { ok: r.status === 0, out };
};

// Service-worker stamps. A game on build-time stamps (committed sw.js holds const VERSION = 'dev') must stamp cleanly:
// run scripts/stamp-assets.mjs into a temp folder, the same step wrangler runs on deploy. Any other game still commits
// its stamp: restamp it the way sync-kit does, compare, and put sw.js back.
async function stamps(apps) {
  const { restamp } = await import('./sync-kit.mjs');
  const { stampAssets, usesBuildStamp } = await import('./stamp-assets.mjs');
  console.log('\n== Service-worker stamps');
  for (const app of apps) {
    const sw = join(root, app, 'public/sw.js');
    if (!existsSync(sw) || !app.startsWith('games/')) continue;
    if (usesBuildStamp(join(root, app))) {
      try {
        const v = stampAssets(join(root, app), { out: join(mkdtempSync(join(tmpdir(), 'precheck-stamp-')), 'public') });
        console.log(`ok ${app} (stamped at deploy: ${v})`);
      } catch (e) {
        fail(`${app}: the deploy build cannot stamp sw.js (${e.message})`, `keep exactly one const VERSION = 'dev'; in ${app}/public/sw.js (see docs/deploying.md, "Service-worker stamps")`);
      }
      continue;
    }
    const before = readFileSync(sw, 'utf8');
    try {
      await restamp(join(root, app, 'public'), true);
    } catch (e) {
      fail(`${app}: the stamp script failed (${e.message})`, `cd ${app} && node scripts/stamp-sw.mjs  (if it says PRECACHE changed, regenerate the PRECACHE list as the app README says)`);
      continue;
    }
    const after = readFileSync(sw, 'utf8');
    if (after === before) { console.log(`ok ${app}`); continue; }
    if (fixStamps) { console.log(`restamped ${app}/public/sw.js`); continue; }
    writeFileSync(sw, before);
    console.log(`STALE ${app}/public/sw.js`);
    fail(`${app}: public/sw.js VERSION is stale`, 'npm run regen   (restamps it; or npm run precheck -- --fix-stamps), then commit public/sw.js');
  }
}

// Everything that is not an app's own unit tests.
async function repoChecks(files, apps) {
  await stamps(apps);

  for (const [title, a, fix] of DRIFT) if (!run(`Drift: ${title}`, process.execPath, a).ok) fail(`${title} drifted from the package`, fix);

  for (const [file, fix] of Object.entries(MARKER_TESTS)) {
    if (!existsSync(join(root, file))) continue;
    if (!run(`Repo test: ${file}`, process.execPath, ['--test', file]).ok) fail(`${file} failed`, fix);
  }

  if (!run('Site checklist (every app)', process.execPath, ['scripts/check-checklist.mjs']).ok) {
    fail('site checklist found problems', 'fix the listed problems, or add a known gap with a reason to scripts/checklist-known.json');
  }

  // A package.json change without its lockfile breaks `npm ci` in the browser jobs.
  if (files.some((f) => /(^|\/)package(-lock)?\.json$/.test(f))) {
    const r = run('Lockfile in sync with package.json', 'npm', ['ci', '--dry-run', '--ignore-scripts', '--no-audit', '--no-fund']);
    if (!r.ok) fail('package-lock.json is out of sync with a package.json', 'npm install at the repo root, then commit package-lock.json');
  }
}

async function main() {
  const t0 = Date.now();
  const base = opt('--base') || 'origin/main';
  const files = changedFiles(base);
  const apps = opt('--apps') !== undefined ? opt('--apps').split(/\s+/).filter(Boolean) : appsOf(files);
  console.log(`Precheck vs ${base}: ${files.length} changed file(s); apps: ${apps.join(' ') || '(none)'}`);

  if (!unitOnly) await repoChecks(files, apps);

  for (const app of checksOnly ? [] : apps) {
    const pkg = join(root, app, 'package.json');
    if (!existsSync(pkg) || !JSON.parse(readFileSync(pkg, 'utf8')).scripts?.test) { console.log(`\n== ${app}: no test script, skipped`); continue; }
    const dir = join(root, app);
    if (existsSync(join(dir, 'package-lock.json')) && !existsSync(join(dir, 'node_modules'))) {
      if (!run(`${app}: npm ci`, 'npm', ['ci', '--no-workspaces', '--no-audit', '--no-fund'], dir).ok) { fail(`${app}: npm ci failed`, `cd ${app} && npm install, then commit package-lock.json`); continue; }
    }
    const r = run(`${app}: unit tests`, 'npm', ['test'], dir);
    if (!r.ok) {
      const stale = /stale|VERSION|make-pwa|stamp/i.test(r.out);
      fail(`${app}: unit tests failed`, stale ? `npm run precheck -- --fix-stamps (stamp), then cd ${app} && npm test` : `cd ${app} && npm test`);
    }
  }

  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  const lines = failures.length
    ? [`Precheck: ${failures.length} problem(s) in ${secs} s`, '', ...failures.flatMap((f) => [`- ${f.what}`, `  fix: ${f.fix}`])]
    : [`Precheck: all quick checks passed in ${secs} s`];
  console.log(`\n${lines.join('\n')}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${lines[0]}\n\n${failures.map((f) => `- **${f.what}**  \n  fix: \`${f.fix}\``).join('\n')}\n`);
  }
  process.exit(failures.length ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
