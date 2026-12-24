// Plays the ink drawings. The page arrives with every drawing finished and still; this only adds movement, so without
// it (or under reduced motion) nothing is missing. One drawing moves at a time: the front picture first, then each
// device once as it comes into view, then any one a visitor points at.
import { DRAWINGS } from './drawings.js';
import { cameraFrame, CAMERA_SECONDS } from './camera-parts.js';

const FPS = 12; // drawn on twos, as hand-inked film was
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hovers = matchMedia('(hover: hover)');

const actors = [...document.querySelectorAll('svg[data-ink]')].map((svg) => {
  const name = svg.dataset.ink, own = DRAWINGS[name];
  return { svg, still: svg.querySelector('use'), path: null, draw: own ? own.draw : cameraFrame, seconds: own ? own.seconds : CAMERA_SECONDS, played: false };
});

let moving = null, timer = 0;

function stop() {
  clearInterval(timer);
  if (moving?.path) moving.path.replaceWith(moving.still);
  if (moving) moving.path = null;
  moving = null;
}

function play(actor) {
  if (calm.matches || moving === actor) return;
  stop();
  actor.played = true;
  moving = actor;
  const start = performance.now();
  let last = 0;
  timer = setInterval(() => {
    const t = (performance.now() - start) / 1000 / actor.seconds;
    if (t >= 1) { stop(); next(); return; }
    last += 1;
    if (!actor.path) {
      actor.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      actor.still.replaceWith(actor.path);
    }
    actor.path.setAttribute('d', actor.draw(t, last).path);
  }, 1000 / FPS);
}

// Whichever unplayed drawing is wholly on screen and nearest the top goes next.
const seen = new Set();
function next() {
  if (moving || document.hidden) return;
  const waiting = actors.filter((a) => seen.has(a) && !a.played);
  if (waiting.length) play(waiting[0]);
}

const watch = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const actor = actors.find((a) => a.svg === e.target);
    if (e.isIntersecting) seen.add(actor); else seen.delete(actor);
  }
  setTimeout(next, 500);
}, { threshold: 0.95 });

for (const actor of actors) {
  watch.observe(actor.svg);
  const link = actor.svg.closest('a') ?? actor.svg;
  link.addEventListener('pointerenter', () => { if (hovers.matches) play(actor); });
  link.addEventListener('focus', () => { if (link.matches(':focus-visible')) play(actor); });
}
calm.addEventListener('change', () => { if (calm.matches) stop(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else next(); });
