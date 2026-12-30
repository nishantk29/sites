// The Game Night play helpers: one source for how every game saves, resumes, handles Back and offers the Host menu
// (docs/design-standard.md, "Play helpers"; Nishant, 2026-12-10). Source of truth: packages/game-kit/play.js.
// `npm run sync-kit` copies it to each template game's public/js/play.js; never edit a copy.
//
//   savedGame()   save after every move (localStorage, versioned, expires), so a reload or an accidental close loses nothing
//   resumeAction() the "Resume game" action for the home screen (homeHtml's primary slot) when a saved game exists
//   backStack()   in-game screens and open sheets add history entries, so Back goes to the previous screen or closes the
//                 sheet instead of leaving the game
//   guardLeave()  the home, Game Night and Feedback links ask first while a game is in progress
//   mountMenu()   the Host menu: one Menu button in the same place on every in-game screen, opening a sheet with only the
//                 items that fit the game (menuItems())
//   confirmSheet() the one confirm step, a kit sheet (<dialog>, so focus and Escape are the browser's own)
//
// Each game opts into the menu items that make sense for it; the matrix is in docs/design-standard.md.

// Hover and touch prefetch of same-origin pages. Importing it is enough: it wires itself up in a browser.
import './prefetch.js';
// The hidden Arsenal easter egg (type "coyg"); it wires itself up in a browser, like prefetch.
import './egg.js';
// The safety net under the home screen's buttons; it wires itself up in a browser too. Loaded on the side, so a phone that
// has this file and not that one (an older offline copy) still opens the game.
if (typeof document !== 'undefined') import('./trace.js').catch(() => {});

// ---- saving and resuming ----------------------------------------------------------------------------------------------

// localStorage, or null where the browser refuses it (private mode). The game still plays; it just can't resume.
export function safeStorage(win = globalThis) {
  try {
    const s = win.localStorage;
    s.setItem('gk:probe', '1');
    s.removeItem('gk:probe');
    return s;
  } catch {
    return null;
  }
}

// key: the game's short name. version: bump it when the saved shape changes, so an old save is dropped, not misread.
// A save older than maxAgeMs (12 hours, as rooms) is dropped too.
export function savedGame({ key, version = 1, storage = safeStorage(), maxAgeMs = 12 * 60 * 60 * 1000, now = () => Date.now() }) {
  if (!key) throw new Error('savedGame needs a key');
  const slot = `gk:${key}:save`;
  const clear = () => { try { storage?.removeItem(slot); } catch { /* storage blocked */ } };
  const load = () => {
    if (!storage) return null;
    let rec = null;
    try { rec = JSON.parse(storage.getItem(slot)); } catch { rec = null; }
    if (!rec || rec.v !== version || typeof rec.at !== 'number' || now() - rec.at > maxAgeMs || rec.state == null) {
      if (rec) clear();
      return null;
    }
    return rec.state;
  };
  const save = (state) => {
    if (!storage) return false;
    try { storage.setItem(slot, JSON.stringify({ v: version, at: now(), state })); return true; } catch { return false; }
  };
  return { save, load, clear, has: () => load() !== null };
}

// The home screen's Resume action (for homeHtml's primary slot), or null when there is nothing to resume.
// New game must call saved.clear() before it starts.
// The setup a game last started with (mode, seats, names), kept with no expiry so the setup step opens as "same as last
// time": one tap from Start to the table. Shape is the game's own; anything unreadable comes back as null.
export function lastSetup(key, storage = safeStorage()) {
  const k = `${key}:last-setup`;
  return {
    load: () => { try { const v = JSON.parse(storage?.getItem(k) || 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } },
    save: (v) => { try { storage?.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked: setup just starts fresh */ } },
  };
}

// Enter in any setup field starts the game (a phone keyboard's Go key does the same).
export function enterStarts(inputs, start) {
  for (const i of inputs) i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); start(); } });
}

