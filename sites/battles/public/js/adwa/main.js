// Adwa's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './painting.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { coil } from './coil.js';
import { viewFor } from './tray.js';
import { glider } from '../engine/glide.js';
import { eyeAt } from './views.js';
import { heightAt } from './land.js';

// The player asks a shot for its numbers one by one, once a frame. `now` comes first and only marks the start of a frame:
// the camera is worked out then, from the path in views.js, and every chapter shares it.
const seen = {}, shot = {}, glide = glider(eyeAt, heightAt), still = matchMedia('(prefers-reduced-motion: reduce)');
let player = null;
for (const name of ['now', 'x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, name, { enumerable: true, get: () => { if (name !== 'now') return seen[name]; glide(player ? player.t : 0, player ? player.cam : whole, performance.now(), still.matches, seen); return 0; } });
const shots = battle.CHAPTERS.map(() => shot);
const whole = { now: 0, x: 0, z: -4, dist: 240, yaw: 0, pitch: 1.05 };

quietNames();
player = mountPlayer({ battle, art, shots, whole, seed: 1896, closest: 16, lowest: 0.06, keen: 60 });
window.battle = player;
// The marches as coiled basketwork: every army weaves the ground it walks over (tray.js, coil.js). The tray is wound round from its middle.
mountMoment({ player, ...battle.MOMENT, art: drawn(coil, viewFor), reveal: (box, k) => { box.style.maskImage = k < 1 ? `conic-gradient(#000 ${k * 360}deg, transparent ${k * 360 + 3}deg)` : ''; } });
mountLessons({ player, battle, sides: ['ethiopia', 'italy'], again: 12 });
