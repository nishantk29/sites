// Puts the lesson for the current chapter on the page: what each side wanted and why it worked, and at the very end the idea
// to take away. The page holds the elements; this only fills them. sides: the ids of the "wants" lines, in order.
import { chapterAt } from './timeline.js';

export function mountLessons({ player, battle, sides, again }) {
  const { CHAPTERS, LESSONS } = battle;
  const $ = (id) => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = -1;
  (function watch() {
    requestAnimationFrame(watch);
    const i = chapterAt(CHAPTERS, player.t);
    if (i === shown) return;
    shown = i;
    for (const id of sides) $(id).textContent = LESSONS[i][id];
    $('why').textContent = LESSONS[i].why;
    $('end').hidden = i !== LESSONS.length - 1;
  })();
  // After the idea, the visitor can watch the decisive part again.
  $('again').addEventListener('click', () => { player.seek(again); if (!still.matches) player.setPlaying(true); });
}

// A phone shows a narrow picture, so names would crowd it: it starts with them off.
export const quietNames = (field = document.getElementById('field')) => {
  if (field.clientWidth < field.clientHeight * 0.9) document.getElementById('names').checked = false;
};
