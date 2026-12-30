// Writes the shared foundation (packages/foundation) into the two packages that carry it: the token block into
// packages/game-kit/family.css (f- names) and packages/nk-design-system/css/tokens.css (nk- names), and the shared
// component CSS into family.css and packages/nk-design-system/css/chrome.css. Then run `npm run sync-kit` and
// `npm run sync-ds` to copy the packages into the games and sites. `--check` reports drift and exits 1.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fillTokens } from '../packages/foundation/tokens.mjs';
import { fillComponents } from '../packages/foundation/components.mjs';
import { LINES_FILE } from '../packages/foundation/lines.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// [file, what it must hold]
export const TARGETS = [
  ['packages/game-kit/family.css', (css) => fillComponents(fillTokens(css, 'f-', '--f-ink'), 'f-')],
  ['packages/nk-design-system/css/tokens.css', (css) => fillTokens(css, 'nk-', '--ink')],
  ['packages/nk-design-system/css/chrome.css', (css) => fillComponents(css, 'nk-')],
  ['packages/nk-design-system/js/lines.js', () => LINES_FILE],
];

export function plan(root = ROOT) {
  return TARGETS.map(([rel, fill]) => {
    const file = join(root, rel), have = readFileSync(file, 'utf8');
    return { rel, file, have, want: fill(have) };
  }).filter((t) => t.have !== t.want);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const todo = plan();
  if (process.argv.includes('--check')) {
    for (const t of todo) console.log(`drifted: ${t.rel}`);
    if (todo.length) { console.log('run npm run sync-foundation'); process.exit(1); }
    console.log('foundation copies match');
  } else {
    for (const t of todo) { writeFileSync(t.file, t.want); console.log(`wrote ${t.rel}`); }
    if (!todo.length) console.log('foundation copies match');
  }
}
