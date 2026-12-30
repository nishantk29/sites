// The safety net under Play, and a short note of the last start (owner report 2026-12-26: on their iPhone, Play did nothing
// until a reload, and no test browser showed it). Source of truth: packages/game-kit/trace.js; `npm run sync-kit` copies it
// to each template game's public/js/trace.js. play.js and the credits page import it.
//
// - After a tap on a home button, the next screen must be there and drawn within WAIT ms. If it is not, the page is loaded
//   again and the same button is pressed for the player, once. If that fails too, a message with a button says so.
//   Saved games are not touched.
// - What happened (the build, the button, how long the screen took, errors) is kept on this device only, and the credits
//   page shows it, so one screenshot says where a start stopped. Nothing is sent anywhere.
const WAIT = 2000, KEY = 'gk:start', AGAIN = 'gk:again';

const tidy = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
const words = (t) => tidy(t).slice(0, 140);

// One line for the credits page. Pure, so node can test it.
export function startLine(rec) {
  if (!rec?.button) return '';
  const s = (ms) => `${(ms / 1000).toFixed(1)} s`;
  return [`“${rec.button}” pressed${rec.again ? ' again after a reload' : ''}`,
    rec.screen == null ? 'the next screen did not show' : `next screen after ${s(rec.screen)}`,
    rec.frame == null ? 'nothing was drawn' : `drawn after ${s(rec.frame)}`,
    ...(rec.reloaded ? ['page loaded again'] : []), ...(rec.errors || []).map((e) => `error: ${e}`)].join(', ') + '.';
}

export function watchStart(win = globalThis, wait = WAIT) {
  const doc = win.document;
  const read = (store, key) => { try { return JSON.parse(win[store].getItem(key)); } catch { return null; } };
  const write = (store, key, v) => { try { if (v) win[store].setItem(key, JSON.stringify(v)); else win[store].removeItem(key); return true; } catch { return false; } };
  const home = () => doc.querySelector('.f-home__actions');
  // Everything a start can change: the screen, a sheet over it, the address, a message on the page, a field asking for a name.
  // Spaces are evened out: lines.js swaps one for a no-break space, which must not pass for a new screen.
  const look = () => [tidy(home()?.closest('.f-home')?.textContent), doc.querySelectorAll('.f-home [aria-busy=true], .f-home :disabled').length, doc.querySelectorAll('dialog[open]').length, win.location.href, doc.activeElement?.tagName === 'INPUT'].join('|');
  // Plain words and a button, on whatever screen is up. No second reload by itself, so it can't go round in circles.
  const sorry = () => {
    if (doc.getElementById('gk-stuck')) return;
    const p = doc.createElement('p'), b = doc.createElement('button'), at = home() || doc.querySelector('main');
    p.id = 'gk-stuck'; p.className = 'f-home__note'; p.setAttribute('role', 'alert');
    p.textContent = 'The game didn’t open. Load the page again; your saved game is safe.';
    b.type = 'button'; b.className = 'f-btn f-btn--secondary'; b.textContent = 'Load again';
    b.addEventListener('click', (e) => { e.stopPropagation(); win.location.reload(); });
    at?.prepend(p, b);
  };
  let rec = null;
  const note = () => write('localStorage', KEY, rec);
  const failed = (e) => {
    const msg = words(e.reason?.message ?? e.message ?? e.reason);
    if (!msg) return;
    if (!rec) rec = { errors: [] };
    if (rec.errors.length < 3 && !rec.errors.includes(msg)) rec.errors.push(msg);
    note();
  };
  win.addEventListener('error', failed);
  win.addEventListener('unhandledrejection', failed);

  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (!b || !home()?.contains(b) || b.previousElementSibling?.id === 'gk-stuck') return;
    const mine = rec = { at: Date.now(), button: words(b.querySelector('.f-home__continue-label')?.textContent ?? b.textContent), errors: [], screen: null, frame: null, again: !e.isTrusted };
    const before = look(), t0 = win.performance.now(), since = () => Math.round(win.performance.now() - t0);
    const press = { act: b.dataset.act || '', nth: [...home().querySelectorAll('button')].indexOf(b) };
    note();
    const check = () => {
      if (mine.screen == null && look() !== before) mine.screen = since();
      if (mine.screen == null) return;
      win.requestAnimationFrame(() => { mine.frame ??= since(); if (rec === mine) note(); });
    };
    const poll = win.setInterval(() => { check(); if (mine.frame != null) win.clearInterval(poll); }, 50);
    const stuck = () => mine.screen == null || mine.frame == null;
    const judge = (last) => {
      check();
      if (rec !== mine || !stuck()) { win.clearInterval(poll); return; }
      if (doc.visibilityState !== 'visible') { win.clearInterval(poll); return; } // a page nobody looks at draws nothing
      if (!last) { win.setTimeout(judge, 1500, true); return; } // a slow phone may only just be free: let it draw
      win.clearInterval(poll);
      // Never twice in a row, and never where the browser can't remember that it was done.
      if (mine.again || read('sessionStorage', AGAIN)?.at || !write('sessionStorage', AGAIN, { ...press, at: Date.now() })) { note(); sorry(); return; }
      mine.reloaded = true; note();
      win.location.reload();
    };
    win.setTimeout(judge, wait, false);
  }, true);

  // After such a reload: press the same button as soon as the home screen is back.
  const again = read('sessionStorage', AGAIN);
  if (again?.at) {
    write('sessionStorage', AGAIN, null);
    if (Date.now() - again.at < 15000) {
      let tries = 0;
      const t = win.setInterval(() => {
        const all = [...(home()?.querySelectorAll('button') || [])];
        // The first press may have saved a game, so the home screen may now offer Resume in the first place.
        const b = all.find((x) => x.dataset.act === 'resume') || all.find((x) => again.act && x.dataset.act === again.act) || all[again.nth];
        if (b || ++tries > 60) win.clearInterval(t);
        b?.click();
      }, 50);
    }
  }
}

// The credits page: which build this phone runs, and how the last start went.
export async function showCopy(box, win = globalThis) {
  let build = '', rec = null;
  // The offline copy is named after the build it came from.
  try { build = (await win.caches.keys()).map((k) => /[0-9a-f]{10}$/.exec(k)?.[0]).filter(Boolean).join(' and '); } catch { /* no copies here */ }
  try { rec = JSON.parse(win.localStorage.getItem(KEY)); } catch { /* storage refused */ }
  const add = (t) => { const p = win.document.createElement('p'); p.textContent = t; box.append(p); };
  add(build ? `Version ${build}.` : 'Loaded straight from the internet; no copy is kept on this device yet.');
  const line = startLine(rec) || (rec?.errors?.length ? `Error: ${rec.errors.join(', ')}.` : '');
  if (line) add(`Last start${rec.at ? `, ${new Date(rec.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}` : ''}: ${line}`);
  box.hidden = false;
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  const box = document.getElementById('this-copy');
  if (box) showCopy(box, window); else watchStart(window);
}
