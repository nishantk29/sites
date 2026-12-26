// Red Cliffs' page: hands the shared player this battle's history, its pictures and its camera, and keeps the strategy lines, the
// two "what if" versions and the small chart in step with the clock.
import { mountPlayer } from '../engine/player.js';
import { mountOpening, readAlong } from '../engine/lessons.js';
import { chapterAt } from '../engine/timeline.js';
import { camOf, pathShot } from '../engine/glide.js';
import { mountMoment } from '../engine/moment.js';
import * as battle from './battle.js';
import * as painting from './scene.js';
import { mountChart } from './chart.js';
import { eyeAt, floorAt } from './stages.js';
import { qiangjin } from './qiangjin.js';

// The night is told in fourteen places (stages.js), each a small world of its own, so the camera flies only within one of them,
// and Farther draws back above whichever one it is.
const AHEAD = 6, whole = camOf(eyeAt(0), {}, AHEAD), wide = { x: 0, y: 0, z: 0, dist: 150, yaw: whole.yaw, pitch: 0.7 }, { lesson } = painting, still = matchMedia('(prefers-reduced-motion: reduce)');
let player = null, held = -1;
const shot = pathShot({ eyeAt, heightAt: floorAt, whole, player: () => player, ahead: AHEAD }), shots = battle.CHAPTERS.map(() => shot), follow = document.getElementById('follow');
const art = {
  create(canvas) {
    const scene = painting.create(canvas); if (!scene) return null; const { draw } = scene;
    return Object.assign(scene, { draw(frame) {
      // A reader who holds the camera is set down in the new place too, unless they are looking from far above.
      const { stage } = eyeAt(frame.t); if (stage !== held) { if (held >= 0 && player && follow.getAttribute('aria-pressed') !== 'true' && player.cam.dist < 60) Object.assign(player.cam, camOf(eyeAt(frame.t), {}, AHEAD)); held = stage; } draw(frame);
    } });
  },
};
const quiet = innerWidth < 600; if (quiet) document.getElementById('names').checked = false;
player = window.battle = mountPlayer({ battle, art, shots, whole, wide, closest: 3, lowest: 0.02, keen: 60 });
readAlong({ player, chapters: battle.CHAPTERS });
mountChart(player);
// Chapter 5 is drawn a second time, as gold cut into black lacquer. The two "what if" versions end differently, so they keep the night.
mountMoment({ player, ...battle.MOMENT, when: () => !lesson.mode, art: qiangjin });
const showOpening = mountOpening(player, { quiet });

// The strategy lines beside the picture, and the two "what if" versions.
const { CHAPTERS, LESSONS, WHAT_IF } = battle, $ = (id) => document.getElementById(id), tries = [...document.querySelectorAll('[data-whatif]')]; let shown = '';
function teach(i) {
  showOpening(i); const what = lesson.mode && WHAT_IF[lesson.mode], over = what && player.t >= 60, line = over ? what : LESSONS[i];
  // What if is offered while the plan is in play; at the end comes the idea to take away.
  $('try').hidden = i < 2 || (i > 4 && !what); $('end').hidden = i !== LESSONS.length - 1 || Boolean(what); $('note').hidden = !what;
  $('cao').textContent = line.cao; $('allies').textContent = line.allies; $('why').textContent = line.why;
  $('zhou-h').textContent = over ? 'The allies' : i > 1 && i < 5 ? 'Huang Gai wants' : 'The allies want'; $('cao-h').textContent = over ? 'Cao Cao' : 'Cao Cao wants';
}
function set(mode) { lesson.mode = mode; for (const b of tries) b.setAttribute('aria-pressed', String(b.dataset.whatif === mode)); shown = ''; }
for (const button of tries) button.addEventListener('click', () => {
  set(lesson.mode === button.dataset.whatif ? null : button.dataset.whatif);
  player.seek(still.matches ? 67 : 46); if (!still.matches) player.setPlaying(true); // Replay the attack from the moment the fire ships set out; without motion, go straight to the outcome.
});
$('again').addEventListener('click', () => { set(null); player.seek(46); if (!still.matches) player.setPlaying(true); });
(function aim() { // once a frame: keep the words beside the picture in step with the clock
  requestAnimationFrame(aim); const { t } = player, i = chapterAt(CHAPTERS, t);
  // A "what if" covers only the attack: it stops before the story moves on, and is dropped on going back before it.
  if (lesson.mode && t > 73.5) { player.seek(73.5); return; } if (lesson.mode && i < 2) set(null);
  const now = `${i} ${lesson.mode} ${t >= 60}`; if (now !== shown) { shown = now; teach(i); }
})();
