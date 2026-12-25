// Fingers, keys, a mouse and controllers, all turned into the same three things: a way to walk, Use and Tool. A thumb put
// down anywhere on the left of a touch screen makes a stick right there, so nobody has to look for one.
const WALKS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const PRESS = { Space: 'use', KeyJ: 'use', Enter: 'use', KeyK: 'tool', KeyE: 'tool', ShiftLeft: 'tool', ShiftRight: 'tool' };
const REACH = 46;

export function makeInput({ field, stick, buttons, onPause, onHint, onKind }) {
  const keys = new Set(), taps = new Set(), held = new Map(), ac = new AbortController(), { signal } = ac; // taps: a press shorter than one frame still counts
  let kind = '', thumb = null, startHeld = false; const now = (k) => { if (k !== kind) { kind = k; onKind(k); } };
  const mark = () => { const on = new Set([...held.values(), ...[...keys].map((c) => PRESS[c])]); for (const b of Object.values(buttons)) b.toggleAttribute('data-held', on.has(b.dataset.press)); };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { e.preventDefault(); onPause(); } return; }
    if (e.target.closest?.('button, a, input, dialog') || (!WALKS[e.code] && !PRESS[e.code] && e.code !== 'KeyH')) return;
    e.preventDefault(); now('keys'); if (e.repeat) return; if (e.code === 'KeyH') return onHint(); keys.add(e.code); if (PRESS[e.code]) taps.add(PRESS[e.code]); mark();
  }, { signal });
  addEventListener('keyup', (e) => { keys.delete(e.code); mark(); }, { signal });
  addEventListener('blur', () => { keys.clear(); held.clear(); lift(); mark(); }, { signal });

  function lift() { thumb = null; stick.hidden = true; }
  const hold = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { /* a made-up pointer in a test */ } };
  field.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); now(e.pointerType === 'mouse' ? 'keys' : 'touch'); if (thumb) return;
    const box = field.getBoundingClientRect(); hold(field, e); thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; stick.hidden = false; stick.style.transform = `translate(${e.clientX - box.x}px,${e.clientY - box.y}px)`; stick.firstElementChild.style.transform = '';
  }, { signal });
  field.addEventListener('pointermove', (e) => {
    if (e.pointerId !== thumb?.id) return; let dx = e.clientX - thumb.x, dy = e.clientY - thumb.y; const far = Math.hypot(dx, dy), box = field.getBoundingClientRect();
    if (far > REACH * 1.35) { const k = 1 - REACH * 1.35 / far; thumb.x += dx * k; thumb.y += dy * k; dx = e.clientX - thumb.x; dy = e.clientY - thumb.y; stick.style.transform = `translate(${thumb.x - box.x}px,${thumb.y - box.y}px)`; } // the stick follows a thumb that wanders
    const l = Math.max(1, Math.hypot(dx, dy) / REACH); thumb.dx = dx / REACH / l; thumb.dy = dy / REACH / l; stick.firstElementChild.style.transform = `translate(${thumb.dx * REACH}px,${thumb.dy * REACH}px)`;
  }, { signal });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(n, (e) => { if (e.pointerId === thumb?.id) lift(); }, { signal });
  for (const b of Object.values(buttons)) {
    b.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); now(e.pointerType === 'mouse' ? 'keys' : 'touch'); hold(b, e); held.set(e.pointerId, b.dataset.press); taps.add(b.dataset.press); mark(); }, { signal });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, (e) => { held.delete(e.pointerId); mark(); }, { signal });
  }
  for (const el of [field, ...Object.values(buttons)]) { el.addEventListener('contextmenu', (e) => e.preventDefault(), { signal }); el.addEventListener('touchstart', (e) => e.preventDefault(), { signal, passive: false }); } // Safari zooms on a fast second tap unless the touch itself is refused

  return {
    read() {
      const h = { x: 0, y: 0, use: false, tool: false };
      for (const c of keys) { if (WALKS[c]) { h.x += WALKS[c][0]; h.y += WALKS[c][1]; } if (PRESS[c]) h[PRESS[c]] = true; }
      if (thumb) { h.x = thumb.dx; h.y = thumb.dy; } for (const k of held.values()) h[k] = true; for (const k of taps) h[k] = true; taps.clear();
      for (const g of navigator.getGamepads?.() || []) {
        if (!g) continue; const b = (i) => !!g.buttons[i]?.pressed, x = (b(15) ? 1 : 0) - (b(14) ? 1 : 0) || g.axes[0] || 0, y = (b(13) ? 1 : 0) - (b(12) ? 1 : 0) || g.axes[1] || 0, use = b(0) || b(2), tool = b(1) || b(3) || b(5) || b(7);
        if (use || tool || Math.hypot(x, y) > 0.4) now('pad'); if (Math.hypot(x, y) > 0.2) { h.x = x; h.y = y; } h.use ||= use; h.tool ||= tool; if (b(9) && !startHeld) onPause(); if (b(8) && !input.hintHeld) onHint(); input.hintHeld = b(8); startHeld = b(9);
      }
      return h;
    },
    clear() { keys.clear(); held.clear(); taps.clear(); lift(); mark(); },
    close() { ac.abort(); },
  };
}
const input = { hintHeld: false };
