// Adwa's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './painting.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { coil } from './coil.js';
import { viewFor } from './tray.js';
import { pathShot } from '../engine/glide.js';
import { eyeAt } from './views.js';
import { heightAt } from './land.js';

// The camera's path is in views.js. The page opens on the whole cloth and comes down from there.
const whole = { now: 0, x: 0, z: -4, dist: 240, yaw: 0, pitch: 1.05 };
let player = null;
const shot = pathShot({ eyeAt, heightAt, whole, player: () => player }), shots = battle.CHAPTERS.map(() => shot);

quietNames();
player = mountPlayer({ battle, art, shots, whole, wide: whole, seed: 1896, closest: 16, lowest: 0.06, keen: 60 });
window.battle = player;
// The marches as coiled basketwork: every army weaves the ground it walks over (tray.js, coil.js). The tray is wound round from its middle.
mountMoment({ player, ...battle.MOMENT, art: drawn(coil, viewFor), reveal: (box, k) => { box.style.maskImage = k < 1 ? `conic-gradient(#000 ${k * 360}deg, transparent ${k * 360 + 3}deg)` : ''; } });
mountLessons({ player, battle, sides: ['ethiopia', 'italy'], again: 12 });
