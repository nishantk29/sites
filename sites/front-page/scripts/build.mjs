// Writes public/index.html from data/groups.json. Run: npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render } from './render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/groups.json'), 'utf8'));
fs.writeFileSync(path.join(root, 'public/index.html'), render(data));
console.log(`public/index.html: ${data.games.length} games, ${data.helpers.length} helper tools, ${data.sites.length} sites`);
