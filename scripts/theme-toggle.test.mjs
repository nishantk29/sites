// The light/dark choice on every game and site (packages/foundation/theme.mjs; owner decisions 2026-12-10 and 2026-12-26).
// Part 1 needs no browser: the shared script, cookie and CSP hash, and that every page carries the head script and the menu's Settings row.
// Part 2 drives every app's home (and a deeper page where one exists) in Playwright Chromium and WebKit (Safari), at 390x844:
// Settings sits in the menu between the family link and help, holds Automatic, Light and Dark as 52px targets, a pick switches the ground,
// the choice survives a reload and travels to a second app through the shared cookie, the theme is set before the body
// exists (no flash), the system setting still works with no choice, an explicit dark looks the same as the system dark,
// the app's accent colours do not change with the choice, and the header never wraps into an ellipsis at 390, 360 and 320.
// Part 2 skips (with a note) where Playwright's browsers are not installed. THEME_DYNAMIC=0 skips the three Worker sites; THEME_ONLY=games/hub,sites/reelmap limits the apps.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { THEME_SCRIPT, THEME_HEAD, themeCookie, themeSettings } from '../packages/foundation/theme.mjs';
import { THEME_SCRIPT_HASH } from '../packages/foundation/theme-hash.mjs';
import { startApps, ROOT } from './theme-apps.mjs';

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// ---- part 1: no browser ------------------------------------------------------------------------------------------------
test('the cookie: value light or dark, Domain .hatethespurs.com, Path /, one year, SameSite Lax, nothing personal', () => {
  const c = themeCookie('dark', 'gamenight.hatethespurs.com');
  assert.equal(c, 'theme=dark; Domain=.hatethespurs.com; Path=/; Max-Age=31536000; SameSite=Lax; Secure');
  assert.equal(themeCookie('light', 'localhost', false), 'theme=light; Path=/; Max-Age=31536000; SameSite=Lax');
  assert.throws(() => themeCookie('blue', 'localhost'));
  for (const part of ['Domain=.hatethespurs.com', 'Path=/', 'Max-Age=31536000', 'SameSite=Lax']) assert.ok(THEME_SCRIPT.includes(part), part);
});

