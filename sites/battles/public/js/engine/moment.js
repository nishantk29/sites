// A battle's deciding moment, drawn a second time in the material of that battle's picture on the home page. For one stretch
// of the battle clock this picture lies over the stage and the usual one stops drawing underneath; then the stage is given
// back. The picture is made from the battle's own units and clock, so Back, Next, the slider and slow motion all still work.
//
//   mountMoment({ player, art, ...MOMENT })   MOMENT = { from, to, scale, says } in the battle's battle.js
//   art(canvas, { width, height, dpr, army }) returns null (cannot draw) or
//     { frame({ t, clock, k, still }), light?(x, y), destroy?() }
//       t: battle clock. clock: seconds that run on even when the battle is paused, for light and wind; it stands still under
//       reduced motion. k: how far the picture has arrived, 0 to 1. The canvas is see-through, so the art draws its own
//       arrival with k; at 1 it must cover the whole canvas, because the stage behind is no longer drawn.
//     light: where the pointer is, 0 to 1 across and down the stage.
//   when(): false while the moment should stay away (Red Cliffs' "what if" tells a different story).
//   scale: what one figure stands for here, put in the page's note while the picture shows.
//   says: one sentence shown beside the picture, under the step's lesson, while it shows.
//   fps: how often the picture is redrawn, for one that is dear to work out or should look made by hand.
//   reveal(box, k): for art that would rather have the page uncover it (Ayacucho's cloth, laid in from the foot).
//
// drawn(make, viewFor) turns a picture written as make(canvas, viewFor(w, h), { width, height, dpr }).frame(t, clock, k) into an art.
export const drawn = (make, viewFor) => (canvas, { width, height, dpr }) => {
  // A phone is given at most one and a half points a pixel: these pictures fill the canvas more than once a frame.
  const picture = make(canvas, viewFor(width, height), { width, height, dpr: Math.min(dpr, width < 700 ? 1.5 : 2) });
  return picture && { frame: ({ t, clock, k }) => picture.frame(t, clock, k), destroy: () => canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext() };
};
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);
const EARLY = 7, LATE = 4;             // battle seconds either side of the moment for which the picture is kept ready

export function mountMoment({ player, art, from, to, enter = 1.5, leave = 0.7, scale, says, fps = 60, reveal, when = () => true }) {
  const stage = document.getElementById('stage'), note = document.getElementById('scale'), usual = note?.textContent;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const box = document.createElement('div');
  box.className = 'moment'; box.hidden = true; box.setAttribute('aria-hidden', 'true');
  stage.insertBefore(box, document.getElementById('labels'));
  // One sentence beside the picture: what it is made of, what that shows, and which way the reader is now looking.
  const words = document.createElement('p');
  words.className = 'moment-says'; words.hidden = true; words.textContent = says ?? '';
  if (says) document.querySelector('.chapter .lesson__more')?.before(words);

  let canvas = null, picture = null, size = [0, 0], ratio = Math.min(2, devicePixelRatio || 1), failed = false;
  let come = 0, clock = 0, lastT = -1, lastNow = 0, slow = 0, painted = 0, shown = false, visible = true, light = null, stale = true;
  new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; }).observe(stage);
  stage.addEventListener('pointermove', (e) => {
    if (!shown || e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect(); light = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; stale = true;
  });

  function drop() { picture?.destroy?.(); canvas?.remove(); canvas = picture = null; size = [0, 0]; }

  // A canvas keeps the context it first made, so every size starts on a fresh one.
  function build() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (failed || !w || (picture && Math.abs(w - size[0]) < 3 && Math.abs(h - size[1]) < 3)) return;
    drop();
    canvas = document.createElement('canvas'); box.prepend(canvas);
    size = [w, h]; stale = true;
    picture = art(canvas, { width: w, height: h, dpr: ratio, army: player.army });
    if (!picture) { failed = true; drop(); }
  }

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
    come = quiet.matches || jumped ? Number(inside) : clamp(come + (inside ? dt / enter : -dt / leave));
    if (t < from - EARLY || t > to + LATE) { if (picture && !come) drop(); } else if (visible) build();
    const on = come > 0 && !!picture;
    show(on);
    player.covered = () => on && come >= 0.999;
    if (!on || !visible || document.hidden) return;
    if (!quiet.matches) clock += dt;
    else if (!moved && !stale && come === before) return;
    stale = false;
    // Too heavy for this device: draw fewer points rather than fewer frames.
    slow = gap > 0.045 && gap < 0.5 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20 && ratio > 1) { slow = 0; ratio = Math.max(1, ratio * 0.72); drop(); build(); if (!picture) return; }
    const k = ease(come);
    reveal?.(box, k);
    // Work by hand looks right on fewer frames, and a phone is glad of the rest. A jump is drawn at once.
    if (!jumped && now - painted < 1000 / fps - 4) { stale = true; return; }
    painted = now;
    if (light) picture.light?.(...light);
    picture.frame({ t, clock, k, still: quiet.matches });
  }
  requestAnimationFrame(frame);
}