export function resumeAction(saved, { label = 'Resume game', note = 'Pick up where you left off.' } = {}) {
  return saved.has() ? { label, act: 'resume', note } : null;
}

// ---- the next screen first ---------------------------------------------------------------------------------------------

// Resolves once the browser has drawn what is on the page now. A game whose picture takes a moment to build puts its screen
// up, awaits this, then builds: otherwise the old screen, with its Play button, stays up all that time and the tap looks
// dead. Never waits long, since a browser that draws nothing (a page in the background) sends no frame.
export const painted = (win = globalThis) => new Promise((resolve) => {
  win.requestAnimationFrame?.(() => win.setTimeout(resolve, 0));
  win.setTimeout(resolve, 300);
});

// ---- Back -------------------------------------------------------------------------------------------------------------

// Every in-game screen calls push(); every sheet calls layer(close). Back then closes the open sheet first, else goes to
// the previous screen: onBack(depth, screen) is called with where the player now is. depth 0 is the page the game was
// opened on; the game shows its home there (with Resume), so Back never strands a player on a blank page.
//
// Back is an extra: a browser that refuses history (an app's built-in browser, a locked-down frame) or never answers a step
// back must not hold up the game (owner report 2026-12-26: Play did nothing until a reload). So nothing here throws, an
// entry the browser refused is not counted, and a step back that gets no answer is given up after `patience` ms.
export function backStack({ win = globalThis, onBack = () => {}, patience = 600 } = {}) {
  const layers = [];
  const waiting = []; // our own history.go() calls, which also fire popstate: { to, resolve, late }
  let depth = 0;
  const add = (state) => {
    for (let i = waiting.length; i--;) if (waiting[i].late) waiting.splice(i, 1); // a step given up on is not coming any more
    try { win.history.pushState({ ...state, gk: depth + 1 }, ''); depth++; return true; } catch { return false; }
  };
  try { win.history.replaceState({ ...(win.history.state || {}), gk: 0 }, ''); } catch { /* history refused: play on without Back */ }
  win.addEventListener('popstate', (e) => {
    const to = e.state?.gk ?? 0;
    if (waiting.length) { depth = to; waiting.shift().resolve(); return; }
    if (layers.length) { depth = to; layers.pop()(); return; }
    const was = depth;
    depth = to;
    if (to < was) onBack(depth, e.state?.screen ?? null);
  });
  // Our own step back: resolves once the browser has moved, so the next pushState can't race it.
  const back = (n = 1) => new Promise((resolve) => {
    const step = { resolve, late: false };
    waiting.push(step);
    const giveUp = () => { if (!waiting.includes(step)) return; step.late = true; depth = win.history.state?.gk ?? 0; resolve(); }; // where the browser really is
    try { win.history.go(-n); } catch { giveUp(); return; }
    setTimeout(giveUp, patience);
  });
  return {
    push(screen) { add({ screen }); },
    // Opens a layer (a sheet). Returns release(): call it when the sheet closes by its own button, so the entry goes too.
    // release() resolves once the entry is gone.
    layer(close) {
      if (!add({ layer: true })) return () => Promise.resolve();
      layers.push(close);
      return () => {
        const i = layers.indexOf(close);
        if (i < 0) return Promise.resolve();
        layers.splice(i, 1);
        return back();
      };
    },
    // Back to the page the game was opened on (New game, End game), without calling onBack.
    reset() { const n = depth; layers.length = 0; return n > 0 ? back(n) : Promise.resolve(); },
    get depth() { return depth; },
  };
}

// ---- confirm ----------------------------------------------------------------------------------------------------------

// Nodes are built, never parsed from strings: game names and labels reach the page as text, and the games' tests forbid
// markup strings in anything they ship. attrs: { class, type, 'data-x', ... }; kids: nodes or strings.
export function node(doc, tag, attrs = {}, ...kids) {
  const el = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  el.append(...kids.filter((x) => x != null));
  return el;
}

