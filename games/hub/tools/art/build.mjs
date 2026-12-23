// Writes public/art/<game id>.webp and hero.webp. PW_DIR=<folder with playwright> node tools/art/build.mjs [id...]
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), pub = path.join(here, '../../public'), out = path.join(pub, 'art');
const { chromium } = createRequire(path.join(process.env.PW_DIR || here, 'x.js'))('playwright');
// The colours are the tiles' own light shade (shelf.js tone), so the picture and the game's screens agree.
const page0 = { window: {} };
vm.createContext(page0);
for (const f of ['games.js', 'shelf.js']) vm.runInContext(fs.readFileSync(path.join(pub, f), 'utf8'), page0);
const { GAMES, gnShelf } = page0.window;

const js = (await build({ entryPoints: [path.join(here, 'draw.js')], bundle: true, write: false, format: 'iife', minify: true, nodePaths: [path.join(here, 'node_modules')] })).outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setContent('<!doctype html><body>');
await page.addScriptTag({ content: js });
fs.mkdirSync(out, { recursive: true });
const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : ['hero', ...gnShelf.ART]) {
  const [w, h] = name === 'hero' ? [1280, 720] : [400, 320];
  const game = GAMES.find((g) => g.id === name);
  const url = await page.evaluate(([n, x, y, c]) => window.draw(n, x, y, c), [name, w, h, game && gnShelf.tone(game.color, 'light')]);
  fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(name);
}
await browser.close();
