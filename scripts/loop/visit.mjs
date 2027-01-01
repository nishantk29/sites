// The daily visit: uses a site the way an iPhone visitor does, by touch, and writes down what broke.
//   PW_DIR=<dir with playwright> node scripts/loop/visit.mjs --out DIR [--seed N] [--states N] URL
// It finds page types by itself: it opens the front page, taps controls, and keeps one example of each kind of screen
// (up to --states). --seed changes which examples are tapped, so a day's run does not repeat the last one.
// WebKit (Safari's engine) taps, types and takes the pictures; Chromium swipes with real touch events, which the
// WebKit driver cannot send. It never sends anything: every request that is not a GET, and every /api/ request, is
// refused, so a visit cannot write to a live database or spend a daily allowance.
// Output: findings.json, states.json, one picture per screen and sheet-*.jpg contact sheets for the judge.
// A clean findings.json is not a pass: the judge still looks at every sheet.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire((process.env.PW_DIR || process.cwd()) + '/');
let pw;
try { pw = require('playwright'); } catch { pw = createRequire('/opt/node-tools/node_modules/')('playwright'); }

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const out = path.resolve(opt('out', 'loop-visit'));
const seed = Number(opt('seed', '0'));
const maxStates = Number(opt('states', '24'));
const [start] = args;
if (!start) { console.error('Usage: node scripts/loop/visit.mjs --out DIR [--seed N] [--states N] URL'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const origin = new URL(start).origin;

const PHONE = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const KEYBOARD = 290; // what an iPhone keyboard and its bar cover, in points
const findings = [];
const states = [];
const note = (kind, what, state) => { if (!findings.some((f) => f.kind === kind && f.what === what)) findings.push({ kind, what, state }); };

const refused = (req) => req.method() !== 'GET' || new URL(req.url()).pathname.startsWith('/api/');

async function open(browser, { simple = false, dark = false } = {}) {
  const context = await browser.newContext({ ...PHONE, colorScheme: dark ? 'dark' : 'light' });
  if (simple) await context.addCookies([{ name: 'simple', value: 'on', url: origin }]);
  await context.route('**/*', (route) => (refused(route.request()) ? route.abort() : route.continue()));
  const page = await context.newPage();
  page.current = '';
  page.on('pageerror', (e) => !/Transition was aborted|due to access control checks/.test(e.message) && note('script error', e.message.slice(0, 200), page.current));
  page.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).origin === origin) note('request failed', `${r.status()} ${new URL(r.url()).pathname}`, page.current); });
  return { context, page };
}

// Goes to a screen: the front page, then the same taps in order.
async function go(page, taps) {
  // A page whose "load" never comes is a fault of its own, not a reason to give up on the visit.
  try { await page.goto(start, { waitUntil: 'load', timeout: 20000 }); }
  catch (e) { if (!/Timeout/.test(e.message)) throw e; note('page never finishes loading', 'no load event after 20 s', page.current); }
  await page.waitForTimeout(500);
  for (const t of taps) {
    const hit = (await controls(page)).find((c) => c.id === t);
    if (!hit) return false;
    await page.touchscreen.tap(hit.x, hit.y);
    await page.waitForTimeout(600);
  }
  return true;
}

