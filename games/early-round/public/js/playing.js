// One race on one screen: the clock, the canvas, the few words over it, and the pause and finish cards. The rules are in
// core/, the pictures in draw/. With friends, every phone runs the whole race but only steers its own cart; the Host's
// also drives the computer's. They tell each other where their carts are ten times a second.
import { begin, step, clone, speed, REST, WAIT } from './core/step.js';
import { CARTS } from './core/carts.js';
import { makeTrack, groundKind } from './core/track.js';
import { makeBot } from './core/bot.js';
import { packCart, packDrop, readCart, readDrop, take } from './core/pack.js';
import { makeRun, openRun } from './core/run.js';
import { makeStage } from './draw/stage.js';
import { PAINT } from './draw/carts.js';
import { makeInput } from './input.js';
import { h, icon, ICONS, nth, time, PACES } from './words.js';

const STEP = 1000 / 60, SEND = 6;

// mode: 'race' (against the computer), 'alone' (against your own best run) or 'room'
// kinds: which cart starts in each place on the grid. me: this device's place, or null if it only shows the race
// names: who sits in each cart; a place with no name is the computer's
export function makeRace({ spec, mode = 'race', kinds, me = 0, names = [], host = true, seed = 1, pace = 'steady', next = null, progress, sound, calm, bench = '', pass = null, on }) {
  const room = mode === 'room', all = progress.all, T = makeTrack(spec), P = PACES[pace] || PACES.steady, human = (n) => names[n] != null;
  const canvas = h('canvas', { class: 'er-view', role: 'img', 'aria-label': `${T.name}, seen from behind your cart` });
  const place = h('span', { class: 'er-place' }), lap = h('span', { class: 'er-lap' }), bar = h('div', { class: 'er-hud', role: 'status' }, place, lap);
  const pauseBtn = h('button', { class: 'er-pause', type: 'button', 'aria-label': 'Pause', onclick: () => pause() }, icon(ICONS.pause));
  const mine = me == null ? null : CARTS[kinds[me]], how = h('p', { class: 'er-how' }), title = h('div', { class: 'er-title' }, h('h1', {}, T.name), how), count = h('div', { class: 'er-count', 'aria-live': 'assertive' }), sign = h('p', { class: 'er-sign', 'aria-live': 'polite' });
  const left = h('span', { class: 'er-left' }), useBtn = h('div', { class: 'er-use' }, mine ? icon(ICONS[mine.id]) : null, left, h('span', { class: 'er-word' }, mine?.item || '')), slideBtn = h('div', { class: 'er-slide' }, icon(ICONS.slide), h('span', {}, 'Slide')), wheel = h('div', { class: 'er-wheel', 'aria-hidden': 'true' }, h('i')), hint = h('div', { class: 'er-hint', 'aria-hidden': 'true' }, 'Steer here');
  const pads = h('div', { class: 'er-pads', 'aria-hidden': 'true' }, slideBtn, useBtn), card = h('section', { class: 'er-card', 'aria-labelledby': 'er-card-title', hidden: true }), map = plan(), list = me == null ? h('ol', { class: 'er-list' }) : null;
  const root = h('main', { class: 'er-play', id: 'main', tabindex: '-1' }, canvas, bar, map.el, list, pauseBtn, title, count, sign, wheel, hint, pads, card); if (me == null) { pads.hidden = hint.hidden = true; }

  let s = begin(T, { kinds, wait: bench ? 60 : WAIT }), was = clone(s), stage = null, input = null, raf = 0, last = 0, acc = 0, clock = 0, state = 'play', hands = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', shown = '', said = '', words = '', until = 0, ended = 0, padDown = false, focus = me ?? 0, focusAt = 0, finals = null, away = new Set(), left1 = '', asking = 0, askAt = 0, heard = null;
  let ratio = Math.min(2, globalThis.devicePixelRatio || 1); const pacer = { n: 0, sum: 0, before: 0, full: ratio, settled: false }, gaps = [], work = [], fresh = [];
  const bots = kinds.map((_, n) => makeBot(T, n, { skill: P.skill, seed: seed + n * 31 })), guide = me == null ? null : makeBot(T, me, { skill: 0.7, seed: 5 }), run = mode === 'alone' ? makeRun() : null, best = mode === 'alone' ? openRun(progress.of(T.id).run) : null;
  s.carts.forEach((c) => { if (!human(c.n) && c.n !== me) c.tune = P.tune; });
  const edges = ['.f-header', '.f-footer', '.f-skip'].map((q) => document.querySelector(q)).filter(Boolean), look = new ResizeObserver(() => { size(); if (state !== 'play') paint(1, 0); });

  // ---- pictures
  function size() { const w = root.clientWidth, t = root.clientHeight; if (w && t && stage) stage.size(w, t, ratio, 0); }
  function ghost() { if (!best || !all.ghost && all.ghost != null) return null; const p = best(Math.max(0, s.t)); return p && s.t >= 0 ? { ...s.carts[0], ...p, vx: 0, vz: 0, skid: 0, slide: 0, push: 0, air: 0, out: 0, items: 0 } : null; }
  function paint(part, dt) { stage?.draw(s, was, part, clock, dt, focus, { wideShot: me == null || !!s.carts[focus].done, ghost: ghost() }); }
  function ready() { stage = makeStage(canvas, { calm }); if (!stage) return false; stage.load(T); size(); return true; }
  // a phone that can't keep up gets a slightly softer picture rather than a slower one
  function keepPace(gap) {
    if (pacer.settled || gap > 200) return; pacer.sum += gap; if (++pacer.n < 80) return; const mean = pacer.sum / pacer.n; pacer.n = 0; pacer.sum = 0;
    if (pacer.before && mean > pacer.before * 0.93) { ratio = pacer.full; pacer.settled = true; size(); return; } if (mean < 19) { pacer.before = 0; return; } if (ratio <= 1) { stage.shadows(1024, false); pacer.settled = true; return; } pacer.before = mean; ratio = Math.max(1, ratio * 0.78); size();
  }

  // ---- the clock: the rules always take whole sixtieths, and the picture is drawn in between them
  function frame(now) {
    raf = requestAnimationFrame(frame); const gap = last ? now - last : STEP; last = now;
    if (state === 'paused' || state === 'over') { const p = input.read().press; if (hands === 'pad' && p && !padDown) card.querySelector('.f-btn--primary')?.click(); padDown = p; if (state === 'paused' && !room) return; }
    if (room && gap > 5000) asking = now + 1500; const t0 = performance.now(); acc += gap > 250 && !room ? STEP : Math.abs(gap - STEP) < 1.6 ? STEP : Math.min(gap, room ? 6000 : 250); let n = 0; const most = room ? 400 : 6; while (acc >= STEP - 0.01 && n++ < most) { acc -= STEP; advance(); } if (acc > STEP) acc = 0; if (state === 'off') return;
    clock += Math.min(gap, 100) / 1000; paint(Math.max(0, Math.min(1, acc / STEP)), Math.min(gap, 100) / STEP); keepPace(gap); if (bench) { gaps.push(gap); work.push(performance.now() - t0); }
  }
  function ask() {
    const out = []; if (me != null && !asking) {
      const c = s.carts[me], live = state === 'play' || !room && state !== 'paused' ? input?.read() || { ...REST } : { ...REST };
      if (c.done || room && state === 'paused') out[me] = bots[me](s); else { const g = all.help || hands === 'touch' && all.help !== false ? guide(s) : null; if (g && !c.slide && !live.slide) { live.steer += g.steer * 0.34 * (1 - Math.abs(live.steer)); if (g.brake && speed(c) > 14) live.brake = true; } out[me] = live; }
    }
    s.carts.forEach((c) => { if (drives(c.n)) { out[c.n] = bots[c.n](s); if (pace !== 'quick' && human(c.n)) out[c.n].use = false; } }); return out;
  }
  // the computer's drivers ease off a little when they are a long way ahead of the people, except at quick
  function ease() { const lead = Math.max(...s.carts.filter((c) => c.n === me || human(c.n)).map((c) => c.gone)); for (const c of s.carts) if (c.n !== me && !human(c.n)) c.tune = P.tune - Math.max(0, Math.min(1, (c.gone - lead) / 160)) * P.wait; }
  function advance() {
    if (P.wait && s.t % 30 === 0 && s.t > 0) ease();
    was = clone(s); const h1 = ask(); step(T, s, h1); if (run && !s.carts[0].done) run.keep(s.carts[0], s.t);
    for (const e of s.events) {
      stage?.happen(e, s, focus); const near = e.n === focus || e.m === focus || e.n == null; if (near || ['hit', 'fall', 'push', 'wall'].includes(e.k) && Math.hypot(e.x - s.carts[focus].x, e.z - s.carts[focus].z) < 26) sound.hear(e); if (e.k === 'drop' && h1[e.n]) fresh.push(e.drop);
      if (e.n === me && ['hit', 'wall', 'fall'].includes(e.k)) navigator.vibrate?.(e.k === 'wall' ? 20 : 60); tellOf(e);
    }
    if (s.t === 1) title.dataset.gone = ''; if (s.events.some((e) => e.k === 'wake')) sound.parts(s.phase); if (s.t === 30) sound.parts(1);
    const c = s.carts[focus]; sound.run(c.out ? 0 : speed(c), !!c.slide, groundKind(T, T.roads[c.road], c.s), !!c.air); if (room && s.t % (asking ? 1 : SEND) === 0) share(); watch(); tell();
    if (room && host && !finals) referee(); else if (!room && s.carts[me].done && ++ended === 130) finish();
  }

  // ---- with friends
  // A phone that has just opened the race, or slept through some of it, first asks the others how it stands.
  const others = () => s.carts.filter((c) => c.n === me || drives(c.n)), drives = (n) => n !== me && (host || quiet()) && (!human(n) || away.has(n)), quiet = () => heard != null && s.t - heard > 150;
  function share() { const at = performance.now(); if (asking) { if (at > asking) asking = 0; else if (at > askAt) { askAt = at + 250; pass?.({ type: 'cart', d: [s.t, [], [], 1] }); } return; } pass?.({ type: 'cart', d: [s.t, others().filter((c) => c.n === me || host).map(packCart), fresh.splice(0, 12).map(packDrop), 0] }); }
  function hear(m, from, isHost) {
    const d = m.d; if (!Array.isArray(d) || !Array.isArray(d[1]) || !Array.isArray(d[2]) || !Number.isFinite(d[0]) || d[0] < -WAIT || d[0] > 60 * 900) return;
    if (d[3] === 1) { if (!asking && s.t > 0) pass?.({ type: 'cart', d: [s.t, s.carts.map(packCart), s.drops.slice(-40).map(packDrop), 2] }); return; }
    const all = d[3] === 2; if (all && !asking) return; if (all) asking = 0; else if (asking) return;
    if (all || isHost && Math.abs(d[0] - s.t) > 24 && s.t - d[0] < 240) s.t = d[0]; if (isHost) heard = s.t;
    for (const l of d[1]) {
      const got = readCart(T, l), c = got && s.carts[got.n]; if (!c || !all && (got.n === me || got.n !== from && !(isHost && (!human(got.n) || away.has(got.n))))) continue;
      if (got.done && !c.done) s.done++; if (all) { Object.assign(c, got, { ex: 0, ez: 0, ea: 0 }); if (c.n === focus) stage?.cut(); } else take(c, got);
    }
    for (const l of d[2]) { const q = readDrop(T, l); if (q && (all || q.by === from || isHost) && !s.drops.some((o) => o.id === q.id && o.by === q.by) && s.drops.length < 90) { s.drops.push(q); s.next = Math.max(s.next, q.id + 1); } }
  }
  function referee() {
    const people = s.carts.filter((c) => human(c.n) && !away.has(c.n)); const first = Math.min(...people.map((c) => c.done || 1e9)); if (!people.length || people.every((c) => c.done && s.t > c.done + 100) || s.t > first + 60 * 45) { finals = true; pass?.({ type: 'end', order: s.order.map((n) => [n, s.carts[n].done]) }); }
  }
  function over(order) { if (state === 'over') return; if (order) { s.order = order.map((q) => q[0]); order.forEach(([n, t]) => { if (s.carts[n] && t) s.carts[n].done = t; }); } finish(); }

  // ---- a screen that only watches follows the closest fight, and stays with it for a while
  function watch() {
    if (me != null) return; const live = s.order.filter((n) => !s.carts[n].done && !s.carts[n].out); if (!live.length || s.t < focusAt && live.includes(focus)) return; let bestN = live[0], near = 1e9; for (let i = 0; i < live.length; i++) { const n = live[i], gap = Math.min(i ? s.carts[live[i - 1]].gone - s.carts[n].gone : 1e9, i + 1 < live.length ? s.carts[n].gone - s.carts[live[i + 1]].gone : 1e9), k = gap + i * 4 + (human(n) ? 0 : 30); if (k < near) { near = k; bestN = n; } } if (bestN !== focus) { focus = bestN; stage?.cut(); } focusAt = s.t + 480;
  }

  // ---- the few words over the picture, only touched when they change
  const say = (w, long = 130) => { words = w; until = s.t + long; };
  function tellOf(e) {
    if (e.k === 'lap' && e.n === me && e.lap === s.laps - 1) say('Last lap'); else if (e.k === 'wake' && me != null && s.t > 0) { const what = T.things.some((q) => q.wake === e.phase && q.k !== 'post') || T.roads.some((r) => r.wake === e.phase); if (what && words === '') say(e.phase === 2 ? 'The city is waking up' : 'It’s getting light. Mind the road'); }
    if (e.n !== me || me == null) return; if (e.k === 'done' && room) say(`Home ${nth(s.order.indexOf(me) + 1)}. Waiting for the others`, 60 * 60); if (e.k === 'hit') say(`${who(e.by)}’s papers got you`); if (e.k === 'slip') say(`${who(e.by)}’s milk`, 80); if (e.k === 'petals') say('Petals', 70); if (e.k === 'fall') say('Back on the road in a moment', 70); if (e.k === 'push' && !e.coffee && !all.slid) { all.slid = true; progress.write(); say('That’s it. Let go of a slide to shoot off'); }
  }
  const who = (n) => names[n] ?? (n == null ? 'Somebody' : CARTS[kinds[n]].driver);
  function tell() {
    const c = s.carts[focus], at = s.order.indexOf(focus) + 1, l = Math.max(1, Math.min(s.laps, c.lap + 1)), now = `${at}/${l}/${c.items}/${focus}`;
    if (now !== shown) { shown = now; place.textContent = mode === 'alone' ? '' : me == null ? who(focus) : nth(at); place.hidden = mode === 'alone'; lap.textContent = s.laps > 1 ? `Lap ${l} of ${s.laps}` : 'One long lap'; left.textContent = c.items; useBtn.toggleAttribute('data-empty', !c.items); }
    if (mode === 'alone' && s.t % 6 === 0) lap.textContent = `${s.laps > 1 ? `Lap ${l} of ${s.laps}, ` : ''}${time(Math.max(0, c.done || s.t))}`;
    const n = s.t < 0 && s.t >= -180 ? String(Math.ceil(-s.t / 60)) : s.t >= 0 && s.t < 50 ? 'Go' : ''; if (count.textContent !== n) count.textContent = n;
    let w = s.t < until ? words : ''; if (!w) { words = ''; if (me != null && s.t > 60 && s.t < 60 * 9 && !all.slid) w = hands === 'touch' ? 'In a bend, hold Slide. Let go to shoot off' : hands === 'pad' ? 'In a bend, hold A. Let go to shoot off' : 'In a bend, hold Space. Let go to shoot off'; } if (w !== said) { said = w; if (w) sign.textContent = w; sign.toggleAttribute('data-on', !!w); }
    if (s.t < 0 && how.dataset.for !== hands) { how.dataset.for = hands; how.textContent = me == null ? '' : hands === 'touch' ? 'Your cart goes by itself. Left thumb steers.' : hands === 'pad' ? 'Your cart goes by itself. Stick to steer, X for your load.' : 'Your cart goes by itself. Arrow keys steer, Up uses your load.'; }
    if (s.t % 4 === 0) map.move(); if (list && s.t % 20 === 0) { const q = s.order.map((k) => `${k}`).join(); if (q !== left1) { left1 = q; list.replaceChildren(...s.order.map((k) => h('li', { style: `--paint:${PAINT[CARTS[kinds[k]].id]}` }, h('i', { 'aria-hidden': 'true' }), who(k)))); } }
  }
  // the track from above, with a dot for everyone
  function plan() {
    const q = T.main.nodes, x0 = Math.min(...q.map((p) => p.x)), x1 = Math.max(...q.map((p) => p.x)), z0 = Math.min(...q.map((p) => p.z)), z1 = Math.max(...q.map((p) => p.z)), k = 100 / Math.max(x1 - x0, z1 - z0), X = (x) => (x - (x0 + x1) / 2) * k + 60, Z = (z) => (z - (z0 + z1) / 2) * k + 60, d = (r) => r.nodes.filter((_, i) => i % 3 === 0 || i === r.nodes.length - 1).map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Z(p.z).toFixed(1)}`).join('') + (r.closed ? 'z' : ''), el = h('div', { class: 'er-map', 'aria-hidden': 'true' });
    el.innerHTML = `<svg viewBox="0 0 120 120" focusable="false"><g fill="none" stroke-linejoin="round" stroke-linecap="round">${T.roads.map((r) => `<path class="er-map__edge" d="${d(r)}"/>`).join('')}${T.roads.map((r) => `<path class="er-map__road" d="${d(r)}"/>`).join('')}</g>${kinds.map((c, n) => `<circle r="${n === me ? 6.5 : 4.5}" fill="${PAINT[CARTS[c].id]}" class="${n === me ? 'er-map__me' : ''}"/>`).join('')}</svg>`;
    const dots = [...el.querySelectorAll('circle')]; if (me != null) dots[me].parentNode.append(dots[me]); return { el, move() { s.carts.forEach((c, n) => dots[n].setAttribute('transform', `translate(${X(c.x).toFixed(1)} ${Z(c.z).toFixed(1)})`)); } };
  }

  // ---- cards
  const button = (label, kind, onclick) => h('button', { class: `f-btn f-btn--${kind}`, type: 'button', onclick }, label);
  const toggle = (label, name, after) => h('button', { class: 'er-switch', type: 'button', role: 'switch', 'aria-checked': String(!!all[name]), onclick: (e) => { all[name] = !all[name]; progress.write(); after?.(); e.currentTarget.setAttribute('aria-checked', String(all[name])); } }, h('span', {}, label), h('i', { 'aria-hidden': 'true' }));
  function open(kids) { card.replaceChildren(...kids.filter(Boolean)); card.hidden = false; root.dataset.card = ''; for (const e of edges) e.inert = false; (card.querySelector('.f-btn--primary') || card.querySelector('button'))?.focus({ preventScroll: true }); }
  function shut() { card.hidden = true; delete root.dataset.card; for (const e of edges) e.inert = true; root.focus({ preventScroll: true }); }
  function pause() {
    if (state === 'paused') return resume(); if (state !== 'play' || s.carts[focus].done && !room) return; state = 'paused'; input?.clear(); if (!room) sound.rest();
    open([h('h2', { id: 'er-card-title' }, room ? 'The race goes on' : 'Paused'), room && me != null ? h('p', {}, 'The computer is steering for you.') : null, h('div', { class: 'er-switches' }, toggle('Sound', 'sound', sound.levels), toggle('Music', 'music', sound.levels), me == null ? null : toggle('Steering help', 'help')), h('div', { class: 'er-actions' }, button(room ? 'Back to the race' : 'Keep going', 'primary', resume), ...on.ways.map((w) => button(w.label, 'secondary', w.go)))]);
  }
  function resume() { if (state !== 'paused') return; shut(); state = 'play'; input?.clear(); last = 0; if (!room) acc = 0; sound.wake(); }
  function finish() {
    if (state === 'over') return; state = 'over'; input?.clear(); const c = me == null ? null : s.carts[me], at = me == null ? 0 : s.order.indexOf(me) + 1, clean = !!c && !c.hits && !c.falls; bar.hidden = pauseBtn.hidden = sign.hidden = pads.hidden = map.el.hidden = hint.hidden = true; if (list) list.hidden = true; sound.home(me == null ? 1 : at);
    if (mode === 'alone') { const was1 = progress.of(T.id).own, r = progress.alone(T.id, c.done, run.text()); open([h('h2', { id: 'er-card-title' }, r.best ? was1 ? 'Your best run yet' : 'A run to beat' : 'Home'), h('ul', { class: 'er-tally' }, h('li', {}, icon(ICONS.clock), h('span', {}, r.best && was1 ? `${time(c.done)}, ${((was1 - c.done) / 60).toFixed(1)} seconds quicker` : r.best ? time(c.done) : `${time(c.done)}, against your best of ${time(was1)}`))), h('div', { class: 'er-actions' }, button('Run it again', 'primary', on.again), button('Choose a track', 'secondary', on.tracks))]); return; }
    const kept = room ? null : progress.finish(T.id, { place: at, time: c.done, clean }), rows = h('ol', { class: 'er-result' }, s.order.map((n) => h('li', { style: `--paint:${PAINT[CARTS[kinds[n]].id]}`, 'data-me': n === me }, h('i', { 'aria-hidden': 'true' }), h('span', {}, n === me ? 'You' : who(n)), h('span', { class: 'er-result__time' }, s.carts[n].done ? time(s.carts[n].done) : 'Still out'))));
    const head = me == null ? `${who(s.order[0])} is home first` : at === 1 ? spec.last ? 'Home first, and the sun is up' : 'Home first' : `Home ${nth(at)}`, note = kept ? [kept.best && c.done <= spec.par * 60 ? `Under the ${time(spec.par * 60)} to beat` : kept.best ? 'Your quickest yet' : null, clean ? 'A clean round' : null].filter(Boolean).join('. ') : '';
    open([h('h2', { id: 'er-card-title' }, head), note ? h('p', {}, `${note}.`) : null, rows, room ? on.over() : h('div', { class: 'er-actions' }, next && at <= 3 ? button('Next track', 'primary', on.next) : null, button('Race again', next && at <= 3 ? 'secondary' : 'primary', on.again), button('Choose a track', 'secondary', on.tracks))]);
  }

  const hide = () => { if (document.hidden && !room) pause(); }, blur = () => { if (!room) pause(); }, first = () => sound.open();
  function start() {
    if (!ready()) { on.noPicture(); return false; } root.dataset.hands = hands; input = makeInput({ root, wheel, slideBtn, useBtn, onPause: () => pause(), onKind: (k) => { hands = k; root.dataset.hands = k; } });
    look.observe(root); document.addEventListener('visibilitychange', hide); addEventListener('blur', blur); for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, first);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (state === 'off') return; pause(); cancelAnimationFrame(raf); }); canvas.addEventListener('webglcontextrestored', () => { if (state === 'off') return; ready(); paint(1, 1); raf = requestAnimationFrame(frame); });
    if (room) asking = performance.now() + 1500; for (const e of edges) e.inert = true; sound.open(); sound.wake(); sound.start(spec.hour); tell(); map.move(); paint(1, 1); root.focus({ preventScroll: true }); if (bench !== 'step') raf = requestAnimationFrame(frame); return true;
  }
  function close() { state = 'off'; cancelAnimationFrame(raf); look.disconnect(); input?.close(); sound.stop(); document.removeEventListener('visibilitychange', hide); removeEventListener('blur', blur); for (const n of ['pointerdown', 'keydown', 'touchend']) removeEventListener(n, first); for (const e of edges) e.inert = false; canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); }
  // For the browser checks (?bench): take n steps by hand, or read how long each picture took.
  const hand = { T, get s() { return s; }, get state() { return state; }, get focus() { return focus; }, bots, gaps, work, ratio: () => ratio, step(n, draw = true) { for (let i = 0; i < n && (state === 'play' || state === 'over' || room); i++) { advance(); clock += 1 / 60; } if (draw) paint(1, n); } };
  return { root, bar, start, close, pause, hand, hear, over, gone(l) { away = new Set(l); }, lead(is) { host = is; }, me, busy: () => state === 'play' || state === 'paused' };
}
