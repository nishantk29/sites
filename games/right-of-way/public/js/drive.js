// The drive screen: the picture, the few numbers on top of it, the controls and the finish card. The rules are in
// core/rules.js; this turns fingers and keys into them, one sixtieth of a second at a time.
import { STEP, begin, step, clock } from './core/rules.js';

const THROW = 60;           // pixels a thumb slides for full lock
const SAVE_EVERY = 2;       // seconds
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', Space: 'brake' };
const CREDIT = 'Map © OpenStreetMap contributors, Overture Maps';

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const kmh = (v) => Math.round(v * 3.6);
const bumpWords = (n) => (n === 0 ? 'No bumps' : n === 1 ? '1 bump' : `${n} bumps`);

// makeStage is passed in so this file needs no graphics chip to be read by a test.
export function makeDrive({ stage, canvas, pedal, saved, resume, onAgain, onHome, bench = false, showFps = false }) {
  const road = stage.road;
  let state = begin(road, resume ? { from: resume.s } : {});
  if (resume) Object.assign(state, { d: resume.d, t: resume.t, bumps: resume.bumps, top: resume.top });

  const speed = h('strong', { class: 'row-speed__n' }, '0');
  const left = h('p', { class: 'row-left' });
  const fill = h('i');
  const note = h('p', { class: 'row-note', role: 'status' });
  const fps = showFps ? h('p', { class: 'row-fps' }) : null;
  const wheel = h('div', { class: 'row-wheel', hidden: true }, h('i'));
  const pad = h('div', { class: 'row-pad', 'aria-hidden': 'true' }, wheel);
  const brake = h('button', { class: 'row-pedal row-pedal--brake', type: 'button' }, 'Brake');
  const gas = h('button', { class: 'row-pedal row-pedal--gas', type: 'button', hidden: !pedal }, 'Go');
  const card = h('section', { class: 'row-card', 'aria-labelledby': 'row-card-title', hidden: true });
  const root = h('main', { class: 'row-play', id: 'main', tabindex: '-1' },
    canvas, pad,
    h('div', { class: 'row-hud' },
      h('p', { class: 'row-speed' }, speed, h('span', {}, 'km/h')),
      h('div', { class: 'row-way' }, left, h('span', { class: 'row-track' }, fill))),
    note, fps,
    h('div', { class: 'row-pedals' }, brake, gas),
    h('p', { class: 'row-credit' }, CREDIT),
    card);

  const ac = new AbortController(), { signal } = ac;
  const keys = new Set();
  let steerFrom = null, finger = 0, steerId = null, braking = 0, going = 0;
  let turn = 0, raf = 0, last = 0, acc = 0, sinceSave = 0, over = false, hands = 'keys';
  let frames = 0, clockAt = 0, worst = 0, cost = 0;
  const useHands = (k) => { hands = k; root.dataset.hands = k; };
  useHands(matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys');

  // ---- input ----
  addEventListener('keydown', (e) => {
    const k = KEYS[e.code];
    if (!k || e.metaKey || e.ctrlKey || e.altKey || over || e.target.closest?.('a, input, dialog, .f-nav, .f-nav-btn')) return;
    e.preventDefault(); keys.add(e.code); useHands('keys');
  }, { signal });
  addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  const letGo = () => { keys.clear(); steerId = null; steerFrom = null; braking = going = 0; wheel.hidden = true; brake.removeAttribute('data-held'); gas?.removeAttribute('data-held'); };
  addEventListener('blur', letGo, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); keep(); } }, { signal });
  addEventListener('pagehide', () => keep(), { signal });

  const capture = (el, id) => { try { el.setPointerCapture(id); } catch { /* a made-up pointer in a test */ } };
  pad.addEventListener('pointerdown', (e) => {
    if (steerId !== null) return;
    e.preventDefault(); if (e.pointerType !== 'mouse') useHands('touch');
    steerId = e.pointerId; steerFrom = e.clientX; finger = e.clientX; capture(pad, e.pointerId);
    const box = root.getBoundingClientRect();
    wheel.style.left = `${e.clientX - box.left}px`; wheel.style.top = `${e.clientY - box.top}px`;
    wheel.firstChild.style.translate = '0'; wheel.hidden = false;
  }, { signal });
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== steerId) return;
    finger = e.clientX;
    wheel.firstChild.style.translate = `${Math.max(-THROW, Math.min(THROW, finger - steerFrom))}px 0`;
  }, { signal });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(n, (e) => { if (e.pointerId === steerId) { steerId = null; steerFrom = null; wheel.hidden = true; } }, { signal });
  }
  const hold = (button, set) => {
    button.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.pointerType !== 'mouse') useHands('touch'); capture(button, e.pointerId); button.setAttribute('data-held', ''); set(1); }, { signal });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(n, () => { button.removeAttribute('data-held'); set(0); }, { signal });
    button.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  };
  hold(brake, (v) => { braking = v; });
  hold(gas, (v) => { going = v; });
  // Safari zooms on a fast second tap, and scrolls on a slide, unless the touch itself is refused.
  for (const el of [pad, brake, gas]) el.addEventListener('touchstart', (e) => e.preventDefault(), { signal, passive: false });

  function read(dt) {
    const held = new Set([...keys].map((c) => KEYS[c]));
    let want = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    // A key is all or nothing, so the wheel is turned toward it over a moment; a thumb is taken as it is.
    turn += (want - turn) * Math.min(1, dt * (want ? 7 : 12));
    if (steerFrom !== null) want = Math.max(-1, Math.min(1, (finger - steerFrom) / THROW));
    const stop = braking || held.has('brake');
    return { steer: steerFrom !== null ? want : turn, brake: !!stop, gas: !stop && (!pedal || !!going || held.has('gas')) };
  }

  // ---- the loop ----
  const paused = () => document.hidden || !!document.querySelector('dialog[open], #f-nav:popover-open');
  function keep() {
    if (over || state.done || state.s < 40) return;
    saved.save({ s: state.s, d: state.d, t: state.t, bumps: state.bumps, top: state.top });
  }
  function hud() {
    speed.textContent = kmh(state.v);
    const metres = road.length - state.s;
    left.textContent = metres > 950 ? `${(metres / 1000).toFixed(1)} km to the Downtown turn-off` : `${Math.ceil(metres / 50) * 50} m to the Downtown turn-off`;
    fill.style.scale = `${state.s / road.length} 1`;
    const how = hands === 'touch' ? `Slide your left thumb to steer.${pedal ? ' Hold Go to speed up.' : ''}` : `Arrow keys or WASD to drive.`;
    const text = state.t < 6 && !resume ? how : paused() ? 'Paused' : '';
    if (note.textContent !== text) note.textContent = text;
  }
  function finish() {
    over = true; saved.clear(); letGo();
    const again = h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: onAgain }, 'Drive again');
    card.replaceChildren(
      h('h2', { id: 'row-card-title' }, 'You made the turn-off'),
      h('p', {}, 'Sheikh Zayed Road, Trade Centre to Downtown.'),
      h('dl', { class: 'row-tally' },
        ...[['Time', clock(state.t)], ['Bumps', bumpWords(state.bumps)], ['Top speed', `${kmh(state.top)} km/h`]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
      h('div', { class: 'row-actions' }, again, h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: onHome }, 'Back to start')));
    card.hidden = false; root.dataset.done = '';
    again.focus({ preventScroll: true });
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - (last || now)) / 1000); last = now;
    const began = performance.now();
    if (!paused()) {
      acc += dt;
      const input = read(dt);
      while (acc >= STEP) { step(road, state, input); acc -= STEP; }
      sinceSave += dt;
      if (sinceSave > SAVE_EVERY) { sinceSave = 0; keep(); }
      if (state.done && !over) finish();
    }
    stage.draw(state, dt);
    hud();
    if (!fps) return;
    frames++; cost += performance.now() - began; worst = Math.max(worst, dt);
    if (now - clockAt > 1000) {
      fps.textContent = `${Math.round((frames * 1000) / (now - clockAt))} fps · longest ${Math.round(worst * 1000)} ms · ${(cost / frames).toFixed(1)} ms script · ${Math.round(stage.stats.drawn / 1000)}k triangles`;
      frames = 0; cost = 0; worst = 0; clockAt = now;
    }
  }

  const fit = () => {
    const box = root.getBoundingClientRect();
    if (box.width && box.height) stage.size(box.width, box.height, Math.min(2, devicePixelRatio || 1));
  };
  const watch = new ResizeObserver(fit);
  // The footer would sit under the picture and make the page scroll, so it is away while you drive.
  const footer = document.querySelector('footer');

  return {
    root,
    start() {
      if (footer) footer.style.display = 'none';
      watch.observe(root); fit();
      root.focus({ preventScroll: true });
      raf = requestAnimationFrame(frame);
      // For the browser check only (?bench=1): where the car is, so a script can steer it with real touches and keys.
      if (bench) globalThis.rightOfWay = { get state() { return state; }, road, stats: stage.stats };
    },
    busy: () => !over,
    // The player takes over the accelerator, or hands it back, without stopping the drive.
    setPedal(v) { pedal = v; gas.hidden = !v; going = 0; },
    close() { keep(); ac.abort(); if (footer) footer.style.display = ''; watch.disconnect(); cancelAnimationFrame(raf); },
  };
}
