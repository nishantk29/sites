// Opens each app's live page types (scripts/page-types.json, the ones an address alone reaches) in Safari on an iPhone
// simulator and keeps a picture of each (nightly, on a Mac
// runner: .github/workflows/ios-safari.yml). This is the real mobile Safari, not Playwright's WebKit, but still not a
// real phone. One page load a page type.
//   node scripts/ios-safari.mjs [--out DIR] [app...]     with safaridriver listening on port 4444
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allApps } from './check-checklist.mjs';
import { liveHost } from './layout-ci.mjs';
import { typesFor } from './pictures.mjs';

const DRIVER = process.env.WEBDRIVER_URL || 'http://127.0.0.1:4444';

// Run in the page: what a visitor would call broken.
export const PROBE = `return {
  title: document.title, styled: [...document.styleSheets].length + document.querySelectorAll('style').length,
  words: document.body.innerText.trim().length, over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  text: document.body.innerText.slice(0, 400) };`;

// Page types a plain address reaches; the rest need taps, and the picture check covers them before a release.
export const addressed = (app) => typesFor(app).filter((t) => !t.steps && !t.simple);

export const SESSION = { capabilities: { alwaysMatch: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceType': 'iPhone' } } };

export function faults(page) {
  const found = [];
  if (!page.title || page.words < 20) found.push('the page is empty or has no title');
  if (/error\s*1\d{3}|rate limited|page not found/i.test(`${page.title} ${page.text}`)) found.push('an error page is showing');
  if (!page.styled) found.push('no stylesheet');
  if (page.over > 1) found.push(`sideways scroll: ${page.over}px wider than the screen`);
  return found;
}

export async function call(method, url, body) {
  const res = await fetch(DRIVER + url, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(180000) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.value?.message || `WebDriver answered ${res.status}`);
  return data.value;
}

async function main(args) {
  const i = args.indexOf('--out');
  const out = path.resolve(i < 0 ? 'ios-shots' : args.splice(i, 2)[1]);
  fs.mkdirSync(out, { recursive: true });
  const apps = (args.length ? args : allApps()).filter(liveHost);
  const open = async () => `/session/${(await call('POST', '/session', SESSION)).sessionId}`;
  // The simulator's first Safari can take longer to appear than the driver waits, so the first session gets three goes.
  let at;
  for (let go = 1; !at; go++) at = await open().catch(async (e) => { if (go === 3) throw e; await new Promise((done) => setTimeout(done, 30000)); });
  let failed = 0;
  try {
    for (const { app, type } of apps.flatMap((app) => addressed(app).map((type) => ({ app, type })))) {
      let found;
      for (let go = 1; go <= 3; go++) try {
        await call('POST', `${at}/url`, { url: `https://${liveHost(app)}${type.path}` });
        await new Promise((done) => setTimeout(done, 3000));
        found = faults(await call('POST', `${at}/execute/sync`, { script: PROBE, args: [] }));
        fs.writeFileSync(path.join(out, `${app.replace('/', '-')}--${type.name}.png`), Buffer.from(await call('GET', `${at}/screenshot`), 'base64'));
        break;
      } catch (e) {
        found = [e.message.split('\n')[0]];
        // Safari's driver drops a long session ("answered 404"), so the app gets one go in a new one.
        await call('DELETE', at).catch(() => {});
        await new Promise((done) => setTimeout(done, 10000));
        at = await open().catch(() => at);
      }
      console.log(`${found.length ? 'FAIL' : 'ok  '} ${app}:${type.name}${found.map((f) => `\n::error title=iPhone Safari ${app}:${type.name}::${f}`).join('')}`);
      failed += found.length;
    }
  } finally { await call('DELETE', at).catch(() => {}); }
  console.log(`\n${apps.length} apps, ${failed} fault(s). Open the pictures in the ios-safari artifact.`);
  return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