// What can be tapped on screen now (scrolling each into view), and what stops a finger from reaching it.
function controls(page) {
  return page.evaluate((origin) => {
    const list = [];
    const counts = {};
    const sheets = [...document.querySelectorAll(':popover-open, dialog[open]')];
    const panel = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (/fixed|absolute/.test(s.position) && r.width * r.height > innerWidth * innerHeight * 0.4) return e; } return null; };
    for (const el of document.querySelectorAll('a[href], button, summary, [role=button], label[for], select')) {
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.disabled) continue;
      if (el.closest('[inert]') || el.matches('.skip, [class*=skip], a[href="#main"]')) continue;
      if (sheets.length && !sheets.at(-1).contains(el)) continue;
      const href = el.getAttribute('href');
      if (href && (new URL(href, location.href).origin !== origin || /^(mailto|tel|sms):/.test(href))) continue;
      const text = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      const base = `${el.tagName.toLowerCase()}|${el.className?.toString().split(/\s+/)[0] || ''}|${text}`;
      const id = `${base}|${(counts[base] = (counts[base] || 0) + 1)}`;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      const top = document.elementFromPoint(x, y);
      const sheet = top && panel(top);
      const covered = top && top !== el && !el.contains(top) && !top.contains(el) && !(sheet && !sheet.contains(el)) ? `${top.tagName.toLowerCase()}.${top.className?.toString().split(/\s+/)[0] || ''}` : '';
      // A header that slides away as the page scrolls comes back when the finger goes up.
      const offscreen = !el.closest('header') && (x < 0 || x > innerWidth || y < 0 || y > innerHeight);
      list.push({ id, text, x, y, covered, offscreen, here: el.hasAttribute('aria-current') || el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-selected') === 'true' || !!el.control?.checked, kind: `${el.tagName.toLowerCase()}.${el.className?.toString().split(/\s+/)[0] || ''}` });
    }
    scrollTo(0, 0);
    // Positions are measured with each control mid-screen, so bring it back there before tapping.
    return list;
  }, origin).then((list) => list.map((c) => ({ ...c })));
}

// Tap one control by id: scroll it to the middle, then a real touch at its centre.
async function tap(page, id) {
  const point = await page.evaluate((id) => {
    const counts = {};
    for (const el of document.querySelectorAll('a[href], button, summary, [role=button], label[for], select')) {
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.disabled || el.closest('[inert]') || el.matches('.skip, [class*=skip], a[href="#main"]')) continue;
      const href = el.getAttribute('href');
      if (href && (new URL(href, location.href).origin !== location.origin || /^(mailto|tel|sms):/.test(href))) continue;
      const text = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      const base = `${el.tagName.toLowerCase()}|${el.className?.toString().split(/\s+/)[0] || ''}|${text}`;
      if (`${base}|${(counts[base] = (counts[base] || 0) + 1)}` !== id) continue;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }
    return null;
  }, id);
  if (!point) return null;
  await page.waitForTimeout(200);
  const before = await mark(page); // after the scroll, so only the tap can change it
  await page.touchscreen.tap(point.x, point.y);
  await page.waitForTimeout(600);
  return { changed: (await mark(page)) !== before };
}

// The kind of screen this is: which shapes are on it, not which words. Two answers to two questions look the same.
const shape = (page) => page.evaluate(() => {
  const main = document.querySelector('main') || document.body;
  const open = [...document.querySelectorAll(':popover-open, dialog[open]')].map((e) => e.id || e.className).join(',');
  const kinds = new Set([...main.querySelectorAll('*')].filter((e) => e.checkVisibility() && typeof e.className === 'string' && e.className).map((e) => e.className.trim().split(/\s+/)[0]));
  return `${open}|${[...kinds].sort().join(' ')}`;
});
// Has anything at all happened since before the tap?
const mark = (page) => page.evaluate(() => `${location.href}|${Math.round(scrollY)}|${document.documentElement.outerHTML.length}|${document.querySelectorAll(':popover-open, dialog[open], [aria-pressed=true], [aria-expanded=true], [open]').length}|${document.activeElement?.matches("input, textarea, select")}|${document.documentElement.getAttributeNames().join()}|${document.documentElement.dataset.theme}|${document.documentElement.dataset.text}`);

async function look(page, state) {
  page.current = state.name;
  await page.screenshot({ path: path.join(out, state.shot) });
  for (const c of await controls(page)) {
    if (c.covered && !c.offscreen) note('covered control', `"${c.text || c.kind}" is under ${c.covered}`, state.name);
    if (c.offscreen) note('unreachable control', `"${c.text || c.kind}" cannot be scrolled onto the screen`, state.name);
  }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 1) note('sideways scroll', `${wide}px wider than the screen`, state.name);
}

