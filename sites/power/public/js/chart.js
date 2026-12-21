// Stacked bars for a breakeven price: one bar per plant, one segment per cost. The bars start empty and grow once when
// the chart scrolls into view; setStep(k) shows the price built up to the k-th cost, and the totals count to the new value
// so the reader sees which way they moved. Widths are set through the CSSOM (the page's policy allows no inline styles).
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
export const sumTo = (parts, upTo) => PARTS.slice(0, upTo).reduce((s, p) => s + parts[p.key], 0);

// panels: [{ name, rows: [{ name, parts, est }] }]. Every panel shares one scale so the two markets compare by eye.
export function barsFigure(root, panels) {
  const scale = Math.max(...panels.flatMap((p) => p.rows.map((r) => total(r.parts) ?? 0))) * 1.02;
  root.innerHTML = panels.map((p, pi) => `<section class="panel" aria-labelledby="panel-${pi}"><h3 class="panel__name" id="panel-${pi}">${esc(p.name)} <span class="panel__unit">$ per MWh</span></h3>
<ol class="bars">${p.rows.map((r, ri) => `<li class="bar" data-row="${pi}.${ri}"><span class="bar__name">${esc(r.name)}</span>${track()}<span class="bar__val">${r.parts ? `<span class="num"></span>${r.est ? ' <small>est.</small>' : ''}` : '<span class="nf">no figure</span>'}</span></li>`).join('')}</ol></section>`).join('');
  let step = PARTS.length; let shown = false;
  const draw = () => panels.forEach((p, pi) => p.rows.forEach((r, ri) => {
    const li = root.querySelector(`[data-row="${pi}.${ri}"]`);
    if (!r.parts) return;
    sizeTrack(li, r.parts, scale, shown ? step : 0);
    tally(li.querySelector('.num'), sumTo(r.parts, step));
  }));
  draw();
  const reveal = () => { shown = true; draw(); };
  if (still() || !('IntersectionObserver' in window)) reveal();
  else {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); requestAnimationFrame(() => requestAnimationFrame(reveal)); } }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    io.observe(root);
  }
  return { setStep(k) { step = k; draw(); } };
}

// The legend that doubles as the stepper. onStep(k) is called with 1 to 4.
export function stepper(root, onStep) {
  root.innerHTML = PARTS.map((p, i) => `<button type="button" data-step="${i + 1}" aria-pressed="true"><span class="key key--${p.key}"></span><span>${i ? 'Add ' : ''}${i ? p.name.toLowerCase() : p.name}</span></button>`).join('');
  const set = (k) => {
    for (const b of root.querySelectorAll('button')) {
      const n = Number(b.dataset.step);
      b.setAttribute('aria-pressed', String(n <= k));
      if (n === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    }
    onStep(k);
  };
  root.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(Number(b.dataset.step)); });
  set(PARTS.length);
}
