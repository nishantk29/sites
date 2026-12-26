// The home page's pictures. Each battle's is made in one material and plays once, when its screen is reached; then it
// rests on its last moment, and the light on it follows the pointer. The same last moment is saved as a still
// (public/plates, taken by test/e2e/plates.mjs) for reduced motion, for no WebGL, and for machines that draw in software.
export const PLATES = {
  cannae: ['floor', 9], 'red-cliffs': ['lacquer', 15], agincourt: ['wool', 9], panipat: ['enamel', 11], malta: ['marble', 9],
  austerlitz: ['glass', 11], ayacucho: ['weave', 14], gettysburg: ['quilt', 9.5], adwa: ['basket', 8.5], midway: ['plot', 10],
};

/**
 * The size to draw at. A picture is composed twice, square for a phone and long for a laptop; a band between the two gets
 * the nearer one, a little cropped, and so does one too wide or too tall for either.
 */
export function fit(width, height) {
  const shape = width / height, between = shape > 1.4 && shape < 2.5;
  const tall = Math.max(height, width / (between && shape < 1.75 ? 1.4 : 3.3)), wide = Math.max(width, tall * (between && shape >= 1.75 ? 2.5 : 0.85));
  return { width: Math.round(wide), height: Math.round(tall) };
}

/** True where the pictures can move: WebGL drawn by a graphics chip, not worked out by the processor. */
export function canPlay() {
  const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|software|basic render/i.test(name);
}

function plate(box, [name, end]) {
  const canvas = box.querySelector('canvas');
  let art = null, asked = false, began = 0, now = 0, near = false, on = false, size = null, slow = 0;
  const rest = () => { on = false; box.classList.remove('is-live'); };
  function build() {
    const next = fit(box.clientWidth, box.clientHeight); if (!next.width || (art && next.width === size.width && next.height === size.height)) return true;
    // A canvas that has given its context back cannot be drawn on again, so each build starts on a fresh one.
    const fresh = canvas.cloneNode(); (box.querySelector('canvas') ?? canvas).replaceWith(fresh); art?.destroy(); size = next;
    fresh.style.width = `${size.width}px`; fresh.style.height = `${size.height}px`;
    art = build.make(fresh, { ...size, dpr: Math.min(2, devicePixelRatio || 1, 2400 / size.width) }); if (!art) return false;
    art.frame(now); box.classList.add('is-live'); return true;
  }
  function step(at) {
    if (!on || !art) return;
    const seconds = Math.min(0.25, (at - began) / 1000); began = at; now = Math.min(end, now + Math.min(seconds, 0.05));
    // Too slow to be worth watching: go to the last moment.
    slow = seconds > 0.09 ? slow + 1 : 0; if (slow > 12) now = end;
    art.frame(now); if (now < end) requestAnimationFrame(step); else on = false;
  }
  function play() { if (on || !art || now >= end || document.hidden) return; on = true; began = performance.now(); requestAnimationFrame(step); }
  box.addEventListener('pointermove', (e) => {
    if (!art || on || e.pointerType !== 'mouse') return;
    const r = box.getBoundingClientRect(), unit = 100 / size.height;
    art.light((e.clientX - r.left + (size.width - r.width) / 2) * unit, (e.clientY - r.top + size.height - r.height) * unit); art.frame(end);
  });
  return {
    async show(close, inView) {
      near = close; if (!close) { on = false; if (art) { art.destroy(); art = null; rest(); } return; }
      if (!asked) { asked = true; try { build.make = (await import(`./plates/${name}.js`))[name]; } catch { return; } }
      if (!near || !build.make || !build()) return; if (inView) play(); else on = false;
    },
    size() { if (art) build(); }, play,
  };
}

/** Finds every picture on the page and plays it when it is reached. */
export function mountPlates(root = document) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !canPlay()) return;
  document.documentElement.classList.add('plays');
  const list = new Map([...root.querySelectorAll('[data-plate]')].map((box) => [box, plate(box, PLATES[box.dataset.plate])])), close = new Set(), seen = new Set();
  // Making a picture can hold the page up for a moment, so it waits until the scrolling stops, and they are made one at a time,
  // the one on screen first. The next screen's is made while this one is read.
  const waiting = new Set(); let calm = 0;
  async function work() {
    calm = 0; const box = [...waiting].find((b) => seen.has(b)) ?? [...waiting][0]; if (!box) return;
    waiting.delete(box); await list.get(box).show(close.has(box), seen.has(box)); if (waiting.size && !calm) calm = setTimeout(work, 30);
  }
  const rest = (wait) => { clearTimeout(calm); calm = setTimeout(work, wait); };
  const tell = (box) => { waiting.add(box); if (!calm) rest(0); };
  addEventListener('scroll', () => { if (waiting.size) rest(120); }, { passive: true });
  const watch = (set, options) => new IntersectionObserver((entries) => { for (const e of entries) { if (e.isIntersecting) set.add(e.target); else set.delete(e.target); tell(e.target); } }, options);
  const nearby = watch(close, { rootMargin: '100% 0px' }), inView = watch(seen, { threshold: 0.45 });
  for (const box of list.keys()) { nearby.observe(box); inView.observe(box); }
  new ResizeObserver(() => { for (const box of close) list.get(box).size(); }).observe(document.body);
  document.addEventListener('visibilitychange', () => { for (const box of seen) list.get(box).play(); });
}
