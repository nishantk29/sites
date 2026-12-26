// The same X-ray for the homepage of all the sites: it develops each time its screen comes round, then rests (card.json).
import { END, xray } from './xray.js';

export const fixed = true; // in a squarer space the hand would stand up and leave both sides empty

export function mount(canvas) {
  let art = null, now = 0, last = 0, frame = 0;
  const step = (at) => {
    now = Math.min(END, now + Math.min(0.05, (at - last) / 1000)); last = at;
    art.frame(now);
    if (now < END) frame = requestAnimationFrame(step); else show.done = true;
  };
  const show = {
    done: false,
    size(width, height, dpr = 1) { if (!art) art = xray(canvas, { width, height, dpr, alone: true }); art?.frame(END); },
    start() { if (!art) return; cancelAnimationFrame(frame); show.done = false; now = 0; last = performance.now(); art.frame(0); frame = requestAnimationFrame(step); },
    stop() { cancelAnimationFrame(frame); },
    destroy() { cancelAnimationFrame(frame); art?.destroy(); art = null; },
  };
  return show;
}