test('the head script is the one place that reads the choice: cookie first, localStorage as the fallback, data-theme on <html>', () => {
  assert.match(THEME_SCRIPT, /document\.cookie/);
  assert.match(THEME_SCRIPT, /localStorage/);
  assert.match(THEME_SCRIPT, /setAttribute\('data-theme'/);
  assert.match(THEME_SCRIPT, /prefers-color-scheme: dark/);
  assert.deepEqual([...themeSettings('f-').matchAll(/data-theme-choice="([a-z]+)" aria-pressed="([a-z]+)"><span>([A-Za-z]+)</g)].map((m) => m.slice(1)),
    [['auto', 'true', 'Automatic'], ['light', 'false', 'Light'], ['dark', 'false', 'Dark']]);
  assert.match(themeSettings('nk-'), /^<div class="nk-settings" data-theme-settings><button type="button" class="nk-settings__row" popovertarget="nk-prefs">[\s\S]*?<span>Settings<\/span><\/button><div class="nk-prefs" id="nk-prefs" popover[\s\S]*popovertargetaction="hide"/, 'a row that opens its own screen, with a way back');
});

test('Text size sits under Settings: Standard, Large and Largest, saved for every app and applied before first paint', () => {
  assert.deepEqual([...themeSettings('f-').matchAll(/data-text-choice="([a-z]+)" aria-pressed="([a-z]+)"><span>([A-Za-z]+)</g)].map((m) => m.slice(1)),
    [['standard', 'true', 'Standard'], ['large', 'false', 'Large'], ['largest', 'false', 'Largest']]);
  assert.match(THEME_SCRIPT, /size\(okz\(get\('text'\)\)\);/);
  for (const f of ['packages/game-kit/family.css', 'packages/nk-design-system/css/chrome.css']) {
    assert.match(read(f), /:root\[data-text="large"\]\{font-size:112\.5%\}\s*:root\[data-text="largest"\]\{font-size:125%\}/, f);
  }
});

// Text set in px would not grow with the setting, so site styles size type in rem (or a token).
test('no site sizes type in px', () => {
  const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []).flatMap((e) => (['ds', 'vendor', 'node_modules', 'dist', '.wrangler'].includes(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.css') ? [path.join(d, e.name)] : []));
  for (const app of fs.readdirSync(path.join(ROOT, 'sites'))) for (const f of [...walk(path.join(ROOT, 'sites', app, 'public')), ...walk(path.join(ROOT, 'sites', app, 'src/client'))]) {
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /(?<![\w-])(font-size|font)\s*:[^;}]*(?<![\w.-])\d*\.?\d+px/, path.relative(ROOT, f));
  }
});

test('the sites whose Content-Security-Policy allows only hashed inline scripts carry the current hash', () => {
  for (const f of ['sites/reelmap/src/worker/headers.ts', 'sites/promise-tracker/src/app.js', 'sites/sites-hub/public/_headers', 'sites/promise-tracker/public/_headers', 'sites/reelmap/public/_headers', 'sites/manuals/public/_headers']) {
    assert.ok(read(f).includes(THEME_SCRIPT_HASH), `${f} needs ${THEME_SCRIPT_HASH} in script-src (packages/foundation/theme-hash.mjs)`);
  }
});

// Settings is the same screen on every site and game (owner, 2026-12-28). The static pages are checked below; these
// pages are written by a Worker, so render them.
test('Worker-written pages carry the shared Settings screen and the head script, and no settings page of their own', async () => {
  const manuals = (await import('../sites/manuals/src/worker.js')).default;
  const res = await manuals.fetch(new Request('https://manuals.hatethespurs.com/help'), {});
  const city = read('sites/promise-tracker/src/render.js');
  const page = await res.text();
  assert.ok(page.includes(THEME_HEAD) && res.headers.get('content-security-policy').includes(THEME_SCRIPT_HASH), 'manuals: script and its hash');
  assert.match(page, /data-theme-settings/);
  assert.doesNotMatch(page, /href="\/settings/);
  assert.ok(city.includes('THEME_HEAD'));
  assert.doesNotMatch(city, /nk-top__settings|\/settings/);
});

const PAGE_DIRS = ['games', 'sites'];
// Sites whose light/dark choice lives on their own settings page, not in the header (owner direction, 2026-12-21).
const SETTINGS = Object.fromEntries(Object.entries(JSON.parse(read('scripts/site-identity.json')).sites).filter(([, v]) => v.themeOn).map(([k, v]) => [k, v.themeOn]));
test('a site with a settings page offers Automatic, Light and Dark there, and its header has no theme button', () => {
  for (const [app, at] of Object.entries(SETTINGS)) {
    const html = read(`${app}/public${at}index.html`);
    assert.deepEqual([...html.matchAll(/<input type="radio" name="theme" value="([a-z]+)"/g)].map((m) => m[1]), ['auto', 'light', 'dark'], `${app}${at}`);
    assert.ok(html.includes(THEME_HEAD), `${app}${at}: head script`);
    assert.doesNotMatch(html, /data-theme-settings/, `${app}${at}: no inline choices`);
  }
});
function pages(dir) {
  const out = [];
  const walk = (d) => { for (const n of fs.readdirSync(d)) { if (['node_modules', 'ds', 'dist', '.wrangler'].includes(n)) continue; const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else if (n.endsWith('.html')) out.push(p); } };
  if (fs.existsSync(dir)) walk(dir);
  return out;
}
test('every page with the shared top bar also has the head script before any stylesheet, and one way to the choice', () => {
  let n = 0;
  for (const group of PAGE_DIRS) for (const app of fs.readdirSync(path.join(ROOT, group))) {
    for (const dir of ['public', 'src/client']) for (const file of pages(path.join(ROOT, group, app, dir))) {
      const html = fs.readFileSync(file, 'utf8');
      if (!/<header class="(nk-top|f-header)/.test(html) || /print\.html$/.test(file)) continue;
      const rel = path.relative(ROOT, file);
      assert.ok(html.includes(THEME_HEAD), `${rel}: head script`);
      assert.ok(html.indexOf(THEME_HEAD) < (html.search(/<link[^>]+rel="stylesheet"/) + 1 || Infinity), `${rel}: script before the first stylesheet`);
      assert.equal((html.match(/<div[^>]*data-theme-settings/g) || []).length, 1, `${rel}: one Settings row`);
      assert.doesNotMatch(html, /class="nk-top__icon-link nk-top__settings"/, `${rel}: no settings page of its own`);
      n++;
    }
  }
  assert.ok(n > 60, `checked ${n} pages`);
});

// ---- part 2: browsers --------------------------------------------------------------------------------------------------
const lum = (rgb) => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(rgb); if (!m) return null;
  const [r, g, b] = [m[1], m[2], m[3]].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Everything a check needs, read in the page.
const INSPECT = () => {
  const d = document.documentElement, b = document.querySelector('[data-theme-settings] > button');
  const bgOf = () => { for (const el of [document.body, d]) { const c = getComputedStyle(el).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return 'rgb(255, 255, 255)'; };
  const toRgb = (c) => { if (/^rgba?\(/.test(c)) return c; const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); const [r, g, bl] = x.getImageData(0, 0, 1, 1).data; return `rgb(${r}, ${g}, ${bl})`; };
  const names = new Set();
  for (const ss of document.styleSheets) { let rules; try { rules = ss.cssRules; } catch { continue; } const walk = (rs) => { for (const r of rs) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText && /(^|,)\s*(:root|html|body)\b/.test(r.selectorText)) for (const p of r.style) if (/^--(f-|nk-)?(accent|brand)(?!-(ink|tint|on))|^--(f-)?(on-)?accent$/.test(p) && !/ink|tint|on-/.test(p)) names.add(p); } }; walk(rules); }
  const cs = getComputedStyle(d), accents = {};
  const hsl = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn;
    if (!dl) return { h: 0, s: 0, l }; const sat = dl / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; return { h: (h * 60 + 360) % 360, s: sat, l }; };
  for (const n of [...names].sort()) { const v = cs.getPropertyValue(n).trim().toLowerCase(); accents[n] = { value: v, ...hsl(toRgb(v || '#000')) }; }
  const r = document.querySelector('[data-theme-settings] [popover]:popover-open') ? window.__row : b?.getBoundingClientRect();
  const fam = document.querySelector('.f-family-link, .nk-family-link'), help = document.querySelector('.f-header-help, .nk-top__icon-link');
  const order = b ? [fam && (fam.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) ? 'fam<btn' : (fam ? 'fam>btn' : 'nofam'), help && (b.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING) ? 'btn<help' : 'btn>help'] : [];
  const choices = [...document.querySelectorAll('[data-theme-choice]')];
  return { has: !!b, w: r?.width, h: r?.height, pressed: choices.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.getAttribute('data-theme-choice')).join(), sizes: choices.map((c) => c.getBoundingClientRect().height), text: b?.textContent.trim(),
    dataTheme: d.getAttribute('data-theme'), bg: toRgb(bgOf()), ink: toRgb(getComputedStyle(document.body).color), accents, order, seen: window.__themeSeen ?? null };
};
// Nishant, 2026-12-10: the choice swaps ground, ink and surface only; each app keeps its own accent colours in both themes.
// An app may tune an accent's lightness for the dark ground, so identity is the hue (within 20 degrees), or "stays neutral".
// Brave randomises canvas reads by a unit or two, so colours compare within 3 per channel.
const near = (a, b, msg) => { const x = a.match(/\d+/g).map(Number), y = b.match(/\d+/g).map(Number); assert.ok(x.every((v, i) => Math.abs(v - y[i]) <= 3), `${msg}: ${a} vs ${b}`); };
// Power (green, then plate gold) and City Hall (navy, then gold) change accent on the dark ground on purpose.
const TWO_ACCENTS = ['sites/power', 'sites/promise-tracker'];
function sameAccents(a, b, where) {
  if (TWO_ACCENTS.some((app) => where.includes(`${app}/`))) return;
  assert.deepEqual(Object.keys(a), Object.keys(b), `${where}: same accent tokens`);
  for (const k of Object.keys(a)) {
    const x = a[k], y = b[k];
    if (x.value === y.value) continue;
    const neutral = (c) => c.s < 0.15 || c.l > 0.85 || c.l < 0.15; // black, white and the warm paper tones count as neutral
    if (neutral(x) || neutral(y)) { assert.ok(neutral(x) && neutral(y), `${where}: ${k} ${x.value} -> ${y.value} changes between a colour and a neutral`); continue; }
    const d = Math.abs(x.h - y.h); assert.ok(Math.min(d, 360 - d) <= 20, `${where}: ${k} changes hue, ${x.value} -> ${y.value}`);
  }
}
const FLASH = () => {
  window.__themeSeen = null;
  const chk = () => { if (window.__themeSeen === null && document.body) window.__themeSeen = document.documentElement.getAttribute('data-theme') || ''; };
  new MutationObserver(chk).observe(document, { childList: true, subtree: true });
};

