// Clue laps e2e (phone-sized viewport 390x844, touch): plays a full round and counts the clue turns the screens show.
// Laps 1, 2 and 5, on One phone and on Own phones (the Host and 3 joiners); set with Advanced and with the Quick Lap preset;
// also round 2, a seat reorder, a reload mid-clues and a saved preset.
//   BASE=http://127.0.0.1:8956 CHROME=... PW=... node test/e2e/laps.e2e.mjs   (BASE unset: starts a local Worker itself)
import { server, launch, phone, ledger } from './phones.mjs';

const L = ledger('odd card clue laps e2e');
const srv = await server(new URL('../..', import.meta.url).pathname);
const browser = await launch();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const phase = (p) => p.page.locator('main[data-phase]').first().getAttribute('data-phase').catch(() => null);
const waitPhase = async (p, ph, t = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < t) { if ((await phase(p)) === ph) return true; await sleep(100); } return false; };
const next = async (p) => { await p.page.click('.su [data-su="next"]'); await sleep(300); };
const turns = (txt) => (txt.match(/Clue (\d+) of (\d+)/) || []).slice(1).map(Number);

async function hold(p) {
  const card = p.page.locator('.holdcard').first();
  await card.waitFor({ state: 'visible', timeout: 8000 });
  const b = await card.boundingBox();
  await p.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.page.mouse.down(); await sleep(450); await p.page.mouse.up(); await sleep(80);
}
// Start step: set the laps with Advanced (touch taps on the stepper) or with the Quick Lap preset.
async function setLaps(p, laps, how) {
  if (how === 'quick') {
    await p.page.click('.su [data-su="step"][aria-label="Edit round"]'); await sleep(300);
    await p.page.click('[data-su="presets"]'); await sleep(300);
    await p.page.click('[data-su="preview"][data-id="quick-lap"]'); await sleep(300);
    await p.page.click('[data-su="usepreset"]'); await sleep(300);
    await next(p); await next(p);
    return;
  }
  await p.page.click('.su details.adv summary'); await sleep(150);
  for (let i = 0; i < 6; i++) if (await p.page.locator('[data-su="lminus"]:not([disabled])').count()) await p.page.tap('[data-su="lminus"]');
  for (let i = 1; i < laps; i++) await p.page.tap('[data-su="lplus"]');
  await sleep(200);
}
const summary = async (p) => (await p.page.locator('.panel[data-step="3"]').innerText()).replace(/\s+/g, ' ');

// One phone: play from the deal to the vote, counting the clue screens.
async function playOne(p) {
  const seen = [];
  for (let i = 0; i < 120; i++) {
    const t = await p.text(); const m = turns(t);
    if (m.length) { seen.push(m); await p.page.click('.dock [data-act="next"]'); await sleep(80); continue; }
    if (await p.page.locator('.holdcard').count()) { await hold(p); await p.page.click('.dock [data-act="next"]'); await sleep(80); continue; }
    if (/Vote/.test(t) && !(await p.page.locator('.dock [data-act="next"]').count())) break;
    if (await p.page.locator('.dock [data-act="next"]').count()) { await p.page.click('.dock [data-act="next"]'); await sleep(80); continue; }
    break;
  }
  return seen;
}
async function finishRound(p) {
  for (let i = 0; i < 40; i++) {
    const t = await p.text();
    if (/Round 2/.test(t) && !/Round 1/.test(t)) return true;
    for (const sel of ['[data-act="vote"]', '[data-act="guess"][data-right="0"]', '[data-act="gridguess"]', '.dock [data-act="next"]:not([disabled])']) {
      if (await p.page.locator(sel).count()) { await p.page.locator(sel).first().click(); break; }
    }
    await sleep(100);
  }
  return false;
}
async function onePhone(label, laps, how, { reorder = false, reload = false, round2 = false, save = false } = {}) {
  const p = await phone(browser, srv.base, label);
  await p.goto('/'); await p.page.click('[data-act="play"]'); await p.page.locator('.su .panel[data-step="0"]').waitFor();
  for (const n of ['Ana', 'Bo', 'Cleo']) { await p.page.fill('#su-add', n); await p.page.click('.field .add'); }
  await next(p); await next(p); await next(p);
  if (reorder) { await p.page.tap('[data-su="seatmove"][data-dir="1"]'); await sleep(200); }
  await setLaps(p, laps, how);
  L.check(`${label}: the Start step says ${laps} ${laps === 1 ? 'lap' : 'laps'}`, laps === 2 || new RegExp(laps === 1 ? 'one lap' : `${laps === 5 ? 'five' : laps} laps`).test(await summary(p)));
  if (save) { await p.page.fill('[data-su-in="saveName"]', `Lap${laps}`); await p.page.click('[data-su-form="savepreset"] .add'); await sleep(300); }
  await p.page.click('.su [data-su="start"]'); await sleep(300);
  if (reload) {
    for (let i = 0; i < 20 && !turns(await p.text()).length; i++) { if (await p.page.locator('.holdcard').count()) await hold(p); await p.page.click('.dock [data-act="next"]'); await sleep(80); }
    await p.page.reload({ waitUntil: 'domcontentloaded' }); await sleep(800);
  }
  let seen = await playOne(p);
  const n = 4;
  L.check(`${label}: round 1 has ${n * laps} clue turns`, seen.length === n * laps && seen.every((s) => s[1] === n * laps), JSON.stringify(seen.at(-1)));
  if (round2) {
    L.check(`${label}: round 2 starts`, await finishRound(p));
    seen = await playOne(p);
    L.check(`${label}: round 2 has ${n * laps} clue turns`, seen.length === n * laps && seen.every((s) => s[1] === n * laps), JSON.stringify(seen.at(-1)));
  }
  await p.close();
}

