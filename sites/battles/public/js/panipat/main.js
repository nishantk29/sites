// Panipat's page: waits briefly for the lettering, then hands the shared player this battle, its art and its camera path.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './painting.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { enamel } from './enamel.js';
import { viewFor } from './press.js';
import { pathShot } from '../engine/glide.js';
import { eyeAt, floorAt } from './views.js';

// The camera's path is in views.js: down among the riders, gliding on while the reader reads.
const whole = { now: 0, x: 0, y: 0, z: 6, dist: 150, yaw: 0, pitch: 0.62 };
let player = null;
const shot = pathShot({ eyeAt, heightAt: floorAt, whole, player: () => player, ahead: 14 }), shots = battle.CHAPTERS.map(() => shot);

// The town's name is painted on the ground, so the typeface has to arrive first. Give up after a second.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
await Promise.race([document.fonts.load('700 40px "Aref Ruqaa"').catch(() => {}), wait(1000)]);

quietNames();
player = mountPlayer({ battle, art, shots, whole, wide: { ...whole, dist: 235, pitch: 0.85 }, seed: 1526, closest: 8, lowest: 0.02, keen: 60 });
window.battle = player;
// The crush, seen from above in enamel (press.js, enamel.js). The green ground comes first, then each man grows from a drop.
mountMoment({ player, ...battle.MOMENT, fps: 30, art: drawn(enamel, viewFor), reveal: (box, k) => { box.style.opacity = k < 0.4 ? String(k * 2.5) : ''; } });
mountLessons({ player, battle, sides: ['babur', 'ibrahim'], again: 42 });
