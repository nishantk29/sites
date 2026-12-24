// Arcade shell: the home grid, one setup step per game, the play screen, and the offline status line.
// Games live in js/games/<id>.js and are listed once in js/registry.js. Everything is saved on this device only.
import { homeHtml } from './home.js';
import { savedGame, backStack, guardLeave, mountMenu } from './play.js';
import { GAMES, byId } from './registry.js';
import { db, makeAudio, createLoop, calmMotion, levelProgress, LEVELS, W, H } from './engine.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'arcade', version: 1, maxAgeMs: 365 * 24 * 3600 * 1000 });
const audio = makeAudio();
const fmt = (n) => Number(n).toLocaleString('en-US');

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const svg = (html) => { const s = document.createElement('span'); s.className = 'ar-emblem__svg'; s.innerHTML = html; return s; };

let run = null; // { def, mod, g, loop, opts, state: 'ready' | 'playing' | 'paused' | 'over', canvas, ctx, overlay }
let updateWaiting = null;

const stack = backStack({ onBack: () => { leaveRun(); show('home'); } });
const toHome = () => { leaveRun(); stack.reset(); show('home'); };
guardLeave({ inProgress: () => !!run && (run.state === 'playing' || run.state === 'paused'), goHome: toHome });
const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { home: 'Arcade home', newRound: 'Restart', end: 'Quit game' }, hints: { home: '', newRound: '' } };

function leaveRun() {
  if (run) { run.navAbort?.abort(); run.loop?.stop(); removeEventListener('keydown', run.onKey); removeEventListener('keyup', run.onKeyUp); }
  run = null;
  document.documentElement.classList.remove('is-playing');
  document.querySelector('.f-footer--game')?.style.removeProperty('display');
}

function home() {
  const last = saved.load()?.last;
  const status = h('p', { class: 'ar-status', id: 'ar-status', role: 'status' }, 'Checking what is saved on this device…');
  const grid = h('ul', { class: 'ar-grid' }, ...GAMES.map((d) => {
    const best = db.best(d.id);
    const lp = d.levels ? levelProgress(db, d.id) : null;
    const stars = lp ? Object.values(lp.get().stars).reduce((a, b) => a + b, 0) : 0;
    return h('li', { class: 'ar-tile', style: `--tile:${d.accent}` },
      h('div', { class: 'ar-tile__top' }, h('span', { class: 'ar-emblem', 'aria-hidden': 'true' }, svg(d.emblem)),
        h('div', {}, h('h2', { class: 'ar-tile__name' }, d.name), h('p', { class: 'ar-tile__tag' }, d.tag))),
      // Progress shows once there is some; a new player sees the games, not nine copies of "300 levels".
      (lp ? stars : best) || last === d.id ? h('p', { class: 'ar-tile__best' }, lp ? (stars ? `Level ${lp.unlocked()} of ${LEVELS} · ${stars} stars` : '') : best ? `Best ${fmt(best)}` : '', last === d.id ? `${stars || best ? ' · ' : ''}Last played` : '') : null,
      h('div', { class: 'ar-tile__acts' },
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'data-play': d.id, onclick: () => openGame(d.id) }, `Play ${d.name}`)));
  }));
  // The one filled button: back to the game played last, or a game picked for a new player (the tiles below each have their own
  // Play, so a button for the first tile would only repeat it).
  const lastDef = byId(last);
  const pick = () => openGame(GAMES[Math.floor(Math.random() * GAMES.length)].id);
  const hero = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Nine games for a spare minute',
    tagline: 'All original. They save to this device and play with no signal.',
    emblem: '<span class="ar-art"></span>',
    facts: [`${GAMES.length} games`, `${LEVELS} levels each`],
    primary: lastDef ? { label: `Continue with ${lastDef.name}`, act: 'continue' } : { label: 'Pick a game for me', act: 'continue' },
  }), 'text/html').body.firstElementChild);
  hero.querySelector('[data-act="continue"]').addEventListener('click', () => (lastDef ? openGame(lastDef.id) : pick()));
  hero.querySelector('.f-home__actions').after(status, h('div', { class: 'ar-update', id: 'ar-update', hidden: true }));
  return h('div', { class: 'ar-home' }, hero, grid);
}