const HEADER = () => {
  const out = { problems: [] }, W = innerWidth;
  const hdr = document.querySelector('.f-header, .nk-top'), title = document.querySelector('.f-header-title, .nk-top__name');
  if (!hdr || !title) { out.problems.push('no header'); return out; }
  const cs = getComputedStyle(title);
  if (cs.textOverflow === 'ellipsis') out.problems.push('title uses an ellipsis');
  if (title.scrollWidth > title.clientWidth + 1) out.problems.push(`title is clipped (${title.scrollWidth} > ${title.clientWidth})`);
  const kids = [...hdr.querySelectorAll('a, button')].filter((e) => e.getBoundingClientRect().width > 0);
  const rs = kids.map((e) => [e, e.getBoundingClientRect()]);
  for (const [e, r] of rs) if (r.left < -0.5 || r.right > W + 0.5) out.problems.push(`${e.className} leaves the screen`);
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i][1], b = rs[j][1], x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1 && !rs[i][0].contains(rs[j][0]) && !rs[j][0].contains(rs[i][0])) out.problems.push(`${rs[i][0].className} overlaps ${rs[j][0].className}`);
  }
  out.height = hdr.getBoundingClientRect().height;
  return out;
};

// A site with a settings page: no header button; Dark on the settings page sets data-theme and the shared cookie, the
// choice survives a reload with no flash, and Automatic clears it so the system setting decides again.
async function settingsFlow(ctx, page, app, where, s0) {
  assert.equal(s0.has, false, `${where}: no header button`);
  assert.equal(s0.dataTheme, null, `${where}: no choice yet, nothing forced`);
  await page.goto(app.base + SETTINGS[app.id], { waitUntil: 'load' });
  assert.equal(await page.locator('input[name=theme]:checked').getAttribute('value'), 'auto', `${where}: Automatic at rest`);
  await page.locator('input[name=theme][value=dark]').check();
  await page.waitForTimeout(300);
  const s1 = await page.evaluate(INSPECT);
  assert.equal(s1.dataTheme, 'dark', `${where}: Dark sets data-theme`);
  assert.ok(lum(s0.bg) > 0.6 && lum(s1.bg) < 0.08, `${where}: ground ${s0.bg} -> ${s1.bg}`);
  const ck = (await ctx.cookies()).find((c) => c.name === 'theme');
  assert.equal(ck?.value, 'dark', `${where}: cookie written`);
  await page.reload({ waitUntil: 'load' });
  const s2 = await page.evaluate(INSPECT);
  assert.equal(s2.dataTheme, 'dark', `${where}: survives a reload`);
  assert.equal(s2.seen, 'dark', `${where}: set before the body was parsed (no flash)`);
  assert.equal(await page.locator('input[name=theme]:checked').getAttribute('value'), 'dark', `${where}: the page shows the saved choice`);
  await page.locator('input[name=theme][value=auto]').check();
  await page.waitForTimeout(300);
  const s3 = await page.evaluate(INSPECT);
  assert.equal(s3.dataTheme, null, `${where}: Automatic clears the choice`);
  assert.ok(!(await ctx.cookies()).some((c) => c.name === 'theme'), `${where}: cookie removed`);
  assert.ok(lum(s3.bg) > 0.6, `${where}: back to the system (light) ground`);
}