// Types into each text box with the keyboard up: the box, and something of what it found, must stay above the keyboard.
async function type(page, state) {
  const boxes = await page.locator('input[type=search], input[type=text], input:not([type]), textarea').all();
  for (const box of boxes.slice(0, 2)) {
    if (!(await box.isVisible())) continue;
    // Only a box a finger can reach: not one behind an open menu or sheet.
    if (!(await box.evaluate((el) => { el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); scrollTo(0, 0); return !!top && (top === el || el.contains(top)); }))) continue;
    const before = `${await mark(page)}|${await box.inputValue()}`;
    await box.tap();
    await box.pressSequentially('phone', { delay: 40 });
    await page.waitForTimeout(900);
    // Safari scrolls the box up to clear the keyboard, so measure from a box brought near the top.
    const seen = await box.evaluate((el, limit) => {
      el.scrollIntoView({ block: 'start' });
      const r = el.getBoundingClientRect();
      const under = [...document.querySelectorAll('main a[href], main li, main [role=option]')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().top >= r.bottom - 1);
      return { box: Math.round(r.bottom), limit, first: under.length ? Math.round(under[0].getBoundingClientRect().top) : null };
    }, PHONE.viewport.height - KEYBOARD);
    const shot = `${state.shot.replace('.png', '')}-typing.png`;
    await page.screenshot({ path: path.join(out, shot) });
    states.push({ name: `${state.name} > typing (keyboard covers below y=${seen.limit})`, shot, keyboard: KEYBOARD });
    if (seen.box > seen.limit) note('hidden by keyboard', `the text box ends at y=${seen.box}, the keyboard starts at y=${seen.limit}`, state.name);
    if (seen.first !== null && seen.first > seen.limit) note('hidden by keyboard', `what typing finds starts at y=${seen.first}, the keyboard starts at y=${seen.limit}`, state.name);
    if (`${await mark(page)}|${await box.inputValue()}` === before) note('typing does nothing', 'nothing on screen changed', state.name);
  }
}

// A real finger swipe (Chromium): a screen taller than the phone must move when swiped up from the middle.
async function swipe(browser, state) {
  const { context, page } = await open(browser, state);
  try {
    page.current = state.name;
    if (!(await go(page, state.taps))) return;
    const cdp = await context.newCDPSession(page);
    const place = () => page.evaluate(() => {
      // Behind an open menu or sheet the page is meant to stand still.
      const top = [...document.querySelectorAll(':popover-open, dialog[open]')].at(-1);
      const all = top ? [top, ...top.querySelectorAll('*')] : [document.scrollingElement, ...document.querySelectorAll('*')];
      return { tall: all.some((e) => e.scrollHeight - e.clientHeight > 8 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)) && e.checkVisibility()), at: all.reduce((n, e) => n + e.scrollTop, 0) };
    });
    await page.evaluate(() => { for (const e of [document.scrollingElement, ...document.querySelectorAll('*')]) e.scrollTop = 0; });
    const before = await place();
    if (!before.tall) return;
    let moved = false;
    for (const x of [195, 40]) {
      const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await touch('touchStart', 500);
      for (let y = 470; y >= 140; y -= 30) await touch('touchMove', y);
      await touch('touchEnd');
      await page.waitForTimeout(500);
      if ((await place()).at > before.at) { moved = true; break; }
    }
    if (!moved) note('swipe does not scroll', 'the screen is taller than the phone but a finger swipe does not move it', state.name);
  } finally { await context.close(); }
}

const webkit = await pw.webkit.launch();
const chromium = await pw.chromium.launch();

