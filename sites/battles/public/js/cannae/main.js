// Cannae's page: hands the shared player this battle's history, its art and its camera path.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import * as art from './mosaic.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { floor } from './lay.js';
import { viewFor } from './pocket.js';
import { viewAt } from './views.js';

// The player asks a shot for its numbers one by one, once a frame, and eases towards them. `now` comes first and only marks
// the start of a frame, when the camera path is read for the battle's time.
const seen = {}, shot = {};
let player;
for (const name of ['now', 'x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, name, { enumerable: true, get: () => { if (name !== 'now') return seen[name]; viewAt(player ? player.t : 0, seen); return 0; } });
const shots = battle.CHAPTERS.map(() => shot);
const whole = { now: 0, x: 0, z: 2, dist: 150, yaw: 0, pitch: 0.95 };

quietNames();
player = mountPlayer({ battle, art, shots, whole, closest: 18, lowest: 0.2 });
window.battle = player;

// The floor lays itself again round the legions, from the moment the centre gives way until the ring is shut (pocket.js, lay.js).
mountMoment({ player, ...battle.MOMENT, art: drawn(floor, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `circle(${k * 88}% at 50% 50%)` : ''; } });
mountLessons({ player, battle, sides: ['hannibal', 'rome'], again: 48 });
