// Ayacucho's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './huamanga.js';
import { mountGully } from './gully.js';
import { buildArmy } from '../engine/timeline.js';
import { pathShot } from '../engine/glide.js';
import { eyeAt, viewAt } from './views.js';
import { height } from './ground.js';

// The camera's path is in views.js: at the height of a rider, near the men, on one thing at a time. `WIDE` is as far
// back as the reader can pull: the whole slab from above, with its lettered border.
const WIDE = { x: 10, z: 0, dist: 270, yaw: -1.57, pitch: 0.62 };
const army = buildArmy(battle.UNITS, 1824), whole = { now: 0, ...viewAt(0, army) };
let player = null;
const shot = pathShot({ eyeAt: (t, out) => eyeAt(t, army, out), heightAt: height, whole, player: () => player }), shots = battle.CHAPTERS.map(() => shot);

quietNames();
player = mountPlayer({ battle, art, shots, whole, seed: 1824, lowest: 0.05, closest: 6, farthest: WIDE.dist, keen: 60 });
window.battle = player;
mountGully(player);
mountLessons({ player, battle, sides: ['patriots', 'royalists'], again: 30 });
