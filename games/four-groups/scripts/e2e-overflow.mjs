// Live check: the play screen is never wider than the viewport at 390 and 1280.
// Usage: PLAYWRIGHT_FROM=/path/to/dir/with/node_modules node scripts/e2e-overflow.mjs http://127.0.0.1:PORT/
import { createRequire } from 'node:module';
const { webkit } = createRequire(`${process.env.PLAYWRIGHT_FROM || process.cwd()}/`)('playwright-core');
const base = process.argv[2];
const br = await webkit.launch();
let bad = 0;
for (const [w, h] of [[390, 844], [1280, 800]]) {
  const p = await (await br.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.click('[data-act="today"]');
  await p.waitForSelector('.f-wrap--play');
  const { sw, iw } = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  console.log(`${w}: scrollWidth ${sw} <= innerWidth ${iw}`);
  if (sw > iw) bad++;
}
await br.close();
process.exit(bad ? 1 : 0);
