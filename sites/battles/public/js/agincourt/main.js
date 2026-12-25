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
  // Over the shoulders of the priests and the English line to the wall of the French, across the wet furrows.
  { x: -2, z: 30, dist: 70, yaw: 0.16, pitch: 0.4, to: { x: 0, z: 26, dist: 66, yaw: -0.04 } },
  // Along the English line as it goes forward, then in beside the archers as the stakes go down.
  { x: -13, z: 33, dist: 56, yaw: 0.38, pitch: 0.46, to: { x: -30, z: 11.5, dist: 44, yaw: 1.42, pitch: 0.57 } },
  // From the open field, looking west: the archers on the left, the horsemen coming down the wood's edge from the right.
  { x: -31, z: 6, dist: 46, yaw: 1.38, pitch: 0.56, to: { x: -29, z: -1, dist: 52, yaw: 1.12, pitch: 0.54 } },
  { x: -14, z: -9, dist: 54, yaw: 1.0, pitch: 0.54 },
  { x: 0, z: 12, dist: 62, yaw: 0.5, pitch: 0.55 },
  { x: -4, z: 36, dist: 68, yaw: 0.24, pitch: 0.5, to: { x: 0, z: 23, dist: 54, yaw: -0.12, pitch: 0.45 } },
  { x: -5, z: 7, dist: 46, yaw: 1.2, pitch: 0.55, to: { x: 0, z: 6, dist: 84, yaw: 0.42, pitch: 0.48 } },
];
const whole = { x: 0, z: -2, dist: 285, yaw: 0, pitch: 1.0 };

// The name on the page is painted into it, so the typeface has to arrive first. Give up after a second.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
await Promise.race([Promise.all([document.fonts.load('700 40px "Grenze Gotisch"'), document.fonts.load('italic 600 20px Literata')]).catch(() => {}), wait(1000)]);

quietNames();
const player = mountPlayer({ battle, art, shots, whole, seed: 1415, closest: 30 });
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
