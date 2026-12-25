// Fingers, keys and controllers, all turned into the same five presses.
import { press } from './core/step.js';

const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', KeyX: 'swing', KeyJ: 'swing', KeyK: 'jump', ShiftLeft: 'swing', ShiftRight: 'swing' };

export function makeInput({ pad, onPause, onKind }) {
  const keys = new Set(), fingers = new Map(), ac = new AbortController(), { signal } = ac;
  const taps = new Set(); // a press shorter than one frame still counts
  let kind = '', startHeld = false;
  const now = (k) => { if (k !== kind) { kind = k; onKind(k); } };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { e.preventDefault(); onPause(); } return; }
    const k = KEYS[e.code]; if (!k || e.target.closest?.('button, a, input, dialog')) return;
    e.preventDefault(); now('keys'); if (!e.repeat) { keys.add(e.code); taps.add(k); }
  }, { signal });
  addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  addEventListener('blur', () => { keys.clear(); fingers.clear(); mark(); }, { signal });

  // The nearest key under a thumb wins, so a thumb can roll from left to right without lifting.
  const zones = [...pad.querySelectorAll('[data-press]')];
  const under = (x, y, side) => { let best = null, d = 1e9; for (const z of zones) { if (side && z.dataset.side !== side) continue; const b = z.getBoundingClientRect(), q = Math.hypot(x - b.x - b.width / 2, y - b.y - b.height / 2) - b.width / 2; if (q < d) { d = q; best = z; } } return d < 46 ? best : null; };
  const mark = () => { const held = new Set([...fingers.values()].map((f) => f.key)); for (const z of zones) z.toggleAttribute('data-held', held.has(z.dataset.press)); };
  pad.addEventListener('pointerdown', (e) => { const z = under(e.clientX, e.clientY); if (!z) return; e.preventDefault(); now('touch'); try { pad.setPointerCapture(e.pointerId); } catch { /* a made-up pointer in a test */ } fingers.set(e.pointerId, { key: z.dataset.press, side: z.dataset.side }); taps.add(z.dataset.press); mark(); }, { signal });
  pad.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; const z = under(e.clientX, e.clientY, f.side); if (z && z.dataset.press !== f.key) { f.key = z.dataset.press; taps.add(f.key); mark(); } }, { signal });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, (e) => { fingers.delete(e.pointerId); mark(); }, { signal });
  pad.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  // Safari zooms on a fast second tap unless the touch itself is refused
  pad.addEventListener('touchstart', (e) => e.preventDefault(), { signal, passive: false });

  return {
    read() {
      const p = press();
      for (const c of keys) p[KEYS[c]] = true;
      for (const f of fingers.values()) p[f.key] = true;
      for (const t of taps) p[t] = true; taps.clear();
      for (const g of navigator.getGamepads?.() || []) {
        if (!g) continue;
        const b = (i) => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0;
        const was = { ...p };
        if (x < -0.35 || b(14)) p.left = true; if (x > 0.35 || b(15)) p.right = true; if (y > 0.6 || b(13)) p.down = true;
        if (b(0) || b(3)) p.jump = true; if (b(2) || b(1) || b(5)) p.swing = true;
        if (Object.keys(p).some((k) => p[k] !== was[k])) now('pad');
        if (b(9) && !startHeld) onPause(); startHeld = b(9);
      }
      return p;
    },
    clear() { keys.clear(); fingers.clear(); taps.clear(); mark(); },
    close() { ac.abort(); },
  };
}
