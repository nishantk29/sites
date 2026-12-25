// Cannae's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import * as art from './mosaic.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { floor } from './lay.js';
import { viewFor } from './pocket.js';

// Where the camera stands in each chapter, one shot per chapter.
const shots = [
  { x: 0, z: 8, dist: 205, yaw: 0, pitch: 0.98 },
  { x: -28, z: -8, dist: 128, yaw: -0.3, pitch: 0.78 },
  { x: 0, z: 0, dist: 122, yaw: 0.06, pitch: 0.86 },
  { x: 0, z: 2, dist: 118, yaw: 0.24, pitch: 0.95 },
  { x: 0, z: -2, dist: 120, yaw: -0.12, pitch: 1.0 },
  { x: 0, z: 0, dist: 130, yaw: 0, pitch: 1.14 },
];
const whole = { x: 0, z: 0, dist: 235, yaw: 0, pitch: 1.05 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole });
window.battle = player;

// The floor lays itself again round the legions, from the moment the centre gives way until the ring is shut (pocket.js, lay.js).
mountMoment({ player, ...battle.MOMENT, art: drawn(floor, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `circle(${k * 88}% at 50% 50%)` : ''; } });
mountLessons({ player, battle, sides: ['hannibal', 'rome'], again: 48 });
