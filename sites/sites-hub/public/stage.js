// Turns on the 3D stage if the browser can draw it and the visitor has not asked for less motion. Otherwise the still pictures
// stay. The drawing code is large, so it is fetched only here, after the page is up.
const canvas = document.getElementById('stage');
const sections = [...document.querySelectorAll('.site')];
// Upright, the picture's band is what the words leave. Where they run long, in another language or on a narrow phone, it gives way (site.css, --words).
const fit = () => document.getElementById('sites').style.setProperty('--words', `${Math.max(...sections.map((s) => s.querySelector('.site__words').offsetHeight)) + 32}px`);
if (canvas && sections.length) { fit(); document.fonts.ready.then(fit); addEventListener('resize', fit); }
const can = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

if (canvas && sections.length && !matchMedia('(prefers-reduced-motion: reduce)').matches && can()) {
  const off = () => document.documentElement.classList.remove('has-stage');
  // On a phone the picture band is pinned until the last site starts to move, so it needs that site's height (site.css, --last).
  const last = sections.at(-1), band = canvas.closest('.walk');
  const show = () => {
    document.documentElement.classList.add('has-stage');
    new ResizeObserver(() => band.style.setProperty('--last', `${last.getBoundingClientRect().height}px`)).observe(last);
  };
  const start = () => import('./stage-3d.js').then((m) => m.mount(canvas, sections, { show })).catch(off);
  // the first screen is all words and pictures, so the 3D waits for them and for the page to be idle
  let queued = false;
  const later = () => { if (queued) return; queued = true; if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 1500 }); else setTimeout(start, 200); };
  // Safari can leave a page forever loading, so the 3D does not wait more than a few seconds for that
  if (document.readyState === 'complete') later(); else { addEventListener('load', later, { once: true }); setTimeout(later, 4000); }
}