async function openGame(id) {
  stopPieces?.(); stopPieces = null;
  const def = byId(id);
  if (!def) return show('home');
  let mod;
  try { mod = await def.load(); } catch { alert('This game is not saved on this device yet. Connect once to save it.'); return; }
  leaveRun();
  const opts = {};
  for (const o of mod.meta.options || []) opts[o.key] = db.get(`opt:${id}:${o.key}`, o.def);
  run = { def, mod, opts, state: 'ready', g: null, loop: null, navAbort: new AbortController() };
  if (mod.meta.levels) { run.prog = levelProgress(db, id); run.level = run.prog.last(); }
  stack.push('game');
  saved.save({ last: id });
  draw();
}
const keyFor = (r) => (r.mod.meta.scoreKey ? r.mod.meta.scoreKey(r.opts) : r.def.id);
// home shows the best across a game's modes
const bestAny = (d) => db.best(d.id);

function draw() {
  const { def, mod } = run;
  document.documentElement.classList.add('is-playing');
  // mid-game the foot gives its height to the playfield
  document.querySelector('.f-footer--game')?.style.setProperty('display', 'none');
  const stats = h('p', { class: 'ar-stats' }, h('span', { id: 'ar-score' }, 'Score 0'), h('span', { id: 'ar-best' }, ''), h('span', { id: 'ar-info' }, ''));
  const canvas = h('canvas', { class: 'ar-canvas', width: W, height: H, 'aria-label': `${def.name} playfield` });
  const overlay = h('div', { class: 'ar-overlay' });
  const stage = h('div', { class: 'ar-stage' }, canvas, overlay);
  const bar = h('div', { class: 'ar-bar f-playbar' },
    h('button', { type: 'button', class: 'f-btn f-btn--secondary ar-mini', id: 'ar-pause', onclick: () => pause() }, 'Pause'),
    h('button', { type: 'button', class: 'f-btn f-btn--secondary ar-mini', id: 'ar-sound', 'aria-pressed': String(audio.on), onclick: (e) => { const on = audio.toggle(); e.currentTarget.setAttribute('aria-pressed', String(on)); e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; } }, audio.on ? 'Sound on' : 'Sound off'));
  // Four directions are laid out as a pad (up above; left, down, right below); any other set is a row, or rows of three.
  const dirs = ['left', 'up', 'down', 'right'].every((a) => mod.meta.buttons.some((b) => b.act === a));
  const pad = h('div', { class: dirs ? 'ar-pad ar-pad--dirs' : 'ar-pad', style: `--n:${Math.min(3, mod.meta.buttons.length)}` },
    ...mod.meta.buttons.map((b) => {
      const el = h('button', { type: 'button', class: 'f-btn f-btn--secondary ar-key', 'data-act': b.act }, b.label);
      const press = (down) => (e) => { e.preventDefault(); if (run?.state === 'playing') run.g.act(b.act, down); };
      el.addEventListener('pointerdown', press(true)); el.addEventListener('pointerup', press(false));
      el.addEventListener('pointercancel', press(false)); el.addEventListener('pointerleave', press(false));
      el.addEventListener('contextmenu', (e) => e.preventDefault());
      return el;
    }));
  app.replaceChildren(h('main', { class: 'ar-game', id: 'main', style: `--tile:${def.accent}` }, stats, stage, pad, bar));
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: run?.state === 'playing' || run?.state === 'paused', roundOver: true }),
    on: { home: toHome, newRound: () => begin(), help: () => pause(), end: toHome } });
  // Opening the menu pauses a game in progress (the header button is the only menu; its game choices come first).
  const nav = document.getElementById('f-nav');
  if (nav) nav.addEventListener('beforetoggle', (e) => { if (e.newState === 'open' && run?.state === 'playing') pause(); }, { signal: run.navAbort.signal });
  else bar.querySelector('.f-menu-btn')?.addEventListener('click', () => pause());
  Object.assign(run, { canvas, ctx: canvas.getContext('2d'), overlay });
  fit();
  bindInput(canvas);
  ready();
}

