// The Siege of Malta's page: the shared player, plus the day counter and the small map of the whole island.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as fresco from './fresco.js';
import { mountIsland } from './island.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { slab } from './slab.js';
import { viewFor } from './siege.js';
import { pathShot } from '../engine/glide.js';
import { eyeAt, floorAt } from './views.js';

// The camera's path is in views.js: down among the men, gliding on while the reader reads.
const whole = { now: 0, x: 20, y: 0, z: -12, dist: 150, yaw: -0.15, pitch: 0.7 };
let player = null;
const shot = pathShot({ eyeAt, heightAt: floorAt, whole, player: () => player, ahead: 6 }), shots = battle.CHAPTERS.map(() => shot);

// The names on the picture are painted once, so wait a moment for their typeface.
await Promise.race([document.fonts.load('40px "Della Respira"'), new Promise((done) => setTimeout(done, 2500))]).catch(() => {});
quietNames();
player = mountPlayer({ battle, art: fresco, shots, whole, wide: { ...whole, dist: 235, pitch: 0.95 }, closest: 5, lowest: 0.02, keen: 60 });
window.battle = player;
// St Elmo as a star of honey stone, broken by day and mended by night (siege.js, slab.js). The slab is wiped clean from one corner.
// Its paint is a little see-through, so it lies on a plain ground of the wall's own middle tone, or the men behind it would show.
mountMoment({ player, ...battle.MOMENT, art: drawn(slab, viewFor), reveal: (box, k) => { box.style.background = 'rgb(116 122 108)'; box.style.clipPath = k < 1 ? `polygon(0 0, ${k * 220}% 0, 0 ${k * 220}%)` : ''; } });
mountLessons({ player, battle, sides: ['knights', 'ottomans'], again: 17 });
mountIsland(window.battle);