// Own phones: the Host and 3 joiners.
async function ownPhones(label, laps, how, { reload = false } = {}) {
  const host = await phone(browser, srv.base, `${label}-host`);
  await host.goto('/'); await host.page.click('[data-act="play"]');
  const code = await host.page.locator('.code').first().getAttribute('data-code', { timeout: 15000 });
  const gs = [];
  for (let i = 0; i < 3; i++) {
    const g = await phone(browser, srv.base, `${label}-g${i + 1}`); await g.goto(`/?room=${code}`);
    await g.page.fill('[data-pin="name"]', `Guest${i + 1}`); await g.page.click('[data-pa="join"]');
    await g.page.locator('.pill', { hasText: `Room ${code}` }).waitFor({ timeout: 15000 }); gs.push(g);
  }
  await host.page.locator('.pchip').nth(3).waitFor();
  await next(host); await next(host); await next(host);
  await setLaps(host, laps, how);
  await host.page.click('.su [data-su="start"]');
  const all = [host, ...gs];
  for (const p of all) L.check(`${label}: ${p.name} reaches the cards`, await waitPhase(p, 'pass'));
  for (const p of all) { await hold(p); await sleep(100); }
  for (const p of [...gs, host]) { await p.page.click('.dock [data-pa="ready"], .dock [data-pa="begin"]'); await sleep(150); }
  L.check(`${label}: clues start`, await waitPhase(host, 'clues'));
  const seen = [];
  for (let i = 0; i < 60 && (await phase(host)) === 'clues'; i++) {
    if (reload && i === 1) { await host.page.reload({ waitUntil: 'domcontentloaded' }); await waitPhase(host, 'clues'); }
    const m = turns(await host.text()); if (m.length) seen.push(m);
    await host.page.click('[data-pa="clueDone"]'); await sleep(250);
  }
  L.check(`${label}: ${4 * laps} clue turns, then the vote`, seen.length === 4 * laps && seen.every((s) => s[1] === 4 * laps) && (await phase(host)) === 'vote', JSON.stringify(seen.at(-1)));
  for (const p of all) await p.close();
}

for (const laps of [1, 2, 5]) await onePhone(`one-adv-${laps}`, laps, 'adv');
await onePhone('one-quick', 1, 'quick');
await onePhone('one-reorder-round2', 1, 'adv', { reorder: true, round2: true });
await onePhone('one-reload', 1, 'adv', { reload: true });
await onePhone('one-saved', 1, 'adv', { save: true });
for (const laps of [1, 2, 5]) await ownPhones(`own-adv-${laps}`, laps, 'adv');
await ownPhones('own-quick', 1, 'quick');
await ownPhones('own-reload', 1, 'adv', { reload: true });

await browser.close(); srv.stop();
L.done();
