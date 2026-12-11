// A Host and 3 phones in one room through the standard lobby, then a round with laps set to 1 (cheap: counts the clue turns).
// Asserts: the Host starts from the lobby, every phone reaches the cards, each card face is empty until held, the Odd Card sees
// the odd text and the others the same word, one lap is 4 clue turns then the vote, no console errors, no sideways scroll.
//   node test/e2e/multi-phone.e2e.mjs   (starts wrangler dev --local itself; BASE=... uses a running Worker; CHROME=<browser binary>)
import { server, launch, phone, ledger, checkPhones } from './phones.mjs';

const L = ledger('odd card multi-phone e2e');
const ODD = 'You are the Odd Card';
const srv = await server(new URL('../..', import.meta.url).pathname);
const browser = await launch();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const phase = (p) => p.page.locator('main[data-phase]').first().getAttribute('data-phase').catch(() => null);
const waitPhase = async (p, ph, t = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < t) { if ((await phase(p)) === ph) return true; await sleep(100); } return false; };
const html = (p) => p.page.evaluate(() => document.documentElement.outerHTML);
const faceEmpty = (h) => !/class="hc-front"[^>]*>\s*[^<\s]/.test(h);
const wordOf = (t) => (t.match(/^Category: .+? (\S.*?) Let go to hide it\.$/) || [])[1] || t;
const turns = (txt) => (txt.match(/Clue (\d+) of (\d+)/) || []).slice(1).map(Number);
async function holdRead(p, key = 'me', ms = 450) {
  const card = p.page.locator(`.holdcard[data-hold="${key}"]`);
  let b = null;
  for (let i = 0; i < 5 && !b; i++) { if (i) await sleep(100); await card.waitFor({ state: 'visible', timeout: 8000 }); b = await card.boundingBox(); }
  await p.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.page.mouse.down(); await sleep(ms);
  const front = await p.page.locator(`.holdcard[data-hold="${key}"] .hc-front`).innerText();
  await p.page.mouse.up(); await sleep(60);
  return front.replace(/\s+/g, ' ').trim();
}

const all = [];
try {
  const host = await phone(browser, srv.base, 'host'); all.push(host);
  await host.goto('/');
  await host.page.getByRole('button', { name: 'Host a game' }).first().click();
  await host.page.locator('#rm-host-name').fill('Asha'); await host.page.keyboard.press('Enter');
  await host.page.locator('.rm-big').first().waitFor({ timeout: 15000 });
  const code = (await host.page.locator('.rm-big').first().innerText()).trim();
  L.check('room code is 6 letters', /^[A-Z]{6}$/.test(code), code);
  for (let i = 0; i < 3; i++) {
    const g = await phone(browser, srv.base, `guest${i + 1}`); all.push(g);
    await g.goto(`/?room=${code}`);
    await g.page.locator('#rm-join-name').fill(`Guest${i + 1}`); await g.page.keyboard.press('Enter');
    await g.page.locator('.rm-qr').first().waitFor({ timeout: 15000 });
  }
  await host.page.locator('.rm-player').nth(3).waitFor({ timeout: 10000 });
  // one lap: the lobby's laps stepper, from 2 down to 1
  await host.page.locator('[data-pa="lminus"]').click(); await sleep(400);
  L.check('the Host sets 1 lap in the lobby', /1 lap\b/.test(await host.page.locator('.f-stepper__value').first().innerText()));
  await checkPhones(L, all, 'lobby');
  await host.page.getByRole('button', { name: 'Start game', exact: true }).click();
  for (const p of all) L.check(`${p.name} reaches the card screen`, await waitPhase(p, 'pass'));

  const secret = {};
  for (const p of all) { const idle = await html(p); secret[p.name] = await holdRead(p); L.check(`${p.name}: card face is empty when not held`, faceEmpty(idle)); }
  const oddOnes = all.filter((p) => secret[p.name].includes(ODD));
  L.check('exactly one phone shows the Odd Card text', oddOnes.length === 1, JSON.stringify(secret));
  const holders = all.filter((p) => !secret[p.name].includes(ODD));
  const W = wordOf(secret[holders[0].name]);
  L.check('every Word Holder sees the same word', holders.every((p) => wordOf(secret[p.name]) === W), W);
  L.check('the Odd Card phone shows the category but not the word', secret[oddOnes[0].name].startsWith('Category:') && !secret[oddOnes[0].name].includes(W));
  for (const p of all) { const h = await html(p); L.check(`${p.name}: no secret in the DOM while not held`, !h.includes(W) && !h.includes(ODD)); }

  for (const p of [...all.slice(1), host]) { await p.page.click('.dock [data-pa="ready"], .dock [data-pa="begin"]'); await sleep(120); }
  for (const p of all) L.check(`${p.name} reaches clues`, await waitPhase(p, 'clues'));
  const seen = [];
  for (let i = 0; i < 30 && (await phase(host)) === 'clues'; i++) {
    const m = turns(await host.page.locator('main').innerText()); if (m.length) seen.push(m);
    await host.page.click('[data-pa="clueDone"]'); await sleep(250);
  }
  L.check('1 lap is 4 clue turns, then the vote', seen.length === 4 && seen.every((s) => s[1] === 4) && (await phase(host)) === 'vote', JSON.stringify(seen.at(-1)));
  // a reload mid-round brings a phone back to the same room
  const re = all[2];
  await re.page.reload({ waitUntil: 'domcontentloaded' });
  L.check('a reloaded phone rejoins the room', await waitPhase(re, 'vote'));
  await checkPhones(L, all, 'play');
} catch (e) {
  L.check('suite ran to the end', false, String(e && e.message || e).split('\n')[0]);
} finally {
  for (const p of all) await p.close().catch(() => {});
  await browser.close(); srv.stop(); L.done();
}
