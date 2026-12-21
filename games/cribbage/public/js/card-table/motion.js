// Card motion for every card game: deal, draw, play, discard, trick collection, flip and score tallies.
// Source of truth: packages/card-table/motion.js. `npm run sync-kit` copies it to each opted-in game's public/js/card-table/.
//
// Games redraw a whole screen on every move, so motion works by keys (the FLIP technique, Paul Lewis, 2015; written
// here on the Web Animations API, no library):
//   const snap = snapshot(app);   // before the redraw: where every [data-id] card, [data-zone] and [data-count] is
//   app.replaceChildren(build());
//   play(app, snap, hints);       // after it: each card glides from where it was (or from a zone) to where it is now
// A card with the same data-id before and after moves from its old place. A new card comes from hints.enter(el), a zone
// name such as 'stock' or 'seat-2' (so a computer's play visibly leaves its seat). A card that vanished goes to
// hints.leave(id) as a short-lived ghost (a taken trick sweeping to the winner). hints.ghosts adds face-down flights
// for cards nobody sees (a computer drawing from the stock). [data-count] numbers count up from their old value.
//
// Rules (docs/design-standard.md, Motion): transform and opacity only, one ease-out, 150 to 250 ms a flight, interruptible
// (a new play() finishes every flight still running), and nothing moves under prefers-reduced-motion or data-fx="off".

export const DUR = 230; // one flight, ms (the standard's 150 to 250)
export const STAGGER = 45; // between dealt cards, ms
export const EASE = 'cubic-bezier(.2,.8,.2,1)'; // the kit's --f-ease
const COUNT_MS = 250;

export const calm = () => (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  || (typeof document !== 'undefined' && document.documentElement.dataset.fx === 'off');

// ---------- pure helpers (unit tested) ----------

const box = (r) => ({ x: r.left, y: r.top, w: r.width, h: r.height });

// The transform that puts an element whose box is `to` where `from` was (centres matched, size scaled).
// uniform keeps the card's shape (one scale, never above 1): used when one end is a zone (a seat strip, a pile) whose
// box is not card-shaped, so a card never starts squashed.
export function invert(from, to, { uniform = false } = {}) {
  const f = box(from); const t = box(to);
  const dx = (f.x + f.w / 2) - (t.x + t.w / 2);
  const dy = (f.y + f.h / 2) - (t.y + t.h / 2);
  let sx = t.w ? clamp(f.w / t.w, 0.25, 2) : 1;
  let sy = t.h ? clamp(f.h / t.h, 0.25, 2) : 1;
  if (uniform) { sx = sy = clamp(Math.min(sx, sy), 0.4, 1); }
  return { dx, dy, sx, sy };
}
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

// True when the move is too small to see (under a pixel, under 2% size change).
export const still = ({ dx, dy, sx, sy }) => Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.02 && Math.abs(sy - 1) < 0.02;

export const transformOf = ({ dx, dy, sx, sy }) => `translate(${round(dx)}px, ${round(dy)}px) scale(${round(sx, 3)}, ${round(sy, 3)})`;
const round = (n, d = 1) => Number(n.toFixed(d));

// Keyframes for one flight. flip turns the card over half-way (scaleX through zero); fade starts it transparent.
export function frames(inv, { flip = false, fade = false, out = false } = {}) {
  const from = { transform: transformOf(inv), opacity: fade ? 0 : 1 };
  const to = { transform: 'none', opacity: 1 };
  if (out) { // a ghost travelling away: inv is where it goes, so run the frames backwards and fade at the end
    return [{ transform: 'none', opacity: 1, offset: 0 }, { transform: transformOf(inv), opacity: 1, offset: 0.75 }, { transform: transformOf({ ...inv, sx: inv.sx * 0.9, sy: inv.sy * 0.9 }), opacity: 0, offset: 1 }];
  }
  if (!flip) return [from, to];
  const mid = { ...inv, dx: inv.dx / 2, dy: inv.dy / 2, sx: 0.02, sy: (inv.sy + 1) / 2 };
  return [from, { transform: transformOf(mid), opacity: 1, offset: 0.5 }, to];
}

// Delays for a deal: card i of a hand starts i * step after the first; the whole deal stays under `cap` ms.
export function dealDelays(count, { step = STAGGER, cap = 900 } = {}) {
  const s = count > 1 ? Math.min(step, Math.max(0, cap - DUR) / (count - 1)) : 0;
  return Array.from({ length: count }, (_, i) => Math.round(i * s));
}

// The number shown at time t (0..1) of a tally from a to b, eased out and whole.
export const tallyAt = (a, b, t) => Math.round(a + (b - a) * (1 - (1 - clamp(t, 0, 1)) ** 3));

// ---------- the DOM side ----------

let running = [];
let layer = null;

// Finish everything still in flight (a new move interrupts the last one; nothing is left half-way).
export function settle() {
  for (const r of running) { try { r.finish(); } catch { /* already gone */ } }
  running = [];
}

function track(anim, done) {
  const r = { finish: () => { anim.finish?.(); done?.(); } };
  running.push(r);
  anim.finished?.then(() => { done?.(); running = running.filter((x) => x !== r); }, () => {});
  return anim;
}

function ghostLayer() {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.className = 'ct-fly';
  Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '60', overflow: 'hidden' });
  document.body.append(layer);
  return layer;
}

