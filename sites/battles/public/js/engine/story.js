// A battle told as a story: one short line at a time in a band of its own under the picture, and the commander's choice near
// the start. The words are on the page (a [data-beat] for each line, in order); a battle's story.js says what the picture does
// while each one is read. NOTES.md, "A battle told as a story", has the whole contract.
//
//   beat = { id, from, to, pace?, still?, above?, ask? }
//     from, to: the stretch of the battle clock that runs while the line is up; then the picture rests there, still alive.
//               A beat that starts where the last one stopped runs on without a cut.
//     still: the moment shown instead when motion is turned off (or `to`).
//     above: shown as the battle's second picture (engine/moment.js), here the field from above.
//     ask: the choice. Its buttons ([data-choice]) pick which of the next line's [data-when] is told.
export function mountStory({ player, beats }) {
  const told = document.querySelector('.told'), tell = told.querySelector('.tell'), $ = (id) => document.getElementById(id);
  const lines = beats.map((b) => tell.querySelector(`[data-beat="${b.id}"]`)), next = $('on'), prev = $('back'), end = $('end'), canvas = $('field');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;

  function show(i, by = 1) {
    const beat = beats[i], before = beats[at], on = i !== at && by > 0 && before.to === beat.from && Boolean(before.above) === Boolean(beat.above);
    at = i;
    lines.forEach((line, n) => { line.hidden = n !== i; });
    prev.hidden = i === 0; next.hidden = Boolean(beat.ask) || i === beats.length - 1; end.hidden = i !== beats.length - 1;
    told.style.setProperty('--told', String(i / (beats.length - 1)));
    make();
    player.follow();
    if (quiet.matches) return player.seek(beat.still ?? beat.to);
    // A line passed early leaves its stretch unfinished: the next one of the same picture hurries over what is left of it.
    if (on) return player.playTo(beat.to, (beat.pace ?? 1) * (beat.to > beat.from ? (beat.to - player.t) / (beat.to - beat.from) : 1));
    // The stage keeps what it shows until the picture from above has come in over it.
    if (beat.above) player.covered = () => true;
    player.setPlaying(false); player.seek(beat.from); player.playTo(beat.to, beat.pace);
  }

  // A line that needs more room than the band has (the choice, large type) raises the band, and the picture moves up with it, so
  // what is lost is sky. On the smallest phones it moves up by a quarter of itself at most, or heads would go before feet.
  let up = 0;
  function make() {
    const tall = tell.offsetHeight, high = told.querySelector('.stage').offsetHeight, room = told.clientHeight - high - parseFloat(getComputedStyle(told).paddingTop), was = up;
    up = getComputedStyle(tell).position === 'absolute' ? Math.max(0, tall - room) : 0;
    told.style.setProperty('--lift', `${Math.min(up, high / 4)}px`);
    if (up !== was && !quiet.matches && tell.animate) tell.animate([{ transform: `translateY(${up - was}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
  }
  new ResizeObserver(make).observe(told);

  const step = (by) => { const to = at + by; if (to >= 0 && to < beats.length && !(by > 0 && beats[at].ask)) show(to, by); };
  next.addEventListener('click', () => step(1));
  prev.addEventListener('click', () => { step(-1); if (prev.hidden) next.focus({ preventScroll: true }); });
  tell.addEventListener('click', (e) => {
    const picked = e.target.closest('[data-choice]'); if (!picked) return;
    for (const reply of lines[at + 1].querySelectorAll('[data-when]')) reply.hidden = reply.dataset.when !== picked.dataset.choice;
    show(at + 1); next.focus({ preventScroll: true });
  });
  $('again').addEventListener('click', () => { show(0, -1); next.focus({ preventScroll: true }); });

  // A tap on the picture goes on too; a drag still turns it.
  let from = null;
  canvas.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; });
  canvas.addEventListener('click', (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) step(1); });

  // Everything else there is to know opens under the picture.
  const deeper = $('deeper');
  $('dig').addEventListener('click', () => {
    deeper.open = true; deeper.querySelector('summary').focus({ preventScroll: true });
    deeper.scrollIntoView({ behavior: quiet.matches ? 'auto' : 'smooth', block: 'start' });
  });
  show(0);
  return { show, get at() { return at; } };
}
