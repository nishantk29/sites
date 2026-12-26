// node tools/cards/build.mjs: bundles each site's own front page art into the one file its homepage card plays,
// sites/<name>/public/art/card.js. Run it again after a site changes that art; scripts/card-art.test.mjs says when.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
export const SITES = ['nyc-trains', 'reelmap', 'battles', 'power', 'over-the-line', 'phone-help'];
const WIDE = 660; // how wide the tile wall thinks it is (src/nyc-trains.js); its tiles are drawn sharp enough for 1024

// One file has to do for the page and for the worker that lays the tiles, so the worker is the file itself.
const ownWorker = { name: 'own-worker', setup(b) { b.onLoad({ filter: /wall\/wall\.js$/ }, (f) => {
  const code = fs.readFileSync(f.path, 'utf8'), own = code.replace("new URL('./lay-worker.js', import.meta.url)", 'import.meta.url');
  if (own === code) throw new Error('the tile wall asks for its worker in a new way: update tools/cards/build.mjs');
  return { contents: own, loader: 'js' };
}); } };

export async function bundle(name) {
  const { build } = await import('esbuild');
  const out = await build({
    entryPoints: [at(`./src/${name}.js`)], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, metafile: true, legalComments: 'none', loader: { '.woff2': 'binary' },
    define: name === 'nyc-trains' ? { 'window.devicePixelRatio': String(1024 / WIDE) } : name === 'reelmap' ? { devicePixelRatio: String(1024 / 620) } : name === 'over-the-line' ? { 'window.devicePixelRatio': '1' } : {},
    inject: name === 'reelmap' ? [at('./src/off-page.js')] : [], plugins: [ownWorker],
    banner: { js: `/* This site's front page art for its card on the homepage. Built by sites/sites-hub/tools/cards/build.mjs; don't edit it here. */` },
  });
  const root = at('../../../../'), files = Object.keys(out.metafile.inputs).filter((f) => !f.includes(':')).map((f) => path.relative(root, path.resolve(f))).sort();
  return { text: out.outputFiles[0].text, files };
}

export const STAMPS = at('./made-from.json');
/** One short mark for the state of the files a card was made from. */
export const mark = (files) => { const h = crypto.createHash('sha256'); for (const f of files) h.update(f).update(fs.readFileSync(at(`../../../../${f}`))); return h.digest('hex').slice(0, 16); };

async function main() {
  const made = {};
  for (const name of SITES) {
    const file = at(`../../../${name}/public/art/card.js`), { text, files } = await bundle(name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    made[name] = { files, mark: mark(files) };
    console.log(name, Math.round(text.length / 1024), 'KB');
  }
  fs.writeFileSync(STAMPS, `${JSON.stringify(made, null, 2)}\n`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
