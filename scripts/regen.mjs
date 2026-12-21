// One command for every generated file in the repo, in dependency order, so a branch never needs the
// `checkout --theirs` + sync-kit + sync-sw + precheck --fix-stamps dance by hand (docs/deploying.md, "Generated files").
//
//   npm run regen                 rewrite every generated file (foundation, kit, design system, service workers, logos,
//                                 registry lists, requirements view, committed stamps). Seconds, no browsers, no tests.
//   npm run regen -- --check      change nothing; exit 1 and list what is stale
//   npm run regen -- --resolve    after `git merge origin/main` stopped on conflicts: settle every conflict in a generated
//                                 file (copies, sw.js, registry lists, requirements), regenerate, `git add` what it settled,
//                                 and list the conflicts that are real source edits and need a person.
//
// Order matters: foundation writes into the kit and design-system packages, the kit and ds syncs copy those packages into
// the apps, sync-sw rewrites each sw.js from the core and the app's files, and the committed stamps (the six games that
// are not on build-time stamps yet) hash the result, so they go last.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });

// [title, script, write args, check args]
export const STEPS = [
  ['foundation tokens and components', 'scripts/sync-foundation.mjs', [], ['--check']],
  ['game-kit copies and template pages', 'scripts/sync-kit.mjs', [], ['--check']],
  ['design-system copies and site chrome', 'scripts/sync-ds.mjs', [], ['--check']],
  ['service workers (core + precache)', 'scripts/sync-sw.mjs', [], ['--check']],
  ['logo copies', 'scripts/logos.mjs', [], ['--check']],
  ['registry lists (app.json)', 'scripts/registry.mjs', [], ['--check']],
  ['requirements view', 'scripts/requirements.mjs', [], ['--check']],
];

function runStep([title, script, writeArgs, checkArgs], check) {
  const r = spawnSync(process.execPath, [script, ...(check ? checkArgs : writeArgs)], { cwd: root, encoding: 'utf8' });
  return { title, ok: r.status === 0, out: ((r.stdout || '') + (r.stderr || '')).trim() };
}

// The games that still commit their stamp: restamp each the way precheck --fix-stamps does.
async function restampCommitted(check) {
  const { restamp } = await import('./sync-kit.mjs');
  const { usesBuildStamp } = await import('./stamp-assets.mjs');
  const stale = [];
  for (const sw of git('ls-files', 'games/*/public/sw.js').split('\n').filter(Boolean)) {
    const app = join(root, sw, '../..');
    if (usesBuildStamp(app)) continue;
    const before = readFileSync(join(root, sw), 'utf8');
    await restamp(join(app, 'public'), true);
    if (readFileSync(join(root, sw), 'utf8') !== before) { stale.push(sw); if (check) writeFileSync(join(root, sw), before); }
  }
  return stale;
}

export async function regen({ check = false } = {}) {
  const problems = [];
  for (const step of STEPS) {
    const r = runStep(step, check);
    console.log(`${r.ok ? 'ok' : check ? 'STALE' : 'FAILED'}  ${r.title}`);
    if (!r.ok) { problems.push(r.title); console.log(r.out.split('\n').slice(0, 20).map((l) => '      ' + l).join('\n')); }
  }
  const stamps = await restampCommitted(check);
  console.log(`${stamps.length && check ? 'STALE' : 'ok'}  committed service-worker stamps${stamps.length ? ` (${check ? 'stale' : 'restamped'}: ${stamps.join(' ')})` : ''}`);
  if (check && stamps.length) problems.push('committed service-worker stamps');
  return problems;
}

// ---- --resolve -------------------------------------------------------------------------------------------------------

const REGISTRY_OUTPUTS = ['games/hub/public/games.js', 'packages/hosts/hosts.js', 'docs/credits.json', 'docs/credits.md',
  'scripts/games-template.json', 'docs/requirements.md'];

// Files that are pure output: whatever either side holds, regen rewrites them from the (merged) sources.
export async function pureOutputs() {
  const out = new Set(REGISTRY_OUTPUTS);
  let kit;
  try { kit = await import('./sync-kit.mjs'); } catch { return out; } // sync-kit.mjs itself is mid-conflict: settle that first
  const { targets, plan, generated } = kit;
  for (const pub of targets()) {
    for (const [, to] of plan(pub)) out.add(to.slice(root.length + 1));
    for (const [, to] of generated(pub)) if (to.endsWith('/credits.html')) out.add(to.slice(root.length + 1));
  }
  return out;
}
const isDsCopy = (f) => /^sites\/[^/]+\/public\/ds\/(css\/|fonts\/|js\/egg\.js$|ds\.lock$)/.test(f);
const isSw = (f) => /^(games|sites)\/[^/]+\/public\/sw\.js$/.test(f) || f === 'packages/game-kit/template/public/sw.js';
const stage = (n, f) => { try { return git('show', `:${n}:${f}`); } catch { return null; } };

