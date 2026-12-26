// One level being played: the clock, the canvas, the lamp and bulbs along the top, the keys under the thumbs, and the
// pause and finish cards. The rules are in core/, the pictures in draw/.
import { begin, step, clone, keep, FULL } from './core/step.js';
import { T } from './core/build.js';
import { makeStage } from './draw/stage.js';
import { GLASS } from './draw/things.js';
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
const BULB = '<path d="M7.500 0.500h5v4h-5z" fill="currentColor"/><circle cx="10" cy="12.500" r="6.800" fill="#FFC55C"/>';
export const insulator = (colour, got) => { const el = picture('ld-glass', '0 0 20 24', '<path d="M7 2h6l1 5h2.500l1.500 6h-2l1.500 8h-15L4 13H2l1.500-6H6z"/>'); el.style.setProperty('--glass', GLASS[colour]); el.toggleAttribute('data-got', !!got); return el; };
export const clock = (steps) => { const s = Math.floor(steps / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const count = (list) => list.reduce((n, v) => n + (v ? 1 : 0), 0);

// play({ level, from }): starts it. next: the level after this one, or null. on: { next, again, levels, noPicture }
export function makePlay({ level: L, line, from, next, ending = '', progress, sound, calm, bench = '', on }) {
  const hud = {
    lamp: h('span', { class: 'ld-lamp', role: 'img' }, Array.from({ length: FULL }, () => h('i'))),
    heat: L.cold ? h('span', { class: 'ld-heat', role: 'img' }, h('i')) : null, bulbs: h('span'), glass: h('span', { class: 'ld-glasses', role: 'img' }),
  };
  const canvas = h('canvas', { class: 'ld-view', role: 'img', 'aria-label': `${L.name}, being played` });
  const bar = h('div', { class: 'ld-hud' }, hud.lamp, hud.heat || '', h('span', { class: 'ld-count' }, picture('ld-bulb', '0 0 20 20', BULB), hud.bulbs), hud.glass);
  const pauseBtn = h('button', { class: 'ld-pause', type: 'button', 'aria-label': 'Pause', onclick: () => pause() }, picture('ld-icon', '0 0 24 24', '<path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/>'));
  const sign = h('p', { class: 'ld-sign', 'aria-live': 'polite' });
  const title = h('div', { class: 'ld-title' }, h('h1', {}, L.name), h('p', {}, line));
  const arrow = (d) => picture('ld-icon', '0 0 24 24', `<path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
  const key = (press, side, ...kids) => h('div', { class: `ld-key ld-key--${press}`, 'data-press': press, 'data-side': side }, kids);
  const pad = h('div', { class: 'ld-pad', 'aria-hidden': 'true' },
    key('left', 'l', arrow('M15 5l-7 7 7 7')), key('right', 'l', arrow('M9 5l7 7-7 7')), key('swing', 'r', 'Pole'), key('jump', 'r', 'Jump'));
  const card = h('section', { class: 'ld-card', 'aria-labelledby': 'ld-card-title', hidden: true });
  const root = h('main', { class: 'ld-play', id: 'main', tabindex: '-1' }, canvas, bar, pauseBtn, title, sign, pad, card);

  let stage = null, s = begin(L, from), was = clone(s), input = null, raf = 0, last = 0, acc = 0, time = 0;
  let state = 'play', hands = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', shown = '', warmth = -1, said = null, ended = 0, greeted = false;
  let ratio = Math.min(2, globalThis.devicePixelRatio || 1);
  const watch = { n: 0, sum: 0, before: 0, full: ratio, settled: false }, gaps = [], work = [];
  const edges = ['.f-header', '.f-footer', '.f-skip'].map((q) => document.querySelector(q)).filter(Boolean);
  const look = new ResizeObserver(() => { size(); if (stage && state !== 'play') paint(1, 0); });

  // ---- pictures
  function size() {
    const w = root.clientWidth, tall = root.clientHeight; if (!w || !tall || !stage) return;
    stage.size(w, tall, ratio, hands === 'touch' && tall > w ? pad.offsetHeight : 0);
  }
  function paint(part, dt) { stage.draw(s, was, part, time, dt); }
  function ready() { stage = makeStage(canvas, { calm }); if (!stage) return false; stage.load(L); size(); return true; }

  // A phone that can't keep up gets a slightly softer picture rather than a slower one. If softer doesn't help (a phone
  // saving its battery holds every page to 30 pictures a second), the sharp picture comes back and stays.
  function pace(gap) {
    if (watch.settled || gap > 200) return;
    watch.sum += gap; if (++watch.n < 90) return;
    const mean = watch.sum / watch.n; watch.n = 0; watch.sum = 0;
    if (watch.before && mean > watch.before * 0.92) { ratio = watch.full; watch.settled = true; size(); return; }
    if (mean < 19) { watch.before = 0; return; }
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
      if (e.k === 'post') progress.stop(L.id, keep(s));
      if (e.k === 'done') { state = 'won'; progress.finish(L.id, keep(s)); bar.hidden = pauseBtn.hidden = pad.hidden = sign.hidden = true; }
      if (e.k === 'back' || e.k === 'post') tune();
      if (e.k === 'boss' || e.k === 'beaten') tune();
    }
    sound.slide(s.hero.wire >= 0 ? Math.abs(s.hero.wv) : 0);
    tell();
    if (state === 'won' && ++ended === 130) finished();
  }
  function tune() { sound.parts(L.posts.length > 1 ? Math.min(3, Math.round(3 * s.post / (L.posts.length - 1))) : 3, !!(s.boss && s.boss.hp > 0 && s.boss.mode !== 'wait')); }

  // ---- words along the top, only touched when they change
  function tell() {
    const now = `${s.hero.hp}/${count(s.lit)}/${s.glass.join('')}`;
    if (now !== shown) {
      shown = now;
      [...hud.lamp.children].forEach((el, i) => el.toggleAttribute('data-on', i < s.hero.hp)); hud.lamp.setAttribute('aria-label', `Lamp: ${s.hero.hp} of ${FULL}`);
      hud.bulbs.textContent = `${count(s.lit)} of ${L.bulbs.length}`;
      hud.glass.replaceChildren(...L.glass.map((g, i) => insulator(g.colour, s.glass[i]))); hud.glass.setAttribute('aria-label', `${count(s.glass)} of ${L.glass.length} glass insulators`);
    }
    if (hud.heat) { const warm = Math.ceil(s.hero.heat * 10); if (warm !== warmth) { warmth = warm; hud.heat.style.setProperty('--warm', warm / 10); hud.heat.toggleAttribute('data-low', warm < 4); hud.heat.setAttribute('aria-label', `Warmth: ${warm} of 10`); } }
    if (!greeted && (s.t > 200 || Math.abs(s.hero.x - L.posts[from.post || 0].x) > 3 * T)) { greeted = true; title.dataset.gone = ''; }
    const at = state === 'play' && greeted ? L.signs.find((q) => s.hero.x > q.x - 6 * T && s.hero.x < q.x + 8 * T) : null;
    const words = !at ? '' : hands === 'touch' ? at.touch : hands === 'pad' ? at.keys.replace('Arrow keys', 'Stick').replace(/Space/g, 'A') : at.keys;
    if (words !== said) { said = words; sign.textContent = words; sign.toggleAttribute('data-on', !!words); }
  }

  // ---- cards
  const button = (label, look, onclick) => h('button', { class: `f-btn f-btn--${look}`, type: 'button', onclick }, label);
  const toggle = (label, name) => h('button', { class: 'ld-switch', type: 'button', role: 'switch', 'aria-checked': String(!!progress.all[name]), onclick: (e) => { progress.all[name] = !progress.all[name]; progress.write(); sound.levels(); e.currentTarget.setAttribute('aria-checked', String(progress.all[name])); } }, h('span', {}, label), h('i', { 'aria-hidden': 'true' }));
  function open(kids) {
    card.replaceChildren(...kids); card.hidden = false; root.dataset.card = ''; for (const e of edges) e.inert = false;
    card.querySelector('.f-btn--primary').focus({ preventScroll: true });
  }
  function shut() { card.hidden = true; delete root.dataset.card; for (const e of edges) e.inert = true; root.focus({ preventScroll: true }); }
  function pause() {
    if (state === 'paused') return resume();
    if (state !== 'play') return;
    state = 'paused'; input.clear(); sound.rest();
    open([h('h2', { id: 'ld-card-title' }, 'Paused'),
      h('div', { class: 'ld-switches' }, toggle('Sound', 'sound'), toggle('Music', 'music')),
      h('div', { class: 'ld-actions' }, button('Keep going', 'primary', resume), button('Back to the last pole', 'secondary', back), button('Start the level again', 'secondary', on.again), button('Choose level', 'secondary', on.levels))]);
  }
  function resume() { if (state !== 'paused') return; shut(); state = 'play'; input.clear(); last = 0; acc = 0; sound.wake(); }
  function back() { s = begin(L, keep(s)); was = clone(s); stage.happen({ k: 'back' }, s); tune(); resume(); }
  function finished() {
    const missing = L.bulbs.length - count(s.lit), glass = count(s.glass);
    open([h('h2', { id: 'ld-card-title' }, L.arena ? `${L.name} is beaten` : `${L.name} is lit`),
      h('ul', { class: 'ld-tally' },
        h('li', {}, picture('ld-bulb', '0 0 20 20', BULB), h('span', {}, missing ? `${count(s.lit)} of ${L.bulbs.length} bulbs` : 'Every bulb lit')),
        h('li', {}, h('span', { class: 'ld-glasses' }, L.glass.map((g, i) => insulator(g.colour, s.glass[i]))), h('span', {}, `${glass} of ${L.glass.length} insulators`)),
        h('li', {}, h('span', {}, `Time ${clock(s.time)}`), h('span', {}, s.falls === 1 ? '1 fall' : `${s.falls} falls`))),
      L.arena && ending ? h('p', {}, ending) : null,
      h('div', { class: 'ld-actions' }, next ? button('Next level', 'primary', on.next) : button('Choose level', 'primary', on.levels),
        button('Play it again', 'secondary', on.again), next ? button('Choose level', 'secondary', on.levels) : null)].filter(Boolean));
  }

  const hide = () => { if (document.hidden) pause(); };
  const first = () => { sound.open(); };
  function start() {
    if (!ready()) { on.noPicture(); return false; }
    root.dataset.hands = hands;
    input = makeInput({ pad, onPause: pause, onKind: (k) => { hands = k; root.dataset.hands = k; said = null; size(); } });
    size(); look.observe(root); document.addEventListener('visibilitychange', hide); addEventListener('blur', pause);
    for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, first);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pause(); cancelAnimationFrame(raf); });
    canvas.addEventListener('webglcontextrestored', () => { ready(); paint(1, 1); raf = requestAnimationFrame(frame); });
    for (const e of edges) e.inert = true;
    sound.open(); sound.wake(); sound.start(L.world); tune(); tell(); paint(1, 1); root.focus({ preventScroll: true });
    if (bench !== 'step') raf = requestAnimationFrame(frame);
    return true;
  }
  function close() {
    state = 'off'; cancelAnimationFrame(raf); look.disconnect(); input?.close(); sound.stop(); document.removeEventListener('visibilitychange', hide); removeEventListener('blur', pause);
    for (const n of ['pointerdown', 'keydown', 'touchend']) removeEventListener(n, first);
    for (const e of edges) e.inert = false; canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  // For the browser checks (?bench): take n steps by hand, or read how long each picture took.
  const hand = { get s() { return s; }, get state() { return state; }, gaps, work, ratio: () => ratio, step(n, draw = true) { for (let i = 0; i < n && (state === 'play' || state === 'won'); i++) { advance(); time += 1 / 60; } if (draw) paint(1, n); } };
  return { root, bar, start, close, pause, hand, busy: () => state === 'play' || state === 'paused' };
}
