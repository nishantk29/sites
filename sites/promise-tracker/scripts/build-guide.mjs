// Bundles data/guide/*.json into src/generated/guide.js, so the Worker needs no file system.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'data', 'guide');
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const folder = (name) => Object.fromEntries(readdirSync(join(dir, name)).filter((f) => f.endsWith('.json')).sort().map((f) => {
  const doc = read(join(dir, name, f));
  if (`${doc.id}.json` !== f) throw new Error(`${name}/${f}: id must match the file name`);
  return [doc.id, doc];
}));

const guide = { ...read(join(dir, 'outline.json')), partPages: folder('parts'), policyPages: folder('policies'), status: read(join(dir, 'status.json')) };
mkdirSync(join(root, 'src', 'generated'), { recursive: true });
writeFileSync(join(root, 'src', 'generated', 'guide.js'), `// Built by scripts/build-guide.mjs. Do not edit.\nexport default ${JSON.stringify(guide)};\n`);
console.log(`guide: ${Object.keys(guide.partPages).length} of ${guide.parts.length} parts, ${Object.keys(guide.policyPages).length} of ${guide.policies.length} policies written`);
