// Fingers, keys and controllers, all turned into the same two presses. The whole left half of a touch screen is Tuck and
// the whole right half is Jump, so nobody has to look for a button.
import { press } from './core/step.js';

const KEYS = { Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyK: 'jump', ArrowDown: 'tuck', KeyS: 'tuck', ShiftLeft: 'tuck', ShiftRight: 'tuck', KeyJ: 'tuck' };

export function makeInput({ field, pad, onPause, onKind }) {
  const keys = new Set(), fingers = new Map(), taps = new Set(), ac = new AbortController(), { signal } = ac; // taps: a press shorter than one frame still counts
  let kind = '', startHeld = false;
  const now = (k) => { if (k !== kind) { kind = k; onKind(k); } };
  const mark = () => { const held = new Set(fingers.values()); for (const z of pad.children) z.toggleAttribute('data-held', held.has(z.dataset.press)); };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { e.preventDefault(); onPause(); } return; }
    const k = KEYS[e.code]; if (!k || e.target.closest?.('button, a, input, dialog')) return;
    e.preventDefault(); now('keys'); if (!e.repeat) { keys.add(e.code); taps.add(k); }
  }, { signal });
  addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  addEventListener('blur', () => { keys.clear(); fingers.clear(); mark(); }, { signal });

  field.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button) return;
    e.preventDefault(); const box = field.getBoundingClientRect(), k = e.clientX - box.x < box.width / 2 ? 'tuck' : 'jump';
    now(e.pointerType === 'mouse' ? 'keys' : 'touch'); try { field.setPointerCapture(e.pointerId); } catch { /* a made-up pointer in a test */ }
    fingers.set(e.pointerId, k); taps.add(k); mark();
  }, { signal });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(n, (e) => { fingers.delete(e.pointerId); mark(); }, { signal });
  field.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  // Safari zooms on a fast second tap unless the touch itself is refused
  field.addEventListener('touchstart', (e) => e.preventDefault(), { signal, passive: false });

  return {
    read() {
      const p = press();
      for (const c of keys) p[KEYS[c]] = true;
      for (const k of fingers.values()) p[k] = true;
      for (const k of taps) p[k] = true; taps.clear();
      for (const g of navigator.getGamepads?.() || []) {
        if (!g) continue;
        const b = (i) => !!g.buttons[i]?.pressed, jump = b(0) || b(3) || b(12), tuck = b(1) || b(2) || b(5) || b(7) || b(13) || (g.axes[1] || 0) > 0.55;
        if ((jump && !p.jump) || (tuck && !p.tuck)) now('pad');
        p.jump ||= jump; p.tuck ||= tuck;
        if (b(9) && !startHeld) onPause(); startHeld = b(9);
      }
      return p;
    },
    clear() { keys.clear(); fingers.clear(); taps.clear(); mark(); },
    close() { ac.abort(); },
  };
}
