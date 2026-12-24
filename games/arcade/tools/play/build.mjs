// node tools/play/build.mjs: bundles src/play.js (with three.js and cannon-es) into public/js/pieces.js and copies the licences.
import { build } from 'esbuild';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
await build({
  entryPoints: [at('./src/play.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: at('../../public/js/pieces.js'), nodePaths: [at('./node_modules')],
  banner: { js: '/* Built from games/arcade/tools/play. Includes three.js (MIT) and cannon-es (MIT); licences in /js/pieces-licences.txt. */' }, legalComments: 'none',
});
const licences = ['three', 'cannon-es'].map((name) => `== ${name}\n\n${fs.readFileSync(at(`./node_modules/${name}/LICENSE`), 'utf8')}`).join('\n');
fs.writeFileSync(at('../../public/js/pieces-licences.txt'), licences);
console.log('public/js/pieces.js', Math.round(fs.statSync(at('../../public/js/pieces.js')).size / 1024), 'KB');