// A kit sheet with one question and two buttons. Resolves true for ok, false for cancel, Escape or Back.
// stack: a backStack, so Back cancels. signal: an AbortSignal that cancels (the Host menu passes its own Back on).
export function confirmSheet({ title, body = '', ok = 'Yes', cancel = 'Cancel', danger = false, stack = null, signal = null, doc = globalThis.document }) {
  return new Promise((resolve) => {
    const d = doc.createElement('dialog');
    d.className = 'f-sheet f-confirm';
    d.setAttribute('aria-labelledby', 'f-confirm-title');
    d.append(node(doc, 'div', { class: 'f-sheet__head' }, node(doc, 'h2', { class: 'f-sheet__title', id: 'f-confirm-title' }, title)));
    if (body) d.append(node(doc, 'p', { class: 'f-text' }, body));
    d.append(node(doc, 'div', { class: 'f-confirm__actions' },
      node(doc, 'button', { class: `f-btn ${danger ? 'f-btn--danger' : 'f-btn--primary'}`, type: 'button', 'data-ok': true }, ok),
      node(doc, 'button', { class: 'f-btn f-btn--secondary', type: 'button', 'data-cancel': true }, cancel)));
    let done = false, release = null;
    const finish = async (yes) => {
      if (done) return;
      done = true;
      if (d.open) d.close();
      d.remove();
      if (release) await release();
      resolve(yes);
    };
    signal?.addEventListener('abort', () => finish(false));
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-ok]')) finish(true);
      else if (e.target.closest('[data-cancel]')) finish(false);
    });
    d.addEventListener('cancel', (e) => { e.preventDefault(); finish(false); });
    doc.body.append(d);
    d.showModal();
    if (stack) release = stack.layer(() => { release = null; finish(false); });
  });
}

// ---- leaving mid-game -------------------------------------------------------------------------------------------------

// The top bar's game logo goes to the game's HOME screen through the game's own router: goHome() (the game registers it),
// never a plain link to "/", which does nothing in a single-page app that is already at "/". While a game or room is in
// progress (inProgress()) it asks first: the Host "End the game for everyone?", a player "Leave this game?" (cancel is
// "Resume"). endForAll() (optional) runs after the Host confirms, before goHome. The Game Night link leaves to the hub
// with the same question. A click that opens a new tab loses nothing and passes. Without a goHome hook the logo
// reloads the page, so the game still lands on its home. saves: false when leaving loses the game (the question says so).
// A sheet that closes may be dropping its own history entry (history.back(), which lands a moment later). Going home before
// that lands would be undone by it, so wait for that popstate (or a short while) first.
const settleHistory = (win, ms = 150) => new Promise((resolve) => {
  const done = () => { win.removeEventListener?.('popstate', done); clearTimeout(t); resolve(); };
  const t = setTimeout(done, ms);
  win.addEventListener?.('popstate', () => setTimeout(done, 0), { once: true });
});

export function guardLeave({ inProgress = () => false, isHost = () => false, goHome = null, endForAll = null, saves = true, doc = globalThis.document, win = globalThis, confirm = confirmSheet }) {
  const ask = () => (isHost()
    ? confirm({ title: 'End the game for everyone?', body: 'Everyone playing is taken out of the game. This can’t be undone.', ok: 'End game', cancel: 'Resume', danger: true })
    : confirm({ title: 'Leave this game?', body: saves ? 'Your game is saved. Open it again to pick up where you left off.' : 'You will lose this game if you leave.', ok: 'Leave', cancel: 'Resume' }));
  doc.addEventListener('click', async (e) => {
    const a = e.target.closest?.('.f-header-home, .f-header-gn, .f-nav__home, .f-feedback');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    const logo = !a.classList.contains('f-header-gn') && !a.classList.contains('f-feedback');
    const playing = inProgress();
    if (!logo && !playing) return; // the Game Night link is a plain link when nothing is in progress
    e.preventDefault();
    if (playing) {
      if (!(await ask())) return;
      await settleHistory(win);
    }
    if (!logo) { win.location.href = a.href; return; }
    if (playing && isHost() && endForAll) await endForAll();
    if (goHome) {
      await goHome();
      // A path or query left over from the room (?room=CODE) goes; a hash route is the game's own to settle (goHome sets it).
      if (win.location.pathname !== '/' || win.location.search) { try { win.history.replaceState(win.history.state, '', '/' + win.location.hash); } catch { /* history refused: the old address stays */ } }
      win.scrollTo?.(0, 0);
    } else if (win.location.pathname === '/' && !win.location.hash) win.location.reload();
    else win.location.href = '/';
  }, true);
}

