// TEMPORARY: compares the Internet Archive's picture of page one with its full reader, slowed phone and normal line.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';

const ids = JSON.parse(readFileSync(new URL('./sample/reading-time.json', import.meta.url))).map((r) => r.id);
const browser = await chromium.launch();

async function timed(slow, run) {
  const context = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await context.newPage();
  if (slow) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 });
  }
  const start = Date.now();
  let seconds = null;
  let extra = {};
  try {
    extra = await run(page);
    seconds = (Date.now() - start) / 1000;
  } catch (e) {
    console.log(e.message.split('\n')[0]);
  }
  await context.close();
  return { seconds, ...extra };
}

const picture = (url, shot) => async (page) => {
  await page.setContent(`<meta name="viewport" content="width=device-width"><body style="margin:0"><img style="width:100%" src="${url}">`, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.images[0]?.complete && document.images[0].naturalWidth > 0, null, { timeout: 90_000, polling: 100 });
  const size = await page.evaluate(() => [document.images[0].naturalWidth, document.images[0].naturalHeight]);
  if (shot) await page.screenshot({ path: shot });
  return { size: size.join('x') };
};

const reader = (id) => async (page) => {
  await page.goto(`https://archive.org/embed/${id}`, { waitUntil: 'commit', timeout: 90_000 });
  await page.waitForFunction(() => {
    const find = (root) => [...root.querySelectorAll('*')].some((el) => (el.matches('img.BRpageimage') && el.complete && el.naturalWidth > 200) || (el.shadowRoot && find(el.shadowRoot)));
    return find(document);
  }, null, { timeout: 90_000, polling: 100 });
  return {};
};

const out = [];
for (const [i, id] of ids.entries()) {
  const image = `https://archive.org/download/${id}/page/n0_w800.jpg`;
  const shot = new URL(`./sample/first-page-${i + 1}.png`, import.meta.url).pathname;
  // The slow picture runs first, before anything has warmed the archive's own cache.
  const row = {
    id,
    pictureSlow: await timed(true, picture(image, shot)),
    pictureNormal: await timed(false, picture(image)),
    readerSlow: await timed(true, reader(id)),
    readerNormal: await timed(false, reader(id)),
  };
  out.push(row);
  console.log(JSON.stringify(row));
}
await browser.close();
writeFileSync(new URL('./sample/first-page-time.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
