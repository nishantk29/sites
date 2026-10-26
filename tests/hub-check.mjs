// Usage: node tests/hub-check.mjs   (serves public/ itself on :8791)
import { createRequire } from 'module';
import { spawn } from 'child_process';
const require = createRequire('/workspace/code-team/bugsweep/pp/node_modules/');
const puppeteer = require('puppeteer-core');

const PORT = 8792, URL = `http://localhost:${PORT}/`;
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '-d', 'public'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL, { waitUntil: 'networkidle0' });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(900);

  const n = await page.evaluate(() => ({
    games: document.querySelectorAll('a.card').length,
    soon: document.querySelectorAll('.card.soon[aria-disabled="true"]').length,
    soonLink: !!document.querySelector('.card.soon a, a.soon'),
    html: document.documentElement.outerHTML,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    last: [...document.querySelectorAll('.games > .game')].pop().classList.contains('g-soon'),
  }));
  const hiddenRe = /odd ?card|black ?aces|oddcard|blackaces|storyteller|werewolf|the resistance/i;
  check(n.games === 3, `3 game cards (got ${n.games})`);
  check(n.soon === 1 && n.last, 'exactly 1 coming-soon card, last, aria-disabled');
  check(!n.soonLink, 'coming-soon card has no link');
  check(!/odd ?card|black ?aces|oddcard|blackaces|storyteller/i.test(n.html), 'no Odd Card / Black Aces / storyteller text in DOM');
  check(n.overflow <= 0, `no horizontal overflow (${n.overflow}px)`);

  // no scroll-driven effects, no IO fallback, flat cards
  const css = (await import('fs')).readFileSync('public/styles.css', 'utf8');
  const js = (await import('fs')).readFileSync('public/app.js', 'utf8');
  check(!/animation-timeline|view-timeline|preserve-3d|translateZ/.test(css), 'styles.css: no animation-timeline / preserve-3d (tilt uses perspective() only while a card is hovered or pressed)');
  check(!/classList\.add\('io'\)|new IntersectionObserver|deviceorientation/.test(js), 'app.js: no IO fallback / deviceorientation');
  const flat = await page.evaluate(() => ({
    io: document.documentElement.classList.contains('io'),
    tf: [...document.querySelectorAll('.card, .layer, .game.on .name, .game.on .badge')].map((e) => getComputedStyle(e).transform).filter((t) => t !== 'none' && !/matrix\(-1, 0, 0, 1/.test(t)),
    anim: [...document.querySelectorAll('.game>.card')].map((e) => getComputedStyle(e).animationName),
    op: [...document.querySelectorAll('.game>.card')].map((e) => getComputedStyle(e).opacity),
    htmlScroll: [document.documentElement.scrollHeight - innerHeight, document.body.scrollHeight - innerHeight],
    zoomFont: getComputedStyle(document.getElementById('q')).fontSize,
  }));
  check(!flat.io && flat.anim.every((a) => a === 'none'), 'no html.io class, no card animation');
  check(flat.tf.length === 0, `card shell/layer + active card content transforms are none at rest (${flat.tf.join(';')})`);
  check(flat.op.every((o) => o === '1'), 'cards fully opaque at rest');
  check(flat.htmlScroll.every((d) => d <= 0), 'page/body cannot scroll');
  check(parseFloat(flat.zoomFont) >= 16, `search input font-size >= 16px (${flat.zoomFont})`);

  // vertical one-card feed
  const f = await page.evaluate(() => {
    const g = document.getElementById('games'), cs = getComputedStyle(g);
    const lis = [...g.querySelectorAll(':scope > .game')];
    return {
      snap: cs.scrollSnapType, oy: cs.overflowY, ox: cs.overflowX, ob: cs.overscrollBehaviorY, H: g.clientHeight, vh: innerHeight,
      sw: g.scrollWidth - g.clientWidth,
      heights: lis.map((li) => li.offsetHeight), align: lis.map((li) => getComputedStyle(li).scrollSnapAlign), stop: lis.map((li) => getComputedStyle(li).scrollSnapStop),
      order: lis.map((li) => li.querySelector('.name').textContent),
      dots: document.querySelectorAll('#rail button').length,
      cur: [...document.querySelectorAll('#rail button')].map((b) => b.getAttribute('aria-current')),
      labels: [...document.querySelectorAll('#rail button')].map((b) => b.getAttribute('aria-label')),
    };
  });
  check(/^y mandatory/.test(f.snap) && f.oy === 'auto' && f.ob === 'contain', `#games is a vertical mandatory snap scroller (${f.snap}, overflow-y ${f.oy}, overscroll ${f.ob})`);
  check(f.sw <= 0 && f.ox === 'hidden', `feed never scrolls sideways (${f.sw}px)`);
  check(f.H > f.vh * 0.8 && f.heights.every((h) => Math.abs(h - f.H) <= 1), `each card fills the feed (${f.heights.join(',')} vs ${f.H}, viewport ${f.vh})`);
  check(f.align.every((a) => /start/.test(a)) && f.stop.every((a) => a === 'always'), 'every card snaps to start, snap-stop always');
  check(f.order.join('|') === 'Mafia Night|Quest Night|The Gilded Chamber|New games coming soon', `order: ${f.order.join(' / ')}`);
  check(f.dots === 4 && f.cur[0] === 'true' && f.cur.slice(1).every((c) => c === null), `4 rail dots, only first aria-current (${f.cur})`);
  check(f.labels.join('|') === 'Go to Mafia Night|Go to Quest Night|Go to The Gilded Chamber|Go to New games coming soon', `rail labels: ${f.labels[0]}…`);

  // snap lands exactly on card multiples after programmatic scroll and wheel
  const snapOff = () => page.evaluate(() => { const g = document.getElementById('games'); return { top: g.scrollTop, H: g.clientHeight }; });
  await page.evaluate(() => { const g = document.getElementById('games'); g.scrollTop = g.clientHeight * 1.4; });
  await sleep(700);
  let so = await snapOff();
  check(Math.abs(so.top % so.H) <= 1 || Math.abs((so.top % so.H) - so.H) <= 1, `programmatic scroll to 1.4 cards snaps to a multiple (${so.top}/${so.H})`);
  await page.mouse.move(195, 400);
  await page.mouse.wheel({ deltaY: 260 });
  await sleep(900);
  so = await snapOff();
  const mult = so.top / so.H;
  check(Math.abs(mult - Math.round(mult)) < 0.01, `wheel scroll lands on a card boundary (${so.top}/${so.H})`);
  await page.evaluate(() => document.getElementById('games').scrollTo({ top: 0, behavior: 'auto' }));
  await sleep(400);

  // smooth snap 0 -> 1: record every frame; positions must be monotonic and card height constant
  const rec = await page.evaluate(() => new Promise((res) => {
    const g = document.getElementById('games'), li = g.children[1], out = [];
    window.__on = []; window.__mo = new MutationObserver((ms) => ms.forEach((m) => { const e = m.target; if (e.classList.contains('on') && !(m.oldValue || '').split(' ').includes('on')) window.__on.push([...g.querySelectorAll(':scope > .game')].indexOf(e)); }));
    window.__mo.observe(g, { attributes: true, attributeFilter: ['class'], subtree: true, attributeOldValue: true });
    const shell = () => [...g.querySelectorAll('.game,.card:not(.tilting):not(.settling)')].map((e) => { const c = getComputedStyle(e); return [c.transform, c.opacity]; });
    const body = (e) => Math.min(...[...e.querySelectorAll('.badge,.name,.tag,.num,.cta')].map((x) => +getComputedStyle(x).opacity));
    g.scrollTo({ top: li.offsetTop, behavior: 'smooth' });
    let still = 0, prev = -1;
    const step = () => {
      const t = li.getBoundingClientRect().top - g.getBoundingClientRect().top;
      const moving = t !== prev;
      out.push({ moving, shellBad: shell().filter(([tr, o]) => tr !== 'none' || o !== '1').length, nb: Math.min(body(g.children[0]), body(g.children[1])), t, h: li.getBoundingClientRect().height, c: g.children[0].getBoundingClientRect().top - g.getBoundingClientRect().top });
      still = t === prev ? still + 1 : 0; prev = t;
      if (still > 12 || out.length > 300) res(out); else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }));
  let backward = 0;
  for (let i = 1; i < rec.length; i++) if (rec[i].t > rec[i - 1].t + 0.01) backward++;
  const hs = new Set(rec.map((r) => Math.round(r.h * 10)));
  check(rec.length >= 20, `recorded ${rec.length} frames during the smooth snap`);
  check(backward === 0, `card top never moves backward during snap (${backward} reversals)`);
  check(hs.size === 1, `card height constant during snap (${[...hs].map((h) => h / 10)})`);
  check(rec.every((r) => r.shellBad === 0), 'card shells (.game/.card): transform none, opacity 1 in every frame of the snap');
  const mid = rec.filter((r) => r.moving && r.t > 1);
  check(mid.length > 5 && mid.every((r) => r.nb >= 0.5), `neighbour content stays visible (>=0.5, dimmed not blank) mid-swipe (${mid.length} frames, min ${Math.min(...mid.map((r) => r.nb)).toFixed(2)})`);
  await sleep(700);
  const onAdds = await page.evaluate(() => { window.__mo.disconnect(); return { adds: window.__on, on: [...document.querySelectorAll('#games > .game')].map((li) => li.classList.contains('on')) }; });
  check(onAdds.adds.length === 1 && onAdds.adds[0] === 1 && onAdds.on.join() === 'false,true,false,false', `active li gets .on exactly once after the snap (adds ${onAdds.adds}, state ${onAdds.on})`);
  const inner = await page.evaluate(() => [...document.querySelectorAll('.game.on :is(.badge,.name,.tag,.num,.cta)')].map((e) => { const c = getComputedStyle(e); return [c.opacity, c.transform]; }));
  check(inner.length === 5 && inner.every(([o, t]) => o === '1' && t === 'none'), 'inner content ends at opacity 1 / transform none');
  check(Math.abs(rec[rec.length - 1].t) <= 1, `snap ends flush at the top (${rec[rec.length - 1].t})`);

  // rail follows scroll, for every card; dots jump
  for (let i = 0; i < 4; i++) {
    await page.evaluate((i) => { const g = document.getElementById('games'); g.scrollTop = g.clientHeight * i; }, i);
    await sleep(350);
    const cur = await page.evaluate(() => [...document.querySelectorAll('#rail button')].findIndex((b) => b.getAttribute('aria-current') === 'true'));
    check(cur === i, `after scrolling to card ${i} rail aria-current is ${i} (got ${cur})`);
  }
  await page.evaluate(() => document.getElementById('games').scrollTo({ top: 0, behavior: 'auto' }));
  await sleep(300);
  for (const i of [2, 3, 1, 0]) {
    await page.tap(`#rail button:nth-child(${i + 1})`);
    await sleep(1100);
    const r = await page.evaluate(() => { const g = document.getElementById('games'); return { top: g.scrollTop, H: g.clientHeight, cur: [...document.querySelectorAll('#rail button')].findIndex((b) => b.getAttribute('aria-current') === 'true') }; });
    check(Math.abs(r.top - r.H * i) <= 1 && r.cur === i, `tapping dot ${i + 1} jumps to card ${i} and marks it (${r.top}/${r.H}, cur ${r.cur})`);
  }
  const tt = await page.evaluate(() => ({
    dots: [...document.querySelectorAll('#rail button')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.right)]; }),
    search: (() => { const r = document.getElementById('sbtn').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })(),
    railMid: (() => { const r = document.getElementById('rail').getBoundingClientRect(), g = document.getElementById('games').getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - (g.top + g.bottom) / 2); })(),
    railRight: innerWidth - document.getElementById('rail').getBoundingClientRect().right,
  }));
  check(tt.dots.every(([w, h]) => w >= 44 && h >= 44), `rail dots are >=44px tap targets (${tt.dots.map((d) => d.slice(0, 2).join('x'))})`);
  check(tt.search[0] >= 44 && tt.search[1] >= 44, `search button >=44px (${tt.search})`);
  check(tt.railMid <= 2 && tt.railRight <= 12, `rail is vertically centred on the right edge (off ${tt.railMid}px, ${tt.railRight}px from edge)`);

  // search
  const sres = async (text) => {
    if (await page.evaluate(() => document.getElementById('results').hidden)) await page.tap('#sbtn');
    await page.evaluate(() => { const q = document.getElementById('q'); q.value = ''; });
    if (text) await page.type('#q', text); else await page.evaluate(() => document.getElementById('q').dispatchEvent(new Event('input')));
    return page.evaluate(() => [...document.querySelectorAll('#results li[data-i]')].map((l) => l.getAttribute('aria-label')));
  };
  check(await page.evaluate(() => document.getElementById('sbtn').getAttribute('aria-label')) === 'Search games', 'search button labelled "Search games"');
  check((await sres('')).length === 4 && await page.evaluate(() => !document.getElementById('results').hidden), 'search opens; empty query lists 3 games + Coming Soon');
  check((await sres('avalon')).join() === 'Quest Night', 'search "avalon" -> Quest Night only');
  check((await sres('Secret Hitler')).join() === 'The Gilded Chamber', 'search "secret hitler" -> Gilded');
  check((await sres('black aces')).join() === 'Mafia Night', 'search "black aces" -> Mafia Night');
  check((await sres('Werewolf')).join() === 'Mafia Night', 'search "werewolf" -> Mafia Night');
  check((await sres('odd')).length === 0 && (await sres('odd card')).length === 0, 'search "odd" / "odd card" finds nothing');
  check((await sres('soon')).join() === 'New games coming soon' && (await sres('new')).join() === 'New games coming soon', 'search "soon"/"new" -> Coming Soon card');
  check(!hiddenRe.test(await page.evaluate(() => document.getElementById('results').innerHTML + document.getElementById('games').innerHTML)), 'results/feed DOM has no hidden or alt names');
  await page.keyboard.press('Escape');
  check(await page.evaluate(() => document.getElementById('results').hidden && !document.querySelector('.head').classList.contains('searching')), 'Esc closes search');
  await sres('resistance');
  await page.keyboard.press('Enter');
  await sleep(500);
  let jr = await page.evaluate(() => { const g = document.getElementById('games'); return { top: g.scrollTop, H: g.clientHeight, closed: document.getElementById('results').hidden, cur: [...document.querySelectorAll('#rail button')].findIndex((b) => b.getAttribute('aria-current') === 'true') }; });
  check(jr.closed && Math.abs(jr.top - jr.H) <= 1 && jr.cur === 1, `Enter selects the first result, closes search and jumps to it (${jr.top}/${jr.H})`);
  await sres('gilded');
  await page.tap('#results li[data-i]');
  await sleep(500);
  jr = await page.evaluate(() => { const g = document.getElementById('games'); return { top: g.scrollTop, H: g.clientHeight, closed: document.getElementById('results').hidden }; });
  check(jr.closed && Math.abs(jr.top - jr.H * 2) <= 1, 'tapping a result jumps to that card');
  await sres('');
  await page.tap('#sscrim');
  check(await page.evaluate(() => document.getElementById('results').hidden), 'tap outside closes search');
  await page.tap('#sbtn');
  await page.tap('#sbtn');
  check(await page.evaluate(() => document.getElementById('results').hidden), 'close button closes search');
  await page.evaluate(() => document.getElementById('games').scrollTo({ top: 0, behavior: 'auto' }));
  await sleep(300);
  check(!hiddenRe.test(await page.evaluate(() => document.documentElement.outerHTML)), 'hidden game / alt names still absent from DOM after searching');

  const want = { 'Mafia Night': 'https://mafia.hatethespurs.com', 'Quest Night': 'https://avalon.hatethespurs.com', 'The Gilded Chamber': 'https://secrethitler.hatethespurs.com' };
  for (const [name, href] of Object.entries(want)) {
    const card = (await page.$$('a.card'))[Object.keys(want).indexOf(name)];
    await card.tap();
    await page.waitForFunction(() => !document.getElementById('sheet').hidden, { timeout: 3000 }).catch(() => {});
    const s = await page.evaluate(() => ({ open: !document.getElementById('sheet').hidden, name: document.getElementById('sheet-name').textContent, go: document.getElementById('go').getAttribute('href'), focus: document.activeElement.id }));
    check(s.open && s.name === name && s.go === href, `${name}: sheet opens, Play -> ${s.go}`);
    check(s.focus === 'sheet', `${name}: focus moved into dialog`);
    // focus trap: Tab x3 must stay inside the sheet
    for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
    check(await page.evaluate(() => document.getElementById('sheet').contains(document.activeElement)), `${name}: Tab keeps focus in sheet`);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('sheet').hidden, { timeout: 3000 });
    await new Promise((r) => setTimeout(r, 500));
  }

  await page.tap('.card.soon');
  await new Promise((r) => setTimeout(r, 600));
  check(await page.evaluate(() => document.getElementById('sheet').hidden), 'coming-soon tap does nothing');
  // every text node renders in Rubik (CDP reports the platform font actually used), on the shelf, search results and the footer
  {
    const cdp = await page.createCDPSession();
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const nonRubik = async () => {
      const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '*' });
      const bad = [];
      for (const nodeId of nodeIds) { try { const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId }); fonts.filter((f) => !f.isCustomFont).forEach((f) => bad.push(f.familyName)); } catch (e) {} }
      return [...new Set(bad)];
    };
    check((await nonRubik()).length === 0, 'home: every text node renders in the Rubik webfont (no system/Arial fallback)');
    await page.tap('#sbtn'); await sleep(400);
    check((await nonRubik()).length === 0, 'search open: every text node renders in Rubik');
    await page.tap('#sbtn'); await sleep(300);
    // the footer is the last snap stop: reachable, 44px links, clear of the rail
    await page.evaluate(() => { const g = document.getElementById('games'); g.scrollTop = g.scrollHeight; });
    await sleep(600);
    const ft = await page.evaluate(() => {
      const links = [...document.querySelectorAll('.foot-games a, .foot summary')].map((a) => { const r = a.getBoundingClientRect(); return [a.textContent.trim(), Math.round(r.height), Math.round(r.right)]; });
      const rail = document.getElementById('rail').getBoundingClientRect(), foot = document.querySelector('.foot').getBoundingClientRect();
      return { links, railTop: rail.top, railBottom: rail.bottom, footTop: foot.top, vis: foot.bottom <= innerHeight + 1 && foot.top < innerHeight, rights: links.map((l) => l[2]), railLeft: rail.left };
    });
    check(ft.vis && ft.links.length === 4 && ft.links.every(([, h]) => h >= 44), `footer reachable; 3 game links + Credits, all >=44px tall (${ft.links.map((l) => l.slice(0, 2).join(':'))})`);
    check(ft.rights.every((r) => r <= ft.railLeft || ft.footTop >= ft.railBottom), 'footer links clear of the rail');
    check((await nonRubik()).length === 0, 'footer: every text node renders in Rubik');
    await page.evaluate(() => { document.getElementById('games').scrollTo({ top: 0, behavior: 'auto' }); });
    await sleep(500);
  }
  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await page.screenshot({ path: '/tmp/hub-390.png' });

  // reduced motion: plain snap
  const rm = await browser.newPage();
  await rm.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await rm.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await rm.goto(URL, { waitUntil: 'networkidle0' });
  const rmAnims = await rm.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  check(rmAnims === 0, `reduced motion: no animations running (${rmAnims})`);
  const r = await rm.evaluate(() => ({ flat: document.documentElement.classList.contains('flat'), snap: getComputedStyle(document.getElementById('games')).scrollSnapType }));
  check(r.flat && /^y mandatory/.test(r.snap), `reduced motion: flat, still snaps (${r.snap})`);

  // stale PWA caches get replaced: new SW skips waiting, claims, page reloads on controllerchange
  const fs = await import('fs');
  const sw = fs.readFileSync('public/sw.js', 'utf8'), idx = fs.readFileSync('public/index.html', 'utf8');
  check(/skipWaiting\(\)/.test(sw) && /clients\.claim\(\)/.test(sw), 'sw.js calls skipWaiting + clients.claim');
  check(/controllerchange[\s\S]*location\.reload/.test(idx), 'index.html reloads once on controllerchange');
  check(/updated[\s\S]*navigate\(c\.url\)/.test(sw), 'sw.js reloads already-open pages on update');

  // --dur-scale: every transition/animation duration + delay must be scaled
  {
    const rd = (f) => fs.readFileSync(f, 'utf8');
    const T = /(?<![\w.\-])\d*\.?\d+m?s\b/g;
    const unscaled = (src, name) => {
      const bad = [];
      let inReduce = false;
      src.split('\n').forEach((ln, i) => {
        if (/@media\s*\(prefers-reduced-motion/.test(ln)) inReduce = true;
        const skip = inReduce || /^\s*html\.flat\b/.test(ln) || /\/\/ ?(dur-ok)/.test(ln) || /flutter 5s/.test(ln);
        if (inReduce && /^\}/.test(ln)) inReduce = false;
        if (skip || !/(transition|animation)/.test(ln)) return;
        const rest = ln.replace(/calc\((?:[^()]|\([^()]*\))*var\(--dur-scale(,\s*1)?\)\)/g, '').replace(/cubic-bezier\([^)]*\)/g, '');
        const m = rest.replace(/\b0m?s\b/g, '').match(T);
        if (m) bad.push(`${name}:${i + 1} ${m.join(',')}`);
      });
      return bad;
    };
    const idx2 = rd('public/index.html');
    const styles = [...idx2.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((x) => x[1]).join('\n');
    const bad = [...unscaled(rd('public/styles.css'), 'styles.css'), ...unscaled(styles, 'index.html')];
    for (const f of ['games.js', 'pwa-install.js']) {
      for (const [i, ln] of rd('public/' + f).split('\n').entries()) {
        if (/(transition|animation)[^;'"`]*(?<![\w.\-])\d*\.?\d+m?s\b/.test(ln.replace(/calc\((?:[^()]|\([^()]*\))*var\(--dur-scale(,\s*1)?\)\)/g, '').replace(/\b0m?s\b/g, ''))) bad.push(`${f}:${i + 1}`);
      }
    }
    check(bad.length === 0, 'no unscaled transition/animation durations or delays' + (bad.length ? ' ' + bad.join(' | ') : ''));
    check(/:root\{--dur-scale:2[;}]/.test(rd('public/styles.css')), ':root --dur-scale is 2');
  }
} finally {
  await browser.close();
  srv.kill();
}
console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
process.exit(fails ? 1 : 0);
