// Builds the client into dist/public with hashed file names.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'dist/public');
const dev = process.argv.includes('--dev');

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(path.join(root, 'public'), out, { recursive: true });

// The shared design system comes straight from the monorepo package at build time, so there is no copy to drift.
// Only its css and fonts folders ship (the package's "files" list), served under /ds.
const ds = path.resolve(root, '../../packages/nk-design-system');
for (const dir of JSON.parse(await readFile(path.join(ds, 'package.json'), 'utf8')).files) {
  await cp(path.join(ds, dir), path.join(out, 'ds', dir), { recursive: true });
}
// The hidden 'coyg' egg (the shared footer loads /ds/js/egg.js). Copied at build time, never pasted into the source tree.
await mkdir(path.join(out, 'ds', 'js'), { recursive: true });
await cp(path.resolve(root, '../../packages/game-kit/egg.js'), path.join(out, 'ds', 'js', 'egg.js'));
await cp(path.resolve(root, '../../packages/nk-design-system/js/lines.js'), path.join(out, 'ds', 'js', 'lines.js'));

const result = await build({
  absWorkingDir: root,
  entryPoints: { app: 'src/client/main.ts' },
  bundle: true,
  splitting: true,
  format: 'esm',
  target: ['es2022', 'safari16'],
  minify: !dev,
  sourcemap: false,
  outdir: path.join(out, 'assets'),
  entryNames: '[name]-[hash]',
  chunkNames: 'chunk-[hash]',
  assetNames: '[name]-[hash]',
  external: ['/img/*', '/fonts/*'],
  metafile: true,
  legalComments: 'none',
  logLevel: 'warning',
});

const outputs = Object.entries(result.metafile.outputs);
const find = (entry, ext) => {
  const hit = outputs.find(([file, o]) => o.entryPoint === entry && file.endsWith(ext)) ?? outputs.find(([file, o]) => o.cssBundle && file.endsWith(ext));
  if (!hit) throw new Error(`no output for ${entry}`);
  return '/' + path.relative(out, path.resolve(root, hit[0])).split(path.sep).join('/');
};
const app = find('src/client/main.ts', '.js');
const appMeta = outputs.find(([f, o]) => o.entryPoint === 'src/client/main.ts' && f.endsWith('.js'))[1];
const css = '/' + path.relative(out, path.resolve(root, appMeta.cssBundle)).split(path.sep).join('/');

const html = (await readFile(path.join(root, 'src/client/index.html'), 'utf8'))
  .replace('%CSS%', css)
  .replace('%APP%', app);
// The /ds files keep their names (other pages link them), so a browser or the edge can hold an old copy for a day next to
// a new app bundle. That is how a returning visitor got new search markup with the old chrome.css: icon above the field.
// Stamping each link with the file's hash makes every design-system change a new URL.
const stamped = await Promise.all(
  [...html.matchAll(/href="(\/ds\/css\/[^"?]+\.css)"/g)].map(async ([, href]) => {
    const hash = createHash('sha256').update(await readFile(path.join(out, href))).digest('hex').slice(0, 10);
    return [href, `${href}?v=${hash}`];
  }),
);
const stampedHtml = stamped.reduce((out2, [href, url]) => out2.replace(`href="${href}"`, `href="${url}"`), html);
await writeFile(path.join(out, 'index.html'), stampedHtml);
// An address the site doesn't have gets this page with status 404, and the app draws its not-found page.
await writeFile(path.join(out, '404.html'), stampedHtml);

let total = 0;
for (const [file, o] of outputs) {
  total += o.bytes;
  console.log(`${path.relative(root, file).padEnd(48)} ${(o.bytes / 1024).toFixed(1)} kB`);
}
console.log(`total ${(total / 1024).toFixed(1)} kB (before compression)`);