function fit() {
  const stage = run?.canvas?.parentElement;
  if (!stage) return;
  const s = Math.min(stage.clientWidth / W, stage.clientHeight / H);
  if (!(s > 0)) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  run.canvas.style.width = Math.floor(W * s) + 'px'; run.canvas.style.height = Math.floor(H * s) + 'px';
  run.canvas.width = Math.round(W * s * dpr); run.canvas.height = Math.round(H * s * dpr);
  run.ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
  paintOnce();
}
addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 150));

function paintOnce() { if (run?.g) run.g.draw(run.ctx); else if (run) { run.ctx.fillStyle = '#10122E'; run.ctx.fillRect(0, 0, W, H); } }
const panel = (...kids) => h('div', { class: 'ar-panel' }, ...kids);
function setOverlay(...kids) {
  run.overlay.replaceChildren(...kids); run.overlay.hidden = kids.length === 0;
  // The game's keys wait while a card is up, so Play is the only live thing on screen.
  document.querySelector('.ar-game')?.toggleAttribute('data-card', kids.length > 0);
}
// Rules lead with touch. The key line shows only where a keyboard is the likely input (a fine pointer).
const finePointer = () => matchMedia('(pointer: fine)').matches;
const howList = () => h('details', { class: 'ar-how' }, h('summary', {}, 'How to play'),
  h('ol', { class: 'f-rules ar-rules' }, ...run.mod.meta.how.map((t) => h('li', {}, t)),
    run.mod.meta.keyHelp && finePointer() ? h('li', {}, run.mod.meta.keyHelp) : null));
// The rules stay open when they fit under the buttons; on a short screen they fold to one line instead of being cut off.
function settleHow() {
  const d = run.overlay.querySelector('.ar-how');
  if (!d) return;
  d.open = true;
  if (run.overlay.scrollHeight > run.overlay.clientHeight + 1) d.open = false;
}

function ready() {
  const { def, mod } = run;
  run.state = 'ready';
  const bestEl = h('p', { class: 'ar-panel__best' });
  const setBest = () => { const b = db.best(keyFor(run)); bestEl.textContent = b ? `Best ${fmt(b)}` : 'No score yet'; };
  const rows = (mod.meta.options || []).map((o) => {
    const group = h('div', { class: 'ar-chips', role: 'radiogroup', 'aria-label': o.label });
    for (const c of o.choices) {
      const b = h('button', { type: 'button', role: 'radio', class: 'ar-chip', 'aria-checked': String(run.opts[o.key] === c.v) }, c.label);
      b.addEventListener('click', () => { run.opts[o.key] = c.v; db.set(`opt:${def.id}:${o.key}`, c.v); group.querySelectorAll('.ar-chip').forEach((x) => x.setAttribute('aria-checked', String(x === b))); setBest(); });
      group.append(b);
    }
    return h('div', { class: 'ar-opt' }, h('p', { class: 'ar-opt__label' }, o.label), group);
  });
  setBest();
  const lv = run.prog;
  if (lv) bestEl.textContent = `Level ${run.level} of ${LEVELS}${lv.get().best[run.level] ? ` · best ${fmt(lv.get().best[run.level])}` : ''}`;
  // The buttons come before the rules, so Play is on screen on the shortest phone and the rules scroll below it.
  setOverlay(panel(h('h1', { class: 'ar-panel__title' }, def.name), ...rows, bestEl,
    h('button', { type: 'button', class: 'f-btn f-btn--primary', id: 'ar-start', onclick: begin }, lv ? (lv.get().stars[1] || run.level > 1 ? `Continue: level ${run.level}` : 'Play level 1') : 'Play'),
    lv ? h('button', { type: 'button', class: 'f-btn f-btn--secondary', id: 'ar-levels', onclick: () => levelSelect(Math.ceil(run.level / 30) - 1) }, 'Choose level') : null,
    howList()));
  settleHow();
  document.getElementById('ar-score').textContent = 'Score 0';
  document.getElementById('ar-best').textContent = ''; paintInfo('');
  run.g = null; paintOnce();
}

