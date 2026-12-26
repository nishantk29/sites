// The play helpers (packages/game-kit/play.js): saving and resuming, Back, and the Host menu. No browser: a tiny
// in-memory storage and history stand in for the browser's.
import assert from 'node:assert/strict';
import test from 'node:test';
import { savedGame, resumeAction, backStack, guardLeave, menuItems, menuView, menuButton, mountMenu, lastSetup, enterStarts, painted } from './play.js';

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };

test('savedGame: saves after a move, loads it back after a reload, and New game clears it', () => {
  const storage = memory();
  let t = 1000;
  const saved = savedGame({ key: 'two-truths', version: 2, storage, now: () => t });
  assert.equal(saved.load(), null);
  assert.equal(resumeAction(saved), null, 'no Resume without a saved game');
  saved.save({ screen: 'play', round: 3, scores: { Ana: 2 } });
  const reloaded = savedGame({ key: 'two-truths', version: 2, storage, now: () => t });
  assert.deepEqual(reloaded.load(), { screen: 'play', round: 3, scores: { Ana: 2 } });
  assert.deepEqual(resumeAction(reloaded), { label: 'Resume game', act: 'resume', note: 'Pick up where you left off.' });
  reloaded.clear();
  assert.equal(saved.load(), null);
});

test('savedGame: an old version, an expired save or a broken one is dropped, and blocked storage still plays', () => {
  const storage = memory();
  let t = 0;
  savedGame({ key: 'g', version: 1, storage, now: () => t }).save({ a: 1 });
  assert.equal(savedGame({ key: 'g', version: 2, storage, now: () => t }).load(), null, 'a save from an older version');
  assert.equal(storage.m.size, 0, 'and it is removed');
  const s = savedGame({ key: 'g', storage, now: () => t, maxAgeMs: 100 });
  s.save({ a: 1 }); t = 101;
  assert.equal(s.load(), null, 'older than maxAgeMs');
  storage.setItem('gk:g:save', '{not json');
  assert.equal(s.load(), null);
  const none = savedGame({ key: 'g', storage: null });
  assert.equal(none.save({ a: 1 }), false);
  assert.equal(none.load(), null);
});

