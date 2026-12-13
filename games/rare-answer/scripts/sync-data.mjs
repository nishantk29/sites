// Copies data/prompts.json (the source) into public/data/ so the browser can serve the bank.
// Run `npm run sync-data` after editing the bank; test/data-sync.test.js fails while the copies differ.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(root, 'public', 'data'), { recursive: true });
copyFileSync(join(root, 'data', 'prompts.json'), join(root, 'public', 'data', 'prompts.json'));
console.log('public/data/prompts.json synced');
