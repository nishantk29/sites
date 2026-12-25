// Gettysburg's page: the shared player with this battle's history, its lithograph, its camera shots and a caption for the hour.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './lithograph.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { cloth } from './cloth.js';
import { viewFor } from './field.js';
import { pathShot } from '../engine/glide.js';
import { eyeAt } from './views.js';
import { heightAt } from './land.js';

// The camera's path is in views.js: down on the ground where each step happens, and always walking on while the reader reads.
const whole = { now: 0, x: 2, z: 4, dist: 150, yaw: 0.3, pitch: 0.7 };
let player = null;
const shot = pathShot({ eyeAt, heightAt, whole, player: () => player }), shots = battle.CHAPTERS.map(() => shot);

quietNames();
player = mountPlayer({ battle, art, shots, whole, wide: whole, closest: 5, lowest: 0.09, keen: 60 });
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