// A browser history in miniature: pushState, replaceState and go(), with popstate fired after the move as browsers do.
function fakeWindow() {
  const entries = [{ state: null }];
  let at = 0;
  const listeners = [];
  const win = {
    history: {
      get state() { return entries[at].state; },
      pushState(state) { entries.length = at + 1; entries.push({ state }); at++; },
      replaceState(state) { entries[at] = { state }; },
      go(n) { at = Math.max(0, Math.min(entries.length - 1, at + n)); queueMicrotask(() => listeners.forEach((f) => f({ state: entries[at].state }))); },
      back() { this.go(-1); },
    },
    addEventListener(type, f) { if (type === 'popstate') listeners.push(f); },
    get at() { return at; },
  };
  return win;
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test('backStack: Back goes to the previous in-game screen, not out of the game', async () => {
  const win = fakeWindow();
  const seen = [];
  const stack = backStack({ win, onBack: (depth, screen) => seen.push([depth, screen]) });
  stack.push('setup'); stack.push('play'); stack.push('vote');
  win.history.back(); await tick();
  assert.deepEqual(seen, [[2, 'play']]);
  win.history.back(); await tick();
  assert.deepEqual(seen.at(-1), [1, 'setup']);
  assert.equal(win.at, 1, 'still inside the game');
});

test('backStack: a browser that refuses history, or never answers a step back, never holds up the game', async () => {
  const refuse = () => { throw new Error('refused'); };
  const shut = backStack({ win: { history: { state: null, pushState: refuse, replaceState: refuse, go: refuse }, addEventListener() {} } });
  shut.push('play');
  assert.equal(shut.depth, 0, 'an entry that was refused is not counted');
  await shut.layer(() => {})();
  await shut.reset();

  const win = fakeWindow(), seen = [];
  const stack = backStack({ win, patience: 5, onBack: (d) => seen.push(d) });
  const go = win.history.go;
  win.history.go = () => {}; // silent: no popstate ever
  stack.push('play');
  await stack.reset(); // resolves all the same
  win.history.go = go;
  stack.push('levels');
  win.history.go(-1); await tick();
  assert.equal(seen.length, 1, 'the next real Back still works');
});

test('backStack: Back closes an open sheet first; closing it by its button removes its entry', async () => {
  const win = fakeWindow();
  const seen = [];
  const stack = backStack({ win, onBack: (d) => seen.push(d) });
  stack.push('play');
  let closed = 0;
  stack.layer(() => closed++);
  win.history.back(); await tick();
  assert.equal(closed, 1, 'Back closed the sheet');
  assert.deepEqual(seen, [], 'and did not change screen');
  const release = stack.layer(() => closed++);
  await release();
  assert.equal(closed, 1, 'the sheet closed itself; its close is not called twice');
  assert.equal(stack.depth, 1);
  assert.deepEqual(seen, [], 'our own step back is not a Back press');
  await stack.reset();
  assert.equal(stack.depth, 0);
  assert.deepEqual(seen, []);
});

test('menuItems: a game shows only the items it opted into, in one order, with End game last', () => {
  const all = { items: ['home', 'settings', 'newRound', 'help', 'end'], extra: [{ id: 'seats', label: 'Seat order' }] };
  assert.deepEqual(menuItems(all, { inProgress: true }).map((i) => i.id), ['home', 'settings', 'newRound', 'help', 'seats', 'end']);
  // Code Breaker: solo, no room, no settings
  const solo = { items: ['home', 'newRound', 'help'], labels: { newRound: 'New game' } };
  assert.deepEqual(menuItems(solo).map((i) => i.label), ['Game home', 'New game', 'How to play']);
  // New round only once the round is over: no dead items
  assert.deepEqual(menuItems(all, { roundOver: false }).map((i) => i.id), ['home', 'settings', 'help', 'seats', 'end']);
  assert.throws(() => menuItems({ items: ['home', 'pause'] }), /unknown menu item/);
});

test('menuItems: on own phones the Host runs the game; everyone else gets Home and How to play', () => {
  const room = { items: ['home', 'settings', 'newRound', 'help', 'end'], room: true, extra: [{ id: 'seats', label: 'Seat order' }] };
  assert.deepEqual(menuItems(room, { host: true }).map((i) => i.id), ['home', 'settings', 'newRound', 'help', 'seats', 'end']);
  assert.deepEqual(menuItems(room, { host: false }).map((i) => i.id), ['home', 'help']);
});

test('menuItems: Home asks first only mid-game; End game always asks', () => {
  const cfg = { items: ['home', 'help', 'end'] };
  const by = (ctx) => Object.fromEntries(menuItems(cfg, ctx).map((i) => [i.id, i.confirm]));
  assert.deepEqual(by({ inProgress: false }), { home: false, help: false, end: true });
  assert.deepEqual(by({ inProgress: true }), { home: true, help: false, end: true });
});

// A document in miniature, enough to build nodes and read them back as markup.
const fakeDoc = {
  createElement: (tag) => ({
    tag, attrs: {}, kids: [],
    setAttribute(k, v) { this.attrs[k] = v; },
    append(...k) { this.kids.push(...k); },
    get html() { const a = Object.entries(this.attrs).map(([k, v]) => (v === '' ? ` ${k}` : ` ${k}="${v}"`)).join(''); return `<${tag}${a}>${this.kids.map((x) => x.html ?? x).join('')}</${tag}>`; },
  }),
};

test('the menu uses kit buttons: one 52px Menu button, items as buttons, End game red-outlined, built as nodes', () => {
  assert.equal(menuButton(fakeDoc).html, '<button class="f-btn f-btn--secondary f-menu-btn" type="button" aria-haspopup="dialog">Menu</button>');
  const html = menuView(menuItems({ items: ['home', 'end'] }), { doc: fakeDoc }).map((n) => n.html).join('');
  assert.match(html, /data-menu="home"/);
  assert.match(html, /class="f-btn f-btn--danger f-menu__item" type="button" data-menu="end"/);
  assert.match(html, /aria-label="Close the menu"/);
  const hostile = menuView([{ id: 'x', label: '<img src=x onerror=alert(1)>', hint: '' }], { doc: fakeDoc })[1];
  assert.equal(hostile.kids[0].kids[0].kids[0].kids[0], '<img src=x onerror=alert(1)>', 'labels are text children, never parsed');
});

// A document that can hold listeners, enough to mount the menu twice the way an online game's redraw does.
function listenDoc() {
  const mk = (tag) => ({
    tag, attrs: {}, kids: [], listeners: [], isConnected: true, open: false,
    setAttribute(k, v) { this.attrs[k] = v; }, append(...k) { this.kids.push(...k); },
    replaceChildren(...k) { this.kids = k; },
    addEventListener(type, fn, o) { this.listeners.push({ type, fn, o }); },
    showModal() { this.open = true; }, close() { this.open = false; }, focus() {},
  });
  const body = mk('body');
  return { createElement: mk, body };
}

test('mountMenu: a redraw keeps the one sheet (open or not) and moves only the button and the handlers', () => {
  const doc = listenDoc();
  const config = { items: ['home', 'end'] };
  const mount1 = { kids: [], append(k) { this.kids.push(k); } };
  const first = mountMenu({ mount: mount1, config, doc, win: {} });
  first.open();
  assert.equal(doc.body.kids.length, 1);
  const mount2 = { kids: [], append(k) { this.kids.push(k); } };
  const second = mountMenu({ mount: mount2, config, doc, win: {} });
  assert.equal(doc.body.kids.length, 1, 'still one dialog');
  assert.equal(second.dialog, first.dialog);
  assert.equal(second.dialog.open, true, 'an open menu stays open through a redraw');
  assert.equal(second.isOpen, true);
  assert.notEqual(second.button, first.button);
});

test('mountMenu with the one-row header: no second Menu button, the game\'s own choices go first in the header menu, Home and help stay the header\'s', () => {
  const doc = listenDoc();
  const made = [];
  const nav = Object.assign(doc.createElement('nav'), { shown: false, prepended: [], matches: () => nav.shown, showPopover() { nav.shown = true; }, hidePopover() { nav.shown = false; }, querySelector: () => null, prepend(k) { nav.prepended.push(k); } });
  const navBtn = Object.assign(doc.createElement('button'), { focus() {} });
  doc.getElementById = (id) => (id === 'f-nav' ? nav : null);
  doc.querySelector = (sel) => (sel === '.f-nav-btn' ? navBtn : null);
  const mount = { isConnected: true, kids: [], append(k) { this.kids.push(k); } };
  const menu = mountMenu({ mount, config: { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game' } }, ctx: () => ({ inProgress: true }), doc, win: {} });
  assert.equal(mount.kids.length, 0, 'no Menu button in the play bar');
  assert.equal(menu.button, navBtn, 'focus goes back to the header button');
  nav.listeners.find((l) => l.type === 'beforetoggle').fn({ newState: 'open' });
  const row = nav.prepended[0];
  const ids = row.kids.map((b) => b.attrs['data-menu']);
  assert.deepEqual(ids, ['newRound', 'end'], 'Home and How to play are the header menu\'s own rows, so the game does not repeat them');
});

test('mountMenu with the one-row header holds a history entry while the header menu is open, so Back closes it and never leaves the game', async () => {
  const doc = listenDoc();
  const nav = Object.assign(doc.createElement('nav'), { shown: false, matches: () => nav.shown, showPopover() { nav.shown = true; }, hidePopover() { nav.shown = false; }, querySelector: () => null, prepend() {} });
  const navBtn = Object.assign(doc.createElement('button'), { focus() {} });
  doc.getElementById = (id) => (id === 'f-nav' ? nav : null);
  doc.querySelector = (sel) => (sel === '.f-nav-btn' ? navBtn : null);
  const layers = [];
  const released = [];
  const stack = { layer(close) { layers.push(close); return async () => { released.push(close); }; } };
  mountMenu({ mount: { isConnected: true, append() {} }, config: { items: ['home', 'end'] }, stack, doc, win: {} });
  const fire = (type, newState) => nav.listeners.find((l) => l.type === type).fn({ newState });
  nav.shown = true; fire('toggle', 'open');
  assert.equal(layers.length, 1, 'opening the header menu takes one history entry');
  fire('toggle', 'open');
  assert.equal(layers.length, 1, 'a second open event does not take another');
  layers[0](); // the browser's Back
  assert.equal(nav.shown, false, 'Back closes the header menu');
  nav.shown = true; fire('toggle', 'open');
  nav.shown = false; fire('toggle', 'closed'); // light dismiss, Escape or the button again
  await Promise.resolve();
  assert.equal(released.length, 1, 'closing it any other way gives the history entry back');
});

// guardLeave: the logo goes to the game's own home screen (a plain link to "/" does nothing in a single-page app that is
// already at "/"), and asks first while a game is on.
function leaveRig({ inProgress = false, host = false, answer = true, goHome = true } = {}) {
  const handlers = [];
  const log = { asked: [], home: 0, ended: 0, url: null, replaced: null, reloaded: 0 };
  const doc = { addEventListener: (t, f) => handlers.push(f) };
  const win = { location: { pathname: '/', search: '', hash: '', set href(v) { log.url = v; }, reload() { log.reloaded++; } }, history: { state: null, replaceState: (a, b, c) => { log.replaced = c; } }, scrollTo() {} };
  const confirm = async (o) => { log.asked.push(o.title + '|' + o.cancel); return answer; };
  guardLeave({ inProgress: () => inProgress, isHost: () => host, endForAll: async () => { log.ended++; }, goHome: goHome ? async () => { log.home++; } : null, doc, win, confirm });
  const click = async (cls, mods = {}) => {
    const el = { classList: { contains: (c) => c === cls }, href: 'https://gamenight.hatethespurs.com/' };
    const e = { target: { closest: (sel) => (sel.includes(cls) ? el : null) }, prevented: false, preventDefault() { this.prevented = true; }, ...mods };
    for (const f of handlers) await f(e);
    return e;
  };
  return { log, click, win };
}

test('guardLeave: the logo goes home through the game, with no question when nothing is in progress', async () => {
  const { log, click } = leaveRig();
  const e = await click('f-header-home');
  assert.equal(e.prevented, true);
  assert.equal(log.home, 1);
  assert.deepEqual(log.asked, []);
});

test('guardLeave: a game in progress asks first (Resume keeps playing), a player leaves, the Host ends it for everyone', async () => {
  let r = leaveRig({ inProgress: true, answer: false });
  await r.click('f-header-home');
  assert.deepEqual(r.log.asked, ['Leave this game?|Resume']);
  assert.equal(r.log.home, 0, 'Resume stays in the game');
  r = leaveRig({ inProgress: true });
  await r.click('f-header-home');
  assert.equal(r.log.home, 1);
  assert.equal(r.log.ended, 0);
  r = leaveRig({ inProgress: true, host: true });
  await r.click('f-header-home');
  assert.deepEqual(r.log.asked, ['End the game for everyone?|Resume']);
  assert.equal(r.log.ended, 1);
  assert.equal(r.log.home, 1);
});

test('guardLeave: the Game Night link is a plain link until a game is on, then asks and leaves to the hub', async () => {
  let r = leaveRig();
  assert.equal((await r.click('f-header-gn')).prevented, false);
  r = leaveRig({ inProgress: true });
  await r.click('f-header-gn');
  assert.equal(r.log.asked.length, 1);
  assert.equal(r.log.url, 'https://gamenight.hatethespurs.com/');
  assert.equal(r.log.home, 0);
});

test('guardLeave: a modified click (new tab) passes, and a game without a home hook still lands on its home', async () => {
  let r = leaveRig({ inProgress: true });
  assert.equal((await r.click('f-header-home', { metaKey: true })).prevented, false);
  r = leaveRig({ goHome: false });
  await r.click('f-header-home');
  assert.equal(r.log.reloaded, 1);
});

test('lastSetup: setup opens as last time; bad or blocked storage starts fresh (owner ask 2026-12-21)', () => {
  const storage = memory();
  const a = lastSetup('hearts', storage);
  assert.equal(a.load(), null);
  a.save({ mode: 'pass', names: ['Ann', 'Bo', 'Cy', 'Di'] });
  assert.deepEqual(lastSetup('hearts', storage).load(), { mode: 'pass', names: ['Ann', 'Bo', 'Cy', 'Di'] });
  assert.equal(lastSetup('spades', storage).load(), null, 'one game never reads another game\'s setup');
  storage.setItem('hearts:last-setup', '{not json');
  assert.equal(lastSetup('hearts', storage).load(), null);
  const blocked = lastSetup('hearts', null);
  assert.equal(blocked.load(), null);
  blocked.save({ mode: 'bot' }); // no throw
});

test('enterStarts: Enter in a setup field starts the game, other keys do not', () => {
  const handlers = [];
  const input = { addEventListener: (type, fn) => handlers.push([type, fn]) };
  let started = 0;
  enterStarts([input], () => { started += 1; });
  const fire = (key, extra = {}) => handlers.forEach(([t, fn]) => t === 'keydown' && fn({ key, preventDefault() {}, ...extra }));
  fire('a'); assert.equal(started, 0);
  fire('Enter', { isComposing: true }); assert.equal(started, 0, 'not while an IME is composing');
  fire('Enter'); assert.equal(started, 1);
});

test('painted: waits for a frame, and gives up on a browser that never sends one', async () => {
  const log = [];
  const timers = [];
  let frame;
  const win = { requestAnimationFrame: (f) => { frame = f; }, setTimeout: (f, ms) => timers.push([f, ms]) };
  const wait = painted(win).then(() => log.push('drawn'));
  await tick();
  assert.deepEqual(log, [], 'not before the frame');
  frame();
  timers.find(([, ms]) => ms === 0)[0]();
  await wait;
  assert.deepEqual(log, ['drawn']);
  timers.length = 0;
  const silent = painted(win);
  timers[0][0]();
  await silent;
});
