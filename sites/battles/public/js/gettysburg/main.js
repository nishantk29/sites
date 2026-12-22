// Gettysburg's page: the shared player with this battle's history, its lithograph, its camera shots and a caption for the hour.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import * as art from './lithograph.js';

const shots = [
  { x: -14, z: -8, dist: 178, yaw: 0.1, pitch: 0.86 },
  { x: -26, z: -36, dist: 88, yaw: -0.5, pitch: 0.62 },
  { x: -1, z: -36, dist: 104, yaw: 0.22, pitch: 0.72 },
  { x: 4, z: 13, dist: 150, yaw: 0.28, pitch: 0.82 },
  { x: -13, z: 40, dist: 92, yaw: 0.5, pitch: 0.62 },
  { x: -4, z: 45, dist: 74, yaw: -0.55, pitch: 0.52 },
  { x: 24, z: -4, dist: 78, yaw: 0.45, pitch: 0.62 },
  { x: -3, z: 9, dist: 104, yaw: 0.5, pitch: 0.62 },
  { x: -6, z: 10, dist: 66, yaw: 0.95, pitch: 0.5 },
  { x: -4, z: 6, dist: 172, yaw: 0, pitch: 0.95 },
];
const whole = { x: 0, z: 2, dist: 250, yaw: 0, pitch: 1.12 };

const player = mountPlayer({ battle, art, shots, whole });
window.battle = player;
// The lettering is redrawn once its typeface has loaded; ask for one more frame in case motion is off.
art.lettered.then(() => player.seek(player.t));

// The hour in the corner of the picture. The player has no hook for this, so follow its slider.
const caption = document.getElementById('hour'), scrub = document.getElementById('scrub');
let shown = '';
function tell() {
  const { day, hour } = battle.hourAt(Number(scrub.value));
  const h = Math.floor(hour), text = `${day} July, ${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
  if (text !== shown) caption.textContent = shown = text;
  requestAnimationFrame(tell);
}
tell();
