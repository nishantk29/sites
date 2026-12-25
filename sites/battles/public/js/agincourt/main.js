// Agincourt's page: waits briefly for the lettering, hands the shared player this battle, and wires the choice of numbers.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './illumination.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { needle } from './thread.js';
import { viewFor } from './mud.js';

// Where the camera stands in each chapter, one shot per chapter.
const shots = [
  { x: 0, z: 6, dist: 172, yaw: 0, pitch: 0.7 },
  { x: 2, z: 10, dist: 128, yaw: 0.2, pitch: 0.62 },
  { x: -16, z: 0, dist: 104, yaw: -0.32, pitch: 0.58 },
  { x: 0, z: 2, dist: 100, yaw: 0.12, pitch: 0.62 },
  { x: 0, z: 12, dist: 76, yaw: -0.22, pitch: 0.66 },
  { x: 0, z: 22, dist: 112, yaw: 0.1, pitch: 0.72 },
  { x: 0, z: 2, dist: 158, yaw: 0, pitch: 0.8 },
];
const whole = { x: 0, z: -2, dist: 285, yaw: 0, pitch: 1.0 };

// The name on the page is painted into it, so the typeface has to arrive first. Give up after a second.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
await Promise.race([Promise.all([document.fonts.load('700 40px "Grenze Gotisch"'), document.fonts.load('italic 600 20px Literata')]).catch(() => {}), wait(1000)]);

quietNames();
const player = mountPlayer({ battle, art, shots, whole, seed: 1415 });
window.battle = player;
// The walk through the mud and the crush, sewn in wool (mud.js, thread.js). The linen is drawn across, then the men are sewn on it.
mountMoment({ player, ...battle.MOMENT, fps: 24, art: drawn(needle, viewFor), reveal: (box, k) => { box.style.clipPath = k < 0.45 ? `inset(0 ${100 - k * 222}% 0 0)` : ''; } });
mountLessons({ player, battle, sides: ['henry', 'france'], again: 42 });

const readings = [...document.querySelectorAll('input[name="reading"]')];
const choose = () => {
  const i = readings.findIndex((r) => r.checked);
  if (i < 0) return;
  art.setReading(i);
  window.battle.seek(window.battle.t);
};
readings.forEach((r) => r.addEventListener('change', choose));
choose();
