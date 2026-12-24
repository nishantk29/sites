// node tools/play/build.mjs: bundles src/play.js (with three.js and cannon-es) into public/js/night.js and copies the licences.
import { build } from 'esbuild';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
await build({
  entryPoints: [at('./src/play.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: at('../../public/js/night.js'), nodePaths: [at('./node_modules')],
  banner: { js: '/* Built from games/hub/tools/play. Includes three.js (MIT) and cannon-es (MIT); licences in /js/night-licences.txt. */' }, legalComments: 'none',
});
const licences = ['three', 'cannon-es'].map((name) => `== ${name}\n\n${fs.readFileSync(at(`./node_modules/${name}/LICENSE`), 'utf8')}`).join('\n');
fs.writeFileSync(at('../../public/js/night-licences.txt'), licences);
console.log('public/js/night.js', Math.round(fs.statSync(at('../../public/js/night.js')).size / 1024), 'KB');