// A game's info() parts are separated by two spaces; each part gets its own box so they read apart.
let infoText = null;
function paintInfo(text) {
  const el = document.getElementById('ar-info');
  if (text === infoText && el.childElementCount) return;
  infoText = text;
  el.replaceChildren(...text.split(/ {2,}/).filter(Boolean).map((part) => h('span', {}, part)));
}

function begin() {
  const { mod, def } = run;
  run.loop?.stop();
  const key = keyFor(run);
  run.g = mod.create({ opts: run.opts, level: run.level, sfx: audio, calm: calmMotion(), best: run.prog ? (run.prog.get().best[run.level] || 0) : db.best(key) });
  if (run.prog) run.prog.setLast(run.level);
  run.state = 'playing';
  setOverlay();
  const g = run.g;
  const hud = () => {
    document.getElementById('ar-score').textContent = `Score ${fmt(g.score)}`;
    document.getElementById('ar-best').textContent = `Best ${fmt(Math.max(g.best, g.score))}`;
    paintInfo(g.info ? g.info() : '');
  };
  run.hud = hud;
  let lastScore = -1, n = 0;
  run.loop = createLoop({
    step: () => g.step(),
    draw: () => { g.draw(run.ctx); if (g.score !== lastScore || ++n % 10 === 0) { lastScore = g.score; hud(); } if (g.over && run.state === 'playing') finish(); },
  });
  hud(); run.loop.start(); saved.save({ last: def.id });
}

function finish() {
  run.state = 'over'; run.loop.stop(); run.hud();
  const g = run.g, key = keyFor(run);
  g.draw(run.ctx);
  if (run.prog) {
    const n = run.level, was = run.prog.get().best[n] || 0;
    if (g.cleared) run.prog.record(n, g.stars, g.score);
    const stars = '★'.repeat(g.stars || 0) + '☆'.repeat(3 - (g.stars || 0));
    const next = () => { run.level = Math.min(n + 1, LEVELS); ready(); };
    setOverlay(panel(h('h2', { class: 'ar-panel__title' }, g.cleared ? `Level ${n} cleared` : `Level ${n} failed`),
      g.cleared ? h('p', { class: 'ar-panel__stars', 'aria-label': `${g.stars} of 3 stars` }, stars) : null,
      h('p', { class: 'ar-panel__score' }, fmt(g.score)), h('p', { class: 'ar-panel__best' }, g.cleared && g.score > was ? 'New best for this level' : was ? `Level best ${fmt(was)}` : 'Not cleared yet'),
      g.cleared && n < LEVELS ? h('button', { type: 'button', class: 'f-btn f-btn--primary', id: 'ar-next', onclick: next }, `Next level ${n + 1}`) : null,
      // One main button; the others sit quietly in a row. "Back to the arcade" is the header logo and menu.
      g.cleared ? null : h('button', { type: 'button', class: 'f-btn f-btn--primary', id: 'ar-again', onclick: begin }, 'Try again'),
      h('div', { class: 'ar-panel__row' },
        g.cleared ? h('button', { type: 'button', class: 'f-btn f-btn--secondary', id: 'ar-again', onclick: begin }, 'Replay') : null,
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => levelSelect(Math.floor((n - 1) / 30)) }, 'Choose level')), updateWaiting ? updateBar() : null));
    return;
  }
  const record = db.submit(key, g.score);
  const d = run.def; if (g.score > db.best(d.id)) db.set('best:' + d.id, g.score);
  setOverlay(panel(h('h2', { class: 'ar-panel__title' }, g.won === true ? 'You win' : g.won === false ? 'You lose' : 'Game over'),
    h('p', { class: 'ar-panel__score' }, fmt(g.score)), h('p', { class: 'ar-panel__best' }, record ? 'New best score' : `Best ${fmt(db.best(key))}`),
    h('button', { type: 'button', class: 'f-btn f-btn--primary', id: 'ar-again', onclick: ready }, 'Play again'),
    h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: toHome }, 'Back to the arcade'), updateWaiting ? updateBar() : null));
}

