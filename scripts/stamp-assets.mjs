// Stamps the service-worker version at build time, never in a commit.
//
// The committed public/sw.js carries a fixed placeholder, `const VERSION = 'dev';`. Wrangler runs this script as the
// app's custom build (wrangler.jsonc "build.command", on `wrangler deploy` and on `wrangler dev`): it copies public/
// to dist/public/ (gitignored), writes the real version into dist/public/sw.js, and wrangler serves dist/public.
// The version is `<app folder>-<first 10 hex of sha256>` over every file in public/ (sorted "/path\0" + bytes,
// dotfiles skipped, sw.js included), so any changed file, the service worker's own code included, gives a new cache.
//
// Fail closed: it exits 1, and the deploy stops, when the committed sw.js has no placeholder (or more than one), or
// when the output still holds the placeholder or lacks a well-formed stamp. An unstamped sw.js in production would
// leave installed apps on their old files.
//
//   node ../../scripts/stamp-assets.mjs            from an app folder (what wrangler runs)
//   node scripts/stamp-assets.mjs games/<folder>   from the repo root
import { readdirSync, readFileSync, writeFileSync, existsSync, rmSync, cpSync, renameSync, mkdirSync } from 'node:fs';
import { join, relative, sep, basename, resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const PLACEHOLDER = "const VERSION = 'dev';";
const PLACEHOLDER_RE = /const VERSION = 'dev';/g;

export function assetVersion(pub) {
  const files = [];
  (function walk(d) {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const f = join(d, e.name);
      if (e.isDirectory()) walk(f);
      else files.push('/' + relative(pub, f).split(sep).join('/'));
    }
  })(pub);
  files.sort();
  const h = createHash('sha256');
  for (const rel of files) h.update(rel + '\0').update(readFileSync(join(pub, rel)));
  return h.digest('hex').slice(0, 10);
}

// Throws unless sw.js in `out` holds exactly one `const VERSION = '<name>-<10 hex>';` and no placeholder.
export function verifyStamped(out, name) {
  const sw = readFileSync(join(out, 'sw.js'), 'utf8');
  if (/const VERSION = 'dev'/.test(sw)) throw new Error(`${out}/sw.js still holds the 'dev' placeholder`);
  const stamps = [...sw.matchAll(/const VERSION = '([^']*)';/g)].map((m) => m[1]);
  const want = new RegExp(`^${name}-[0-9a-f]{10}$`);
  if (stamps.length !== 1 || !want.test(stamps[0])) throw new Error(`${out}/sw.js has no single '${name}-<10 hex>' VERSION (found ${JSON.stringify(stamps)})`);
  return stamps[0];
}

// Copies app/public to `out` (default app/dist/public) with sw.js stamped. Builds in a temp folder beside `out` and
// swaps it in, so `wrangler dev` never serves a half-copied folder. Returns the version.
export function stampAssets(app, { out = join(app, 'dist/public'), name = basename(resolve(app)) } = {}) {
  const pub = join(app, 'public');
  const swSrc = join(pub, 'sw.js');
  if (!existsSync(swSrc)) throw new Error(`${swSrc} is missing`);
  const placeholders = (readFileSync(swSrc, 'utf8').match(PLACEHOLDER_RE) || []).length;
  if (placeholders !== 1) throw new Error(`${swSrc} must hold exactly one ${PLACEHOLDER} (found ${placeholders}); the version is stamped at build time, not committed`);
  const version = `${name}-${assetVersion(pub)}`;
  const tmp = `${out}.tmp-${process.pid}`;
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(dirname(out), { recursive: true });
  cpSync(pub, tmp, { recursive: true });
  const sw = join(tmp, 'sw.js');
  writeFileSync(sw, readFileSync(sw, 'utf8').replace(PLACEHOLDER, `const VERSION = '${version}';`));
  verifyStamped(tmp, name);
  rmSync(out, { recursive: true, force: true });
  renameSync(tmp, out);
  return version;
}

// An app is on build-time stamps when its committed sw.js carries the placeholder.
export const usesBuildStamp = (app) => {
  const sw = join(app, 'public/sw.js');
  return existsSync(sw) && readFileSync(sw, 'utf8').includes(PLACEHOLDER);
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = resolve(process.argv[2] || '.');
  try {
    const v = stampAssets(app);
    // A game with translated front pages adds them to what was stamped; no other game loads the translation code.
    if (existsSync(join(app, 'i18n/site.json'))) (await import('./i18n/front.mjs')).addLanguages(app, join(app, 'dist/public'));
    console.log(`stamp-assets: ${relative(process.cwd(), join(app, 'dist/public/sw.js')) || 'sw.js'} VERSION = ${v}`);
  } catch (e) {
    console.error(`stamp-assets: DEPLOY BLOCKED: ${e.message}`);
    process.exit(1);
  }
}