let pw = null;
try { pw = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright'); } catch { /* no playwright */ }
// Chromium: Playwright's own, else PW_CHROMIUM, else Brave (the Mac the owner uses).
const BRAVE = '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
const CHROME = process.env.PW_CHROMIUM || (fs.existsSync(BRAVE) ? BRAVE : undefined);
const ENGINES = [['chromium', () => ({ launch: async () => { try { return await pw.chromium.launch(); } catch (e) { if (!CHROME) throw e; return pw.chromium.launch({ executablePath: CHROME }); } } })], ['webkit', () => pw.webkit]];
const launched = [];
if (pw) for (const [name, get] of ENGINES) { try { launched.push([name, await get().launch()]); } catch (e) { console.log(`# ${name} not available: ${String(e.message).split('\n')[0]}`); } }

const apps = launched.length ? await startApps({ dynamic: process.env.THEME_DYNAMIC !== '0', only: process.env.THEME_ONLY ? process.env.THEME_ONLY.split(',') : null }) : [];
process.on('exit', () => apps.forEach((a) => a.stop()));
test.after(async () => { for (const [, b] of launched) await b.close(); apps.forEach((a) => a.stop()); });
const byId = Object.fromEntries(apps.map((a) => [a.id, a]));
const AUTO_DARK = new Set(['games/mafia-night']); // dark by design: with no choice it is dark whatever the system says
// Reelmap's policy says upgrade-insecure-requests, which WebKit applies to 127.0.0.1 too (a TLS error); drop that one directive here.
async function newCtx(browser, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.route(/^http:\/\/127\.0\.0\.1/, async (route) => {
    try {
      const res = await route.fetch(), headers = res.headers();
      if (headers['content-security-policy']) headers['content-security-policy'] = headers['content-security-policy'].replace(/;?\s*upgrade-insecure-requests/, '');
      await route.fulfill({ response: res, headers });
    } catch { /* the page closed while the request was in flight */ }
  });
  return ctx;
}
// The way a person does it: open the menu, press Settings, pick one.
async function openSettings(page) {
  // Settings is its own screen: once it is up, its choices are on it and the menu is behind it.
  if (await page.locator('[data-theme-settings] [popover]:popover-open').count()) return;
  const row = page.locator('[data-theme-settings] > button').first();
  if (!await row.isVisible()) await page.locator('[popovertarget]').first().click();
  await row.evaluate((e) => { const { width, height } = e.getBoundingClientRect(); window.__row = { width, height }; }); // its size, while it can still be seen
  await row.click();
}
async function choose(page, value) {
  await openSettings(page);
  await page.locator(`[data-theme-choice="${value}"]`).first().click();
  await page.waitForTimeout(500); // colour transitions settle
}
const OPTS = (colorScheme, width = 390, height = 844) => ({ viewport: { width, height }, colorScheme, serviceWorkers: 'block' });

for (const [engine, browser] of launched) {
  test(`${engine}: every app's button, tap, reload, second app, no flash, accents (390x844)`, async (t) => {
    const hub = byId['games/hub'];
    for (const app of apps) {
      for (const pagePath of app.pages) {
        const where = `${engine} ${app.id}${pagePath}`;
        const ctx = await newCtx(browser, OPTS('light'));
        await ctx.addInitScript(FLASH);
        const page = await ctx.newPage();
        const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
        await page.goto(app.base + pagePath, { waitUntil: 'load' });
        if (await page.locator('[data-theme-settings]').count()) await openSettings(page);
        const s0 = await page.evaluate(INSPECT);
        assert.ok(s0.has, `${where}: Settings is in the menu`);
        assert.ok(s0.w >= 51.5 && s0.h >= 51.5, `${where}: 52px target, got ${s0.w}x${s0.h}`);
        assert.ok(s0.sizes.length === 3 && s0.sizes.every((h) => h >= 51.5), `${where}: three 52px choices, got ${s0.sizes}`);
        const startDark = AUTO_DARK.has(app.id);
        assert.equal(s0.pressed, 'auto', `${where}: Automatic at rest`);
        assert.ok(s0.dataTheme === null, `${where}: no choice yet, nothing forced`);
        // pick the other one
        const goingDark = !startDark;
        await choose(page, goingDark ? 'dark' : 'light');
        const s1 = await page.evaluate(INSPECT);
        assert.equal(s1.dataTheme, goingDark ? 'dark' : 'light', `${where}: the pick sets data-theme`);
        assert.equal(s1.pressed, goingDark ? 'dark' : 'light', `${where}: the pick shows as chosen`);
        const L0 = lum(s0.bg), L1 = lum(s1.bg);
        if (goingDark) { assert.ok(L0 > 0.6 && L1 < 0.08, `${where}: ground ${s0.bg} -> ${s1.bg}`); } else { assert.ok(L0 < 0.08 && L1 > 0.6, `${where}: ground ${s0.bg} -> ${s1.bg}`); }
        assert.ok(Math.abs(lum(s0.ink) - lum(s1.ink)) > 0.3, `${where}: ink changes with the ground`);
        // the accent colours are the app's own in both themes
        sameAccents(s0.accents, s1.accents, where);
        // cookie
        const ck = (await ctx.cookies()).find((c) => c.name === 'theme');
        assert.ok(ck, `${where}: cookie written`);
        assert.equal(ck.value, goingDark ? 'dark' : 'light');
        assert.equal(ck.path, '/');
        assert.ok(ck.expires > Date.now() / 1000 + 150 * 86400, `${where}: at least months (Brave caps script-set cookies near six months, Safari sooner; the page asks for a year), got ${ck.expires}`);
        assert.equal(ck.sameSite, 'Lax');
        // reload: remembered, and set before the body exists
        await page.reload({ waitUntil: 'load' });
        const s2 = await page.evaluate(INSPECT);
        assert.equal(s2.dataTheme, s1.dataTheme, `${where}: survives a reload`);
        assert.equal(s2.seen, s1.dataTheme, `${where}: data-theme was set before the body was parsed (no flash)`);
        assert.equal(s2.pressed, s1.pressed);
        assert.equal(lum(s2.bg) < 0.5, goingDark);
        sameAccents(s2.accents, s1.accents, where);
        // same choice in a second app, through the cookie (cookies ignore the port, as they ignore the subdomain)
        const other = apps.find((a) => a.id !== app.id && a.id !== 'games/mafia-night' && a.kind !== 'x') ;
        const p2 = await ctx.newPage(); await p2.addInitScript(FLASH);
        await p2.goto(other.base + '/', { waitUntil: 'load' });
        const o = await p2.evaluate(INSPECT);
        assert.equal(o.dataTheme, s1.dataTheme, `${where}: ${other.id} follows the same choice`);
        await p2.close();
        // Automatic: nothing stays saved, and the open page follows the device again
        await choose(page, 'auto');
        assert.equal((await page.evaluate(INSPECT)).dataTheme, null, `${where}: Automatic clears the choice`);
        assert.ok(!(await ctx.cookies()).some((c) => c.name === 'theme'), `${where}: cookie removed`);
        if (!startDark) {
          await page.emulateMedia({ colorScheme: 'dark' });
          await page.waitForTimeout(600);
          assert.ok(lum((await page.evaluate(INSPECT)).bg) < 0.08, `${where}: follows a live device change`);
          await page.emulateMedia({ colorScheme: 'light' });
        }
        assert.deepEqual(errors, [], `${where}: no script errors`);
        await ctx.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {}); await ctx.close();

        // no choice: the system setting still decides (both ways); an explicit dark looks like the system dark
        if (!startDark) {
          const sys = {};
          for (const scheme of ['light', 'dark']) {
            const c = await newCtx(browser, OPTS(scheme)); const p = await c.newPage(); await p.goto(app.base + pagePath, { waitUntil: 'load' });
            sys[scheme] = await p.evaluate(INSPECT); await c.close();
            assert.equal(sys[scheme].dataTheme, null, `${where}: ${scheme} system, no data-theme`);
          }
          assert.ok(lum(sys.light.bg) > 0.6 && lum(sys.dark.bg) < 0.08, `${where}: system light ${sys.light.bg} dark ${sys.dark.bg}`);
          assert.equal(sys.dark.pressed, 'auto'); assert.equal(sys.light.pressed, 'auto');
          near(sys.dark.bg, s1.bg, `${where}: explicit dark ground = system dark ground`);
          near(sys.dark.ink, s1.ink, `${where}: explicit dark ink = system dark ink`);
          sameAccents(sys.dark.accents, sys.light.accents, where);
        }
      }
    }
    // hub -> game -> back keeps the choice (the browser's own Back)
    if (hub) {
      const game = apps.find((a) => a.id === 'games/two-truths') || apps.find((a) => a.kind === 'game' && a !== hub);
      const ctx = await newCtx(browser, OPTS('light')); const p = await ctx.newPage();
      await p.goto(hub.base + '/');
      await choose(p, 'dark');
      await p.goto(game.base + '/'); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'dark', `${engine}: game follows the hub`);
      await p.goBack(); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'dark', `${engine}: back at the hub, still dark`);
      await p.goto(game.base + '/help'); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'dark');
      await ctx.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {}); await ctx.close();
    }
  });

  test(`${engine}: the header never truncates or wraps into an ellipsis at 390, 360 and 320, and survives a long title`, async () => {
    for (const width of [390, 360, 320]) {
      for (const app of apps) {
        const ctx = await newCtx(browser, OPTS('light', width, 800)); const p = await ctx.newPage();
        await p.goto(app.base + '/', { waitUntil: 'load' });
        for (const long of [false, true]) {
          if (long) await p.evaluate(() => { const t = document.querySelector('.f-header-title, .nk-top__name'); t.textContent = 'The Extraordinarily Long Game Title'; });
          const h = await p.evaluate(HEADER);
          assert.deepEqual(h.problems, [], `${engine} ${app.id} @${width}${long ? ' long title' : ''}: ${h.problems.join('; ')}`);
        }
        await ctx.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {}); await ctx.close();
      }
    }
  });
}

