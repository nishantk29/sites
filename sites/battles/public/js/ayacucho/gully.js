// Chapter 5, "Monet in the gully", on the cloth. For that stretch of the battle clock the stone gives way to a woven picture
// of the same moment, drawn from the same units (cloth.js), and gives the stage back when the chapter ends. The cloth is laid
// in from the foot of the picture by the shuttle, and a scrub or a step snaps straight to where it should be.
import { loom, viewFor } from './loom.js';

const FROM = 56.6, TO = 68;            // the battle clock inside which the cloth stands in for the stone
const IN = 1.5, OUT = 0.7;             // seconds to lay it in and to take it out
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);

export function mountGully({ player, stage, scaleNote, menPerFigure }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wrap = document.createElement('div');
  wrap.className = 'gully'; wrap.hidden = true; wrap.setAttribute('aria-hidden', 'true');
  const edge = document.createElement('i'); edge.className = 'gully__edge';
  wrap.append(edge);
  stage.insertBefore(wrap, document.getElementById('labels'));

  let canvas = null, cloth = null, box = [0, 0], wove = 0, lastT = -1, lastNow = 0, shown = false, visible = true;
  new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; }).observe(stage);

  // A fresh canvas for each size: a canvas keeps the context it first made.
  function build() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (cloth && Math.abs(w - box[0]) < 3 && Math.abs(h - box[1]) < 3) return;
    canvas?.remove();
    canvas = document.createElement('canvas');
    wrap.prepend(canvas);
    box = [w, h];
    cloth = loom(canvas, viewFor(w, h), { width: w, height: h, dpr: Math.min(2, devicePixelRatio || 1) });
  }

  function show(on) {
    if (on === shown) return;
    shown = on;
    stage.classList.toggle('is-woven', on);
    if (scaleNote) scaleNote.textContent = on ? '65 to 145' : String(menPerFigure);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - lastNow) / 1000 || 0); lastNow = now;
    const t = player.t, inside = t >= FROM && t < TO, jumped = Math.abs(t - lastT) > 0.6, moved = t !== lastT;
    lastT = t;
    const before = wove;
    if (still.matches || jumped) wove = inside ? 1 : 0;
    else wove = clamp(wove + (inside ? dt / IN : -dt / OUT));
    if (wove > 0) build();
    const on = wove > 0 && !!cloth;
    wrap.hidden = !on; show(on);
    player.covered = () => on && wove >= 0.999;
    if (!on) return;
    const e = ease(wove);
    wrap.style.clipPath = `inset(${((1 - e) * 100).toFixed(2)}% 0 0 0)`;
    edge.style.top = `${((1 - e) * 100).toFixed(2)}%`;
    // Reduced motion gets a still of the moment, drawn once for each place the battle is set to.
    if (visible && !document.hidden && (!still.matches || moved || wove !== before)) cloth.frame(t, still.matches ? 0 : now / 1000);
  }
  requestAnimationFrame(frame);
}
