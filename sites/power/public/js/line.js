// The front page's one line of current. It measures where the page has put each section, lays the parts and the copper to
// match, and draws the stretch that is on screen. The page scrolls the canvas itself, so the picture never lags the words.
import { PARTS, pagePlate } from './filings-scene.js';
import { EGG_SECONDS, TURN, eggAt, place, plate, socketButton, start } from './filings.js';

const NARROW = 760;

/** From the page's boxes, in pixels, to the plate, in its own units with the middle at 0. */
export function layFrom({ width, height, unit, spots, words, gutter = null }) {
  const at = ([x, y]) => [(x - width / 2) / unit, (height / 2 - y) / unit];
  return pagePlate({
    size: [width / unit, height / unit],
    spots: Object.fromEntries(Object.entries(spots).map(([k, p]) => [k, at(p)])),
    clear: words.map(([l, t, r, b]) => [...at([(l + r) / 2, (t + b) / 2]), (r - l) / 2 / unit, (b - t) / 2 / unit]),
    gutter: gutter == null ? null : at([gutter, 0])[0],
  });
}

function measure(box) {
  const o = box.getBoundingClientRect(), rel = (r) => [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top];
  const spots = {};
  for (const name of [...PARTS, 'socket']) { const [l, t, r, b] = rel(box.querySelector(`[data-spot="${name}"]`).getBoundingClientRect()); spots[name] = [(l + r) / 2, (t + b) / 2]; }
  const words = [...box.querySelectorAll('[data-words]')].map((e) => rel(e.getBoundingClientRect()));
  const narrow = o.width < NARROW, first = box.querySelector('[data-spot]').getBoundingClientRect();
  return { width: o.width, height: o.height, spots, words, unit: first.width / 2.75, gutter: narrow ? rel(box.querySelector('.leg__words').getBoundingClientRect())[0] - 26 : null };
}

const isDay = () => (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'light';

/** Draws the line in `box` and keeps it moving. Returns false where the graphics are missing or too slow; the still pictures stay. */
export function drawLine(box, { slowToo = false } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), state = { time: 0, angle: 0.5, disc: 0.8, hand: [0, 0, 0], egg: -1 };
  let canvas = null, art = null, seen = null, button = null, top = 0, tall = 0, raf = 0, last = 0, want = 0, day = isDay() ? 1 : 0;
  const said = Object.assign(document.createElement('p'), { className: 'filings-said' }); said.setAttribute('role', 'status');

  /** Keep the canvas over what is on screen. It moves in the same frame as it is redrawn, so the move does not show. */
  function follow(force) {
    const y = -box.getBoundingClientRect().top, spare = (tall - innerHeight) / 2, most = Math.max(0, seen.height - tall);
    if (!force && y > top + spare * 0.2 && y < top + spare * 1.8) return false;
    const next = Math.max(0, Math.min(most, Math.round(y - spare)));
    if (next === top && !force) return false;
    top = next; canvas.style.top = `${top}px`;
    return true;
  }
  const over = () => { state.egg = -1; said.textContent = ''; delete box.dataset.egg; };
  function paint() {
    const go = calm.matches ? { open: 0, power: 1, needle: 0 } : start(state.time), egg = state.egg < 0 ? 0 : calm.matches ? 1 : eggAt(state.time - state.egg);
    art.draw({ ...state, ...go, day, egg, eye: [0, (seen.height / 2 - top - tall / 2) / seen.unit], needle: go.needle + (calm.matches ? 0 : 0.022 * Math.sin(state.time * 1.3) * go.power) });
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000), { power } = start(state.time);
    last = ts; state.time += dt; state.angle += dt * TURN * power; state.disc += dt * 0.7 * power; state.hand[2] += (want - state.hand[2]) * (1 - Math.exp(-dt * 6));
    if (state.egg >= 0 && state.time - state.egg > EGG_SECONDS) over();
    follow(); paint();
  }
  function run() {
    const go = !document.hidden && !calm.matches;
    if (go && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (calm.matches) paint();
  }
  /** Lay it out again when the page changes shape. */
  function lay() {
    seen = measure(box); tall = Math.min(seen.height, Math.round(innerHeight * 1.6));
    const small = seen.gutter != null, layout = layFrom(seen), dpr = Math.min(2, devicePixelRatio || 1);
    const page = { layout, unit: seen.unit, dense: small ? 700 : 1150, fine: small ? 0.92 : 0.8, egg: [[0, layout.socket[1] + (small ? 1.5 : 1.2)], small ? 2.9 : 5] };
    const next = document.createElement('canvas'), made = plate(next, { slowToo, page });
    if (!made) return false;
    next.setAttribute('aria-hidden', 'true'); next.className = 'line__art';
    place(next, { width: `${seen.width}px`, height: `${tall}px` });
    canvas?.remove(); art?.free(); canvas = next; art = made; box.prepend(canvas);
    art.size(seen.width, tall, dpr); follow(true); paint();
    const [x, y] = seen.spots.socket;
    place(button, { left: `${x}px`, top: `${y}px`, width: `${seen.unit * 0.62}px`, height: `${seen.unit * 0.82}px` });
    return true;
  }

  button = socketButton(box, () => {
    if (state.egg >= 0) { if (calm.matches) { over(); paint(); } return; }
    state.egg = state.time; box.dataset.egg = ''; said.textContent = '49 league games unbeaten. Arsenal, 2003 to 2004.';
    if (calm.matches) paint();
  });
  if (!lay()) { button.remove(); return false; }
  box.append(said); box.classList.add('is-live'); run();

  let wait = 0, was = `${seen.width} ${seen.height}`;
  new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { const r = box.getBoundingClientRect(), now = `${r.width} ${r.height}`; if (now !== was) { was = now; lay(); } }, 120); }).observe(box);
  addEventListener('scroll', () => { if (!raf && follow()) paint(); }, { passive: true });
  document.addEventListener('visibilitychange', run); calm.addEventListener('change', run);
  const theme = () => { day = isDay() ? 1 : 0; if (!raf) paint(); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
  new MutationObserver(theme).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); state.hand[0] = (e.clientX - r.left - seen.width / 2) / seen.unit; state.hand[1] = (seen.height / 2 - e.clientY + r.top) / seen.unit; want = 1; }, { passive: true });
  for (const n of ['pointerleave', 'pointercancel', 'pointerup']) box.addEventListener(n, () => { want = 0; });
  return true;
}
