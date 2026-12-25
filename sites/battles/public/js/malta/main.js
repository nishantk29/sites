// The Siege of Malta's page: the shared player, plus the day counter and the small map of the whole island.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './fresco.js';
import { mountIsland } from './island.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { slab } from './slab.js';
import { viewFor } from './siege.js';

// Where the camera stands in each chapter, one shot per chapter.
const shots = [
  { x: 4, z: 6, dist: 218, yaw: -0.1, pitch: 0.82 },
  { x: 8, z: -28, dist: 104, yaw: 0.32, pitch: 0.62 },
  { x: 25, z: -32, dist: 98, yaw: 0.12, pitch: 0.66 },
  { x: 19, z: -38, dist: 66, yaw: -0.42, pitch: 0.55 },
  { x: 4, z: 4, dist: 168, yaw: 0.05, pitch: 0.86 },
  { x: 17, z: 13, dist: 76, yaw: -0.55, pitch: 0.58 },
  { x: -3, z: 27, dist: 154, yaw: 0.04, pitch: 0.7 },
  { x: 42, z: 15, dist: 66, yaw: 0.36, pitch: 0.6 },
  { x: -4, z: 14, dist: 176, yaw: 0.3, pitch: 0.72 },
  { x: 6, z: -8, dist: 206, yaw: -0.25, pitch: 0.78 },
];
const whole = { x: 0, z: 2, dist: 262, yaw: 0, pitch: 1.0 };

// The names on the picture are painted once, so wait a moment for their typeface.
await Promise.race([document.fonts.load('40px "Della Respira"'), new Promise((done) => setTimeout(done, 2500))]).catch(() => {});
quietNames();
const player = mountPlayer({ battle, art, shots, whole });
window.battle = player;
// St Elmo as a star of honey stone, broken by day and mended by night (siege.js, slab.js). The slab is wiped clean from one corner.
mountMoment({ player, ...battle.MOMENT, art: drawn(slab, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `polygon(0 0, ${k * 220}% 0, 0 ${k * 220}%)` : ''; } });
mountLessons({ player, battle, sides: ['knights', 'ottomans'], again: 17 });
mountIsland(window.battle);