// Explore: breadth first, one example per kind of screen, at most three taps deep.
const seen = new Set();
const queue = [{ taps: [], name: 'front page' }];
const spare = []; // more examples of the same control, tried once the first of each kind is done
let random = seed + 1;
const pick = (n) => (random = (random * 48271) % 2147483647) % n;
let visits = 0;
while ((queue.length || spare.length) && seen.size < maxStates && visits < maxStates * 3) {
  const item = queue.shift() || spare.shift();
  visits++;
  const { context, page } = await open(webkit);
  try {
    page.current = item.name;
    if (item.from) {
      if (!(await go(page, item.from))) continue;
      const done = await tap(page, item.taps.at(-1));
      if (!done) continue;
      if (!done.changed) note('tap does nothing', `"${item.name.split(' > ').at(-1)}" changed nothing`, item.name);
    } else await go(page, []);
    const kind = await shape(page);
    if (seen.has(kind)) continue;
    seen.add(kind);
    const state = { name: item.name, taps: item.taps, shot: `${String(seen.size).padStart(2, '0')}.png` };
    await look(page, state);
    states.push(state);
    await type(page, state);
    await swipe(chromium, state);
    if (item.taps.length < 3) {
      await go(page, item.taps);
      const byKind = Map.groupBy((await controls(page)).filter((c) => !c.covered && !c.offscreen && !c.here), (c) => c.kind);
      for (const group of byKind.values()) {
        const from = pick(group.length);
        for (let n = 0; n < Math.min(3, group.length); n++) {
          const c = group[(from + n) % group.length];
          // Every first example goes ahead of second and third ones.
          (n ? spare : queue).push({ from: item.taps, taps: [...item.taps, c.id], name: `${item.name} > ${c.text || c.kind}` });
        }
      }
    }
  } catch (e) {
    note('visit broke', `${e.message.split('\n')[0].slice(0, 200)}`, item.name);
  } finally { await context.close(); }
}

// The front page again as the other visitors see it.
for (const [label, how] of [['simple mode', { simple: true }], ['dark', { dark: true }]]) {
  const { context, page } = await open(webkit, how);
  try {
    await go(page, []);
    const state = { name: `front page, ${label}`, taps: [], shot: `${label.replace(' ', '-')}.png`, ...how };
    await look(page, state);
    states.push(state);
    await swipe(chromium, state);
  } catch (e) {
    note('visit broke', e.message.split('\n')[0].slice(0, 200), `front page, ${label}`);
  } finally { await context.close(); }
}

// Contact sheets, eight phones to a sheet, for the judge.
const sheet = await (await webkit.newContext({ viewport: { width: 1600, height: 1420 } })).newPage();
for (let i = 0; i * 8 < states.length; i++) {
  const cells = states.slice(i * 8, i * 8 + 8).map((s) => {
    const line = s.keyboard ? `<i style="position:absolute;left:0;right:0;top:${(PHONE.viewport.height - KEYBOARD) / PHONE.viewport.height * 100}%;border-top:3px solid red"></i>` : '';
    return `<figure><div style="position:relative"><img src="data:image/png;base64,${fs.readFileSync(path.join(out, s.shot)).toString('base64')}">${line}</div><figcaption>${s.shot}: ${s.name.replace(/</g, '&lt;')}</figcaption></figure>`;
  });
  await sheet.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(4,390px);gap:10px;background:#777;font:14px sans-serif}figure{margin:0;background:#fff}img{width:390px;display:block}figcaption{padding:4px;height:34px;overflow:hidden}</style>${cells.join('')}`);
  await sheet.screenshot({ path: path.join(out, `sheet-${i + 1}.jpg`), type: 'jpeg', quality: 70, fullPage: true });
}
await webkit.close();
await chromium.close();

fs.writeFileSync(path.join(out, 'findings.json'), JSON.stringify(findings, null, 2));
fs.writeFileSync(path.join(out, 'states.json'), JSON.stringify(states, null, 2));
console.log(`${states.length} screens, ${findings.length} findings in ${out}`);
for (const f of findings) console.log(`- ${f.kind}: ${f.what} [${f.state}]`);
