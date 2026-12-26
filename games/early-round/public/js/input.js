// Fingers, keys and controllers, all turned into the same four things: how far the bar is turned, the slide, the load and
// the brake. On a touch screen the left side steers wherever the thumb lands, and the right side has the two buttons.
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'brake', KeyS: 'brake', Space: 'slide', ShiftLeft: 'slide', ShiftRight: 'slide', ArrowUp: 'use', KeyW: 'use', KeyE: 'use', Enter: 'use' };
const REACH = 52; // how far a thumb moves, in pixels, to turn the bar all the way

export function makeInput({ root, wheel, slideBtn, useBtn, onPause, onKind }) {
  const keys = new Set(), ac = new AbortController(), { signal } = ac; let kind = '', bar = 0, thumb = null, slideBy = null, tapped = false, startHeld = false, padUse = false, padA = false;
  const now = (k) => { if (k !== kind) { kind = k; onKind(k); } };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { e.preventDefault(); onPause(); } return; }
    const k = KEYS[e.code]; if (!k || e.target.closest?.('button, a, input, select, dialog')) return; e.preventDefault(); now('keys'); if (!e.repeat) { keys.add(e.code); if (k === 'use') tapped = true; }
  }, { signal });
  addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  const clear = () => { keys.clear(); thumb = null; slideBy = null; tapped = false; bar = 0; mark(); }; addEventListener('blur', clear, { signal });
  function mark() { wheel.toggleAttribute('data-on', !!thumb); if (thumb) { wheel.style.left = `${thumb.x0}px`; wheel.style.top = `${thumb.y0}px`; wheel.style.setProperty('--turn', `${Math.max(-1, Math.min(1, thumb.dx / REACH)) * 80}deg`); } slideBtn.toggleAttribute('data-held', slideBy != null); }
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || root.hasAttribute('data-card') || e.target.closest('button, a')) return; e.preventDefault(); now('touch');
    const over = (el) => { const b = el.getBoundingClientRect(), m = 14; return e.clientX > b.left - m && e.clientX < b.right + m && e.clientY > b.top - m && e.clientY < b.bottom + m; };
    if (over(useBtn)) { tapped = true; useBtn.dataset.held = ''; setTimeout(() => delete useBtn.dataset.held, 120); }
    else if (e.clientX > innerWidth * 0.58) slideBy = e.pointerId; else if (!thumb) thumb = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }; mark();
  }, { signal });
  root.addEventListener('pointermove', (e) => { if (thumb?.id !== e.pointerId) return; thumb.dx = e.clientX - thumb.x0; thumb.dy = e.clientY - thumb.y0; if (Math.abs(thumb.dx) > REACH) { thumb.x0 += thumb.dx - Math.sign(thumb.dx) * REACH; thumb.dx = Math.sign(thumb.dx) * REACH; } mark(); }, { signal });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (thumb?.id === e.pointerId) thumb = null; if (slideBy === e.pointerId) slideBy = null; mark(); }, { signal });
  root.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  // Safari zooms on a fast second tap unless the touch itself is refused
  root.addEventListener('touchstart', (e) => { if (!e.target.closest('button, a, .er-card')) e.preventDefault(); }, { signal, passive: false });

  return {
    read() {
      const has = (k) => [...keys].some((c) => KEYS[c] === k), out = { steer: 0, slide: has('slide') || slideBy != null, use: tapped, brake: has('brake') || (!!thumb && thumb.dy > 70), press: false }; tapped = false;
      // a key is all or nothing, so the bar takes a moment to come round
      const want = (has('right') ? 1 : 0) - (has('left') ? 1 : 0); bar += Math.max(-0.14, Math.min(0.14, want - bar)); if (want === 0 && Math.abs(bar) < 0.15) bar = 0; out.steer = bar;
      if (thumb) { const q = thumb.dx / REACH, a = Math.max(0, Math.abs(q) - 0.06) / 0.94; out.steer = Math.sign(q) * a ** 1.25; }
      for (const g of navigator.getGamepads?.() || []) {
        if (!g) continue; const b = (i) => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, side = Math.abs(x) > 0.14 ? x : b(15) ? 1 : b(14) ? -1 : 0, slide = b(5) || b(7) || b(0), use = b(2) || b(3) || b(4) || b(6); if (side || slide || use) now('pad');
        if (side) out.steer = side; out.slide ||= slide; out.brake ||= b(1); if (use && !padUse) out.use = true; padUse = use; out.press ||= b(0) && !padA; padA = b(0); if (b(9) && !startHeld) onPause(); startHeld = b(9);
      }
      return out;
    },
    clear, close() { ac.abort(); },
  };
}
