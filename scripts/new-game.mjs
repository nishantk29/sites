// Scaffold a new static game from packages/game-kit/template.
// node scripts/new-game.mjs <folder> "<Title>" <subdomain> "<accent hex>" "<tagline>"
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from './sync-kit.mjs';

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
await run({ write: true });
console.log(`Created games/${folder}. Next: edit public/js/app.js, RULES.md, and the README.`);
