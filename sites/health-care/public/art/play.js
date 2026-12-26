// Shows the X-ray on the page: it develops once, then rests, and the light follows the pointer.
import { END, xray } from './xray.js';

/** True where WebGL is drawn by a graphics chip and not worked out by the processor. */
function quick() {
  const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext(); return !/swiftshader|llvmpipe|software|basic render/i.test(name);
}

export function play(box) {
  if (!quick()) return;
  let art = null, now = 0, last = 0, size = '', running = false;
  const build = () => {
    const width = box.clientWidth, height = box.clientHeight, next = `${width}x${height}`; if (!width || next === size) return; size = next;
    const canvas = document.createElement('canvas'), made = xray(canvas, { width, height, dpr: Math.min(2, devicePixelRatio || 1) }); if (!made) return;
    const first = !art; art?.destroy(); art = made; art.frame(now);
    if (!first) return box.replaceChildren(canvas);
    // The still dims before the new exposure, so the finished hand never blinks out.
    box.append(canvas); canvas.animate([{ opacity: 0 }, { opacity: 1 }], 400).finished.then(() => box.replaceChildren(canvas), () => {});
  };
  const step = (at) => { now = Math.min(END, now + Math.min(0.05, (at - last) / 1000)); last = at; art.frame(now); running = now < END && !document.hidden; if (running) requestAnimationFrame(step); };
  const go = () => { if (running || !art || now >= END || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(step); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { build(); go(); } }, { threshold: 0.3 }).observe(box);
  new ResizeObserver(() => { if (art) build(); }).observe(box); document.addEventListener('visibilitychange', go);
  box.addEventListener('pointermove', (e) => { if (!art || running || e.pointerType !== 'mouse') return; const r = box.getBoundingClientRect(); art.light(e.clientX - r.left, e.clientY - r.top); art.frame(END); });
}
