// Copies the latin-subset variable woff2 files (upright only) and their OFL
// licences from the @fontsource-variable packages into public/fonts/.
// Run once after `npm install` (or when upgrading the font packages): npm run fonts
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'fonts');
mkdirSync(out, { recursive: true });

const fonts = [
  ['newsreader', 'newsreader-latin-wght-normal.woff2'],
  ['public-sans', 'public-sans-latin-wght-normal.woff2'],
];

for (const [pkg, file] of fonts) {
  const base = join(root, 'node_modules', '@fontsource-variable', pkg);
  copyFileSync(join(base, 'files', file), join(out, file));
  copyFileSync(join(base, 'LICENSE'), join(out, `${pkg}-OFL.txt`));
  console.log(`copied ${file} + licence`);
}
