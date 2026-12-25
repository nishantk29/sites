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
  { x: 34, z: 2, dist: 112, yaw: -0.22, pitch: 0.74 },
  { x: -24, z: 18, dist: 112, yaw: 0.3, pitch: 0.74 },
  { x: -20, z: 22, dist: 92, yaw: -0.2, pitch: 0.7 },
  { x: -14, z: 26, dist: 108, yaw: 0.45, pitch: 0.84 },
  { x: -6, z: -22, dist: 122, yaw: -0.3, pitch: 0.8 },
  { x: 16, z: -2, dist: 108, yaw: 0.2, pitch: 0.8 },
  { x: -6, z: -36, dist: 98, yaw: -0.45, pitch: 0.76 },
  { x: 0, z: 0, dist: 190, yaw: 0, pitch: 1.1 },
];
const whole = { x: 0, z: -4, dist: 240, yaw: 0, pitch: 1.05 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, seed: 1896 });
window.battle = player;
// The marches as coiled basketwork: every army weaves the ground it walks over (tray.js, coil.js). The tray is wound round from its middle.
mountMoment({ player, ...battle.MOMENT, art: drawn(coil, viewFor), reveal: (box, k) => { box.style.maskImage = k < 1 ? `conic-gradient(#000 ${k * 360}deg, transparent ${k * 360 + 3}deg)` : ''; } });
mountLessons({ player, battle, sides: ['ethiopia', 'italy'], again: 12 });
