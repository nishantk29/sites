// A battle's deciding moment, drawn a second time in the material of that battle's picture on the home page. For one stretch
// of the battle clock this picture lies over the stage and the usual one stops drawing underneath; then the stage is given
// back. The picture is made from the battle's own units and clock, so Back, Next, the slider and slow motion all still work.
//
//   mountMoment({ player, art, ...MOMENT })   MOMENT = { from, to, scale, says } in the battle's battle.js
//   art(canvas, { width, height, dpr, army }) returns null (cannot draw) or
//     { frame({ t, clock, k, still }), light?(x, y), destroy?() }. It may be a generator (parts.js) that yields between
//     pieces of its work; then the picture is made ready a little at a time while the battle runs on.
//       t: battle clock. clock: seconds that run on even when the battle is paused, for light and wind; it stands still under
//       reduced motion. k: how far the picture has arrived, 0 to 1. The canvas is see-through, so the art draws its own
//       arrival with k; at 1 it must cover the whole canvas, because the stage behind is no longer drawn.
//     light: where the pointer is, 0 to 1 across and down the stage.
//   hold: for a battle told as a story, which cuts from one place to another. The stage keeps the picture it had while this one
//     arrives, however the clock was moved, and gives way as soon as this one starts to leave.
//   when(): false while the moment should stay away (Red Cliffs' "what if" tells a different story).
//   scale: what one figure stands for here, put in the page's note while the picture shows.
//   says: one sentence shown beside the picture, under the step's lesson, while it shows.
//   fps: how often the picture is redrawn, for one that is dear to work out or should look made by hand.
//   reveal(box, k): for art that would rather have the page uncover it (Ayacucho's cloth, laid in from the foot).
//
// drawn(make, viewFor) turns a picture written as make(canvas, viewFor(w, h), { width, height, dpr }).frame(t, clock, k) into an art.
import { REST } from './parts.js';
import { room } from './room.js';

export const drawn = (make, viewFor) => function* (canvas, { width, height, dpr }) {
  // A phone is given at most one and a half points a pixel: these pictures fill the canvas more than once a frame.
  const made = make(canvas, viewFor(width, height), { width, height, dpr: Math.min(dpr, width < 700 ? 1.5 : 2) }), picture = made?.next ? yield* made : made;
  return picture && { frame: ({ t, clock, k }) => picture.frame(t, clock, k), destroy: () => canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext() };
};
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);
const EARLY = 7, LATE = 4;             // battle seconds either side of the moment for which the picture is kept ready
const SPELL = 4;                       // thousandths of a second spent on getting it ready in each picture of the battle

export function mountMoment({ player, art, from, to, enter = 1.5, leave = 0.7, scale, says, fps = 60, reveal, hold = false, when = () => true }) {
  const stage = document.getElementById('stage'), note = document.getElementById('scale'), usual = note?.textContent;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const box = document.createElement('div');
  box.className = 'moment'; box.hidden = true; box.setAttribute('aria-hidden', 'true');
  stage.insertBefore(box, document.getElementById('labels'));
  // One sentence beside the picture: what it is made of, what that shows, and which way the reader is now looking.
  const words = document.createElement('p');
  words.className = 'moment-says'; words.hidden = true; words.textContent = says ?? '';
  if (says) document.querySelector('.chapter .lesson__more')?.before(words);

  let canvas = null, picture = null, making = null, unseen = false, size = [0, 0], ratio = Math.min(2, devicePixelRatio || 1), failed = false;
  let come = 0, clock = 0, lastT = -1, lastNow = 0, slow = 0, painted = 0, shown = false, visible = true, light = null, stale = true, owed = 0;
  new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; }).observe(stage);
  stage.addEventListener('pointermove', (e) => {
    if (!shown || e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect(); light = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; stale = true;
  });

  function drop() {
    if (making) canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); // left half made
    picture?.destroy?.(); canvas?.remove(); canvas = picture = making = null; size = [0, 0];
  }

  // A canvas keeps the context it first made, so every size starts on a fresh one.
  function build(atOnce) {
    const { wide: w, tall: h } = room(stage);
    if (failed || !w) return;
    if (!canvas || Math.abs(w - size[0]) >= 3 || Math.abs(h - size[1]) >= 3) {
      drop();
      canvas = document.createElement('canvas'); box.prepend(canvas);
      size = [w, h];
      const made = art(canvas, { width: w, height: h, dpr: ratio, army: player.army });
      if (made?.next) making = made; else take(made);
    }
    // When the picture is due, or somebody has jumped straight to it, the rest is done in one go.
    for (const until = performance.now() + SPELL; making;) {
      const step = making.next();
      if (step.done) take(step.value);
      else if (!atOnce && (step.value === REST || performance.now() > until)) return;
    }
  }
  function take(made) { making = null; picture = made; unseen = stale = true; if (!picture) { failed = true; drop(); } }

  function show(on) {
    if (on === shown) return;
    shown = on; box.hidden = words.hidden = !on;
    stage.classList.toggle('has-moment', on);
    // The picture has a view of its own and no names on it, so these four would do nothing.
    for (const id of ['names', 'follow', 'closer', 'farther']) { const el = document.getElementById(id); if (el) el.disabled = on; }
    if (note && scale) note.textContent = on ? scale : usual;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const gap = (now - lastNow) / 1000 || 0, dt = Math.min(0.1, gap); lastNow = now;
    const t = player.t, inside = t >= from && t < to && when(), jumped = Math.abs(t - lastT) > 0.6, moved = t !== lastT, before = come;
    lastT = t;
    // A scrub or a step goes straight to where the picture should be; playing into the moment lets it arrive.
    come = quiet.matches || (jumped && !hold) ? Number(inside) : clamp(come + (inside ? dt / enter : -dt / leave));
    if (t < from - EARLY || t > to + LATE) { if (canvas && !come) drop(); } else if (visible) build(inside);
    const on = come > 0 && !!picture;
    show(on);
    player.covered = () => on && (hold ? inside : come >= 0.999);
    // The first picture is always the slowest, so one is drawn while nobody can see it.
    if (!on && picture && unseen) picture.frame({ t: from, clock, k: 1, still: quiet.matches });
    if (picture) unseen = false;
    if (!on || !visible || document.hidden) return;
    if (!quiet.matches) clock += dt;
    else {
      // With motion turned off each change is drawn twice, as in player.js.
      if (moved || stale || come !== before) owed = 2;
      if (!owed) return;
    }
    stale = false;
    // Too heavy for this device: draw fewer points rather than fewer frames.
    slow = gap > 0.045 && gap < 0.5 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20 && ratio > 1) { slow = 0; ratio = Math.max(1, ratio * 0.72); drop(); build(true); if (!picture) return; }
    const k = ease(come);
    reveal?.(box, k);
    // Work by hand looks right on fewer frames, and a phone is glad of the rest. A jump is drawn at once.
    if (!jumped && now - painted < 1000 / fps - 4) return;
    painted = now; owed = Math.max(0, owed - 1);
    if (light) picture.light?.(...light);
    picture.frame({ t, clock, k, still: quiet.matches });
  }
  requestAnimationFrame(frame);
}
