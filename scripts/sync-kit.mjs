// Copies the shared game kit into every game that links /family.css.
// `node scripts/sync-kit.mjs`          write the copies
// `node scripts/sync-kit.mjs --check`  exit 1 if any copy has drifted
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const kit = join(root, 'packages/game-kit');
const check = process.argv.includes('--check');

const same = (a, b) => existsSync(b) && Buffer.compare(readFileSync(a), readFileSync(b)) === 0;

export function targets() {
  const games = join(root, 'games');
  return readdirSync(games, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(games, d.name, 'public/family.css')))
    .map((d) => join(games, d.name, 'public'));
}

export function plan(pub) {
  const files = [['family.css', 'family.css']];
  // Rubik is copied wherever a game already ships it, so a game's font never drifts.
  if (existsSync(join(pub, 'fonts/rubik-var.woff2'))) {
    files.push(['fonts/rubik-var.woff2', 'fonts/rubik-var.woff2']);
    files.push(['fonts/LICENSE-rubik.txt', 'fonts/LICENSE-rubik.txt']);
  }
  return files.map(([from, to]) => [join(kit, from), join(pub, to)]);
}

// A changed public/ makes each game's service-worker stamp stale. Restamp it the way that game does.
async function restamp(pub) {
  const game = dirname(pub);
  if (existsSync(join(game, 'scripts/stamp-sw.mjs'))) {
    const r = spawnSync(process.execPath, ['scripts/stamp-sw.mjs'], { cwd: game, stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`stamp-sw failed in ${game}`);
  } else if (existsSync(join(game, 'scripts/sw-version.mjs'))) {
    const { computeVersion, swVersion } = await import(pathToFileURL(join(game, 'scripts/sw-version.mjs')).href);
    const cwd = process.cwd();
    process.chdir(game);
    try {
      const sw = join(game, 'public/sw.js');
      const old = swVersion(), next = computeVersion();
      if (old && old !== next) writeFileSync(sw, readFileSync(sw, 'utf8').replace(`const VERSION = '${old}'`, `const VERSION = '${next}'`));
    } finally { process.chdir(cwd); }
  }
}

export async function run({ write }) {
  const drift = [];
  for (const pub of targets()) {
    const before = drift.length;
    for (const [from, to] of plan(pub)) {
      if (same(from, to)) continue;
      drift.push(to.replace(root + '/', ''));
      if (write) {
        mkdirSync(dirname(to), { recursive: true });
        writeFileSync(to, readFileSync(from));
      }
    }
    if (write && drift.length > before) await restamp(pub);
  }
  return drift;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const drift = await run({ write: !check });
  if (check && drift.length) {
    console.error('Game kit copies are out of date. Run `npm run sync-kit`:\n' + drift.map((f) => '  ' + f).join('\n'));
    process.exit(1);
  }
  console.log(check ? 'Game kit copies match.' : `Synced game kit (${drift.length} file(s) updated).`);
}
