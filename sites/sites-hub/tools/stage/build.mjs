// node tools/stage/build.mjs: bundles src/stage.js (with three.js) into public/stage-3d.js and copies the licences beside it.
import { build } from 'esbuild';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
await build({
  entryPoints: [at('./src/stage.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: at('../../public/stage-3d.js'), nodePaths: [at('./node_modules')],
  banner: { js: '/* Built from sites/sites-hub/tools/stage. Includes three.js (MIT), topojson-client (ISC) and Natural Earth outlines from world-atlas. */' },
  legalComments: 'none',
});
const lic = ['three/LICENSE', 'topojson-client/LICENSE', 'world-atlas/LICENSE'].map((f) => `== ${f.split('/')[0]}\n\n${fs.readFileSync(at(`./node_modules/${f}`), 'utf8')}`).join('\n');
fs.writeFileSync(at('../../public/stage-LICENSES.txt'), lic);
console.log('public/stage-3d.js', Math.round(fs.statSync(at('../../public/stage-3d.js')).size / 1024), 'KB');
