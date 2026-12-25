// The picture on each home tile: that game's own board, drawn by the game (its meta.peek) and saved as public/art/<id>.webp.
//   PW_DIR=<folder with playwright> node tools/posters.mjs        run it again after changing how a game looks
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pw, serveApp } from '../test/serve-app.js';
import { GAMES } from '../public/js/registry.js';

const { base, close } = serveApp();
const browser = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const dir = mkdtempSync(join(tmpdir(), 'arcade-posters-'));
try {
  const page = await browser.newPage();
  await page.goto(base + '/');
  for (const { id } of GAMES) {
    const png = await page.evaluate(async (id) => {
      const [{ meta, create }, { rng, W, H }] = await Promise.all([import(`/js/games/${id}.js`), import('/js/engine.js')]);
      await document.fonts.load('700 20px Geist');
      // a level with something on the board
      const g = create({ level: { breakwall: 14, coil: 9, volley: 16, tilefit: 9, dashhollow: 13, stackfall: 47 }[id] || 1, calm: true, rand: rng(7) });
      meta.peek?.play?.(g); g.over = false;
      const c = document.createElement('canvas'), s = 480 / W; c.width = 480; c.height = 360;
      const k = c.getContext('2d'); const room = H - 360 / s, at = meta.peek?.focus ? Math.min(room, Math.max(0, meta.peek.focus(g) - 180 / s)) : room * (meta.peek?.at ?? 0);
      k.setTransform(s, 0, 0, s, 0, -at * s);
      g.draw(k);
      return c.toDataURL('image/png').split(',')[1];
    }, id);
    writeFileSync(join(dir, `${id}.png`), Buffer.from(png, 'base64'));
    const made = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', join(dir, `${id}.png`), '-c:v', 'libwebp', '-quality', '86', `public/art/${id}.webp`]);
    if (made.status) throw new Error(String(made.stderr));
  }
} finally { rmSync(dir, { recursive: true }); await browser.close(); close(); }
