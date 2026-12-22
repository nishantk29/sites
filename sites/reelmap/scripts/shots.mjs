// Review screenshots of the main screens at every width, light and dark, in WebKit (the phone browser).
// PW_BROWSER=chromium uses Chromium instead, at PW_CHROMIUM when set, for a machine without WebKit.
//   node scripts/shots.mjs <out dir> [width,width]     needs `npm run build` first; starts its own server
import { chromium, webkit } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const out = path.resolve(process.argv[2] ?? 'docs/screenshots');
const widths = (process.argv[3] ?? '320,390,430,768,1280,1920').split(',').map(Number);
const port = 8797;
const base = `http://127.0.0.1:${port}`;
mkdirSync(out, { recursive: true });

const server = spawn('node', ['scripts/serve.mjs'], { cwd: path.resolve(import.meta.dirname, '..'), env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
const stop = () => server.kill();
process.on('exit', stop);
for (let i = 0; i < 50; i++) {
  if (await fetch(`${base}/api/meta`).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 200));
}

const browser = process.env.PW_BROWSER === 'chromium'
  ? await chromium.launch({ executablePath: process.env.PW_CHROMIUM, args: ['--no-sandbox'] })
  : await webkit.launch();
try {
  for (const width of widths) {
    for (const theme of ['light', 'dark']) {
      const height = width < 600 ? 844 : width < 1000 ? 1024 : width < 1600 ? 800 : 1080;
      const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme, deviceScaleFactor: width < 600 ? 2 : 1 });
      // WebKit applies upgrade-insecure-requests to 127.0.0.1, which a plain http server cannot answer.
      await ctx.route('**/*', async (route) => {
        if (route.request().resourceType() !== 'document') return route.continue();
        const res = await route.fetch();
        const headers = { ...res.headers() };
        if (headers['content-security-policy']) headers['content-security-policy'] = headers['content-security-policy'].replace(/upgrade-insecure-requests;?\s*/, '');
        await route.fulfill({ response: res, headers });
      });
      const page = await ctx.newPage();
      const shot = async (name, fullPage = false) => {
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(450);
        await page.screenshot({ path: path.join(out, `${name}-${width}-${theme}.png`), fullPage });
      };
      await page.goto(`${base}/`);
      await page.getByTestId('setup').waitFor();
      await shot('first-run', true);
      await page.getByRole('checkbox', { name: 'Netflix' }).check();
      await page.getByRole('checkbox', { name: 'Disney Plus' }).check();
      await page.getByRole('radio', { name: 'NordVPN' }).check();
      await page.getByTestId('setup-done').click();
      await page.getByTestId('featured-grid').waitFor();
      await shot('home');
      await page.goto(`${base}/search?q=the`);
      await page.getByTestId('results-grid').waitFor();
      await shot('search');
      await page.goto(`${base}/title/movie/900110?in=GB`);
      await page.getByTestId('watch-card').waitFor();
      await shot('title', true);
      await page.getByTestId('watch-primary').click();
      await page.getByTestId('watch-sheet').waitFor();
      await shot('watch');
      await page.goto(`${base}/settings`);
      await page.getByTestId('theme-options').waitFor();
      await shot('settings', true);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  stop();
}
