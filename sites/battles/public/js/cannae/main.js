// Cannae's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import * as art from './mosaic.js';
import { chapterAt } from '../engine/timeline.js';

// Where the camera stands in each chapter, one shot per chapter.
const shots = [
  { x: 0, z: 8, dist: 205, yaw: 0, pitch: 0.98 },
  { x: -28, z: -8, dist: 128, yaw: -0.3, pitch: 0.78 },
  { x: 0, z: 0, dist: 122, yaw: 0.06, pitch: 0.86 },
  { x: 0, z: 2, dist: 118, yaw: 0.24, pitch: 0.95 },
  { x: 0, z: -2, dist: 120, yaw: -0.12, pitch: 1.0 },
  { x: 0, z: 0, dist: 130, yaw: 0, pitch: 1.14 },
];
const whole = { x: 0, z: 0, dist: 235, yaw: 0, pitch: 1.05 };

// Names would crowd a narrow picture, so a phone starts without them.
if (document.getElementById('field').clientWidth < document.getElementById('field').clientHeight * 0.9) document.getElementById('names').checked = false;
const player = mountPlayer({ battle, art, shots, whole });
window.battle = player;

// The strategy lines beside the picture change with the chapter; the last chapter ends on the idea to take away.
const { CHAPTERS, LESSONS } = battle;
const $ = (id) => document.getElementById(id);
let shown = -1;
function teach() {
  const i = chapterAt(CHAPTERS, player.t);
  if (i === shown) return;
  shown = i;
  const line = LESSONS[i];
  $('hannibal').textContent = line.hannibal; $('rome').textContent = line.rome; $('why').textContent = line.why;
  $('end').hidden = i !== LESSONS.length - 1;
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
$('again').addEventListener('click', () => { player.seek(48); if (!still.matches) player.setPlaying(true); });
(function watch() { requestAnimationFrame(watch); teach(); })();