// Where everything is now, in page coordinates (a redraw may scroll).
export function snapshot(root) {
  const sy = window.scrollY; const sx = window.scrollX;
  const at = (el) => { const r = el.getBoundingClientRect(); return { left: r.left + sx, top: r.top + sy, width: r.width, height: r.height }; };
  const cards = new Map(); const zones = new Map(); const counts = new Map();
  if (!root) return { cards, zones, counts };
  root.querySelectorAll('[data-id]').forEach((el) => { if (!cards.has(el.dataset.id)) cards.set(el.dataset.id, { rect: at(el), el }); });
  root.querySelectorAll('[data-zone]').forEach((el) => zones.set(el.dataset.zone, at(el)));
  root.querySelectorAll('[data-count]').forEach((el) => counts.set(el.dataset.count, numberIn(el)));
  return { cards, zones, counts };
}

const numberIn = (el) => { const m = /-?\d+/.exec((el.textContent || '').replace('−', '-')); return m ? Number(m[0]) : null; };
const view = (r) => ({ left: r.left - window.scrollX, top: r.top - window.scrollY, width: r.width, height: r.height });

// hints: { enter(el) -> zone | null, leave(id, el) -> zone | null, ghosts: [{ from, to, delay, back }], deal: bool,
//          flip(el, oldEl) -> bool }. Pass null (no move happened: a select tap, a resume, a lifted curtain) and nothing moves.
// Call it right after the new screen is in the page; it waits a microtask so layout code queued by the build runs first.
export function play(root, snap, hints) {
  settle();
  if (!hints || !root || !snap || calm() || typeof root.animate !== 'function') return;
  queueMicrotask(() => run(root, snap, hints));
}

function run(root, snap, hints) {
  const now = snapshot(root);
  const zoneAt = (name) => now.zones.get(name) || snap.zones.get(name) || null;
  const entering = [];
  root.querySelectorAll('[data-id]').forEach((el) => {
    const id = el.dataset.id;
    const to = now.cards.get(id)?.rect;
    if (!to || now.cards.get(id).el !== el) return; // a second copy of the same card: only the first moves
    const old = snap.cards.get(id);
    if (old) {
      const inv = invert(old.rect, to);
      if (!still(inv)) fly(el, inv, { delay: 0, flip: hints.flip?.(el, old.el) });
      return;
    }
    const zone = hints.enter?.(el);
    const from = zone && zoneAt(zone);
    if (from) entering.push({ el, inv: invert(from, to, { uniform: true }), fade: zone.startsWith('seat') });
  });
  const delays = hints.deal ? dealDelays(entering.length) : entering.map(() => 0);
  entering.forEach((e, i) => fly(e.el, e.inv, { delay: delays[i], fade: e.fade, flip: hints.flip?.(e.el, null) }));

  for (const [id, old] of snap.cards) {
    if (now.cards.has(id)) continue;
    const zone = hints.leave?.(id, old.el);
    const to = zone && zoneAt(zone);
    if (to) ghost(old.el, old.rect, to, { delay: 0 });
  }
  for (const g of hints.ghosts || []) {
    const from = zoneAt(g.from); const to = zoneAt(g.to);
    if (from && to) ghost(null, from, to, { delay: g.delay || 0, back: g.back !== false });
  }
  for (const [key, was] of snap.counts) {
    const el = root.querySelector(`[data-count="${CSS.escape(key)}"]`);
    const is = el && numberIn(el);
    if (el && was != null && is != null && was !== is) tally(el, was, is);
  }
}

function fly(el, inv, { delay = 0, flip = false, fade = false } = {}) {
  // composite 'add' stacks the flight on the card's own resting transform (a lifted, selected card keeps its lift).
  // Opacity is not added (it would brighten a dimmed card): a fade-in is its own plain animation.
  const moves = frames(inv, { flip }).map(({ opacity, ...k }) => k);
  track(el.animate(moves, { duration: DUR, delay, easing: EASE, fill: 'backwards', composite: 'add' }));
  if (fade) track(el.animate([{ opacity: 0 }, { opacity: getComputedStyle(el).opacity }], { duration: Math.round(DUR * 0.6), delay, easing: EASE, fill: 'backwards' }));
}

// A copy that travels from `from` to `to` and fades (a face-down card, or a card leaving the table).
function ghost(src, from, to, { delay = 0, back = false } = {}) {
  const f = view(from);
  let node;
  if (src && !back) {
    node = src.cloneNode(true);
    node.removeAttribute('id'); node.removeAttribute('data-id');
  } else {
    node = document.createElement('div');
    node.className = 'ct-card ct-card--back ct-card--static';
  }
  const w = back && src == null ? Math.min(f.width, 72) : f.width;
  const hgt = back && src == null ? Math.min(f.height, 101) : f.height;
  Object.assign(node.style, { position: 'fixed', left: `${f.left + (f.width - w) / 2}px`, top: `${f.top + (f.height - hgt) / 2}px`, width: `${w}px`, height: `${hgt}px`, margin: '0', zIndex: 'auto', transition: 'none' });
  ghostLayer().append(node);
  const start = { left: f.left + (f.width - w) / 2, top: f.top + (f.height - hgt) / 2, width: w, height: hgt };
  const inv = invert(view(to), start, { uniform: true });
  const anim = node.animate(frames(inv, { out: true }), { duration: DUR + 20, delay, easing: EASE, fill: 'both' });
  track(anim, () => node.remove());
}

function tally(el, a, b) {
  const text = el.textContent;
  const t0 = performance.now();
  let raf = 0;
  const paint = (t) => {
    const k = (t - t0) / COUNT_MS;
    el.textContent = text.replace(/[-−]?\d+/, String(tallyAt(a, b, k)).replace('-', '−'));
    if (k < 1) raf = requestAnimationFrame(paint); else el.textContent = text;
  };
  const r = { finish: () => { cancelAnimationFrame(raf); el.textContent = text; } };
  running.push(r);
  raf = requestAnimationFrame(paint);
}
