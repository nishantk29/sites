// Turns on the 3D stage if the browser can draw it and the visitor has not asked for less motion. Otherwise the still pictures
// stay. The drawing code is large, so it is fetched only here, after the page is up.
const canvas = document.getElementById('stage');
const sections = [...document.querySelectorAll('[data-site]')];
const can = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

if (canvas && sections.length && !matchMedia('(prefers-reduced-motion: reduce)').matches && can()) {
  const off = () => document.documentElement.classList.remove('has-stage');
  const show = () => document.documentElement.classList.add('has-stage');
  const start = () => import('./stage-3d.js').then((m) => m.mount(canvas, sections, { show })).catch(off);
  // the first screen is all words and pictures, so the 3D waits for them and for the page to be idle
  const later = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
}
