// `npm run ready`: what CI runs for the apps you changed, before you push, in one command.
//
//   npm run ready                   generated files current (regen --check), precheck (stamps, drift, markers, checklist,
//                                   lockfile, changed apps' unit tests), then basics and the design source scan for the
//                                   changed apps, and the repo tests when a shared file changed (the same rule as ci.yml)
//   npm run ready -- --browser      also the browser guards for the changed apps: smoke, header edges, no resting shadow
//                                   (needs Playwright: PW_DIR=<dir with node_modules/playwright>, or one in the repo)
//   npm run ready -- --base <ref>   compare with another ref (default origin/main)
//
// It stops at the first failing stage (cheapest first, like CI) and ends with the command that fixes or reproduces it.
import { execFileSync, spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appsOf } from './precheck.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const base = opt('--base') || 'origin/main';
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();

const files = [...new Set([
  ...git('diff', '--name-only', `${base}...HEAD`).split('\n'),
  ...git('diff', '--name-only', 'HEAD').split('\n'),
  ...git('ls-files', '--others', '--exclude-standard').split('\n'),
])].filter(Boolean);
const apps = appsOf(files);
// ci.yml's rule: a change outside games/<app>/ and sites/<app>/ (docs, root .md files and the deploy workflows aside) is shared.
export const sharedOf = (fs) => fs.filter((f) => !/^(games|sites)\/[^/]+\//.test(f) && !/^(docs\/|[^/]+\.md$|\.github\/workflows\/(deploy-|automerge|capture-screens))/.test(f));
const shared = sharedOf(files);

const stages = [
  ['Generated files current', [process.execPath, 'scripts/regen.mjs', '--check'], 'npm run regen'],
  ['Quick checks (same as CI quick)', [process.execPath, 'scripts/precheck.mjs', '--base', base], 'see the list above'],
];
if (shared.length) stages.push(['Repo tests (a shared file changed)', [process.execPath, '--test', 'scripts/*.test.mjs'], 'npm test']);
if (apps.length) {
  stages.push(['Basics', [process.execPath, 'scripts/check-basics.mjs', ...apps], `node scripts/check-basics.mjs ${apps.join(' ')}`]);
  stages.push(['Design detector, source', [process.execPath, 'scripts/check-impeccable.mjs', ...apps], `node scripts/check-impeccable.mjs ${apps.join(' ')}`]);
  if (args.includes('--browser')) {
    for (const [t, s] of [['Browser smoke', 'scripts/smoke-browser.mjs'], ['Header edges', 'scripts/header-align.e2e.mjs'], ['No resting shadow', 'scripts/no-resting-shadow.e2e.mjs']]) {
      stages.push([`${t} (browser)`, [process.execPath, s, ...apps], `node ${s} ${apps.join(' ')}`]);
    }
  }
}

console.log(`ready vs ${base}: ${files.length} changed file(s); apps: ${apps.join(' ') || '(none)'}${shared.length ? `; shared files changed (${shared.slice(0, 3).join(', ')}${shared.length > 3 ? ', ...' : ''}), so CI also runs the browser checks on every app` : ''}`);
const t0 = Date.now();
for (const [title, cmd, fix] of stages) {
  const t = Date.now();
  console.log(`\n== ${title}`);
  // node --test does not expand globs on every shell, so expand scripts/*.test.mjs here
  const argv = cmd.flatMap((a) => (a === 'scripts/*.test.mjs' ? git('ls-files', 'scripts/*.test.mjs').split('\n') : [a]));
  const r = spawnSync(argv[0], argv.slice(1), { cwd: root, stdio: 'inherit' });
  console.log(`${r.status === 0 ? 'ok' : 'FAILED'} ${title} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  if (r.status !== 0) {
    console.log(`\nNot ready: ${title} failed after ${((Date.now() - t0) / 1000).toFixed(0)} s.\n  fix or reproduce: ${fix}`);
    process.exit(1);
  }
}
console.log(`\nReady: ${stages.length} stage(s) passed in ${((Date.now() - t0) / 1000).toFixed(0)} s.${args.includes('--browser') ? '' : ' Browser guards not run locally (add --browser); CI runs them.'}`);
