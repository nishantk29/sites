// Adwa's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './painting.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { coil } from './coil.js';
import { viewFor } from './tray.js';

// Where the camera stands in each chapter, one shot per chapter.
const shots = [
  // The night march, seen from behind the brigades: they walk west towards the glow of the camps round Adwa.
  { x: 48, z: -3, dist: 102, yaw: 1.45, pitch: 0.56, to: { x: 16, z: 4, dist: 102, yaw: 1.25 } },
  { x: -24, z: 18, dist: 90, yaw: 0.3, pitch: 0.7 },
  { x: -20, z: 22, dist: 78, yaw: -0.2, pitch: 0.68 },
  { x: -14, z: 26, dist: 88, yaw: 0.45, pitch: 0.8 },
  { x: -6, z: -22, dist: 100, yaw: -0.3, pitch: 0.78 },
  { x: 16, z: -2, dist: 90, yaw: 0.2, pitch: 0.76 },
  // Dabormida's brigade with the enemy closing on three sides; the camera closes with them.
  { x: -8, z: -36, dist: 58, yaw: -0.5, pitch: 0.62, to: { x: -6, z: -39, dist: 48, yaw: -0.15 } },
  // The pursuit north-east, then the whole field under the evening sun.
  { x: 8, z: -44, dist: 60, yaw: 0.35, pitch: 0.62, to: { x: 18, z: -30, dist: 128, yaw: 0, pitch: 0.82 } },
];
const whole = { x: 0, z: -4, dist: 240, yaw: 0, pitch: 1.05 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, seed: 1896, closest: 34 });
window.battle = player;
// The marches as coiled basketwork: every army weaves the ground it walks over (tray.js, coil.js). The tray is wound round from its middle.
mountMoment({ player, ...battle.MOMENT, art: drawn(coil, viewFor), reveal: (box, k) => { box.style.maskImage = k < 1 ? `conic-gradient(#000 ${k * 360}deg, transparent ${k * 360 + 3}deg)` : ''; } });
mountLessons({ player, battle, sides: ['ethiopia', 'italy'], again: 12 });
