// Red Cliffs' page: hands the shared player this battle's history, its art and its camera shots, and moves the camera
// through each chapter so that it goes with the action.
import { mountPlayer } from '../engine/player.js';
import { readAlong, mountOpening } from '../engine/lessons.js';
import { chapterAt, buildArmy } from '../engine/timeline.js';
import { steer } from './views.js';
import * as battle from './battle.js';
import * as art from './night.js';
import { mountMoment } from '../engine/moment.js';
import { qiangjin } from './qiangjin.js';

// The camera's path is in views.js: near the water, on one thing at a time. The first row here is the wide opening
// shot, which stands far enough back to hold both fleets before the camera comes down to them.
const WIDE = [{ x: 0, z: -3, dist: 190, yaw: 0.14, pitch: 0.32 }];
const whole = { now: 0, x: 0, z: -4, dist: 160, yaw: -0.15, pitch: 0.34 };
const still = matchMedia('(prefers-reduced-motion: reduce)'), seen = {}, shot = {};
let player;
// The player asks a shot for its numbers one by one, once a frame, and eases towards them. `now` comes first and only
// marks the start of a frame.
for (const name of ['now', 'x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, name, { enumerable: true, get: () => { if (name !== 'now') return seen[name]; steer(player ? player.t : 0, player ? player.army : army0, WIDE[0], player && player.cam, still.matches, seen); return 0; } });
const army0 = buildArmy(battle.UNITS, 208);
const shots = battle.CHAPTERS.map(() => shot);

const field = document.getElementById('field');
const tall = () => field.clientWidth < field.clientHeight * 0.9;
// Names would crowd a narrow picture, so a phone starts without them (the opening shows them until the battle starts).
const quiet = innerWidth < 600 || tall();
if (quiet) document.getElementById('names').checked = false;
player = mountPlayer({ battle, art, shots, whole, seed: 208, lowest: 0.09, closest: 9 });
readAlong({ player, chapters: battle.CHAPTERS });
// Chapter 5 is drawn a second time, as gold cut into black lacquer. The two "what if" versions end differently, so they keep the night.
mountMoment({ player, ...battle.MOMENT, when: () => !art.lesson.mode, art: qiangjin });
const showOpening = mountOpening(player, { quiet });

// The strategy lines beside the picture, and the two "what if" versions.
const { LESSONS, WHAT_IF } = battle;
const $ = (id) => document.getElementById(id);
const tries = [...document.querySelectorAll('[data-whatif]')];
let shown = '';
function teach(i) {
  showOpening(i);
  const what = art.lesson.mode && WHAT_IF[art.lesson.mode];
  // What if is offered while the plan is in play; at the end comes the idea to take away.
  $('try').hidden = i < 2 || i > 4 && !what;
  $('end').hidden = i !== LESSONS.length - 1 || Boolean(what);
  const line = what && player.t >= 60 ? what : LESSONS[i];
  $('cao').textContent = line.cao; $('allies').textContent = line.allies; $('why').textContent = line.why;
  $('note').hidden = !what;
  $('zhou-h').textContent = i === 2 || i === 3 || i === 4 ? 'Huang Gai wants' : 'The allies want';
  $('cao-h').textContent = what && player.t >= 60 ? 'Cao Cao' : 'Cao Cao wants';
  if (what && player.t >= 60) $('zhou-h').textContent = 'The allies';
}
function set(mode) {
  art.lesson.mode = mode;
  for (const b of tries) b.setAttribute('aria-pressed', String(b.dataset.whatif === mode));
  shown = '';
}
for (const button of tries) button.addEventListener('click', () => {
  set(art.lesson.mode === button.dataset.whatif ? null : button.dataset.whatif);
  // Replay the attack from the moment the fire ships set out; without motion, go straight to the outcome.
  player.seek(still.matches ? 66 : 46);
  if (!still.matches) player.setPlaying(true);
});
$('again').addEventListener('click', () => { set(null); player.seek(46); if (!still.matches) player.setPlaying(true); });

// Once a frame: keep the words beside the picture in step with the clock.
const { CHAPTERS } = battle;
function aim() {
  requestAnimationFrame(aim);
  const t = player.t, i = chapterAt(CHAPTERS, t);
  // A "what if" covers only the attack: it stops before the story moves on, and is dropped on going back before it.
  if (art.lesson.mode && t > 73.5) { player.seek(73.5); return; }
  if (art.lesson.mode && i < 2) set(null);
  const now = `${i} ${art.lesson.mode} ${t >= 60}`;
  if (now !== shown) { shown = now; teach(i); }
}
requestAnimationFrame(aim);
window.battle = player;
