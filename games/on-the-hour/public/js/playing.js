// One level being played: the clock, the canvas, the watch and the doors along the top, and the pause and finish cards.
// The rules are in core/, the pictures in draw/.
import { begin, step, clone, keep } from './core/step.js';
import { makeStage } from './draw/stage.js';
import { makeInput } from './input.js';

const STEP = 1000 / 60;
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
export const doorMark = () => picture('oh-door', '0 0 20 24', '<path d="M3 23V9a7 7 0 0 1 14 0v14z" fill="currentColor"/><circle cx="13" cy="15" r="1.600" fill="var(--plate-solid, #1E2B42)"/>');
const DIAL = '<circle cx="20" cy="22" r="16.500" fill="#FFF6E0" stroke="#E0AC48" stroke-width="3"/><path d="M17 1h6v4h-6z" fill="#E0AC48"/><path d="M20 9v3M20 32v3M7 22h3M30 22h3" stroke="#1E2B42" stroke-width="2"/><g class="oh-hand"><path d="M20 24V10" stroke="#C93F1E" stroke-width="2.800" stroke-linecap="round"/></g><circle cx="20" cy="22" r="2.200" fill="#1E2B42"/>';
export const clock = (steps) => { const s = Math.floor(steps / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const count = (list) => list.reduce((n, v) => n + (v ? 1 : 0), 0);

// from: where to set out. next: the level after this one, or null. on: { next, again, levels, noPicture }
export function makePlay({ level: L, line, from, next, ending = '', progress, sound, calm, bench = '', on }) {
  const hud = { dial: picture('oh-dial', '0 0 40 40', DIAL), secs: h('span', { class: 'oh-secs' }), gain: h('span', { class: 'oh-gain', 'aria-hidden': 'true' }), doors: h('span') };
  const canvas = h('canvas', { class: 'oh-view', role: 'img', 'aria-label': `${L.place}, being played` });
  const field = h('div', { class: 'oh-field' });
  const bar = h('div', { class: 'oh-hud' }, h('span', { class: 'oh-watch' }, hud.dial, hud.secs, hud.gain), h('span', { class: 'oh-count' }, doorMark(), hud.doors));
  const pauseBtn = h('button', { class: 'oh-pause', type: 'button', 'aria-label': 'Pause', onclick: () => pause() }, picture('oh-icon', '0 0 24 24', '<path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/>'));
  const sign = h('p', { class: 'oh-sign', 'aria-live': 'polite' });
  const title = h('div', { class: 'oh-title' }, h('h1', {}, L.name), h('p', {}, line));
  const pad = h('div', { class: 'oh-pad', 'aria-hidden': 'true' }, h('span', { 'data-press': 'tuck' }, 'Tuck'), h('span', { 'data-press': 'jump' }, 'Jump'));
  const card = h('section', { class: 'oh-card', 'aria-labelledby': 'oh-card-title', hidden: true });
  const root = h('main', { class: 'oh-play', id: 'main', tabindex: '-1' }, canvas, field, bar, pauseBtn, title, sign, pad, card);

  let stage = null, s = begin(L, from), was = clone(s), input = null, raf = 0, last = 0, acc = 0, time = 0;
  let state = 'play', hands = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', shown = '', said = null, ended = 0, greeted = false, gone = 0;
  let ratio = Math.min(2, globalThis.devicePixelRatio || 1);
  const watch = { n: 0, sum: 0, before: 0, full: ratio, plain: false, settled: false }, gaps = [], work = [];
  const edges = ['.f-header', '.f-footer', '.f-skip'].map((q) => document.querySelector(q)).filter(Boolean);
  const look = new ResizeObserver(() => { size(); if (stage && state !== 'play') paint(1, 0); });

  // ---- pictures
  function size() { const w = root.clientWidth, tall = root.clientHeight; if (w && tall && stage) stage.size(w, tall, ratio); }
  function paint(part, dt) { stage.draw(s, was, part, time, dt); }
  function ready() { stage = makeStage(canvas, { calm }); if (!stage) return false; stage.load(L); size(); return true; }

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
    if (state !== 'play' && state !== 'won') { const p = input.read(); if (hands === 'pad' && p.jump && !frame.held) card.querySelector('.f-btn--primary')?.click(); frame.held = p.jump; return; }
    const t0 = performance.now();
    acc += gap > 250 ? STEP : Math.abs(gap - STEP) < 1.6 ? STEP : gap;
    let n = 0; while (acc >= STEP - 0.01 && n++ < 6) { acc -= STEP; advance(); }
    if (acc > STEP) acc = 0;
    if (state === 'off') return;
    const part = Math.max(0, Math.min(1, acc / STEP)); time += Math.min(gap, 100) / 1000; paint(part, Math.min(gap, 100) / STEP);
    pace(gap);
    if (bench) { gaps.push(gap); work.push(performance.now() - t0); }
  }
  function advance() {
    was = clone(s); step(L, s, input.read());
    for (const e of s.events) {
      stage.happen(e, s); sound.hear(e);
      if (e.k === 'clock') { progress.stop(L.id, keep(s)); if (!L.onlyWatch) gain(`+${L.clocks[e.n].gives}`); }
      if (e.k === 'knock' && e.lost) gain(`−${e.lost}`, true);
      if (e.k === 'done') { state = 'won'; progress.finish(L.id, keep(s)); sound.toll(L.hour); bar.hidden = pauseBtn.hidden = pad.hidden = sign.hidden = true; }
      if (e.k === 'back' || e.k === 'clock') tune();
    }
    if (state === 'play') sound.run(s, L.paths[s.path]?.kind);
    tell();
    if (state === 'won' && ++ended === 130) finished();
  }
  function tune() { sound.parts(Math.min(3, Math.round(3 * s.clock / (L.clocks.length - 1)))); }
  function gain(words, bad = false) { hud.gain.textContent = words; hud.gain.toggleAttribute('data-bad', bad); hud.gain.dataset.on = ''; gone = s.t + 80; }

  // ---- words along the top, only touched when they change
  function tell() {
    const left = Math.max(0, Math.ceil(s.secs / 60)), now = `${left}/${count(s.door)}`;
    if (now !== shown) {
      shown = now; hud.secs.textContent = left; hud.dial.style.setProperty('--turn', `${(left % 60) * 6}deg`);
      hud.secs.setAttribute('aria-label', `${left} seconds left`); bar.toggleAttribute('data-low', left <= 10);
      hud.doors.textContent = `${count(s.door)} of ${L.doors.length}`; hud.doors.setAttribute('aria-label', `${count(s.door)} of ${L.doors.length} doors told the time`);
    }
    if (gone && s.t > gone) { gone = 0; delete hud.gain.dataset.on; }
    if (!greeted && s.time > (from.time || 0) + 130) { greeted = true; title.dataset.gone = ''; }
    const at = state === 'play' && greeted ? L.signs.find((q) => s.x > q.x - 16 && s.x < q.x + 12) : null;
    const words = !at ? '' : hands === 'touch' ? at.touch : hands === 'pad' ? at.keys.replace('Space', 'A').replace('Down or Shift', 'B') : at.keys;
    if (words !== said) { said = words; if (words) sign.textContent = words; sign.toggleAttribute('data-on', !!words); }
  }

  // ---- cards
  const button = (label, kind, onclick) => h('button', { class: `f-btn f-btn--${kind}`, type: 'button', onclick }, label);
  const toggle = (label, name) => h('button', { class: 'oh-switch', type: 'button', role: 'switch', 'aria-checked': String(!!progress.all[name]), onclick: (e) => { progress.all[name] = !progress.all[name]; progress.write(); sound.levels(); e.currentTarget.setAttribute('aria-checked', String(progress.all[name])); } }, h('span', {}, label), h('i', { 'aria-hidden': 'true' }));
  function open(kids) {
    card.replaceChildren(...kids); card.hidden = false; root.dataset.card = ''; for (const e of edges) e.inert = false;
    card.querySelector('.f-btn--primary').focus({ preventScroll: true });
  }
  function shut() { card.hidden = true; delete root.dataset.card; for (const e of edges) e.inert = true; root.focus({ preventScroll: true }); }
  function pause() {
    if (state === 'paused') return resume();
    if (state !== 'play') return;
    state = 'paused'; input.clear(); sound.rest();
    open([h('h2', { id: 'oh-card-title' }, 'Paused'),
      h('div', { class: 'oh-switches' }, toggle('Sound', 'sound'), toggle('Music', 'music')),
      h('div', { class: 'oh-actions' }, button('Keep going', 'primary', resume), button('Back to the last clock', 'secondary', back), button('Start the level again', 'secondary', on.again), button('Choose level', 'secondary', on.levels))]);
  }
  function resume() { if (state !== 'paused') return; shut(); state = 'play'; input.clear(); last = 0; acc = 0; sound.wake(); }
  function back() { s = begin(L, keep(s)); was = clone(s); stage.happen({ k: 'back' }, s); tune(); resume(); }
  function finished() {
    const doors = count(s.door), all = doors === L.doors.length, left = Math.ceil(s.secs / 60);
    open([h('h2', { id: 'oh-card-title' }, `${L.name}, on the hour`),
      h('ul', { class: 'oh-tally' },
        h('li', {}, doorMark(), h('span', {}, all ? 'Every door has the time' : `${doors} of ${L.doors.length} doors have the time`)),
        h('li', {}, picture('oh-dial', '0 0 40 40', DIAL), h('span', {}, `${left} ${left === 1 ? 'second' : 'seconds'} left on the watch`)),
        h('li', {}, h('span', {}, `Time ${clock(s.time)}`), h('span', {}, s.falls === 1 ? '1 fall' : `${s.falls} falls`), h('span', {}, s.knocks === 1 ? '1 knock' : `${s.knocks} knocks`))),
      ending ? h('p', {}, ending) : null,
      h('div', { class: 'oh-actions' }, next ? button('Next level', 'primary', on.next) : button('Choose level', 'primary', on.levels),
        button('Play it again', 'secondary', on.again), next ? button('Choose level', 'secondary', on.levels) : null)].filter(Boolean));
  }

  const hide = () => { if (document.hidden) pause(); };
  const first = () => { sound.open(); };
  function start() {
    if (!ready()) { on.noPicture(); return false; }
    root.dataset.hands = hands;
    input = makeInput({ field, pad, onPause: pause, onKind: (k) => { hands = k; root.dataset.hands = k; said = null; } });
    look.observe(root); document.addEventListener('visibilitychange', hide); addEventListener('blur', pause);
    for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, first);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pause(); cancelAnimationFrame(raf); });
    canvas.addEventListener('webglcontextrestored', () => { ready(); paint(1, 1); raf = requestAnimationFrame(frame); });
    for (const e of edges) e.inert = true;
    sound.open(); sound.wake(); sound.start(L.hour); tune(); tell(); paint(1, 1); root.focus({ preventScroll: true });
    if (bench !== 'step') raf = requestAnimationFrame(frame);
    return true;
  }
  function close() {
    state = 'off'; cancelAnimationFrame(raf); look.disconnect(); input?.close(); sound.stop(); document.removeEventListener('visibilitychange', hide); removeEventListener('blur', pause);
    for (const n of ['pointerdown', 'keydown', 'touchend']) removeEventListener(n, first);
    for (const e of edges) e.inert = false; canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  // For the browser checks (?bench): take n steps by hand, or read how long each picture took.
  const hand = { level: L, get s() { return s; }, get state() { return state; }, gaps, work, ratio: () => ratio, step(n, draw = true) { for (let i = 0; i < n && (state === 'play' || state === 'won'); i++) { advance(); time += 1 / 60; } if (draw) paint(1, n); } };
  return { root, bar, start, close, pause, hand, busy: () => state === 'play' || state === 'paused' };
}
