// Back steps to the screen before and never leaves the game. Run: serve public/, then
// `BASE=http://localhost:PORT [BROWSER=webkit] node test/e2e/back.e2e.mjs`.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire((process.env.PW_DIR || process.cwd()) + '/');
const pw = require('playwright');
const base = process.env.BASE || 'http://localhost:8787';
const browser = await pw[process.env.BROWSER || 'chromium'].launch(process.env.CHROME_PATH && !process.env.BROWSER ? { executablePath: process.env.CHROME_PATH } : {});
const page = await (await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
await page.goto(`${base}/`);
const home = page.getByRole('button', { name: 'Play on one phone' });
const tap = (name) => page.getByRole('button', { name, exact: true }).tap();

for (const name of ['Host a game', 'Join a game', 'Edit questions']) {
  await tap(name);
  await home.waitFor({ state: 'detached' });
  await page.goBack();
  await home.waitFor();
}
// The screen's own Back button takes its history step with it.
await tap('Host a game');
await tap('Back');
await home.waitFor();
await page.waitForFunction(() => history.state?.gk === 0);
// An empty one-phone lobby just goes back. With names typed in, or a game on, Back asks first.
await tap('Play on one phone');
await home.waitFor({ state: 'detached' });
await page.goBack();
await home.waitFor();
await tap('Play on one phone');
await page.getByRole('textbox', { name: 'Player name' }).fill('Priya');
await tap('Add player');
await page.goBack();
await tap('Resume');
assert.equal(await page.getByText('Priya').count(), 1);
await page.getByRole('textbox', { name: 'Player name' }).fill('Sam');
await tap('Add player');
await tap('Start game');
await page.getByRole('button', { name: 'Start game', exact: true }).waitFor({ state: 'detached' });
await page.goBack();
await tap('Resume');
assert.equal(await home.count(), 0);
await page.goBack();
await tap('Leave');
await home.waitFor();
await page.getByRole('button', { name: 'Resume one-phone game' }).waitFor();
assert.ok(page.url().startsWith(base));
await browser.close();
console.log('back: ok');
