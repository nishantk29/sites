// Builds the 3D machine pages' scripts into public/how/. Run after changing src/ or ../film/src/scene.js:
//   (cd ../film && npm ci) && node build.mjs
// Each page gets its own small scene.js; what they share (three.js and the stage) goes into public/3d/ once, under a
// name that changes when its contents do. three.js (MIT) comes from ../film/node_modules; esbuild from the repository's install.
import { build } from 'esbuild';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = (p) => fileURLToPath(new URL(p, import.meta.url));

const PAGES = { 'gas-simple-cycle': 'main.js', 'gas-combined-cycle': 'combined.js', nuclear: 'nuclear.js', hydro: 'hydro.js', wind: 'wind.js', solar: 'solar.js', battery: 'battery.js' };
const shared = at('../../public/3d');
fs.rmSync(shared, { recursive: true, force: true });
await build({
  entryPoints: Object.entries(PAGES).filter(([, f]) => fs.existsSync(at('./src/' + f))).map(([page, f]) => ({ in: at('./src/' + f), out: 'how/' + page + '/scene' })),
  bundle: true, minify: true, format: 'esm', target: 'es2022', splitting: true,
  nodePaths: [at('../film/node_modules')],
  banner: { js: '/* Built from sites/power/tools/web. Includes three.js, MIT, (c) three.js authors. */' },
  outdir: at('../../public'), chunkNames: '3d/[name]-[hash]',
});
fs.copyFileSync(at('../film/node_modules/three/LICENSE'), at('../../public/3d/three-LICENSE.txt'));
