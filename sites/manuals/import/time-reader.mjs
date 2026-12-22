// TEMPORARY: how long the Internet Archive's reader takes to show a first readable page on a slowed phone.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';

const rows = JSON.parse(readFileSync(new URL('./sample/internet-archive.json', import.meta.url)));
const PICK = [/LaserJet 4550/, /Juno-60 Service Notes/, /WD-Q1255S/, /KV 27FS320/, /DC35/];
const out = [];
const browser = await chromium.launch();
for (const re of PICK) {
  const row = rows.find((r) => re.test(r.title));
  if (!row) continue;
  const id = row.url.split('/details/')[1];
  const meta = await (await fetch(`https://archive.org/metadata/${id}`)).json();
  const pdf = (meta.files ?? []).find((f) => /\.pdf$/i.test(f.name));
  const context = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  // About a slow 4G connection: 1.6 Mbit/s down, 150 ms away.
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 });
  const start = Date.now();
  let seconds = null;
  try {
    await page.goto(`https://archive.org/embed/${id}`, { waitUntil: 'commit', timeout: 90_000 });
    await page.waitForFunction(() => {
      const find = (root) => [...root.querySelectorAll('*')].some((el) => (el.matches('img.BRpageimage') && el.complete && el.naturalWidth > 200) || (el.shadowRoot && find(el.shadowRoot)));
      return find(document);
    }, null, { timeout: 90_000, polling: 250 });
    seconds = (Date.now() - start) / 1000;
  } catch (e) {
    console.log(id, e.message.split('\n')[0]);
  }
  await page.screenshot({ path: new URL(`./sample/reader-${out.length + 1}.png`, import.meta.url).pathname });
  out.push({ title: row.title, id, pdfMB: pdf ? Math.round(pdf.size / 1e5) / 10 : null, seconds });
  console.log(JSON.stringify(out.at(-1)));
  await context.close();
}
await browser.close();
writeFileSync(new URL('./sample/reading-time.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
