// One night on one floor: the clock, the canvas, the bar along the top, and the pause and finish cards. The rules are
// in core/, the pictures in draw/. With friends on their own phones one screen runs the night and sends it round; the
// others play it on by themselves between messages, so nobody waits for the network to see their own turn.
import { begin, step, clone, hour, TICK, KEYS } from './core/step.js';
import { pack, unpack } from './core/pack.js';
import { makeStage } from './draw/stage.js';
import { CREW } from './draw/looks.js';
import { makeInput } from './input.js';

const STEP = 1000 / 60, HOLD = 150, SEND = 6, LOST = 1500;
export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v); }
  el.append(...kids.flat().filter((x) => x != null)); return el;
};
export const icon = (body, cls = 'bx-icon') => { const s = h('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`; return s; };
export const ICONS = {
  key: '<circle cx="8" cy="8" r="4.5"/><path d="M11.300 11.300 20 20M16 16l3-3M19 19l2-2"/>', tile: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M9 12l3-3"/>', pause: '<path d="M8.500 5v14M15.500 5v14" stroke-width="3.400"/>',
  find: '<path d="M4 9h16v11H4z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
};
export const clock = (steps) => { const s = Math.floor(steps / TICK); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const LOSTWORDS = { umbrella: 'an umbrella', 'opera-glass': 'opera glasses', glove: 'a blue glove', lantern: 'a lantern', magnifier: 'a magnifying glass', watch: 'a pocket watch', compass: 'a compass', teacup: 'a teacup', scarab: 'a scarab brooch', spyglass: 'a spyglass', comb: 'a comb', shell: 'a shell', tweezers: 'tweezers', torch: 'a torch', ticket: 'a ticket' };
export const lostWords = (f) => LOSTWORDS[f.item];

// role: 'alone' or 'shared' (this screen has everyone), 'host' (runs it for the other phones), 'guest'
// seats: [{ n, name }], me: which cleaner this device steers (null: it only shows the museum), pad: steer only, no picture
export function makePlay({ floor: f, role = 'alone', people = 1, seats = null, me = 0, seed = 1, pad = false, night = null, next = null, progress, sound, calm, bench = '', pass = null, on }) {
  const inRoom = role === 'host' || role === 'guest', count = seats ? seats.length : people, all = progress.all;
  let runs = role !== 'guest';
  const canvas = h('canvas', { class: 'bx-view', role: 'img', 'aria-label': `${f.name}, being polished` });
  const shine = h('span'), keys = h('span', { class: 'bx-keys', role: 'img' }, Array.from({ length: KEYS }, () => icon(ICONS.key))), face = h('span', { class: 'bx-clock', role: 'img' });
  face.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="bx-gone" fill="none"/><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path class="bx-hand" d="M12 12V5" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><path class="bx-hand bx-hand--long" d="M12 12V3.500" stroke="currentColor" stroke-width="1.400" stroke-linecap="round"/></svg>';
  const [gone, hand, long] = face.querySelectorAll('path');
  const bar = h('div', { class: 'bx-hud' }, h('span', { class: 'bx-count' }, icon(ICONS.tile), shine), keys, face);
  const pauseBtn = h('button', { class: 'bx-pause', type: 'button', 'aria-label': 'Pause', onclick: () => pause() }, icon(ICONS.pause));
  const how = h('p', { class: 'bx-how' }), title = h('div', { class: 'bx-title' }, h('h1', {}, f.name), h('p', {}, f.line), how);
  const sign = h('p', { class: 'bx-sign', 'aria-live': 'polite' });
  const arrow = (d, p) => h('div', { class: `bx-key bx-key--${d}`, 'data-way': d }, icon(p));
  const arrows = h('div', { class: 'bx-arrows', 'aria-hidden': 'true' }, arrow(3, '<path d="M5 15l7-7 7 7"/>'), arrow(2, '<path d="M15 5l-7 7 7 7"/>'), arrow(0, '<path d="M9 5l7 7-7 7"/>'), arrow(1, '<path d="M5 9l7 7 7-7"/>'));
  const card = h('section', { class: 'bx-card', 'aria-labelledby': 'bx-card-title', hidden: true });
  const mine = seats && me != null ? h('div', { class: 'bx-mine', style: `--coat:${CREW[me].ink}` }, h('i', { 'aria-hidden': 'true' }), h('p', {}, `You are ${CREW[me].name}`), h('p', { class: 'bx-mine__how' }, 'Swipe to steer. Look for this colour on the big screen.')) : null;
  const root = h('main', { class: 'bx-play', id: 'main', tabindex: '-1' }, pad ? mine : canvas, bar, pauseBtn, pad ? null : title, sign, arrows, card);

  let stage = null, s = begin(f, { cleaners: count, seed, brisk: all.gentle && !inRoom ? .8 : 1 }), was = clone(s), input = null, raf = 0, last = 0, acc = 0, time = 0, hold = HOLD, ended = 0, state = 'play', wants = new Array(count).fill(-1);
  let hands = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', shown = '', told = 0, away = false, heard = 0, swapped = false, sent = 0, held = false, clockAt = -1, rest = false, lone = false;
  let ratio = Math.min(2, globalThis.devicePixelRatio || 1);
  if (night) { const q = unpack(f, night); if (q && q.cleaners.length === count) { s = q; was = clone(s); hold = 40; } }
  const watch = { n: 0, sum: 0, before: 0, full: ratio, settled: false }, gaps = [], work = [];
  const edges = ['.f-header', '.f-footer', '.f-skip'].map((q) => document.querySelector(q)).filter(Boolean);
  const look = new ResizeObserver(() => { size(); if (stage && state !== 'play') paint(1, 0); });

  // ---- pictures
  function size() {
    const w = root.clientWidth, tall = root.clientHeight; if (!w || !tall || !stage) return;
    const flat = tall < 480, up = tall > w, css = getComputedStyle(root), inset = (n) => parseFloat(css.getPropertyValue(`padding-${n}`)) || 0, own = all.arrows && hands === 'touch';
    stage.size(w, tall, ratio, { top: inset('top') + (flat ? 6 : 76), bottom: inset('bottom') + (own && up ? 216 : up ? 72 : 6), left: inset('left') + (flat ? (own ? 204 : 104) : 0), right: inset('right') + (flat ? 76 : 0) });
    swapped = stage.swapped;
  }
  function paint(part, dt) { if (stage) stage.draw(s, was, part, time, dt); }
  function ready() { if (pad) return true; stage = makeStage(canvas, { calm }); if (!stage) return false; stage.load(f); size(); return true; }
  // a phone that can't keep up gets a slightly softer picture rather than a slower one
  function pace(gap) {
    if (watch.settled || gap > 200) return;
    watch.sum += gap; if (++watch.n < 90) return;
    const mean = watch.sum / watch.n; watch.n = 0; watch.sum = 0;
    if (watch.before && mean > watch.before * .92) { ratio = watch.full; watch.settled = true; size(); return; }
    if (mean < 19) { watch.before = 0; return; }
    if (ratio <= 1) { watch.settled = true; return; }
    watch.before = mean; ratio = Math.max(1, ratio * .78); size();
  }

  // ---- the clock: the rules always take whole sixtieths, and the picture is drawn in between them
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const gap = last ? now - last : STEP; last = now;
    if (state === 'paused' || state === 'over') { input.read(); const p = input.press(); if (hands === 'pad' && p && !held) card.querySelector('.f-btn--primary')?.click(); held = p; if (state === 'over' && !pad) { time += Math.min(gap, 100) / 1000; paint(1, Math.min(gap, 100) / STEP); } return; }
    const t0 = performance.now(); acc += gap > 250 ? STEP : Math.abs(gap - STEP) < 1.6 ? STEP : gap;
    let n = 0; while (acc >= STEP - .01 && n++ < 6) { acc -= STEP; advance(); }
    if (acc > STEP) acc = 0; if (state === 'off') return;
    time += Math.min(gap, 100) / 1000; paint(Math.max(0, Math.min(1, acc / STEP)), Math.min(gap, 100) / STEP); pace(gap);
    if (bench) { gaps.push(gap); work.push(performance.now() - t0); }
  }
  function ask() {
    const got = input.read().map((d) => (stage ? stage.turn(d) : d >= 0 && swapped ? [1, 0, 3, 2][d] : d));
    if (inRoom) { const d = got[0]; if (d >= 0 && me != null) { wants[me] = d; if (!runs) pass?.({ type: 'steer', way: d }); } } else got.forEach((d, n) => { if (d >= 0) wants[n] = d; });
    return got.some((d) => d >= 0);
  }
  function advance() {
    const moved = ask();
    if (!runs && rest) return;
    if (!runs && Date.now() - heard > LOST) { if (!away) { away = true; tell(true); } return; }
    if (away) { away = false; tell(true); }
    // a moment to look round before it starts. Alone, the first turn starts it.
    if (hold > 0) { hold = moved && !inRoom ? 0 : hold - 1; was = s; if (runs) share(); if (hold === 0) title.dataset.gone = ''; tell(); return; }
    was = clone(s); step(f, s, wants); wants.fill(-1);
    for (const e of s.events) {
      stage?.happen(e, s); if (!pad || e.n === me) sound.hear(e);
      if (e.k === 'caught' && (e.n === me || !inRoom)) navigator.vibrate?.(60);
    }
    if (!pad) sound.slide(Math.max(0, ...s.cleaners.map((c) => (c.state === 'free' ? c.v : 0))));
    if (runs) share(); tell();
    if (s.state !== 'play') { if (!ended) { bar.hidden = pauseBtn.hidden = sign.hidden = arrows.hidden = true; progress.drop(); } if (++ended === (s.state === 'won' ? 170 : 90)) over(); }
  }
  function share(now = false) { if (role === 'alone' || role === 'shared' || (!now && ++sent % SEND)) return; pass?.({ type: 'night', hold, swap: swapped ? 1 : 0, rest: state === 'paused' ? 1 : 0, s: pack(f, s) }); }

  // ---- words along the top, only touched when they change
  function tell(force) {
    const most = f.polish.length * s.coats, done = s.left ? Math.min(99, Math.floor(100 * (most - s.left) / most)) : 100, now = `${done}/${s.keys}`;
    if (now !== shown) { shown = now; shine.textContent = `${done}%`; [...keys.children].forEach((k, i) => k.toggleAttribute('data-on', i < s.keys)); keys.setAttribute('aria-label', `${s.keys} spare ${s.keys === 1 ? 'key' : 'keys'}`); }
    const at = Math.floor(s.t / 30); if (at !== clockAt) {
      clockAt = at; const q = hour(f, s), a = q / 12 * Math.PI * 2; hand.setAttribute('transform', `rotate(${q * 30} 12 12)`); long.setAttribute('transform', `rotate(${(q % 1) * 360} 12 12)`);
      gone.setAttribute('d', `M12 12V2A10 10 0 0 1 ${12 + Math.sin(a) * 10} ${12 - Math.cos(a) * 10}z`); face.toggleAttribute('data-late', q > 5); face.setAttribute('aria-label', `${Math.floor(q) || 12} o’clock. The museum opens at six.`);
      sound.parts(done < 25 ? 0 : done < 50 ? 1 : done < 75 ? 2 : 3, q > 5);
    }
    let words = '';
    if (away) words = 'Waiting for the Host’s screen'; else if (hold === 0 && s.state === 'play') {
      if (s.locked) words = s.keys ? 'Locked in. A spare key is on its way.' : 'Locked in, and no spare keys left.';
      else if (me != null && inRoom && s.cleaners[me].state === 'case') words = 'You’re in a case. A friend can let you out.';
      else if (s.lost.state === 1) words = `Somebody left ${lostWords(f)} behind.`;
      else if (s.t < 420) words = f.tip; else if (hour(f, s) > 5) words = 'The doors open at six.';
    }
    if (words !== told || force) { told = words; if (words) sign.textContent = words; sign.toggleAttribute('data-on', !!words); }
    if (!pad && hold > 0 && how.dataset.for !== hands) { how.dataset.for = hands; how.textContent = role === 'shared' ? 'Arrow keys for one, W A S D for the other. Controllers work too.' : hands === 'touch' ? (all.arrows ? 'Tap an arrow to turn. You keep going by yourself.' : 'Swipe to turn. You keep going by yourself.') : hands === 'pad' ? 'Stick to turn. You keep going by yourself.' : 'Arrow keys to turn. You keep going by yourself.'; }
  }

  // ---- cards
  const button = (label, kind, onclick) => h('button', { class: `f-btn f-btn--${kind}`, type: 'button', onclick }, label);
  const toggle = (label, name, after) => h('button', { class: 'bx-switch', type: 'button', role: 'switch', 'aria-checked': String(!!all[name]), onclick: (e) => { all[name] = !all[name]; progress.write(); after?.(); e.currentTarget.setAttribute('aria-checked', String(all[name])); } }, h('span', {}, label), h('i', { 'aria-hidden': 'true' }));
  function open(kids) { card.replaceChildren(...kids.filter(Boolean)); card.hidden = false; root.dataset.card = ''; for (const e of edges) e.inert = false; (card.querySelector('.f-btn--primary') || card.querySelector('button'))?.focus({ preventScroll: true }); }
  function shut() { card.hidden = true; delete root.dataset.card; for (const e of edges) e.inert = true; root.focus({ preventScroll: true }); }
  const switches = () => h('div', { class: 'bx-switches' }, toggle('Sound', 'sound', sound.levels), toggle('Music', 'music', sound.levels), matchMedia('(pointer: coarse)').matches ? toggle('Arrows on screen', 'arrows', () => { root.toggleAttribute('data-arrows', all.arrows); size(); if (!pad) paint(1, 0); }) : null);
  function pause() {
    if (state === 'paused') return resume(); if (state !== 'play' || ended) return;
    // a guest's phone can look at its settings, but the night goes on
    state = runs ? 'paused' : 'play'; input.clear(); if (runs) { sound.rest(); share(true); if (role === 'alone' && hold === 0) progress.keep(f.id, pack(f, s)); }
    open([h('h2', { id: 'bx-card-title' }, runs ? 'Paused' : 'The night goes on'), switches(),
      h('div', { class: 'bx-actions' }, button(runs ? 'Keep going' : 'Back to the floor', 'primary', resume), ...on.ways.map((w) => button(w.label, 'secondary', w.go)))]);
  }
  function resume() { shut(); if (state !== 'paused') return; state = 'play'; input.clear(); last = 0; acc = 0; sound.wake(); share(true); }
  const result = () => ({ how: s.state, time: s.t, used: s.used, left: s.left, item: s.lost.state === 2 });
  function over() {
    if (state === 'over') return; const r = result(), won = r.how === 'won', kept = won && !inRoom ? progress.finish(f.id, r) : null; state = 'over'; if (runs && inRoom) { share(true); pass?.({ type: 'end', ...r }); }
    const cleaned = seats && won ? [...s.cleaners].sort((a, b) => b.polished - a.polished) : [];
    open([h('h2', { id: 'bx-card-title' }, won ? (f.last ? 'Good morning. Come in.' : `${f.name} shines`) : r.how === 'late' ? 'Six o’clock, and still dull' : 'Locked in for the night'),
      won ? h('ul', { class: 'bx-tally' }, h('li', {}, icon(ICONS.clock), h('span', {}, `${clock(r.time)}${kept?.best && r.time <= f.par * TICK ? `, under the ${clock(f.par * TICK)} to beat` : kept?.best ? ', your best yet' : ''}`)), h('li', {}, icon(ICONS.key), h('span', {}, r.used ? `${r.used} spare ${r.used === 1 ? 'key' : 'keys'} used` : 'No spare keys used')), h('li', {}, icon(ICONS.find), h('span', {}, r.item ? `Found ${lostWords(f)}` : 'Something is still lost on this floor')))
        : h('p', {}, r.how === 'late' ? `${r.left} ${r.left === 1 ? 'tile' : 'tiles'} short. The visitors were very polite about it.` : `Everyone was in a case, with ${r.left} ${r.left === 1 ? 'tile' : 'tiles'} to go and no spare keys left.`),
      cleaned.length > 1 ? h('p', {}, `Most tiles: ${seats[cleaned[0].n].name}, ${cleaned[0].polished}.`) : null,
      on.over ? on.over(r) : h('div', { class: 'bx-actions' }, won && next !== null ? button('Next floor', 'primary', on.next) : button(won ? 'Choose floor' : 'Try again', 'primary', won ? on.floors : on.again), won ? button('Polish it again', 'secondary', on.again) : null, won && next === null ? null : button('Choose floor', 'secondary', on.floors))]);
  }

  // ---- from the other phones
  function receive(m) {
    if (runs) return; const q = unpack(f, m.s); if (!q) return; heard = Date.now(); swapped = pad ? !!m.swap : swapped; hold = m.hold; if (hold === 0) title.dataset.gone = '';
    if (rest !== !!m.rest) { rest = !!m.rest; told = 0; sign.textContent = 'Paused by the Host'; sign.toggleAttribute('data-on', rest); }
    if (rest) { s = q; was = clone(s); return; }
    // catch the message up to where this phone already is, so nothing jumps backwards
    const ahead = s.t - q.t, mineWant = me != null ? s.cleaners[me].want : -1; if (me != null && q.cleaners[me].state === 'free' && mineWant >= 0) q.cleaners[me].want = mineWant;
    if (ahead > 0 && ahead < 24) for (let k = 0; k < ahead - (ahead > 9 ? 1 : 0); k++) step(f, q); else if (ahead <= 0 && ahead > -4) step(f, q);
    q.events = []; s = q; was = was.t < s.t ? was : clone(s); if (s.state !== 'play' && !ended) tell();
  }
  const steer = (n, way) => { if (runs && n >= 0 && n < count) wants[n] = way; };
  // someone left for good
  function people2({ gone: left = [] }) { for (const n of left) { const c = s.cleaners[n]; if (c && c.state !== 'gone') { c.state = 'gone'; c.d = -1; c.p = 0; } } }
  // the Host's phone has gone quiet: the floor waits under a card that lets somebody else take over
  function stranded(bar, name) {
    if (!bar) { if (lone) { lone = false; shut(); } return; }
    if (state !== 'play') return; lone = true; open([h('h2', { id: 'bx-card-title' }, 'The floor is waiting'), bar.childElementCount ? bar : h('p', {}, `${name || 'The Host'}’s phone is away.`)]);
  }

  const hide = () => { if (document.hidden && runs) pause(); }, blur = () => { if (!inRoom) pause(); }, first = () => sound.open();
  function start() {
    if (!ready()) { on.noPicture(); return false; }
    root.dataset.hands = hands; root.toggleAttribute('data-arrows', all.arrows); if (pad) root.dataset.pad = ''; heard = Date.now() + 4000;
    input = makeInput({ surface: root, people: inRoom ? 1 : people, onPause: pause, onKind: (k) => { hands = k; root.dataset.hands = k; size(); } });
    size(); look.observe(root); document.addEventListener('visibilitychange', hide); addEventListener('blur', blur);
    for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, first);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (runs) pause(); cancelAnimationFrame(raf); });
    canvas.addEventListener('webglcontextrestored', () => { ready(); paint(1, 1); raf = requestAnimationFrame(frame); });
    for (const e of edges) e.inert = true;
    sound.open(); sound.wake(); if (!pad) sound.start(); tell(); paint(1, 1); root.focus({ preventScroll: true });
    if (bench !== 'step') raf = requestAnimationFrame(frame); return true;
  }
  function close() {
    state = 'off'; cancelAnimationFrame(raf); look.disconnect(); input?.close(); sound.stop(); document.removeEventListener('visibilitychange', hide); removeEventListener('blur', blur);
    for (const n of ['pointerdown', 'keydown', 'touchend']) removeEventListener(n, first);
    for (const e of edges) e.inert = false; if (stage) canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  // For the browser checks (?bench): take n steps by hand, or read how long each picture took.
  const handle = { get s() { return s; }, get state() { return state; }, f, gaps, work, ratio: () => ratio, turn: (d) => (stage ? stage.turn(d) : d), step(n, draw = true) { for (let i = 0; i < n && state === 'play'; i++) { advance(); time += 1 / 60; } if (draw) paint(1, draw === true ? n : draw); } };
  return { root, bar, start, close, pause, receive, steer, people: people2, stranded, role: { host: role === 'host', pad }, save: () => pack(f, s), hand: handle, over, busy: () => (state === 'play' || state === 'paused') && !ended };
}
