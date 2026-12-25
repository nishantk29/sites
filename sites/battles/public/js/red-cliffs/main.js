// Red Cliffs' page: hands the shared player this battle's history, its art and its camera shots, and moves the camera
// through each chapter so that it goes with the action.
import { mountPlayer } from '../engine/player.js';
import { readAlong, mountOpening } from '../engine/lessons.js';
import { poseAt, chapterAt, smooth } from '../engine/timeline.js';
import * as battle from './battle.js';
import * as art from './night.js';
import { mountMoment } from '../engine/moment.js';
import { qiangjin } from './qiangjin.js';

// One shot per chapter: where the camera starts, how it moves by the chapter's end (`to`), and which unit it rides with.
const WIDE = [
  { x: 0, z: -3, dist: 190, yaw: 0.14, pitch: 0.32, to: { yaw: 0.02, dist: 162 } },
  { x: 8, z: 0, dist: 70, yaw: 0.55, pitch: 0.22, to: { yaw: 0.2, x: -4 } },
  { x: 0, z: -9, dist: 96, yaw: -0.55, pitch: 0.24, to: { yaw: -0.2, dist: 78 } },
  { x: 0, z: 2, dist: 52, yaw: 0.7, pitch: 0.19, ride: 'fireShips', to: { yaw: 0.35, dist: 46 } },
  { x: -4, z: -6, dist: 64, yaw: -0.5, pitch: 0.2, to: { yaw: 0.1, dist: 104, pitch: 0.27 } },
  { x: 4, z: -10, dist: 96, yaw: 0.45, pitch: 0.27, to: { yaw: 0.1, x: -6 } },
  { x: -20, z: -36, dist: 92, yaw: 0.2, pitch: 0.36, ride: 'caoArmy', to: { yaw: 0.7, dist: 68 } },
];
// A phone is tall and narrow, so its camera looks along the river and the fleets stretch away up the screen.
const TALL = [
  { x: -6, z: -2, dist: 60, yaw: -1.15, pitch: 0.3, to: { yaw: -0.95, dist: 52 } },
  { x: 4, z: 0, dist: 34, yaw: -1.2, pitch: 0.23, to: { x: -4 } },
  { x: -22, z: -8, dist: 50, yaw: -1.3, pitch: 0.26, to: { x: -10, dist: 44 } },
  { x: 0, z: 2, dist: 28, yaw: 0.9, pitch: 0.2, ride: 'fireShips', to: { yaw: 0.6 } },
  { x: -14, z: -7, dist: 40, yaw: -1.05, pitch: 0.22, to: { dist: 58, pitch: 0.28 } },
  { x: -10, z: -8, dist: 50, yaw: -1.2, pitch: 0.27, to: { x: -18 } },
  { x: -20, z: -36, dist: 48, yaw: 0.6, pitch: 0.36, ride: 'caoArmy', to: { dist: 40, yaw: 0.9 } },
];
const whole = { x: 0, z: -4, dist: 160, yaw: -0.15, pitch: 0.34 };

const field = document.getElementById('field');
const tall = () => field.clientWidth < field.clientHeight * 0.9;
const shots = (tall() ? TALL : WIDE).map(({ x, z, dist, yaw, pitch }) => ({ x, z, dist, yaw, pitch }));
// Names would crowd a narrow picture, so a phone starts without them (the opening shows them until the battle starts).
const quiet = innerWidth < 600 || tall();
if (quiet) document.getElementById('names').checked = false;
const player = mountPlayer({ battle, art, shots, whole, seed: 208, lowest: 0.12, closest: 24 });
readAlong({ player, chapters: battle.CHAPTERS });
// Chapter 5 is drawn a second time, as gold cut into black lacquer. The two "what if" versions end differently, so they keep the night.
mountMoment({ player, from: 60, to: 74, scale: '16,000 to 22,000', when: () => !art.lesson.mode, art: qiangjin });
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

// Before the player draws each frame, the current shot is moved along: a slow push or swing, and riding with a unit.
const { CHAPTERS, DURATION } = battle;
const still = matchMedia('(prefers-reduced-motion: reduce)');
function aim() {
  requestAnimationFrame(aim);
  const t = player.t, i = chapterAt(CHAPTERS, t), from = (tall() ? TALL : WIDE)[i];
  const end = i + 1 < CHAPTERS.length ? CHAPTERS[i + 1].t : DURATION;
  const u = still.matches ? 0 : smooth(Math.min(1, Math.max(0, (t - CHAPTERS[i].t) / (end - CHAPTERS[i].t))));
  for (const key of ['x', 'z', 'dist', 'yaw', 'pitch']) shots[i][key] = from[key] + ((from.to[key] ?? from[key]) - from[key]) * u;
  if (from.ride) {
    const pose = poseAt(player.army.find((unit) => unit.id === from.ride).keys, t);
    shots[i].x = pose.x + from.x * 0.1; shots[i].z = pose.z + from.z;
    if (from.ride === 'caoArmy') shots[i].z = pose.z + 4;
  }
  // A "what if" covers only the attack: it stops before the story moves on, and is dropped on going back before it.
  if (art.lesson.mode && t > 73.5) { player.seek(73.5); return; }
  if (art.lesson.mode && i < 2) set(null);
  const now = `${i} ${art.lesson.mode} ${t >= 60}`;
  if (now !== shown) { shown = now; teach(i); }
  // The water shudders when the fire ships strike.
  if (!still.matches && t > 62.5 && t < 67) shots[i].x += Math.sin(t * 34) * 0.9 * (67 - t) / 4.5;
}
requestAnimationFrame(aim);
window.battle = player;