// A committed stamp is one line every PR rewrites. Merge the three sides with that line neutralised; the restamp puts a
// fresh one back. Plain apps' sw.js are regenerated whole by sync-sw, so either side will do.
function mergeSw(f) {
  const strip = (s) => s.replace(/^const VERSION = '[^']*';$/m, "const VERSION = 'dev';");
  const [base, ours, theirs] = [1, 2, 3].map((n) => stage(n, f));
  if (ours === null || theirs === null) return null;
  const d = mkdtempSync(join(tmpdir(), 'regen-sw-'));
  const [b, o, t] = ['base', 'ours', 'theirs'].map((n) => join(d, n));
  writeFileSync(b, strip(base ?? '')); writeFileSync(o, strip(ours)); writeFileSync(t, strip(theirs));
  const r = spawnSync('git', ['merge-file', '-p', o, b, t], { encoding: 'utf8' });
  if (r.status !== 0) return strip(theirs); // the head (PRECACHE) conflicts too: sync-sw / the restamp rebuild it below
  const stamp = ours.match(/^const VERSION = '[^']*';$/m)?.[0];
  return stamp ? r.stdout.replace(/^const VERSION = 'dev';$/m, stamp) : r.stdout;
}

// docs/requirements.json: both sides append entries. Keep main's list and add the branch's new entries after it,
// renumbering any id main already used.
export function mergeRequirements(base, ours, theirs) {
  const [b, o, t] = [base, ours, theirs].map((s) => JSON.parse(s || '{"entries":[]}'));
  const known = new Set(b.entries.map((e) => e.rule));
  const theirsRules = new Set(t.entries.map((e) => e.rule));
  const ids = new Set(t.entries.map((e) => e.id));
  let next = Math.max(0, ...t.entries.map((e) => Number(e.id.slice(2)))) + 1;
  const renumbered = [];
  const added = o.entries.filter((e) => !known.has(e.rule) && !theirsRules.has(e.rule)).map((e) => {
    if (!ids.has(e.id)) { ids.add(e.id); return e; }
    const id = 'R-' + String(next++).padStart(3, '0');
    renumbered.push(`${e.id} -> ${id}`);
    ids.add(id);
    return { ...e, id };
  });
  return { text: JSON.stringify({ ...t, entries: [...t.entries, ...added] }, null, 2) + '\n', renumbered };
}

async function resolveConflicts() {
  const conflicted = git('diff', '--name-only', '--diff-filter=U').split('\n').filter(Boolean);
  if (!conflicted.length) { console.log('No conflicted files. Running a plain regen.'); return { settled: [], left: [] }; }
  const pure = await pureOutputs();
  const settled = [], left = [];
  for (const f of conflicted) {
    let text = null;
    if (pure.has(f) || isDsCopy(f) || f === 'games/README.md') text = stage(3, f) ?? stage(2, f);
    else if (isSw(f)) text = mergeSw(f);
    else if (f === 'docs/requirements.json') {
      const m = mergeRequirements(stage(1, f), stage(2, f), stage(3, f));
      text = m.text;
      if (m.renumbered.length) console.log(`requirements: renumbered this branch's entries ${m.renumbered.join(', ')} (update any reference to them)`);
    }
    if (text === null) { left.push(f); continue; }
    writeFileSync(join(root, f), text);
    settled.push(f);
  }
  return { settled, left };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const t = Date.now();
  if (args.includes('--resolve')) {
    const { settled, left } = await resolveConflicts();
    if (left.length) {
      console.log(`\n${left.length} conflict(s) are real source edits; fix them by hand, then run npm run regen -- --resolve again:`);
      for (const f of left) console.log('  ' + f);
      console.log(`(${settled.length} generated file(s) settled and left unstaged until the sources are fixed.)`);
      process.exit(1);
    }
    await regen();
    if (settled.length) git('add', '--', ...settled);
    // Everything regen rewrote is tracked, so stage it too: the merge commit must carry the regenerated files.
    git('add', '-u');
    console.log(`\nSettled ${settled.length} generated conflict(s) and regenerated in ${((Date.now() - t) / 1000).toFixed(1)} s. Review, then: git commit --no-edit`);
  } else {
    const check = args.includes('--check');
    const problems = await regen({ check });
    console.log(`\n${problems.length ? `${problems.length} generator(s) ${check ? 'stale' : 'failed'}` : check ? 'Every generated file is current' : 'Regenerated'} in ${((Date.now() - t) / 1000).toFixed(1)} s.`);
    if (problems.length) { console.log(check ? 'fix: npm run regen' : ''); process.exit(1); }
  }
}
