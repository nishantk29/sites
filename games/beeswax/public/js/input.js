// Fingers, keys and controllers, all turned into "cleaner n would like to go this way". Nobody has to hold anything:
// a cleaner keeps going until asked to turn.
const ARROWS = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3 }, LETTERS = { KeyD: 0, KeyS: 1, KeyA: 2, KeyW: 3 };
const FAR = 16; // how far a finger moves before it counts as a swipe

// people: how many share this screen. touch(way) is told about swipes and the arrows on screen.
export function makeInput({ surface, people = 1, onPause, onKind = () => {}, onWay = null }) {
  const ac = new AbortController(), { signal } = ac, asked = new Array(4).fill(-1), fingers = new Map();
  let kind = '', start = false; const pads = [];
  const say = (n, d, k) => { if (k !== kind) { kind = k; onKind(k); } asked[n] = d; onWay?.(d); };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { e.preventDefault(); onPause(); } return; }
    const a = ARROWS[e.code], l = LETTERS[e.code]; if ((a ?? l) === undefined || e.target.closest?.('button, a, input, select, dialog')) return;
    e.preventDefault(); if (!e.repeat) say(people > 1 && l !== undefined ? 1 : 0, a ?? l, 'keys');
  }, { signal });
  surface.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button) return;
    const key = e.target.closest?.('[data-way]');
    if (key) { e.preventDefault(); say(0, Number(key.dataset.way), 'touch'); fingers.set(e.pointerId, { key }); key.dataset.held = ''; return; }
    if (e.target.closest?.('button, a')) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { surface.setPointerCapture(e.pointerId); } catch { /* a made-up pointer in a test */ }
  }, { signal });
  surface.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f || f.key) return;
    const x = e.clientX - f.x, y = e.clientY - f.y; if (Math.max(Math.abs(x), Math.abs(y)) < FAR) return;
    // a finger can stay down and draw the whole route
    say(0, Math.abs(x) > Math.abs(y) ? (x > 0 ? 0 : 2) : (y > 0 ? 1 : 3), 'touch'); f.x = e.clientX; f.y = e.clientY;
  }, { signal });
  for (const n of ['pointerup', 'pointercancel']) surface.addEventListener(n, (e) => { const f = fingers.get(e.pointerId); if (f?.key) delete f.key.dataset.held; fingers.delete(e.pointerId); }, { signal });
  surface.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  surface.addEventListener('touchmove', (e) => e.preventDefault(), { signal, passive: false });

  return {
    // the newest ask for each cleaner since last time, or -1
    read() {
      const all = [...(navigator.getGamepads?.() || [])].filter(Boolean);
      all.forEach((g, k) => {
        const b = (i) => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0;
        const d = b(15) ? 0 : b(13) ? 1 : b(14) ? 2 : b(12) ? 3 : Math.hypot(x, y) > .5 ? (Math.abs(x) > Math.abs(y) ? (x > 0 ? 0 : 2) : (y > 0 ? 1 : 3)) : -1;
        // with friends, the first controllers go to whoever has no keys
        const n = people === 1 ? 0 : people === 2 ? (all.length > 1 ? k : 1) : k + 2;
        if (d >= 0 && d !== pads[k] && n < people) say(n, d, 'pad'); pads[k] = d;
        if (b(9) && !start) onPause(); start = b(9);
      });
      const out = asked.slice(0, people); asked.fill(-1); return out;
    },
    // is any main button down on a controller (to press the button on a card)
    press: () => [...(navigator.getGamepads?.() || [])].some((g) => g?.buttons[0]?.pressed),
    clear() { asked.fill(-1); fingers.clear(); },
    close() { ac.abort(); },
  };
}
