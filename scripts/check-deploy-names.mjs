// Every app that deploys has its own Worker name and its own route. A copied wrangler.jsonc that keeps another app's
// name deploys over that app's live Worker (Gin Rummy did this to Spades, 2026-12-14). This check fails when two apps
// share a Worker name or route, or when an app's route differs from the host in its app.json.
//   node scripts/check-deploy-names.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const strip = (s) => s.replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1');

export function problems(apps) {
  const out = [];
  const names = new Map();
  const routes = new Map();
  for (const a of apps) {
    if (names.has(a.name)) out.push(`${a.dir} and ${names.get(a.name)} both deploy the Worker "${a.name}"`);
    names.set(a.name, a.dir);
    for (const r of a.routes) {
      if (routes.has(r)) out.push(`${a.dir} and ${routes.get(r)} both claim ${r}`);
      routes.set(r, a.dir);
    }
    if (a.canonical && a.routes.length && !a.routes.includes(a.canonical)) out.push(`${a.dir}: route ${a.routes.join(', ')} is not its app.json host ${a.canonical}`);
  }
  return out;
}

export function load() {
  const apps = [];
  for (const group of ['games', 'sites']) {
    const base = join(root, group);
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base)) {
      const w = join(base, d, 'wrangler.jsonc');
      if (!existsSync(w)) continue;
      let cfg;
      try { cfg = JSON.parse(strip(readFileSync(w, 'utf8'))); } catch { continue; }
      let canonical;
      const aj = join(base, d, 'app.json');
      if (existsSync(aj)) canonical = JSON.parse(readFileSync(aj, 'utf8')).host?.canonical;
      apps.push({ dir: `${group}/${d}`, name: cfg.name, routes: (cfg.routes || []).map((r) => r.pattern).filter(Boolean), canonical });
    }
  }
  return apps;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const p = problems(load());
  if (p.length) { console.error(p.map((x) => `✗ ${x}`).join('\n')); process.exit(1); }
  console.log(`deploy names ok (${load().length} apps)`);
}
