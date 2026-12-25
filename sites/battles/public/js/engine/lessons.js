// Puts the lesson for the current chapter on the page: what each side wanted and why it worked, and at the very end the idea
// to take away. The page holds the elements; this only fills them. sides: the ids of the "wants" lines, in order.
import { chapterAt } from './timeline.js';

export function mountLessons({ player, battle, sides, again }) {
  const { CHAPTERS, LESSONS } = battle;
  readAlong({ player, chapters: CHAPTERS });
  const $ = (id) => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const showOpening = mountOpening(player);
  let shown = -1;
  (function watch() {
    requestAnimationFrame(watch);
    const i = chapterAt(CHAPTERS, player.t);
    if (i === shown) return;
    shown = i;
    for (const id of sides) $(id).textContent = LESSONS[i][id];
    $('why').textContent = LESSONS[i].why;
    showOpening(i);
    $('end').hidden = i !== LESSONS.length - 1;
  })();
  // After the idea, the visitor can watch the decisive part again.
  $('again').addEventListener('click', () => { player.seek(again); if (!still.matches) player.setPlaying(true); });
}

// A phone shows a small picture, so names would lie over the action: it starts with them off (the Names box turns them on).
let quieted = false;
export const quietNames = (field = document.getElementById('field')) => {
  if (innerWidth < 600 || field.clientWidth < field.clientHeight * 0.9) { document.getElementById('names').checked = false; quieted = true; }
};

// Chinese and Japanese put no spaces between words, so splitting on spaces would rush a translated page.
export const countWords = (text, lang = 'en') => (lang.startsWith('en')
  ? text.split(/\s+/).filter(Boolean).length
  : [...new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)].filter((s) => s.isWordLike).length);

// A page may open with who, where, when and why (elements marked data-opening). They stand in the first step only, in place of
// its "why it worked" line, which belongs to the end of the step. Returns what to call with the step number each time it changes.
// quiet: the page started with the names off (a phone); the opening turns them on until the battle starts.
export function mountOpening(player, { quiet = quieted } = {}) {
  const opening = [...document.querySelectorAll('[data-opening]')];
  if (!opening.length) return () => {};
  if (quiet) namesForOpening(player);
  return (i) => {
    for (const el of opening) el.hidden = i !== 0;
    document.getElementById('why').hidden = i === 0;
  };
}

// The opening names every unit before anything moves, even on a phone. The names step aside when the battle starts, unless the
// visitor has used the Names box themselves.
function namesForOpening(player) {
  const box = document.getElementById('names');
  let ours = false, touched = false;
  box.checked = true;
  box.addEventListener('change', () => { if (!ours) touched = true; });
  (function watch() {
    requestAnimationFrame(watch);
    if (touched || !box.checked || player.t < 1.5) return;
    ours = true; box.checked = false; box.dispatchEvent(new Event('change')); ours = false;
  })();
}

// "Read along" (the speed the page starts on): when the battle moves on by itself to the next step, the picture holds still for as
// long as the words take to read, a thin line in the battle's gold running down the time left, and the play button says "Keep
// going". Pressing it carries on at once; moving by hand (Next, Back, the slider, another speed) lets go of the hold.
export function readAlong({ player, chapters }) {
  const $ = (id) => document.getElementById(id);
  const speed = $('speed'), play = $('play');
  const bar = Object.assign(document.createElement('span'), { className: 'hold' });
  bar.setAttribute('aria-hidden', 'true');
  $('play').closest('.controls__row').append(bar);
  let at = chapterAt(chapters, player.t), last = player.t, holding = false, heldAt = 0, timer = 0;

  function release(resume) {
    clearTimeout(timer);
    if (!holding) return;
    holding = false;
    bar.classList.remove('on');
    if (resume) player.setPlaying(true);
  }
  function hold() {
    player.setPlaying(false);
    holding = true; heldAt = player.t;
    play.textContent = 'Keep going';
    // The words change in the same frame; count them two frames on.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!holding) return;
      const words = countWords([...document.querySelectorAll('.theatre .lesson dd, #why')].map((el) => el.textContent).join(' '), document.documentElement.lang);
      const seconds = Math.min(12, Math.max(4, 2 + words / 4));
      bar.style.setProperty('--hold', `${seconds}s`);
      bar.classList.remove('on'); void bar.offsetWidth; bar.classList.add('on');
      timer = setTimeout(() => release(true), seconds * 1000);
    }));
  }
  (function watch() {
    requestAnimationFrame(watch);
    const t = player.t, i = chapterAt(chapters, t);
    if (i !== at) {
      // Only the clock running into the next step holds; a jump (Next, the slider, a retelling) does not.
      const ran = speed.value === 'read' && player.playing && i === at + 1 && t - last >= 0 && t - last < 0.6;
      at = i;
      release(false);
      if (ran) hold();
    } else if (holding && (player.playing || Math.abs(t - heldAt) > 0.01)) release(false);
    last = t;
  })();
  speed.addEventListener('change', () => { if (speed.value !== 'read') release(true); });
}
