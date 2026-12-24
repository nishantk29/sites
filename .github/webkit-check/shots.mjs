// Temporary: pictures of the explainer in WebKit and Chromium at four sizes, printed to the job log.
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
const [which] = process.argv.slice(2);
const pw = createRequire(process.env.PW_DIR + '/x.js')('playwright');
mkdirSync('/tmp/shots', { recursive: true });
for (const engine of ['webkit', 'chromium']) {
  const b = await pw[engine].launch();
  for (const [name, w, h] of [['se', 375, 667], ['max', 430, 932], ['ipad', 820, 1180], ['laptop', 1280, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto('http://localhost:8788/how/espresso-machine', { waitUntil: 'networkidle' });
    await p.waitForTimeout(7000);
    const facts = await p.evaluate(() => ({
      sideways: document.documentElement.scrollWidth - innerWidth,
      height: document.documentElement.scrollHeight,
      buttonBottom: Math.round(document.querySelector('.how__replay')?.getBoundingClientRect().bottom || 0),
      closeSizes: [...document.querySelectorAll('.how__close')].map((e) => { const r = e.querySelector('use').getBoundingClientRect(), s = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}/${Math.round(s.width)}x${Math.round(s.height)}`; }).join(' '),
    }));
    console.log('FACTS', which, engine, name, JSON.stringify(facts), errors.join(' | ') || 'no errors');
    const path = `/tmp/shots/${which}-${engine}-${name}.jpg`;
    await p.screenshot({ path, fullPage: true, type: 'jpeg', quality: 55, scale: 'css' });
    console.log(`SHOT ${which}-${engine}-${name} ${readFileSync(path).toString('base64')}`);
    await p.close();
  }
  await b.close();
}
