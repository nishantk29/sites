// Adwa's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './painting.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { coil } from './coil.js';
import { viewFor } from './tray.js';
import { viewAt } from './views.js';

// The player asks a shot for its numbers one by one, once a frame, and eases towards them. `now` comes first and only marks
// the start of a frame: the path in views.js is read then, and every chapter shares it.
const seen = {}, shot = {};
let player = null;
for (const name of ['now', 'x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, name, { enumerable: true, get: () => { if (name !== 'now') return seen[name]; viewAt(player ? player.t : 0, seen); return 0; } });
const shots = battle.CHAPTERS.map(() => shot);
const whole = { x: 0, z: -4, dist: 240, yaw: 0, pitch: 1.05 };

quietNames();
player = mountPlayer({ battle, art, shots, whole, seed: 1896, closest: 16, lowest: 0.07 });
window.battle = player;
// The marches as coiled basketwork: every army weaves the ground it walks over (tray.js, coil.js). The tray is wound round from its middle.
mountMoment({ player, ...battle.MOMENT, art: drawn(coil, viewFor), reveal: (box, k) => { box.style.maskImage = k < 1 ? `conic-gradient(#000 ${k * 360}deg, transparent ${k * 360 + 3}deg)` : ''; } });
mountLessons({ player, battle, sides: ['ethiopia', 'italy'], again: 12 });
