// Scaffold a new static game from packages/game-kit/template.
// node scripts/new-game.mjs <folder> "<Title>" <subdomain> "<accent hex>" "<tagline>"
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, restamp } from './sync-kit.mjs';
import { build, loadApps } from './registry.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [folder, title, sub, accent = '#F2C14E', tagline = ''] = process.argv.slice(2);
if (!folder || !title || !sub) {
  console.error('usage: new-game <folder> "<Title>" <subdomain> "<accent hex>" "<tagline>"');
  process.exit(1);
}
if (!/^[a-z][a-z0-9-]*$/.test(folder) || !/^#[0-9a-fA-F]{6}$/.test(accent)) {
  console.error('folder must be lowercase-with-dashes and accent must look like #RRGGBB');
  process.exit(1);
}
const dest = join(root, 'games', folder);
const src = join(root, 'packages/game-kit/template');
const vars = { __FOLDER__: folder, __TITLE__: title, __SUB__: sub, __ACCENT__: accent.toUpperCase(), __TAGLINE__: tagline };
const fill = (s) => Object.entries(vars).reduce((t, [k, v]) => t.split(k).join(v), s);

// Only a README-only placeholder may be replaced.
if (existsSync(dest) && readdirSync(dest).some((f) => f !== 'README.md')) {
  console.error(`games/${folder} already has code; refusing to overwrite`);
  process.exit(1);
}
(function copy(from, to) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const a = join(from, name), b = join(to, name.replace(/^_gitignore$/, '.gitignore'));
    if (statSync(a).isDirectory()) copy(a, b);
    else writeFileSync(b, fill(readFileSync(a, 'utf8')));
  }
})(src, dest);
// family.css is not in the template; seed it so sync-kit picks the new game up, then sync.
mkdirSync(join(dest, 'public'), { recursive: true });
writeFileSync(join(dest, 'public/family.css'), '');
mkdirSync(join(dest, 'public/fonts'), { recursive: true });
writeFileSync(join(dest, 'public/fonts/rubik-var.woff2'), '');
// The game registers itself here, and only here: the shared lists are generated from app.json (scripts/registry.mjs).
// The hub box starts hidden, after every other box; the credits entry is marked for review until someone fills it in.
const host = `${sub}.hatethespurs.com`;
const lastOrder = Math.max(0, ...loadApps().flatMap((a) => (a.hub || []).map((h) => h.order)));
const manifest = {
  hub: [{ order: lastOrder + 10, id: folder.replace(/-/g, ''), visible: false, kind: 'game', name: title, href: `https://${host}`,
    players: '2-8 players', min: 2, max: 8, situations: ['living-room'], styles: ['one-phone'], tag: tagline || title, about: tagline || title,
    color: accent.toUpperCase(), ink: '#111113', mark: '<circle cx="24" cy="24" r="16"/>' }],
  host: { canonical: host, old: [] },
  credits: { title, inspiredBy: [], reusedCode: [], note: 'Game rules and code are original.', needsReview: true },
  template: { kind: 'game' },
  readme: 'Built, not live yet (hub entry hidden until deploy)',
  e2e: { logoHome: true },
};
writeFileSync(join(dest, 'app.json'), JSON.stringify(manifest, null, 2) + '\n');
build({ write: true });
await restamp(join(root, 'games/hub/public'), false); // the hub's games.js changed, so its service-worker stamp moves too
await run({ write: true });
console.log(`Created games/${folder}. Next: edit public/js/app.js, RULES.md, the README, and app.json (hub box, credits); then npm run build-registry.`);
