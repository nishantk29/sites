// Renders a game's PNG icons from its own public/icons/favicon.svg, so the PNGs can never drift from the logo.
//   usage: PW_DIR=<folder with playwright or playwright-core> node scripts/make-app-icons.mjs <game> [<game> ...] [sites/<site> ...]
// A site (sites/<name>) gets only apple-touch-icon.png at its root: iOS fetches /apple-touch-icon.png on its own, so no page needs a link.
// Writes apple-touch-icon.png (180, full-bleed tile, iOS rounds it), icon-192.png and icon-512.png (the rounded tile on
// transparent), icon-maskable-512.png (full-bleed tile colour, glyph at 62% so it stays inside the 80% safe circle) and
// favicon-32.png. WebKit draws the SVG at each target size, so edges are crisp.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, resolve, hasTile } from './logos.mjs';

const require = createRequire((process.env.PW_DIR || ROOT) + '/');
let pw; for (const n of ['playwright', 'playwright-core']) { try { pw = require(n); break; } catch { /* try next */ } }
if (!pw) throw new Error('Set PW_DIR to a folder that has playwright installed.');

const games = process.argv.slice(2);
if (!games.length) { console.error('usage: node scripts/make-app-icons.mjs <game> ...'); process.exit(1); }
const browser = await (process.env.PW_BROWSER === 'chromium' ? pw.chromium : pw.webkit).launch();
const phoneBg = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/logo-phone-bg.json'), 'utf8'));
for (const game of games) {
  const site = game.startsWith('sites/');
  const dir = site ? path.join(ROOT, game, 'public') : path.join(ROOT, 'games', game, 'public/icons');
  const svg = fs.readFileSync(path.join(dir, 'favicon.svg'), 'utf8').replace(/<svg ([^>]*)>/, (m, attrs) => `<svg width="100%" height="100%" ${attrs.replace(/\s(width|height)="[^"]*"/g, '')}>`);
  // A tile logo is its own background. A mark has none, so its phone icon sits on the colour in scripts/logo-phone-bg.json (phones crop to a square).
  const tiled = hasTile(svg);
  const tile = tiled ? resolve(svg, 'light')[0].fill : phoneBg[site ? game : 'games/' + game];
  if (!tile) throw new Error(`${game}: a mark needs a phone background in scripts/logo-phone-bg.json`);
  const inset = tiled ? 1 : 0.74;
  const uri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
  const make = async (file, size, { bg, scale = 1 }) => {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    const pad = (size * (1 - scale)) / 2;
    await page.setContent(`<body style="margin:0;background:${bg || 'transparent'}"><img src="${uri}" style="position:absolute;left:${pad}px;top:${pad}px;width:${size * scale}px;height:${size * scale}px">`);
    await page.waitForFunction(() => document.images[0].complete);
    await page.screenshot({ path: path.join(dir, file), omitBackground: !bg });
    await page.close();
  };
  await make('apple-touch-icon.png', 180, { bg: tile, scale: inset });
  if (site) { console.log(game, tile); continue; }
  await make('icon-192.png', 192, {});
  await make('icon-512.png', 512, {});
  await make('icon-maskable-512.png', 512, { bg: tile, scale: tiled ? 0.62 : 0.5 });
  await make('favicon-32.png', 32, {});
  console.log(game, tile);
}
await browser.close();