// Simple mode (owner, 2026-12-26 and 2026-12-30): off until chosen, switched both ways in Settings, and remembered.
for (const [engine, browser] of launched) {
  test(`${engine}: simple mode is off until chosen, and stays chosen after a reload`, async () => {
    const page = await browser.newPage();
    const html = `<!doctype html><html><head><script>${THEME_SCRIPT}</script></head><body>${themeSettings('nk-')}</body></html>`;
    await page.route('https://simple-test.hatethespurs.com/**', (r) => r.fulfill({ contentType: 'text/html', body: html }));
    await page.goto('https://simple-test.hatethespurs.com/');
    const state = () => page.evaluate(() => [document.documentElement.hasAttribute('data-simple'), document.querySelector('[data-simple-switch]').getAttribute('aria-pressed')]);
    const tap = () => page.evaluate(() => document.querySelector('[data-simple-switch]').click());
    assert.deepEqual(await state(), [false, 'false']);
    await tap(); assert.deepEqual(await state(), [true, 'true']);
    await page.reload(); assert.deepEqual(await state(), [true, 'true']);
    await tap(); await page.reload(); assert.deepEqual(await state(), [false, 'false']);
    await page.close();
  });
}

// The dark logo and favicon must follow every pick, not just the first: the script rewrites each <source>/<link> media to
// all / not all, so it has to remember which scheme each one was for (found 2026-12-21: a second press stopped switching).
for (const [engine, browser] of launched) {
  test(`${engine}: the dark logo and favicon switch back and forth on every pick`, async () => {
    const page = await browser.newPage();
    const html = `<!doctype html><html><head><script>${THEME_SCRIPT}</script>
      <link rel="icon" href="/l.svg" media="(prefers-color-scheme: light)"><link rel="icon" href="/d.svg" media="(prefers-color-scheme: dark)"></head>
      <body><picture><source id="sd" media="(prefers-color-scheme: dark)" srcset="/d.svg"><img src="/l.svg" alt=""></picture>
      <button data-theme-choice="dark">d</button><button data-theme-choice="light">l</button><button data-theme-choice="auto">a</button></body></html>`;
    // a real-looking origin (served by the test, never fetched), so the cookie and localStorage work as on the live sites
    await page.route('https://toggle-test.hatethespurs.com/**', (r) => r.fulfill({ contentType: 'text/html', body: html }));
    await page.goto('https://toggle-test.hatethespurs.com/');
    const media = () => page.evaluate(() => [document.documentElement.getAttribute('data-theme'), document.getElementById('sd').getAttribute('media')]);
    const seen = [];
    for (const pick of ['dark', 'light', 'auto', 'dark', 'auto']) { await page.click(`[data-theme-choice="${pick}"]`); seen.push(await media()); }
    // Automatic forgets the choice and the authored media query comes back
    for (const [theme, m] of seen) assert.equal(m, theme === null ? '(prefers-color-scheme: dark)' : theme === 'dark' ? 'all' : 'not all', JSON.stringify(seen));
    assert.deepEqual(seen.map((x) => x[0]), ['dark', 'light', null, 'dark', null], JSON.stringify(seen));
    await page.close();
  });
}

test('no browser was available, so the browser checks did not run', { skip: launched.length > 0 }, () => {});
