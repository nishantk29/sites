// E2E (browser): the Tools sheet and the Host panel lay out cleanly on phones (regression for the iPhone screenshot of 2026-12-10).
// At 360 and 390 wide, in dark and light: every button in a tool card sits inside its card's box; the cards in a row are
// the same height; controls are at least 52px (the Roll and private-roll buttons) and 44px (the d6/d20 switch); cards have a
// 3px border, 4px radius and no resting shadow. In the Host panel: the two help links are separate, one per line, 52px
// tall; "Nobody else yet." lines up with the other text; paragraphs use the card's width; the last item clears the tab bar.
// Run: node test/e2e/tools-layout.e2e.mjs   (starts wrangler dev; CHROME=/path/to/chromium-based-browser)
import { fileURLToPath } from 'node:url';
import { ledger, server, launch, DEVICES } from './phones.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const L = ledger('quest tools-layout e2e');
const srv = await server(ROOT);
const browser = await launch();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(100); } return false; };
function bot(code, name, hostKey) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`${srv.base.replace(/^http/, 'ws')}/ws/${code}`); const b = { name, ws, view: null, creds: null };
    b.send = (m) => ws.send(JSON.stringify(m));
    ws.onopen = () => b.send({ type: 'hello', join: name, hostKey });
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.type === 'joined') b.creds = { playerId: m.playerId, token: m.token }; if (m.type === 'view') b.view = m.view; if (b.creds && b.view && !b.ok) { b.ok = true; res(b); } };
    ws.onerror = () => rej(new Error(`bot ${name}`)); setTimeout(() => rej(new Error(`bot ${name} timed out`)), 30000);
  });
}

// Measured in the page: returns problems as strings (empty = clean).
const toolsAudit = () => {
  const root = document.querySelector('.tools-sheet');
  const R = (e) => e.getBoundingClientRect();
  const bad = [];
  const cards = [...root.querySelectorAll('.tool-grid > *')];
  if (cards.length < 4) bad.push(`only ${cards.length} tool cards`);
  for (const c of cards) {
    const cr = R(c); const cs = getComputedStyle(c);
    for (const b of c.querySelectorAll('button')) {
      const br = R(b);
      if (br.left < cr.left - 0.5 || br.right > cr.right + 0.5 || br.top < cr.top - 0.5 || br.bottom > cr.bottom + 0.5) bad.push(`button "${b.textContent.trim() || b.getAttribute('aria-label')}" [${Math.round(br.left)}..${Math.round(br.right)}] exceeds its card [${Math.round(cr.left)}..${Math.round(cr.right)}]`);
    }
    if (cr.right > root.getBoundingClientRect().right + 0.5) bad.push('a card passes the sheet edge');
    if (parseFloat(cs.borderTopWidth) !== 3) bad.push(`card border ${cs.borderTopWidth}, want 3px`);
    if (parseFloat(cs.borderTopLeftRadius) !== 4) bad.push(`card radius ${cs.borderTopLeftRadius}, want 4px`);
    if (cs.boxShadow !== 'none') bad.push(`card has a resting shadow: ${cs.boxShadow}`);
  }
  const rows = new Map(); for (const c of cards) { const k = Math.round(R(c).top); rows.set(k, [...(rows.get(k) || []), Math.round(R(c).height)]); }
  for (const [, hs] of rows) if (Math.max(...hs) - Math.min(...hs) > 1) bad.push(`uneven card heights in a row: ${hs.join(', ')}`);
  for (const b of root.querySelectorAll('.tool-box [data-a="dice"],.tool-box [data-a="privCoin"],.tool-box [data-a="privDice"],.timer-big button,[data-a="timer"]')) if (R(b).height < 51.5) bad.push(`"${b.textContent.trim()}" is ${Math.round(R(b).height)}px tall, want 52`);
  for (const b of root.querySelectorAll('.dice-row .seg button')) if (R(b).height < 43.5) bad.push('d6/d20 switch under 44px');
  const roll = root.querySelector('[data-a="dice"]'); const rollCard = roll.closest('.tool-box');
  const lc = R(roll).left - R(rollCard).left; const rc = R(rollCard).right - R(roll).right;
  if (Math.abs(lc - rc) > 1) bad.push(`Roll button off-centre: ${Math.round(lc)} left, ${Math.round(rc)} right`);
  if (document.documentElement.scrollWidth > innerWidth) bad.push('page scrolls sideways');
  return bad;
};
const hostAudit = () => {
  const sec = document.querySelector('.pane-sec.dash'); const sr = sec.getBoundingClientRect(); const cs = getComputedStyle(sec);
  const inner = sr.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const bad = [];
  for (const p of sec.querySelectorAll(':scope > p')) if (p.getBoundingClientRect().width < inner - 1) bad.push(`paragraph "${p.textContent.trim().slice(0, 20)}" is ${Math.round(p.getBoundingClientRect().width)}px, card text width ${Math.round(inner)}`);
  for (const p of sec.querySelectorAll(':scope > p.muted, :scope > p')) if (getComputedStyle(p).textWrap === 'pretty' || getComputedStyle(p).textWrap.includes('pretty')) bad.push('paragraph still uses text-wrap:pretty');
  const links = [...sec.querySelectorAll('.linkrow a')];
  if (links.length < 2) bad.push(`want 2 help links, found ${links.length}`);
  links.forEach((a, i) => { const r = a.getBoundingClientRect(); if (r.height < 51.5) bad.push(`link "${a.textContent}" is ${Math.round(r.height)}px tall`); if (i && r.top < links[i - 1].getBoundingClientRect().bottom - 0.5) bad.push('help links overlap or share a line'); });
  const empty = [...sec.querySelectorAll(':scope > p.muted')].find((p) => /Nobody else yet/.test(p.textContent));
  const sub = sec.querySelector('.sub');
  if (empty && Math.abs(empty.getBoundingClientRect().left - sub.getBoundingClientRect().left) > 0.5) bad.push('"Nobody else yet." is not aligned with the section text');
  if (!empty && !sec.querySelector('.dash-list')) bad.push('no players list and no empty message');
  const rows = [...sec.querySelectorAll('.dash-list li')];
  for (const li of rows) for (const b of li.querySelectorAll('button')) { const br = b.getBoundingClientRect(), lr = li.getBoundingClientRect(); if (br.right > lr.right + 0.5 || br.left < lr.left - 0.5) bad.push('a player button leaves its row'); }
  return bad;
};

