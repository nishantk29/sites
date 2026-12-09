// Docs screenshots in light and dark: node scripts/capture-screens.mjs --base <url> --out <dir> name=path [...]
// Opens each path at 390px wide, once with the light scheme and once with dark, and saves <name>-<scheme>-390.png
// (full page, 2x). Paths may hold {code}: a room is made first with POST /api/create, so a join screen shows a
// real room. Run it against `wrangler dev` for an app with rooms; the capture-screens workflow does that.
// Why the identical check: the Dec 3 restyle captures saved the same dark picture under both names, because the
// scheme was never set. A pair that comes out byte-identical is reported, so a broken pair is not committed again.
// An app that is dark on purpose (Mafia Night) is expected to show it; say so in that folder's README.
// Needs playwright: set PW_DIR to a folder that has it installed, or have it resolvable from here.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

export function parseArgs(argv) {
  const out = { base: '', dir: '', screens: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') out.base = argv[++i].replace(/\/$/, '');
    else if (a === '--out') out.dir = argv[++i];
    else {
      const eq = a.indexOf('=');
      if (eq < 1) throw new Error(`screen "${a}" needs the form name=path`);
      const name = a.slice(0, eq);
      if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`screen name "${name}" may use only a-z, 0-9 and -`);
      out.screens.push({ name, path: a.slice(eq + 1) || '/' });
    }
  }
  if (!out.base || !out.dir || !out.screens.length) throw new Error('usage: --base <url> --out <dir> name=path [...]');
  return out;
}

async function main() {
  const { base, dir, screens } = parseArgs(process.argv.slice(2));
  const require = createRequire((process.env.PW_DIR || process.cwd()) + '/');
  const { chromium } = require('playwright');
  let code = '';
  if (screens.some((s) => s.path.includes('{code}'))) {
    const r = await fetch(`${base}/api/create`, { method: 'POST' });
    code = (await r.json()).code;
    if (!code) throw new Error('POST /api/create gave no room code');
  }
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const same = [];
  for (const s of screens) {
    const shots = {};
    for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.goto(base + s.path.replace('{code}', code), { waitUntil: 'networkidle' }).catch(() => {});
      await page.waitForTimeout(800);
      const file = path.join(dir, `${s.name}-${scheme}-390.png`);
      shots[scheme] = await page.screenshot({ path: file, fullPage: true });
      console.log('saved', file);
      await ctx.close();
    }
    if (shots.light.equals(shots.dark)) same.push(s.name);
  }
  await browser.close();
  if (same.length) console.log(`::warning title=Light and dark are identical::${same.join(', ')}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
