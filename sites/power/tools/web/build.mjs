// Builds the gas turbine's 3D page script into public/. Run after changing src/ or ../film/src/scene.js:
//   (cd ../film && npm ci) && node build.mjs
// three.js (MIT) comes from ../film/node_modules; esbuild from the repository's own install.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const at = (p) => fileURLToPath(new URL(p, import.meta.url));

await build({
  entryPoints: [at('./src/main.js')],
  bundle: true, minify: true, format: 'esm', target: 'es2022',
  nodePaths: [at('../film/node_modules')],
  banner: { js: '/* Built from sites/power/tools/web. Includes three.js, MIT, (c) three.js authors. */' },
  outfile: at('../../public/how/gas-simple-cycle/scene.js'),
});
