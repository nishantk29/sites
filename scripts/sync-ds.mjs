// Copies the shared site chrome into every site: `npm run sync-ds` (write) or `npm run check-ds` (report drift, exit 1).
// 1. Sites that serve a public/ds/ copy of packages/nk-design-system get css/chrome.css plus a fresh copy of every other
//    package file they already hold (tokens, base, components, fonts), and ds.lock names the package version.
// 2. Every <!-- nk-header {...} --> and <!-- nk-footer {...} --> block in a site's static HTML (public/ and src/) is
//    re-rendered from packages/nk-design-system/chrome/chrome.mjs, so a static page carries the same markup a server page does.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { fill } from '../packages/nk-design-system/chrome/chrome.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist') continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

export function sites(root = ROOT) {
  const dir = path.join(root, 'sites');
  return fs.readdirSync(dir).filter((n) => fs.existsSync(path.join(dir, n, 'package.json'))).map((n) => path.join(dir, n));
}

// The top bar and footer need these in every site, whether or not the site held them before.
const CHROME_FILES = ['css/chrome.css', 'js/top.js', 'js/lines.js', 'fonts/instrument-serif-400.woff2', 'fonts/instrument-serif-OFL.txt'];

// Returns [{ file, want }] for every file that differs from what the sync would write.
export function plan(root = ROOT) {
  const out = [];
  const pkg = path.join(root, 'packages/nk-design-system');
  const version = JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8')).version;
  for (const site of sites(root)) {
    const ds = path.join(site, 'public/ds');
    // A site opts into the design-system copy by holding ds.lock (the egg below may create ds/ alone).
    if (fs.existsSync(path.join(ds, 'ds.lock'))) {
      for (const rel of ['css', 'fonts', 'js'].flatMap((d) => (fs.existsSync(path.join(pkg, d)) ? fs.readdirSync(path.join(pkg, d)) : []).map((f) => `${d}/${f}`))) {
        const file = path.join(ds, rel);
        if (!CHROME_FILES.includes(rel) && !fs.existsSync(file)) continue;
        const want = fs.readFileSync(path.join(pkg, rel));
        if (!fs.existsSync(file) || !fs.readFileSync(file).equals(want)) out.push({ file, want });
      }
      const lock = path.join(ds, 'ds.lock');
      const have = fs.existsSync(lock) ? fs.readFileSync(lock, 'utf8') : '';
      if (!have.startsWith(`nk-design-system v${version} `)) {
        const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
        out.push({ file: lock, want: `nk-design-system v${version} ${sha}\n` });
      }
    }
    const htmls = [...walk(path.join(site, 'public')), ...walk(path.join(site, 'src'))].filter((f) => f.endsWith('.html'));
    // The hidden 'coyg' easter egg: one source in game-kit, served as /ds/js/egg.js by every site that holds a ds/ copy (reelmap copies it at build).
    if (fs.existsSync(path.join(ds, 'ds.lock'))) {
      const egg = path.join(ds, 'js/egg.js');
      const eggWant = fs.readFileSync(path.join(root, 'packages/game-kit/egg.js'));
      if (!fs.existsSync(egg) || !fs.readFileSync(egg).equals(eggWant)) out.push({ file: egg, want: eggWant });
    }
    for (const file of htmls) {
      const text = fs.readFileSync(file, 'utf8');
      const want = fill(text);
      if (want !== text) out.push({ file, want });
    }
  }
  return out;
}

function main() {
  const check = process.argv.includes('--check');
  const todo = plan();
  for (const { file, want } of todo) {
    const rel = path.relative(ROOT, file);
    if (check) console.log(`drifted: ${rel}`);
    else { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, want); console.log(`wrote ${rel}`); }
  }
  if (check && todo.length) { console.log('run npm run sync-ds'); process.exit(1); }
  if (!todo.length) console.log('site chrome is in sync');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