// The level map: 30 levels a page in a 5-wide grid. Cleared levels show stars; the next level is open; the rest are locked.
function levelSelect(page = 0) {
  const prog = run.prog, p = prog.get(), open = prog.unlocked(), pages = Math.ceil(LEVELS / 30);
  page = Math.max(0, Math.min(pages - 1, page));
  const cells = [];
  for (let n = page * 30 + 1; n <= Math.min(LEVELS, page * 30 + 30); n++) {
    const locked = n > open, st = Math.min(3, p.stars[n] || 0);
    const b = h('button', { type: 'button', class: 'ar-lv', 'data-level': n, disabled: locked, 'aria-label': locked ? `Level ${n}, locked` : `Level ${n}${st ? `, ${st} stars` : ''}`, 'data-state': locked ? 'locked' : st ? 'done' : 'open' },
      h('span', { class: 'ar-lv__n' }, String(n)), h('span', { class: 'ar-lv__s', 'aria-hidden': 'true' }, '★'.repeat(locked ? 0 : st)));
    b.addEventListener('click', () => { run.level = n; ready(); });
    cells.push(h('li', {}, b));
  }
  setOverlay(panel(h('h2', { class: 'ar-panel__title' }, 'Levels'), h('p', { class: 'ar-panel__best' }, `${Math.min(open, LEVELS)} open of ${LEVELS}`),
    h('ul', { class: 'ar-lvgrid' }, ...cells),
    h('div', { class: 'ar-pager' },
      page === 0 ? h('span') : h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => levelSelect(page - 1) }, 'Back'),
      h('span', { class: 'ar-pager__n' }, `${page * 30 + 1} to ${Math.min(LEVELS, page * 30 + 30)}`),
      page === pages - 1 ? h('span') : h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => levelSelect(page + 1) }, 'More')),
    h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: ready }, `Play level ${run.level}`)));
  run.overlay.scrollTop = 0; // the picker opens at its title, not wherever the last card was scrolled
}

