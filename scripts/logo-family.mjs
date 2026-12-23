// Writes (or checks) each app's favicon.svg from the family drawing in packages/foundation/logos (docs/logo-family.md).
//   node scripts/logo-family.mjs --check               every app that has a favicon: is it the family drawing?
//   node scripts/logo-family.mjs --write [id ...]      write favicon.svg for these ids (all, with no id)
// After a write: `npm run sync-logos` (favicon-dark.svg), `node scripts/make-app-icons.mjs <app>` (the PNGs).
// LOGO_ROOT=<folder> points it at another checkout, which is how the unit test runs it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENTITIES } from '../packages/foundation/logos/entities.mjs';
import { faviconSvg } from '../packages/foundation/logos/render.mjs';

const ROOT = process.env.LOGO_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const faviconPath = (e, root = ROOT) => path.join(root, e.app, 'public', e.app.startsWith('games/') ? 'icons/favicon.svg' : 'favicon.svg');
export const owners = ENTITIES.filter((e) => !e.sub);

export function plan(ids = [], root = ROOT) {
  const want = ids.length ? owners.filter((e) => ids.includes(e.id)) : owners;
  const unknown = ids.filter((i) => !owners.some((e) => e.id === i));
  if (unknown.length) throw new Error(`no logo for ${unknown.join(', ')}; ids: ${owners.map((e) => e.id).join(' ')}`);
  return want.filter((e) => fs.existsSync(path.join(root, e.app, 'public'))).map((e) => ({ e, file: faviconPath(e, root), svg: faviconSvg(e) }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, ...ids] = process.argv.slice(2);
  if (mode !== '--write' && mode !== '--check') { console.error('usage: node scripts/logo-family.mjs --check | --write [id ...]'); process.exit(1); }
  let off = 0;
  for (const p of plan(ids)) {
    const same = fs.existsSync(p.file) && fs.readFileSync(p.file, 'utf8') === p.svg;
    if (mode === '--write') { if (!same) { fs.mkdirSync(path.dirname(p.file), { recursive: true }); fs.writeFileSync(p.file, p.svg); console.log('wrote', path.relative(ROOT, p.file)); } }
    else if (!same) { off++; console.log('not the family drawing:', path.relative(ROOT, p.file)); }
  }
  if (mode === '--check') { console.log(off ? `${off} app(s) still draw their own logo` : 'every logo is the family drawing'); process.exit(off ? 1 : 0); }
}
