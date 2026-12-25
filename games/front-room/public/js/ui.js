// Small things the TV and the phones both use: building nodes, the server's clock, and scenes that change smoothly.
export { h, btn } from '../rooms/views.js';
import { h } from '../rooms/views.js';

// The server stamps every message with its own time. The closest reading of it is the largest gap we have seen, since
// a message can only arrive late, never early.
let offset = -Infinity;
export function heard(serverNow) { offset = Math.max(offset, serverNow - Date.now()); }
export const serverNow = () => Date.now() + (Number.isFinite(offset) ? offset : 0);
export const secondsLeft = (until) => Math.max(0, Math.ceil((until - serverNow()) / 1000));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Run `fn` every animation frame until stop() is called. One loop per scene; a scene stops its own when it leaves.
export function everyFrame(fn) {
  let id = 0, on = true;
  const loop = () => { if (!on) return; fn(); id = requestAnimationFrame(loop); };
  id = requestAnimationFrame(loop);
  return () => { on = false; cancelAnimationFrame(id); };
}

// Scenes: a screen is one scene at a time, named by a key. While the key stays the same the scene is updated in
// place, so nothing blinks; when it changes the old scene fades out as the new one comes in.
// A scene is { key, make() -> { el, update(view), stop?() } }.
export function scenes(root) {
  let key = null, live = null;
  return {
    show(scene, view, game = '') {
      if (scene.key !== key) {
        const old = live;
        if (old) {
          old.stop?.();
          old.el.classList.add('is-leaving');
          old.el.setAttribute('aria-hidden', 'true');
          old.el.inert = true;
          old.el.removeAttribute('id');
          setTimeout(() => old.el.remove(), 320);
        }
        key = scene.key;
        live = scene.make(view);
        live.el.classList.add('fr-scene', 'is-entering');
        live.el.dataset.game = game; // a scene keeps its own game's colour while it leaves
        root.append(live.el);
        const el = live.el;
        setTimeout(() => el.classList.remove('is-entering'), 700);
      }
      live.update?.(view);
    },
    clear() { live?.stop?.(); live?.el.remove(); key = null; live = null; },
    get key() { return key; },
  };
}

// A line that empties as time runs out. Scale only, so it is cheap; tick() is called from the scene's frame loop.
export function timeLine(label = 'Time left') {
  const fill = h('span', { class: 'fr-time__fill' });
  const el = h('div', { class: 'fr-time', role: 'timer', 'aria-label': label }, fill);
  return { el, tick(from, until) { const left = Math.max(0, Math.min(1, (until - serverNow()) / Math.max(1, until - from))); fill.style.transform = `scaleX(${left})`; } };
}

export const points = (n) => `${n} point${n === 1 ? '' : 's'}`;
export const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
// "a lighthouse" -> "A lighthouse", for a headline.
export const sentence = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
