// Ayacucho's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './huamanga.js';
import { mountGully } from './gully.js';

// The camera stands in the west, behind Sucre's line, and looks east to the mountain (a turn of about -1.57).
// One shot per chapter.
const shots = [
  { x: 21, z: 0, dist: 122, yaw: -1.57, pitch: 0.55 },
  { x: 10, z: -13, dist: 74, yaw: -1.9, pitch: 0.5 },
  { x: 10, z: 16, dist: 68, yaw: -1.25, pitch: 0.52 },
  // The turn of the battle: the camera closes and drops over Córdova's advance, then rises and pulls back as the royal centre breaks.
  { x: 18, z: 10, dist: 66, yaw: -1.2, pitch: 0.5, to: { x: 24, z: 6, dist: 46, yaw: -1.38, pitch: 0.33 } },
  { x: 26, z: 5, dist: 46, yaw: -1.5, pitch: 0.3, to: { x: 33, z: 2, dist: 78, yaw: -1.62, pitch: 0.58 } },
  { x: 8, z: -14, dist: 72, yaw: -1.95, pitch: 0.54 },
  { x: 16, z: 0, dist: 170, yaw: -1.57, pitch: 0.62 },
];
const whole = { x: 10, z: 0, dist: 270, yaw: -1.57, pitch: 0.62 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, seed: 1824 });
window.battle = player;
mountGully({ player, stage: document.getElementById('stage'), scaleNote: document.getElementById('scale'), menPerFigure: battle.MEN_PER_FIGURE });
mountLessons({ player, battle, sides: ['patriots', 'royalists'], again: 30 });
