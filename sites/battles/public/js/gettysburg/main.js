// Gettysburg's page: the shared player with this battle's history, its lithograph, its camera shots and a caption for the hour.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './lithograph.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { cloth } from './cloth.js';
import { viewFor } from './field.js';

// Close enough to see what the soldiers do; a shot with a `to` glides towards it over its step.
const shots = [
  { x: -14, z: -8, dist: 178, yaw: 0.1, pitch: 0.86 },
  { x: -28, z: -37, dist: 64, yaw: -0.5, pitch: 0.6, to: { x: -24, z: -36, dist: 54, yaw: -0.3, pitch: 0.55 } },
  { x: -4, z: -44, dist: 84, yaw: 0.22, pitch: 0.66, to: { x: 2, z: -28, dist: 88, yaw: 0.1, pitch: 0.7 } },
  { x: 4, z: 13, dist: 150, yaw: 0.28, pitch: 0.82 },
  { x: -16, z: 40, dist: 84, yaw: 0.5, pitch: 0.6, to: { x: -13, z: 40, dist: 60, yaw: 0.35, pitch: 0.52 } },
  { x: -9, z: 44, dist: 62, yaw: -0.8, pitch: 0.5, to: { x: -5, z: 43, dist: 50, yaw: -0.62, pitch: 0.5 } },
  { x: 25, z: -5, dist: 60, yaw: 0.45, pitch: 0.56 },
  { x: 14, z: 6, dist: 92, yaw: 0.5, pitch: 0.62, to: { x: -8, z: 14, dist: 72, yaw: 0.3, pitch: 0.5 } },
  { x: -6, z: 7, dist: 62, yaw: -0.5, pitch: 0.5 },
  { x: -4, z: 6, dist: 172, yaw: 0, pitch: 0.95 },
];
const whole = { x: 0, z: 2, dist: 250, yaw: 0, pitch: 1.12 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole });
window.battle = player;
// Pickett's Charge on a pieced quilt that unfolds as they walk (field.js, cloth.js). It is let down from the top of the picture.
mountMoment({ player, ...battle.MOMENT, art: drawn(cloth, viewFor), reveal: (box, k) => { box.style.transform = k < 1 ? `translateY(${(k - 1) * 100}%)` : ''; } });
mountLessons({ player, battle, sides: ['union', 'confederacy'], again: 0 });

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
