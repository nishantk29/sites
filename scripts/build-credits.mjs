// Writes docs/credits.md from docs/credits.json. Run after editing the JSON: node scripts/build-credits.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jsonPath = path.join(root, 'docs', 'credits.json');
const mdPath = path.join(root, 'docs', 'credits.md');

function link(name, url) {
  return url ? `[${name}](${url})` : name;
}

function inspiredLine(item) {
  const by = item.by ? ` by ${item.by}` : '';
  return `- ${link(item.name, item.url)}${by} (${item.kind})`;
}

function reusedLine(item) {
  return `- ${link(item.name, item.url)}, ${item.licence}${item.files.length ? `. Files: ${item.files.map((f) => `\`${f}\``).join(', ')}` : ''}`;
}

export function renderCredits(data) {
  const out = [];
  out.push('# Credits', '');
  out.push('This page is generated from `docs/credits.json` by `scripts/build-credits.mjs`. Edit the JSON, not this file.', '');
  out.push('## Needs review', '');
  for (const app of data.needsReview) out.push(`- \`${app}\``);
  out.push('');
  for (const app of data.apps) {
    out.push(`## ${app.title}`, '', `\`${app.app}\``, '');
    out.push('Inspired by:', '');
    out.push(...(app.inspiredBy.length ? app.inspiredBy.map(inspiredLine) : ['- None recorded.']));
    out.push('');
    out.push('Reused code, fonts and data:', '');
    out.push(...(app.reusedCode.length ? app.reusedCode.map(reusedLine) : ['- None.']));
    out.push('');
    out.push(app.note, '');
  }
  return out.join('\n');
}

function main() {
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  fs.writeFileSync(mdPath, renderCredits(data));
  console.log(`wrote ${path.relative(root, mdPath)} (${data.apps.length} apps)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
