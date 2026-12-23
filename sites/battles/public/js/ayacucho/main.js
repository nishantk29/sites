// Ayacucho's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './huamanga.js';

// The camera stands in the west, behind Sucre's line, and looks east to the mountain (a turn of about -1.57).
// One shot per chapter.
const shots = [
  { x: 21, z: 0, dist: 138, yaw: -1.57, pitch: 0.55 },
  { x: 10, z: -13, dist: 96, yaw: -1.9, pitch: 0.6 },
  { x: 10, z: 16, dist: 86, yaw: -1.25, pitch: 0.62 },
  { x: 24, z: 12, dist: 92, yaw: -1.3, pitch: 0.66 },
  { x: 30, z: 2, dist: 92, yaw: -1.62, pitch: 0.7 },
  { x: 8, z: -14, dist: 92, yaw: -1.95, pitch: 0.66 },
  { x: 16, z: 0, dist: 190, yaw: -1.57, pitch: 0.62 },
];
const whole = { x: 10, z: 0, dist: 270, yaw: -1.57, pitch: 0.62 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, seed: 1824 });
window.battle = player;
mountLessons({ player, battle, sides: ['patriots', 'royalists'], again: 30 });