function pause() {
  if (!run || run.state !== 'playing') return;
  run.release(); // a button or finger held now is let go, as its release will not reach a paused game
  run.state = 'paused'; run.loop.stop(); run.g.draw(run.ctx);
  setOverlay(panel(h('h2', { class: 'ar-panel__title' }, 'Paused'),
    h('button', { type: 'button', class: 'f-btn f-btn--primary', id: 'ar-resume', onclick: resume }, 'Resume'),
    h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: toHome }, 'Quit to the arcade'), howList()));
  settleHow();
}
function resume() { if (run?.state === 'paused') { run.state = 'playing'; setOverlay(); run.loop.start(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', () => pause());

function bindInput(canvas) {
  const map = {};
  for (const [act, keys] of Object.entries(run.mod.meta.keys)) for (const k of keys) map[k.toLowerCase()] = act;
  run.onKey = (e) => {
    if (!run) return;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { if (run.state === 'playing') pause(); else resume(); return; }
    const act = map[e.key.toLowerCase()];
    if (!act || run.state !== 'playing' || e.repeat) return;
    if (e.target.closest?.('button') && e.key === ' ') return;
    e.preventDefault(); run.g.act(act, true);
  };
  run.onKeyUp = (e) => { const act = map[e.key.toLowerCase()]; if (act && run?.state === 'playing') run.g.act(act, false); };
  addEventListener('keydown', run.onKey); addEventListener('keyup', run.onKeyUp);
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  let down = false, at = [0, 0];
  run.release = () => {
    for (const act of new Set([...Object.keys(run.mod.meta.keys), ...run.mod.meta.buttons.map((b) => b.act)])) run.g.act(act, false);
    if (down) { down = false; run.g.pointer?.(at[0], at[1], 'cancel'); }
  };
  const send = (phase) => (e) => {
    if (!run || run.state !== 'playing') return;
    if (phase === 'down') { down = true; canvas.setPointerCapture?.(e.pointerId); } else if (!down) return;
    if (phase === 'up' || phase === 'cancel') down = false;
    at = pos(e); run.g.pointer?.(at[0], at[1], phase);
  };
  canvas.addEventListener('pointerdown', send('down')); canvas.addEventListener('pointermove', send('move'));
  canvas.addEventListener('pointerup', send('up')); canvas.addEventListener('pointercancel', send('cancel'));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// The pieces at the top of home can be thrown. The still stays for reduced motion, a data saver, a small picture, and where 3D is drawn in software.
function quick() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|software|basic render/i.test(name);
}
let lively = null, stopPieces = null;
function putPieces() {
  stopPieces?.(); stopPieces = null;
  const art = document.querySelector('.f-home__mascot');
  if (!art || art.clientHeight < 140 || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  lively ??= quick();
  if (lively) import('/js/pieces.js').then((m) => { if (art.isConnected) stopPieces = m.play(document.querySelector('.ar-home'), art); }).catch(() => {});
}
const afterLoad = (then) => (document.readyState === 'complete' ? then() : addEventListener('load', () => (window.requestIdleCallback || setTimeout)(then), { once: true }));

function show(name) {
  if (name === 'home') { leaveRun(); app.replaceChildren(home()); afterLoad(putPieces); paintUpdate(); polls = 0; refreshStatus(); window.scrollTo(0, 0); }
}

// Offline status: asks the Cache API what is really saved; never assumes.
async function readCache() {
  if (!('serviceWorker' in navigator) || !window.caches) return { unsupported: true };
  // The shared offline worker (packages/game-kit/sw-core.js) keeps one cache named game-night-<version>; the newest is current.
  const name = (await caches.keys()).filter((k) => k.startsWith('game-night-')).sort().pop();
  if (!name) return { total: 0, done: 0 };
  const cache = await caches.open(name);
  const need = ['/', ...GAMES.map((d) => `/js/games/${d.id}.js`)];
  let done = 0, games = 0, bytes = 0;
  for (const u of need) { if (await cache.match(u)) { done++; if (u !== '/') games++; } }
  for (const req of await cache.keys()) { const r = await cache.match(req); if (r) bytes += (await r.clone().blob()).size; }
  return { total: need.length, done, games, gamesTotal: GAMES.length, shellTotal: 1, bytes };
}
let polls = 0;
async function refreshStatus() {
  const el = document.getElementById('ar-status');
  if (!el) return;
  let s;
  try { s = await readCache(); } catch { s = { unsupported: true }; }
  if (!document.getElementById('ar-status')) return;
  if (s.unsupported) { el.textContent = 'This browser cannot save games for offline play.'; return; }
  if (s.total && s.done === s.total) { el.textContent = `Ready offline, ${Math.max(1, Math.round(s.bytes / 1024))} KB`; el.dataset.state = 'ready'; return; }
  if (s.total) { el.textContent = s.done - s.games < s.shellTotal ? 'Saving the app…' : `Saving… ${s.games} of ${s.gamesTotal} games`; el.dataset.state = 'saving'; }
  else { el.textContent = 'Not saved yet. Stay connected a moment.'; el.dataset.state = 'none'; }
  ++polls;
  if (polls < 120) setTimeout(refreshStatus, 1000);
}

function updateBar() {
  return h('p', { class: 'ar-update__in' }, 'New version ready, reload ', h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => updateWaiting.postMessage({ type: 'skip-waiting' }) }, 'Reload'));
}
function paintUpdate() {
  const el = document.getElementById('ar-update');
  if (el && updateWaiting) { el.replaceChildren(updateBar()); el.hidden = false; }
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then((reg) => {
    const watch = (w) => w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { updateWaiting = w; if (!run) paintUpdate(); } });
    if (reg.waiting && navigator.serviceWorker.controller) updateWaiting = reg.waiting;
    if (reg.installing) watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    paintUpdate();
  }).catch(() => {});
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updateWaiting && !reloading) { reloading = true; location.reload(); } });
}

show('home');
const first = location.hash.replace(/^#\/?/, '');
if (byId(first)) openGame(first);
