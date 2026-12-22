// Stacked bars for a breakeven price: one segment per cost. Widths are set through the CSSOM (the page's policy allows
// no inline styles).
import { PARTS, total, esc, fmt } from './data.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Counts a number from what it shows to `to` over 300 ms. Under reduced motion it is set at once.
export function tally(el, to, dec = 0) {
  const from = Number(el.dataset.v ?? to);
  el.dataset.v = to;
  cancelAnimationFrame(el._raf);
  if (still() || from === to || !Number.isFinite(from)) { el.textContent = fmt(to, dec); return; }
  const t0 = performance.now();
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / 300);
    el.textContent = fmt(from + (to - from) * (1 - (1 - k) ** 3), dec);
    if (k < 1) el._raf = requestAnimationFrame(tick);
  };
  el._raf = requestAnimationFrame(tick);
}

export const track = () => `<span class="bar__track" aria-hidden="true">${PARTS.map((p) => `<i class="seg seg--${p.key}" data-part="${p.key}"></i>`).join('')}</span>`;

// Sizes the segments of one track. scale is the value that fills the whole track; upTo is how many parts are shown.
export function sizeTrack(el, parts, scale, upTo = PARTS.length) {
  PARTS.forEach((p, i) => {
    const seg = el.querySelector(`[data-part="${p.key}"]`);
    const share = parts && i < upTo ? (parts[p.key] / scale) * 100 : 0;
    seg.style.width = `${Math.max(0, share).toFixed(3)}%`;
  });
}
