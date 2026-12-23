// Writes a card game's front picture, games/<game>/public/art/table.webp (the look in packages/game-kit/table.css).
// PW_DIR=<folder with playwright> node tools/art/table.mjs [game...]   (needs esbuild and three, as build.mjs does)
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(process.env.PW_DIR || here, 'x.js'))('playwright');
// game folder: [scene in objects.js, the piece's colour]
const TABLES = { 'slack-tide': ['slacktideTable', '#1fa6b8'], hearts: ['heartsTable', '#d3202f'], spades: ['spadesTable', '#3346c9'], cribbage: ['cribbageTable', '#c9973f'], 'eights-wild': ['eightswildTable', '#3f36a8'],
  'property-deal': ['propertydeal', '#ff6b4a'],
  'imposter-night': ['imposter', '#d81e78'],
  'clue-board': ['clue', '#4f6d8f'],
  'bluff-dice': ['bluff', '#c2452f'],
  'last-letter': ['lastletter', '#2bb6d6'],
  'four-groups': ['fourgroups', '#7a2a6b'],
  'whodunit-grid': ['whodunit', '#8cc63f'],
  'number-path': ['numberpath', '#8a9a12'],
  'word-ladder': ['wordladder', '#1fa2e1'],
  'code-breaker': ['breaker', '#ffc20e'],
  'two-truths': ['truths', '#8a9a2a'],
  'table-questions': ['table', '#a77bf0'],
  'waystone': ['waystone', '#8cc084'],
  'mafia-night': ['mafia', '#b3202c'],
  'odd-card': ['odd', '#0e7c7b'],
  'brass-wallet': ['brass', '#c9973f'],
  'council-night': ['gilded', '#e39a01'],
  'quest-night': ['quest', '#e0ae52'] };

const js = (await build({ entryPoints: [path.join(here, 'draw.js')], bundle: true, write: false, format: 'iife', minify: true, nodePaths: [path.join(here, 'node_modules')] })).outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setContent('<!doctype html><body>');
await page.addScriptTag({ content: js });
const wanted = process.argv.slice(2);
for (const game of wanted.length ? wanted : Object.keys(TABLES)) {
  const url = await page.evaluate(([n, c]) => window.draw(n, 1200, 1000, c), TABLES[game]);
  const out = path.join(here, '../../..', game, 'public/art');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'table.webp'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(game);
}
await browser.close();
