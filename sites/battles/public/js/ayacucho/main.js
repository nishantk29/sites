// Ayacucho's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './huamanga.js';
import { mountGully } from './gully.js';
import { buildArmy } from '../engine/timeline.js';
import { steer, viewAt } from './views.js';

// The camera's path is in views.js: at the height of a rider, near the men, on one thing at a time. `WIDE` is as far
// back as the reader can pull: the whole slab from above, with its lettered border.
const WIDE = { x: 10, z: 0, dist: 270, yaw: -1.57, pitch: 0.62 };
const still = matchMedia('(prefers-reduced-motion: reduce)'), seen = {}, shot = {};
let player;
// The player asks a shot for its numbers one by one, once a frame, and eases towards them. `now` comes first and only
// marks the start of a frame.
for (const name of ['now', 'x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, name, { enumerable: true, get: () => { if (name !== 'now') return seen[name]; steer(player ? player.t : 0, player ? player.army : army0, WIDE, player && player.cam, still.matches, seen); return 0; } });
const army0 = buildArmy(battle.UNITS, 1824);
const shots = battle.CHAPTERS.map(() => shot);
const whole = { now: 0, ...viewAt(0, army0) };

quietNames();
player = mountPlayer({ battle, art, shots, whole, seed: 1824, lowest: 0.05, closest: 6, farthest: WIDE.dist });
window.battle = player;
mountGully(player);
mountLessons({ player, battle, sides: ['patriots', 'royalists'], again: 30 });
