// Presses the first button (Play) of the games that once stayed put after it on an iPhone, in Safari on the iPhone
// simulator: on a first visit, and on a return visit with the saved copy in place (nightly: .github/workflows/ios-safari.yml).
// The tap is WebDriver's, not a finger, the simulator is not a phone, and a return visit moments later is not one days later.
//   node scripts/ios-play.mjs [--out DIR] [game...]     with safaridriver listening on port 4444
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { call, SESSION } from './ios-safari.mjs';
import { liveHost } from './layout-ci.mjs';

export const GAMES = ['property-deal', 'lines-down', 'beeswax', 'on-the-hour', 'wards', 'early-round', 'right-of-way'];
const ELEMENT = 'element-6066-11e4-a52e-4f735466cecf';

// The control: a plain button of our own, tapped the same way. If it gets no click either, the tap is at fault, not the game.
const CONTROL = `const b = document.createElement('button'); b.id = 'ios-control'; b.textContent = 'control';
  b.style.cssText = 'position:fixed;left:20px;top:40%;width:200px;height:60px;z-index:2147483647';
  window.__control = false; b.addEventListener('click', () => { window.__control = true; }); document.body.append(b); return b;`;

// Run in the page. The mark is lost if the page loads again, which is what the game's safety net does when Play sticks.
const ARM = `window.__errors = []; addEventListener('error', (e) => window.__errors.push(e.message));
  addEventListener('unhandledrejection', (e) => window.__errors.push(String(e.reason)));
  window.__before = document.querySelector('main')?.innerText || '';
  window.__heard = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'touchend', 'touchcancel', 'click']) addEventListener(t, (e) => window.__heard.push(t + ' on ' + (e.target.innerText || e.target.tagName).trim().slice(0, 30)), true);
  return [...document.querySelectorAll('.f-home__actions button, .f-home__actions a')].find((e) => e.checkVisibility()) || null;`;
const AFTER = `return { heard: window.__heard || [], reloaded: window.__before === undefined, same: (document.querySelector('main')?.innerText || '') === window.__before,
  dialog: !!document.querySelector('dialog[open]'), stuck: !!document.querySelector('#gk-stuck'), errors: window.__errors || [] };`;
const VISIT = `return { saved: !!navigator.serviceWorker?.controller, automation: navigator.webdriver };`;

export function verdict(after) {
  if (after.control === false) return 'not tested: a plain button got no click from the simulator either';
  // No click in the page means the simulator never delivered the tap, which says nothing about the game.
  if (!after.reloaded && !after.heard.length) return 'not tested: the tap never reached the page';
  if (after.stuck) return 'stuck: the game gave up and shows "Load again"';
  if (after.reloaded) return 'stuck: the page had to load itself again';
  if (after.same && !after.dialog) return 'stuck: nothing changed after Play';
  if (after.errors.length) return `script error: ${after.errors[0]}`;
  return '';
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const actions = (at, pointerType, el) => call('POST', `${at}/actions`, { actions: [{ type: 'pointer', id: pointerType, parameters: { pointerType }, actions: [
  { type: 'pointerMove', duration: 0, origin: el, x: 0, y: 0 }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 80 }, { type: 'pointerUp', button: 0 }] }] });
export const TAPS = {
  'element click': (at, el) => call('POST', `${at}/element/${el[ELEMENT]}/click`, {}),
  'touch action': (at, el) => actions(at, 'touch', el),
  'mouse action': (at, el) => actions(at, 'mouse', el),
};

async function main(args) {
  const i = args.indexOf('--out');
  const out = path.resolve(i < 0 ? 'ios-play' : args.splice(i, 2)[1]);
  fs.mkdirSync(out, { recursive: true });
  let failed = 0;
  for (const game of args.length ? args : GAMES) {
    const url = `https://${liveHost(`games/${game}`)}/`;
    const { sessionId } = await call('POST', '/session', SESSION);
    const at = `/session/${sessionId}`;
    const run = (script) => call('POST', `${at}/execute/sync`, { script, args: [] });
    try {
      for (const visit of ['first visit', 'return visit']) {
        await call('POST', `${at}/url`, { url });
        await wait(10000); // long enough for the saved copy to be made
        if (visit === 'return visit') {
          await run('localStorage.clear(); sessionStorage.clear();'); // no game to resume, so Play again
          await call('POST', `${at}/refresh`, {});
          await wait(5000);
        }
        const { saved } = await run(VISIT);
        // Find a way of tapping that this simulator completes, on a button of our own, before blaming a game.
        let tap = null;
        for (const [name, way] of Object.entries(TAPS)) {
          const plain = await run(CONTROL);
          await way(at, plain);
          await wait(2000);
          if (await run("const ok = window.__control; document.querySelector('#ios-control')?.remove(); return ok;")) { tap = way; console.log(`     control button clicked by ${name}`); break; }
        }
        const control = !!tap;
        if (!tap) console.log('     control button clicked: by no way of tapping');
        const button = await run(ARM);
        let why = 'no Play button on the home screen';
        if (button) {
          await (tap || TAPS['element click'])(at, button);
          await wait(7000); // the safety net acts at 3.5 s
          const after = await run(AFTER);
          console.log(`     heard: ${after.heard.join(', ') || 'nothing'}`);
          why = verdict({ ...after, control });
          // Does the game move when the click arrives without a finger? Tells a dead handler from a lost tap.
          if (why) console.log(`     by script instead: ${verdict({ ...(await run("document.querySelector('.f-home__actions button, .f-home__actions a')?.click();").then(() => wait(5000)).then(() => run(AFTER))), heard: ['script'] }) || 'moves on'}`);
        }
        fs.writeFileSync(path.join(out, `${game}-${visit.replace(' ', '-')}.png`), Buffer.from(await call('GET', `${at}/screenshot`), 'base64'));
        const note = visit === 'return visit' && !saved ? ' (no saved copy was in place, so the return visit is not proven)' : '';
        console.log(`${why ? 'FAIL' : 'ok  '} ${game}, ${visit}${note}${why ? `\n::error title=iPhone Play ${game}::${visit}: ${why}` : ''}`);
        if (why) failed += 1;
      }
    } catch (e) {
      failed += 1;
      console.log(`FAIL ${game}\n::error title=iPhone Play ${game}::${e.message.split('\n')[0]}`);
    } finally { await call('DELETE', at).catch(() => {}); }
  }
  return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
