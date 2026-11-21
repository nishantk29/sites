// E2E (browser, Chromium): the Play tooltip. Desktop 1280 (fine pointer) and phone 390 (touch), with and without
// reduced motion: keyboard focus on Play shows the one shared tooltip with the same words as its aria-label, Escape
// hides it (and only the next Escape closes the sheet), Play is at least 44px, reduced motion has no transform
// transition, mouse hover shows it only on fine pointers, and a tap on the phone never shows it or waits on it.
// Run: node test/e2e/play-tooltip.e2e.mjs                 (starts wrangler dev from this repo)
//      BASE=https://gamenight.hatethespurs.com node test/e2e/play-tooltip.e2e.mjs   (live, read-only)
import { fileURLToPath } from 'node:url';
import { ledger, server, launch, phone, checkPhones } from './phones.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const L = ledger('hub Play tooltip e2e');
const srv = await server(ROOT);
const browser = await launch();
const all = [];
const T = { timeout: 8000 };
try {
  for (const device of ['d1280', 'p390']) for (const motion of ['reduce', 'no-preference']) {
    const id = `${device}/${motion}`;
    const p = await phone(browser, srv.base, id, device); all.push(p);
    const pg = p.page;
    await pg.emulateMedia({ reducedMotion: motion });
    await pg.goto(srv.base + '/', { waitUntil: 'load' });
    const card = pg.locator('#games a.card').first();
    await card.waitFor(T);
    await card.click();
    await pg.locator('#sheet').waitFor({ state: 'visible', ...T });
    await pg.waitForTimeout(500); // let the sheet settle where it rests
    const tip = pg.locator('#tip');
    const tipOn = () => tip.isVisible();

    for (let i = 0; i < 4 && !(await pg.evaluate(() => document.activeElement?.id === 'go')); i += 1) await pg.keyboard.press('Tab');
    const st = await pg.evaluate(() => {
      const go = document.getElementById('go'), t = document.getElementById('tip');
      return { focused: document.activeElement === go, fv: go.matches(':focus-visible'), label: go.getAttribute('aria-label'),
        desc: go.getAttribute('aria-describedby'), text: t.textContent, role: t.getAttribute('role'),
        tips: document.querySelectorAll('[role=tooltip]').length, inSheet: !!t.closest('#sheet') };
    });
    L.check(`${id}: Tab reaches Play with a visible focus ring`, st.focused && st.fv, JSON.stringify(st));
    L.check(`${id}: keyboard focus shows the tooltip`, await tipOn());
    L.check(`${id}: the tooltip says what aria-label says ("${st.label}")`, /^Play \S/.test(st.label) && st.text === st.label, st.text);
    L.check(`${id}: one shared role=tooltip outside the sheet, wired by aria-describedby`, st.role === 'tooltip' && st.tips === 1 && !st.inSheet && st.desc === 'tip', JSON.stringify(st));
    const tb = await tip.boundingBox(), gb = await pg.locator('#go').boundingBox();
    L.check(`${id}: the tooltip sits above Play, inside the window`, tb && gb && tb.y + tb.height <= gb.y && tb.x >= 0 && tb.x + tb.width <= p.page.viewportSize().width, JSON.stringify({ tb, gb }));
    L.check(`${id}: Play is at least 44x44`, gb.width >= 44 && gb.height >= 44, JSON.stringify(gb));

    if (motion === 'reduce') {
      const tr = await pg.evaluate(() => [document.getElementById('go'), document.getElementById('tip')].map((el) => {
        const cs = getComputedStyle(el), props = cs.transitionProperty.split(','), durs = cs.transitionDuration.split(',');
        return props.map((pr, i) => [pr.trim(), parseFloat(durs[i % durs.length])]).filter(([pr, d]) => d > 0 && /transform|all/.test(pr));
      }).flat());
      L.check(`${id}: reduced motion has no transform transition on Play or the tooltip`, tr.length === 0, JSON.stringify(tr));
      const tipDur = await tip.evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
      L.check(`${id}: reduced motion shows the tooltip at once (no fade)`, tipDur === 0, String(tipDur));
    }

    await pg.keyboard.press('Escape');
    L.check(`${id}: Escape hides the tooltip`, !(await tipOn()));
    L.check(`${id}: ... and leaves the sheet open`, await pg.locator('#sheet').isVisible());

    if (device === 'd1280') {
      await pg.locator('#grab').focus();
      await pg.locator('#go').hover();
      L.check(`${id}: mouse hover shows the tooltip on a fine pointer`, await tipOn());
      if (motion === 'no-preference') L.check(`${id}: hover lifts Play (transform only)`, await pg.locator('#go').evaluate((el) => getComputedStyle(el).transform !== 'none'));
      await pg.mouse.move(5, 5);
      L.check(`${id}: moving the mouse away hides it`, !(await tipOn()));
      await pg.keyboard.press('Escape');
      L.check(`${id}: with no tooltip up, Escape still closes the sheet`, await pg.locator('#sheet').waitFor({ state: 'hidden', ...T }).then(() => true, () => false));
    } else {
      await pg.locator('#grab').focus();
      await pg.locator('#go').hover();
      L.check(`${id}: hover never shows the tooltip on a touch screen`, !(await tipOn()));
      // a tap goes straight to the game (handoff fade only) and never flashes the tooltip
      let seen = false;
      await pg.exposeFunction('__tipSeen', () => { seen = true; });
      await tip.evaluate((el) => new MutationObserver(() => { if (el.classList.contains('on')) window.__tipSeen(); }).observe(el, { attributes: true }));
      const href = await pg.locator('#go').getAttribute('href');
      // the game itself is stubbed (prefetches get an empty body of the right type); the time to the URL commit is measured
      const stub = { document: ['text/html', '<title>game</title>'], script: ['text/javascript', ''], stylesheet: ['text/css', ''] };
      await pg.route((u) => u.href.startsWith(href), (r) => {
        const s = stub[r.request().resourceType()];
        return s ? r.fulfill({ contentType: s[0], body: s[1] }) : r.fulfill({ status: 204 });
      });
      const gb2 = await pg.locator('#go').boundingBox();
      const t0 = Date.now();
      await pg.touchscreen.tap(gb2.x + gb2.width / 2, gb2.y + gb2.height / 2);
      const navAt = await pg.waitForURL((u) => u.href.startsWith(href), { waitUntil: 'commit', ...T }).then(() => Date.now(), () => 0);
      L.check(`${id}: a tap on Play never shows the tooltip`, !seen);
      L.check(`${id}: ... and the game loads within the 300ms handoff (+ slack)`, navAt > 0 && navAt - t0 < 700, `${navAt ? navAt - t0 : 'none'}ms`);
      await pg.goto(srv.base + '/', { waitUntil: 'load' }); // back on the hub for the error sweep
    }
  }
  await checkPhones(L, all, 'after the tooltip checks');
} catch (e) {
  L.check('suite ran to the end', false, String(e && e.message || e).split('\n')[0]);
} finally {
  await browser.close(); srv.stop(); L.done();
}
