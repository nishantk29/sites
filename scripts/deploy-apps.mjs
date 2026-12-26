// Which apps a merge must redeploy: those whose own folder changed, and those that are built from a changed shared file.
// A site can read packages/ when it is built at deploy time (Reelmap copies the design system then), so its folder does
// not change when the shared header does, and it kept the old one (2026-12-26).
//   git diff --name-only <before> HEAD | node scripts/deploy-apps.mjs      prints a JSON list for the deploy matrix
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Shared build scripts live outside packages/.
const SHARED_SCRIPTS = ['scripts/i18n', 'scripts/stamp-assets.mjs'];
const COMMENT = /^\s*(\/\/|\/\*|\*|#|<!--)/;
const SKIP = /(^|\/)(test|tests|e2e|public|docs)\/|\.md$|\.test\./;

// One git call for the whole run: the test asks about every shared file, and a call per folder took minutes.
let all;
const tracked = (dir) => (all ??= execFileSync('git', ['ls-files', '--', 'games', 'sites', 'packages'], { cwd: ROOT, encoding: 'utf8' }).split('\n'))
  .filter((f) => f.startsWith(`${dir}/`) && !SKIP.test(f.slice(dir.length + 1)));
// The lines of a file that are code, not remarks about where something came from.
const code = (f) => (fs.existsSync(path.join(ROOT, f)) && /\.(m?js|c?ts|tsx|jsonc?|toml|sh)$/.test(f)
  ? fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').filter((l) => !COMMENT.test(l)).join('\n') : '');

export const apps = () => ['games', 'sites'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).map((a) => `${d}/${a}`))
  .filter((a) => a !== 'games/mafia-night' && fs.existsSync(path.join(ROOT, a, 'wrangler.jsonc'))); // Mafia Night has its own workflow

const packages = () => fs.readdirSync(path.join(ROOT, 'packages'));

// The changed packages, and every package that imports one of them.
function changedPackages(changed) {
  const hit = new Set(changed.map((f) => /^packages\/([^/]+)\/(.*)/.exec(f)).filter((m) => m && !SKIP.test(m[2])).map((m) => m[1]));
  const text = new Map(packages().map((p) => [p, tracked(`packages/${p}`).map(code).join('\n')]));
  for (let size = -1; size !== hit.size;) {
    size = hit.size;
    for (const [p, src] of text) if ([...hit].some((h) => new RegExp(`(\\.\\./|packages/)${h}/`).test(src))) hit.add(p);
  }
  return hit;
}

export function deployApps(changed) {
  const needles = [...changedPackages(changed)].map((p) => `packages/${p}`);
  for (const s of SHARED_SCRIPTS) if (changed.some((f) => f === s || f.startsWith(`${s}/`))) needles.push(s);
  const uses = (app) => needles.length && tracked(app).some((f) => { const src = code(f); return needles.some((n) => src.includes(n)); });
  return apps().filter((app) => changed.some((f) => f.startsWith(`${app}/`)) || uses(app)).sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(deployApps(fs.readFileSync(0, 'utf8').split('\n').filter(Boolean))));