// ---- the Host menu ----------------------------------------------------------------------------------------------------

// The standard items, in this order. Games choose which apply (see the matrix in docs/design-standard.md).
export const MENU = {
  home: { label: 'Game home', hint: 'Back to the game’s home page' },
  settings: { label: 'Settings', hint: 'Changes apply from the next round' },
  newRound: { label: 'New round', hint: 'Same players' },
  help: { label: 'How to play', hint: '' },
  end: { label: 'End game', hint: '', danger: true },
};

// config: { items: ['home', 'settings', 'newRound', 'help', 'end'], labels: { newRound: 'Play again' }, hints: {},
//           confirm: { end: { body: '…' } } to reword a confirm step,
//           extra: [{ id, label, hint, all?, confirm? }], room: true when players use their own phones (the Host runs the game) }
// ctx: { host, inProgress, roundOver }. Returns [{ id, label, hint, danger, confirm }]: only items that do something now.
export function menuItems(config, ctx = {}) {
  const items = config.items || [];
  for (const id of items) if (!MENU[id]) throw new Error(`unknown menu item "${id}"`);
  const { host = true, inProgress = false, roundOver = true } = ctx;
  const ownPhone = !!config.room && !host; // a player on their own phone, not the Host: Home and help only
  const show = (id) => {
    if (ownPhone) return id === 'home' || id === 'help';
    if (id === 'newRound') return roundOver;
    return true;
  };
  const make = (id, def, extra = {}) => ({
    id, label: config.labels?.[id] || def.label, hint: config.hints?.[id] ?? def.hint, danger: !!def.danger,
    confirm: id === 'end' || (id === 'home' && inProgress), ...extra,
  });
  const list = items.filter((id) => id !== 'end' && show(id)).map((id) => make(id, MENU[id]));
  // extras are the Host's, unless the game marks one `all` (a room's player list and Leave game are for every phone)
  for (const x of config.extra || []) if (!ownPhone || x.all) list.push({ id: x.id, label: x.label, hint: x.hint || '', danger: false, confirm: !!x.confirm });
  if (items.includes('end') && show('end')) list.push(make('end', MENU.end));
  return list;
}

export const menuButton = (doc = globalThis.document) => node(doc, 'button', { class: 'f-btn f-btn--secondary f-menu-btn', type: 'button', 'aria-haspopup': 'dialog' }, 'Menu');

// The sheet's content: a head with a Close button, then one kit button per item.
export function menuView(list, { title = 'Menu', doc = globalThis.document } = {}) {
  const row = (i) => node(doc, 'li', {}, node(doc, 'button', { class: `f-btn ${i.danger ? 'f-btn--danger' : 'f-btn--secondary'} f-menu__item`, type: 'button', 'data-menu': i.id },
    node(doc, 'span', { class: 'f-menu__label' }, i.label), i.hint ? node(doc, 'span', { class: 'f-menu__hint' }, i.hint) : null));
  return [
    node(doc, 'div', { class: 'f-sheet__head' }, node(doc, 'h2', { class: 'f-sheet__title', id: 'f-menu-title' }, title),
      node(doc, 'button', { class: 'f-sheet__close', type: 'button', 'data-menu-close': true, 'aria-label': 'Close the menu' }, 'Close')),
    node(doc, 'ul', { class: 'f-menu__list' }, ...list.map(row)),
  ];
}

