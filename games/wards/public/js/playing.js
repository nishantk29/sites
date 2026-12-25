// One lock being played: the clock, the canvas, the pins and keys along the top, the stick and two buttons, and the pause,
// warden and finish cards. The rules are in core/, the pictures in draw/.
import { begin, step, rewind, freeze } from './core/step.js';
import { read } from './core/logic.js';
import { makeStage } from './draw/stage.js';
import { makeInput } from './input.js';
import { WARDENS } from './core/wardens.js';
import { TOOLS, TIPS, DEEDS, LABELS } from './words.js';

const STEP = 1000 / 60, JAMMED = 'The lock has jammed. Pause and go back to the last mat.';
export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const picture = (cls, box, body) => { const s = h('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="${box}" focusable="false">${body}</svg>`; return s; };
const KEY = '<circle cx="7" cy="8" r="4.500" fill="none" stroke="currentColor" stroke-width="3"/><path d="M10.500 11.500 20 21M16 17l3-3M19.500 20.500l2.500-2.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';
const PIN = '<path d="M5 1h6v3l2 2v7l-2 2v8l-3 3-3-3v-8l-2-2V6l2-2z" fill="currentColor"/>';
const TAG = '<path d="M3 8.500 9 3h11.500v18H9l-6-5.500z" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/><circle cx="9.500" cy="12" r="1.900" fill="currentColor"/>';
export const keyMark = () => picture('wd-key', '0 0 24 24', KEY);
export const clock = (steps) => { const s = Math.floor(steps / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// from: a saved stop, or null. next: the lock after this one, or null. on: { next, again, levels, noPicture }
export function makePlay({ lock, from, time0 = 0, next, ending = '', progress, sound, calm, bench = '', on }) {
  const p = read(lock), kept = progress.of(lock.id), canvas = h('canvas', { class: 'wd-view', role: 'img', 'aria-label': `${lock.name}, seen from above` }), field = h('div', { class: 'wd-field' });
  const stick = h('div', { class: 'wd-stick', hidden: true, 'aria-hidden': 'true' }, h('i'));
  const hud = { pins: h('span', { class: 'wd-pins', role: 'img' }), small: h('span', { class: 'wd-count wd-small', hidden: true }, keyMark(), h('span')), found: h('span', { class: 'wd-count', role: 'img' }, picture('wd-key', '0 0 24 24', TAG), h('span')) };
  const bar = h('div', { class: 'wd-hud' }, hud.pins, hud.small, hud.found);
  const icon = (d) => picture('wd-icon', '0 0 24 24', `<path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
  const corner = h('div', { class: 'wd-corner' }, h('button', { class: 'wd-small-btn', type: 'button', 'aria-label': 'Hint', onclick: () => hint() }, icon('M8.500 9a3.500 3.500 0 1 1 5.500 2.800c-1.300.9-2 1.600-2 3.200M12 19.500h.01')), h('button', { class: 'wd-small-btn', type: 'button', 'aria-label': 'Pause', onclick: () => pause() }, icon('M8 5v14M16 5v14')));
  const button = (press) => h('button', { class: `wd-press wd-press--${press}`, type: 'button', tabindex: '-1', 'data-press': press }, h('b'), h('small'));
  const buttons = { use: button('use'), tool: button('tool') }, pad = h('div', { class: 'wd-pad' }, buttons.tool, buttons.use);
  const sign = h('p', { class: 'wd-sign', 'aria-live': 'polite' }), foe = h('div', { class: 'wd-foe', hidden: true }, h('b'), h('span', { role: 'img' })), title = h('div', { class: 'wd-title' }, h('h1', {}, lock.name), h('p', {}, lock.line));
  const card = h('section', { class: 'wd-card', 'aria-labelledby': 'wd-card-title', hidden: true }), root = h('main', { class: 'wd-play', id: 'main', tabindex: '-1' }, canvas, field, stick, bar, corner, foe, title, sign, pad, card);

  const pins = () => (progress.all.easy ? 10 : 5), fresh = () => { const q = begin(p, { pins: pins(), from }); for (const n of kept.keys) q.L.done[p.labels[n]] = 1; q.save = from ? q.save : freeze(q); return q; };
  let stage = null, s = fresh(); const setOut = s.save; let was = { x: s.odo.x, y: s.odo.y }, input = null, raf = 0, last = 0, acc = 0, time = 0, played = time0;
  let state = 'play', hands = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', shown = {}, said = null, note = null, ended = 0, thinker = null, checker = null, good = null, walked = 0, beaten = 0;
  let ratio = Math.min(2, globalThis.devicePixelRatio || 1);
  const watch = { n: 0, sum: 0, before: 0, full: ratio, plain: false, settled: false }, gaps = [], work = [];
  const edges = ['.f-header', '.f-footer', '.f-skip'].map((q) => document.querySelector(q)).filter(Boolean), look = new ResizeObserver(() => { size(); if (stage && state !== 'play') paint(1, 0); });

  // ---- pictures
  function size() { const w = root.clientWidth, tall = root.clientHeight; if (w && tall && stage) stage.size(w, tall, ratio, hands === 'touch' && tall > w ? Math.min(150, tall * 0.18) : 0); }
  function paint(part, dt) { stage.draw(s, was, part, time, dt); }
  function ready() { stage = makeStage(canvas, { calm }); if (!stage) return false; stage.load(p); size(); return true; }
  // A phone that can't keep up first gets plainer shadows, then a slightly softer picture, rather than a slower one. If
  // softer doesn't help (a phone saving its battery holds every page to 30 pictures a second), the sharp picture comes back.
  function pace(gap) {
    if (watch.settled || gap > 200) return;
    watch.sum += gap; if (++watch.n < 90) return;
    const mean = watch.sum / watch.n; watch.n = 0; watch.sum = 0;
    if (watch.before && mean > watch.before * 0.92) { ratio = watch.full; watch.settled = true; size(); return; }
    if (mean < 19) { watch.before = 0; return; }
    if (!watch.plain) { watch.plain = true; stage.shadows(1024, false); return; }
    if (ratio <= 1) { watch.settled = true; return; }
    watch.before = mean; ratio = Math.max(1, ratio * 0.78); size();
  }

  // ---- the clock: the rules always take whole sixtieths, and the picture is drawn in between them
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const gap = last ? now - last : STEP; last = now;
    if (state !== 'play' && state !== 'won') { const q = input.read(); if (hands === 'pad' && q.use && !frame.held) card.querySelector('.f-btn--primary')?.click(); frame.held = q.use; return; }
    const t0 = performance.now();
    acc += gap > 250 ? STEP : Math.abs(gap - STEP) < 1.6 ? STEP : gap;
    let n = 0; while (acc >= STEP - 0.01 && n++ < 6) { acc -= STEP; advance(); }
    if (acc > STEP) acc = 0;
    if (state === 'off') return;
    time += Math.min(gap, 100) / 1000; paint(Math.max(0, Math.min(1, acc / STEP)), Math.min(gap, 100) / STEP); pace(gap);
    if (bench) { gaps.push(gap); work.push(performance.now() - t0); }
  }
  function advance() {
    was = { x: s.odo.x, y: s.odo.y }; if (s.mode !== 'won') { step(p, s, input.read()); played++; } walked += Math.hypot(s.odo.x - was.x, s.odo.y - was.y);
    for (const e of s.events) {
      stage.happen(e, s); sound.hear(e, s);
      if (e.k === 'label') { progress.found(lock.id, e.n); say(`The label says: ${LABELS[lock.id][e.n]}`, 420); }
      if (e.k === 'tool') say(`${TOOLS[e.tool][0]}. ${TOOLS[e.tool][1]}`, 460);
      if (e.k === 'coin') say('A small key. It opens any one clasp.', 200);
      if (e.k === 'bench') { progress.stop(lock.id, s.save, played); if (s.t > 60 && e.news) say('Saved. Your pins are back.', 130); check(s.save); }
      if (e.k === 'door') { checker?.terminate(); checker = null; good = s.save; progress.stop(lock.id, s.save, played); }
      if (e.k === 'warden') { title.querySelector('h1').textContent = WARDENS[e.kind].name; title.querySelector('p').textContent = WARDENS[e.kind].line; delete title.dataset.gone; ended = 0; sound.mood(1); foe.hidden = false; }
      if (e.k === 'lost') { if (s.boss) beaten++; } if (e.k === 'again') { sound.mood(0); foe.hidden = true; say(beaten ? TIPS[lock.warden] : 'Back at the last mat. What you found, you keep.', 420); }
      if (e.k === 'spelled') say('That’s the word. The door is open.', 200);
      if (['turn', 'lever', 'cut', 'clasp', 'press', 'push', 'enter', 'tool', 'light', 'file', 'wedge', 'again'].includes(e.k)) stage.point(null);
      if (e.k === 'won') { state = 'won'; progress.finish(lock.id, played, s.falls); sound.finish(); for (const el of [bar, corner, pad, sign, foe]) el.hidden = true; stick.hidden = true; }
    }
    tell(); if (state === 'won' && ++ended === 90) finished();
  }
  function say(words, n = 240) { note = { words, until: s.t + n }; }

  // ---- words along the top and on the buttons, only touched when they change
  const set = (k, v, fn) => { if (shown[k] !== v) { shown[k] = v; fn(v); } };
  const KEYS = { keys: ['Space', 'K'], pad: ['A', 'B'], touch: ['', ''] };
  function lesson() {
    if (lock.id !== 'latch' || s.boss) return ''; if (walked < 2.5) return { touch: 'Drag anywhere on the left to walk', keys: 'Walk with the arrow keys or W A S D', pad: 'Walk with the stick' }[hands];
    if (s.prompt.use?.do === 'lever' && !s.deeds) return 'Pull the lever and see what moves'; const near = s.foes.find((f) => f.awake && Math.hypot(f.x - s.odo.x, f.y - s.odo.y) < 4.5); if (near && s.kills < 1) return hands === 'touch' ? 'Tap Strike when it comes close' : 'Strike when it comes close'; return '';
  }
  function clue() { const f = lock.fields?.find((q) => { const [a, b, w, g] = q.box; return s.odo.x > a - 3.2 && s.odo.x < a + w + 2.2 && s.odo.y > b - 2.2 && s.odo.y < b + g + 2.2; }); if (f && !s.L.dials[f.dial]) return `${lock.clues[f.dial]} ${[...f.word].map((c, i) => (i < s.L.word ? c : '_')).join(' ')}`; if (s.boss?.word && s.boss.mode !== 'open' && !s.boss.intro) return `Spell ${[...s.boss.word].map((c, i) => (i < s.boss.got ? c : c.toLowerCase())).join(' ')}`; return ''; }
  function tell() {
    set('pins', `${s.pins}/${s.max}`, () => { hud.pins.replaceChildren(...Array.from({ length: s.max }, (_, i) => { const q = picture('wd-pin', '0 0 16 27', PIN); q.toggleAttribute('data-out', i >= s.pins); return q; })); hud.pins.setAttribute('aria-label', `${s.pins} of ${s.max} pins left`); bar.toggleAttribute('data-low', s.pins === 1); bar.toggleAttribute('data-many', s.max > 5); });
    set('small', s.L.coins, (n) => { hud.small.hidden = !n; hud.small.lastElementChild.textContent = n; hud.small.setAttribute('role', 'img'); hud.small.setAttribute('aria-label', `${n} small ${n === 1 ? 'key' : 'keys'}`); });
    set('found', kept.keys.length, (n) => { hud.found.lastElementChild.textContent = `${n} of 3`; hud.found.setAttribute('aria-label', `${n} of 3 labelled keys found`); });
    const arm = s.L.tools.includes('bar') && !s.L.bar, names = KEYS[hands]; set('use', `${s.prompt.use?.word || 'Strike'}/${names[0]}`, () => { buttons.use.firstElementChild.textContent = s.prompt.use?.word || 'Strike'; buttons.use.lastElementChild.textContent = names[0]; buttons.use.toggleAttribute('data-live', !!s.prompt.use); });
    set('tool', `${s.prompt.tool?.word || (arm ? 'Guard' : '')}/${names[1]}/${s.L.tools.length}`, () => { buttons.tool.hidden = s.L.tools.length < 2; buttons.tool.firstElementChild.textContent = s.prompt.tool?.word || (arm ? 'Guard' : 'Tool'); buttons.tool.lastElementChild.textContent = names[1]; buttons.tool.toggleAttribute('data-live', !!s.prompt.tool); });
    if (s.boss) set('foe', `${s.boss.hp}/${s.boss.kind}`, () => { foe.firstElementChild.textContent = WARDENS[s.boss.kind].name; foe.lastElementChild.replaceChildren(...Array.from({ length: s.boss.max }, (_, i) => h('i', { 'data-out': i >= s.boss.hp }))); foe.lastElementChild.setAttribute('aria-label', `${s.boss.hp} of ${s.boss.max} left`); });
    const greet = s.boss ? s.boss.intro > 8 : s.t < 170; set('greet', greet, () => title.toggleAttribute('data-gone', !greet)); if (note && s.t > note.until) note = null;
    const words = greet || state !== 'play' ? '' : note?.words || clue() || lesson(); if (words !== said) { said = words; if (words) sign.textContent = words; sign.toggleAttribute('data-on', !!words); }
  }

  // ---- a hint: the shortest way on from here, worked out in the background
  function hint() {
    if (state !== 'play' || s.mode !== 'play') return; if (s.boss) return say(TIPS[lock.warden], 420); if (thinker) return;
    say('Thinking', 3600); thinker = think(s.L, (r) => {
      thinker = null; if (state === 'off') return; if (!r || r.lost) return say('No hint from here.', 200); if (r.stuck) return say(JAMMED, 460);
      const { x, y, do: deed } = r.deed, letter = deed === 'enter' && lock.fields?.some(({ box: [a, b, w, g] }) => x >= a && y >= b && x < a + w && y < b + g);
      say(letter ? 'The next letter is here.' : DEEDS[deed], 420); stage.point(r, s);
    });
  }
  function think({ grid: _g, ...L }, done) {
    const w = new Worker('/js/hint.js', { type: 'module' }), end = (r) => { w.terminate(); done(r); };
    w.onerror = () => end(null); w.onmessage = ({ data }) => end(data); w.postMessage({ id: lock.id, L, at: [Math.round(s.odo.x), Math.round(s.odo.y)] }); return w;
  }
  // A few locks can be jammed, by shutting yourself in or shoving a block into a corner. A mat reached after that must not
  // be the one you go back to, so each save is tried in the background and put back to the one before if it leads nowhere.
  function check(save) {
    checker?.terminate(); checker = think(save.L, (r) => {
      checker = null; if (state === 'off' || s.save !== save) return; if (!r?.stuck) { good = save; return; }
      s.save = good || setOut; progress.stop(lock.id, s.save, played); say(JAMMED, 600);
    });
  }
  function stopThinking() { thinker?.terminate(); checker?.terminate(); thinker = checker = null; }

  // ---- cards
  const act = (label, kind, onclick) => h('button', { class: `f-btn f-btn--${kind}`, type: 'button', onclick }, label);
  const toggle = (label, name, then = () => sound.levels()) => h('button', { class: 'wd-switch', type: 'button', role: 'switch', 'aria-checked': String(!!progress.all[name]), onclick: (e) => { progress.all[name] = !progress.all[name]; progress.write(); then(); e.currentTarget.setAttribute('aria-checked', String(progress.all[name])); } }, h('span', {}, label), h('i', { 'aria-hidden': 'true' }));
  function open(kids) { card.replaceChildren(...kids); card.hidden = false; root.dataset.card = ''; for (const e of edges) e.inert = false; card.querySelector('.f-btn--primary').focus({ preventScroll: true }); }
  function shut() { card.hidden = true; delete root.dataset.card; for (const e of edges) e.inert = true; root.focus({ preventScroll: true }); }
  function pause() {
    if (state === 'paused') return resume(); if (state !== 'play') return;
    state = 'paused'; input.clear(); sound.rest();
    open([h('h2', { id: 'wd-card-title' }, 'Paused'),
      h('div', { class: 'wd-switches' }, toggle('Sound', 'sound'), toggle('Music', 'music'), toggle('Ten pins, for an easier game', 'easy', () => { s.max = pins(); s.pins = progress.all.easy ? 10 : Math.min(5, s.pins); tell(); })),
      h('div', { class: 'wd-actions' }, act('Keep going', 'primary', resume), act('Back to the last mat', 'secondary', back), act('Start this lock again', 'secondary', on.again), act('Choose lock', 'secondary', on.levels))]);
  }
  function resume() { if (state !== 'paused') return; shut(); state = 'play'; input.clear(); last = 0; acc = 0; sound.wake(); }
  function back() { checker?.terminate(); checker = null; s = rewind(p, s); was = { x: s.odo.x, y: s.odo.y }; foe.hidden = true; note = null; stage.point(null); stage.happen({ k: 'again' }, s); sound.mood(0); resume(); }
  function finished() {
    const n = kept.keys.length;
    open([h('h2', { id: 'wd-card-title' }, `${lock.name} is open`),
      h('ul', { class: 'wd-tally' }, h('li', {}, keyMark(), h('span', {}, n === 3 ? 'All three labelled keys found' : `${n} of 3 labelled keys found`)), h('li', {}, h('span', {}, `Time ${clock(played)}`), h('span', {}, s.falls === 1 ? 'Sent back once' : s.falls ? `Sent back ${s.falls} times` : 'Never sent back'))),
      ending ? h('p', {}, ending) : null,
      h('div', { class: 'wd-actions' }, next ? act('Next lock', 'primary', on.next) : act('Choose lock', 'primary', on.levels), act('Play it again', 'secondary', on.again), next ? act('Choose lock', 'secondary', on.levels) : null)].filter(Boolean));
  }

  const hide = () => { if (document.hidden) pause(); }, first = () => sound.open(), WAKE = ['pointerdown', 'keydown', 'touchend'];
  function start() {
    if (!ready()) { on.noPicture(); return false; }
    root.dataset.hands = hands;
    input = makeInput({ field, stick, buttons, onPause: pause, onHint: hint, onKind: (k) => { hands = k; root.dataset.hands = k; said = null; size(); } });
    look.observe(root); document.addEventListener('visibilitychange', hide); addEventListener('blur', pause); for (const n of WAKE) addEventListener(n, first);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pause(); cancelAnimationFrame(raf); });
    canvas.addEventListener('webglcontextrestored', () => { ready(); paint(1, 1); raf = requestAnimationFrame(frame); });
    for (const e of edges) e.inert = true;
    sound.open(); sound.wake(); sound.start(lock.metal); tell(); paint(1, 1); root.focus({ preventScroll: true }); if (bench !== 'step') raf = requestAnimationFrame(frame);
    return true;
  }
  function close() {
    state = 'off'; stopThinking(); cancelAnimationFrame(raf); look.disconnect(); input?.close(); sound.stop(); document.removeEventListener('visibilitychange', hide); removeEventListener('blur', pause); for (const n of WAKE) removeEventListener(n, first);
    for (const e of edges) e.inert = false; canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  // For the browser checks (?bench): take n steps by hand, or read how long each picture took.
  const hand = { p, get s() { return s; }, get state() { return state; }, gaps, work, ratio: () => ratio, step(n, draw = true) { for (let i = 0; i < n && (state === 'play' || state === 'won'); i++) { advance(); time += 1 / 60; } if (draw) paint(1, n); } };
  return { root, bar, start, close, pause, hand, busy: () => state === 'play' || state === 'paused' };
}
