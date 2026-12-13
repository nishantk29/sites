// Live check: the page and the help page are never wider than the viewport at 390 and 1280, empty and with picks showing.
// Usage: PLAYWRIGHT_FROM=/path/to/dir/with/node_modules node scripts/e2e-overflow.mjs http://127.0.0.1:PORT/
import { createRequire } from 'node:module';
const { webkit } = createRequire(`${process.env.PLAYWRIGHT_FROM || process.cwd()}/`)('playwright-core');
const base = process.argv[2];
const br = await webkit.launch();
let bad = 0;
for (const [w, h] of [[390, 844], [1280, 800]]) {
  const p = await (await br.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.goto(base, { waitUntil: 'networkidle' });
  const measure = () => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  await p.goto(`${base}help/`, { waitUntil: 'networkidle' });
  const help = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  console.log(`${w} help: scrollWidth ${help.sw} <= innerWidth ${help.iw}`);
  if (help.sw > help.iw) bad++;
  await p.goto(base, { waitUntil: 'networkidle' });
  for (const step of ['empty', 'with picks']) {
    if (step === 'with picks') {
      await p.click('#starters-list button >> nth=0');
      await p.waitForSelector('.pick');
    }
    const { sw, iw } = await measure();
    console.log(`${w} ${step}: scrollWidth ${sw} <= innerWidth ${iw}`);
    if (sw > iw) bad++;
  }
}
await br.close();
process.exit(bad ? 1 : 0);