const CONFIRM = {
  home: { title: 'Leave this game?', body: 'Your game is saved. Open it again to pick up where you left off.', ok: 'Leave', cancel: 'Keep playing' },
  end: { title: 'End the game?', body: 'Scores are kept on the final screen. This can’t be undone.', ok: 'End game', cancel: 'Keep playing', danger: true },
};

// One menu sheet per page. Online games redraw on every message from the room, so mountMenu is called again and again:
// it keeps the one sheet (and leaves it open if it is open), and only moves the Menu button and the handlers.
const MENUS = new WeakMap();
// A browser without popovers throws on the selector itself; there the header menu is never "open".
const popped = (nav) => { try { return !!nav?.matches(':popover-open'); } catch { return false; } };

// Puts the Menu button into `mount` (the play bar, top right of every in-game screen) and opens the sheet on tap.
// on: { home, settings, newRound, help, end, <extra id> }: what each item does. home defaults to the game's home page
// and help to /help. ctx() is read each time the menu opens, so the items follow the game.
export function mountMenu({ mount, config, ctx = () => ({}), on = {}, stack = null, doc = globalThis.document, win = globalThis, confirm = confirmSheet }) {
  let rec = MENUS.get(doc);
  if (rec && !rec.d.isConnected) rec = null;
  if (rec) rec.ac.abort();
  else {
    const d = doc.createElement('dialog');
    d.className = 'f-sheet f-menu';
    d.setAttribute('aria-labelledby', 'f-menu-title');
    doc.body.append(d);
    // release: the history entry the open menu holds. asking: aborts the confirm step that follows a pick.
    rec = { d, release: null, asking: null, button: null };
    MENUS.set(doc, rec);
  }
  rec.ac = new AbortController();
  const { d } = rec, { signal } = rec.ac;
  // With the one-row header (its button opens #f-nav), the game's own choices go at the top of that menu and there is no
  // second Menu button (owner ask 2026-12-22). Without it, the play bar keeps its own Menu button and sheet.
  const nav = doc.getElementById?.('f-nav') ?? null;
  const button = nav ? doc.querySelector('.f-nav-btn') : menuButton(doc);
  rec.button = button;
  if (!nav) mount.append(button);
  const run = {
    home: () => { win.location.href = '/'; },
    help: () => { win.location.href = '/help'; },
    ...on,
  };
  // The menu holds one history entry from open until its action is settled, so Back closes the menu, or cancels the
  // confirm step that follows it, and never leaves the game.
  const letGo = async () => { const r = rec.release; rec.release = null; if (r) await r(); };
  // The header menu already has Home, the family link, light/dark and help, so the game adds only what is its own.
  const own = () => menuItems(config, ctx()).filter((i) => !nav || (i.id !== 'home' && i.id !== 'help'));
  const fillNav = () => {
    nav.querySelector('.f-nav__game')?.remove();
    const list = mount.isConnected ? own() : []; // a screen without a play bar (the game's home) has no game choices
    if (!list.length) return;
    const row = (i) => node(doc, 'button', { class: `f-nav__item${i.danger ? ' f-nav__item--danger' : ''}`, type: 'button', 'data-menu': i.id },
      node(doc, 'span', { class: 'f-menu__label' }, i.label), i.hint ? node(doc, 'span', { class: 'f-menu__hint' }, i.hint) : null);
    nav.prepend(node(doc, 'div', { class: 'f-nav__game' }, ...list.map(row)));
  };
  const open = () => {
    if (nav) { nav.showPopover(); return; }
    d.replaceChildren(...menuView(menuItems(config, ctx()), { doc }));
    d.showModal();
    if (stack) rec.release = stack.layer(() => { rec.release = null; if (d.open) d.close(); rec.asking?.abort(); rec.button.focus(); });
  };
  const close = async () => { if (popped(nav)) nav.hidePopover(); if (d.open) d.close(); await letGo(); rec.button.focus(); };
  if (nav) {
    nav.addEventListener('beforetoggle', (e) => { if (e.newState === 'open') fillNav(); }, { signal });
    // The header's own button opens the popover, so open() never runs: hold the history entry here, so Back closes the menu
    // instead of leaving the game. A pick keeps the entry until its action is settled (see the click handler); every other
    // close (light dismiss, Escape, the menu's own close) lets it go.
    nav.addEventListener('toggle', (e) => {
      if (e.newState === 'open') {
        if (stack && !rec.release) rec.release = stack.layer(() => { rec.release = null; if (popped(nav)) nav.hidePopover(); rec.button.focus(); });
      } else if (!rec.picking) letGo();
    }, { signal });
    if (popped(nav)) fillNav();
  }
  else button.addEventListener('click', open, { signal });
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(); }, { signal });
  (nav || d).addEventListener('click', async (e) => {
    if (e.target.closest('[data-menu-close]')) return close();
    const pick = e.target.closest('[data-menu]');
    if (!pick) return;
    const item = menuItems(config, ctx()).find((i) => i.id === pick.dataset.menu);
    rec.picking = true; // the menu's history entry stays until the pick is settled
    if (popped(nav)) nav.hidePopover();
    if (d.open) d.close();
    let go = !!(item && run[item.id]);
    if (go && item.confirm) {
      rec.asking = new AbortController();
      go = await confirm({ ...(CONFIRM[item.id] || { title: `${item.label}?`, ok: item.label, cancel: 'Cancel' }), ...config.confirm?.[item.id], signal: rec.asking.signal, doc });
      rec.asking = null;
    }
    rec.picking = false;
    await letGo();
    if (go) run[item.id](); else rec.button.focus();
  }, { signal });
  return { open, close, button, dialog: d, get isOpen() { return d.open; } };
}