try {
  const room = await fetch(`${srv.base}/api/create`, { method: 'POST' }).then((r) => r.json());
  const hb = await bot(room.code, 'E2E Hal', room.hostKey); const bots = [];
  for (const n of ['E2E Ana', 'E2E Ben', 'E2E Cal', 'E2E Dee', 'E2E Eve']) bots.push(await bot(room.code, n));
  hb.send({ type: 'start' }); await until(() => hb.view.phase === 'reveal');
  for (const b of [hb, ...bots]) b.send({ type: 'ready' }); await until(() => hb.view.phase === 'propose');
  hb.ws.close(); await sleep(300);
  for (const scheme of ['dark', 'light']) for (const width of [360, 390]) {
    const tag = `${width} ${scheme}`;
    const ctx = await browser.newContext({ ...DEVICES.p390, viewport: { width, height: 844 }, colorScheme: scheme, serviceWorkers: 'block', reducedMotion: 'reduce' });
    await ctx.addInitScript(({ code, creds, hk }) => { localStorage.setItem(`quest.player.${code}`, JSON.stringify(creds)); localStorage.setItem(`quest.host.${code}`, hk); }, { code: room.code, creds: hb.creds, hk: room.hostKey });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${srv.base}/#/play/${room.code}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tabbar', { timeout: 30000 });
    await page.click('.tabbar .more-pill'); await sleep(500);
    const t = await page.evaluate(toolsAudit);
    L.check(`${tag}: tools sheet cards, buttons and controls are laid out inside their cards`, t.length === 0, t.join(' | '));
    await page.keyboard.press('Escape'); await sleep(300);
    await page.click('.tabbar [data-v="host"]'); await sleep(400);
    const h = await page.evaluate(hostAudit);
    L.check(`${tag}: host panel text, links and player rows`, h.length === 0, h.join(' | '));
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await sleep(200);
    const clear = await page.evaluate(() => { const last = [...document.querySelectorAll('.pane-sec.dash > *')].at(-1).getBoundingClientRect(); const tab = document.querySelector('.tabbar').getBoundingClientRect(); return { lastBottom: Math.round(last.bottom), tabTop: Math.round(tab.top) }; });
    L.check(`${tag}: the tab bar does not cover the last host item`, clear.lastBottom <= clear.tabTop, clear);
    L.check(`${tag}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
} finally { await browser.close(); srv.stop(); L.done(); }
