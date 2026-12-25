// The Siege of Malta's page: the shared player, plus the day counter and the small map of the whole island.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as fresco from './fresco.js';
import { mountIsland } from './island.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { slab } from './slab.js';
import { viewFor } from './siege.js';
import { steer } from './views.js';

// The player asks a shot for its numbers one by one, once a frame, and eases towards them. `now` comes first and only marks
// the start of a frame.
const still = matchMedia('(prefers-reduced-motion: reduce)'), seen = {}, shot = {};
let player, scene;
const art = { ...fresco, create: (...given) => (scene = fresco.create(...given)) };
for (const name of ['now', 'x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, name, { enumerable: true, get: () => { if (name !== 'now') return seen[name]; steer(player ? player.t : 0, player && player.cam, still.matches, seen); return 0; } });
const shots = battle.CHAPTERS.map(() => shot);
const whole = { now: 0, x: 20, z: -12, dist: 150, yaw: -0.15, pitch: 0.7 };

// The names on the picture are painted once, so wait a moment for their typeface.
await Promise.race([document.fonts.load('40px "Della Respira"'), new Promise((done) => setTimeout(done, 2500))]).catch(() => {});
quietNames();
player = mountPlayer({ battle, art, shots, whole, closest: 16, lowest: 0.3 });
window.battle = player;
// St Elmo as a star of honey stone, broken by day and mended by night (siege.js, slab.js). The slab is wiped clean from one corner.
// Its paint is a little see-through, so it lies on a plain ground of the wall's own middle tone, or the men behind it would show.
// Under reduced motion the stage is drawn once per change, and a change that comes while the close-up covers it is not drawn at
// all. So a covered stage goes on asking, and the picture is right when the close-up lifts.
const asking = Object.create(player, { covered: { set(hidden) { player.covered = () => { const is = hidden(); if (is && still.matches) scene.onchange(); return is; }; } } });
mountMoment({ player: asking, ...battle.MOMENT, art: drawn(slab, viewFor), reveal: (box, k) => { box.style.background = 'rgb(116 122 108)'; box.style.clipPath = k < 1 ? `polygon(0 0, ${k * 220}% 0, 0 ${k * 220}%)` : ''; } });
mountLessons({ player, battle, sides: ['knights', 'ottomans'], again: 17 });
mountIsland(window.battle);
