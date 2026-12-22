// Ayacucho's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import * as art from './huamanga.js';

// The camera stands in the west, behind Sucre's line, and looks east to the mountain (a turn of about -1.57).
// One shot per chapter.
const shots = [
  { x: 12, z: 0, dist: 150, yaw: -1.57, pitch: 0.62 },
  { x: 10, z: -13, dist: 96, yaw: -1.9, pitch: 0.62 },
  { x: 10, z: 16, dist: 86, yaw: -1.25, pitch: 0.66 },
  { x: 24, z: 12, dist: 92, yaw: -1.3, pitch: 0.7 },
  { x: 30, z: 2, dist: 92, yaw: -1.62, pitch: 0.74 },
  { x: 8, z: -14, dist: 92, yaw: -1.95, pitch: 0.68 },
  { x: 20, z: 0, dist: 140, yaw: -1.57, pitch: 0.8 },
];
const whole = { x: 10, z: 0, dist: 190, yaw: -1.57, pitch: 0.72 };

window.battle = mountPlayer({ battle, art, shots, whole, seed: 1824 });