// ---- the Settings sheet -----------------------------------------------------------------------------------------------

// A kit sheet holding the game's own settings controls, so Settings in the Host menu never leaves the game and never
// shows the setup screen. body: nodes (or a function that returns them, called each time the sheet opens, so a redraw
// from the room can refill it). Resolves when it closes (Done, Close, Escape or Back). stack: a backStack, so Back closes it.
export function settingsSheet({ title = 'Settings', note = '', body, done = 'Done', stack = null, doc = globalThis.document }) {
  let refill = () => {};
  const closed = new Promise((resolve) => {
    const d = doc.createElement('dialog');
    d.className = 'f-sheet f-settings';
    d.setAttribute('aria-labelledby', 'f-settings-title');
    const fill = () => {
      const kids = typeof body === 'function' ? body() : body;
      d.replaceChildren(...[
        node(doc, 'div', { class: 'f-sheet__head' }, node(doc, 'h2', { class: 'f-sheet__title', id: 'f-settings-title' }, title),
          node(doc, 'button', { class: 'f-sheet__close', type: 'button', 'data-settings-close': true, 'aria-label': 'Close settings' }, 'Close')),
        note ? node(doc, 'p', { class: 'f-text' }, note) : null,
        node(doc, 'div', { class: 'f-settings__body' }, ...[].concat(kids)),
        node(doc, 'div', { class: 'f-confirm__actions' }, node(doc, 'button', { class: 'f-btn f-btn--primary', type: 'button', 'data-settings-close': true }, done))].filter(Boolean));
    };
    fill();
    let finished = false, release = null;
    const finish = async () => {
      if (finished) return;
      finished = true;
      if (d.open) d.close();
      d.remove();
      if (release) await release();
      resolve();
    };
    d.addEventListener('click', (e) => { if (e.target.closest('[data-settings-close]')) finish(); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); finish(); });
    doc.body.append(d);
    d.showModal();
    if (stack) release = stack.layer(() => { release = null; finish(); });
    refill = fill;
  });
  closed.refill = () => refill(); // a room redraw calls this while the sheet is open, so it shows the settings as they now are
  return closed;
}
