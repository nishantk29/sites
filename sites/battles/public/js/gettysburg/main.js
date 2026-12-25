// Gettysburg's page: the shared player with this battle's history, its lithograph, its camera shots and a caption for the hour.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './lithograph.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { cloth } from './cloth.js';
import { viewFor } from './field.js';
import { heightAt } from './land.js';

// Where the camera stands. In every step it comes down to the ground where that step happens, and walks on while the reader reads.
// The player's camera turns about a point at height 0, so to look at men on a hill the same view is aimed past them (`on`).
// A step can have several standing places: [share of the step gone, view]. The player has no hook for that, so a shot reads the
// slider for the time, and the player's own easing carries the camera from one place to the next.
const on = ({ x, z, dist, yaw, pitch, up = 0 }) => { const y = heightAt(x, z) + up, back = y / Math.tan(pitch); return { x: x - Math.sin(yaw) * back, z: z - Math.cos(yaw) * back, dist: dist + y / Math.sin(pitch), yaw, pitch }; };
// A standing place given the other way round: where the eye is, how far above the ground, and which way it looks.
const from = ({ ex, ez, h, yaw, pitch }) => { const H = heightAt(ex, ez) + h, back = H / Math.tan(pitch); return { raw: 1, x: ex - Math.sin(yaw) * back, z: ez - Math.cos(yaw) * back, dist: H / Math.sin(pitch), yaw, pitch }; };
const walk = (i, ...stops) => {
  const places = stops.map(([u, v]) => [u, v.raw ? v : on(v)]), a = battle.CHAPTERS[i].t, b = battle.CHAPTERS[i + 1]?.t ?? battle.DURATION, shot = {};
  const at = (key) => {
    const u = Math.min(1, Math.max(0, (Number(document.getElementById('scrub')?.value || 0) - a) / (b - a))); let k = 0;
    while (k < places.length - 2 && places[k + 1][0] <= u) k++;
    const [u0, p] = places[k], [u1, q] = places[k + 1] ?? places[k], e = Math.min(1, Math.max(0, (u - u0) / (u1 - u0 || 1)));
    return p[key] + (q[key] - p[key]) * e * e * (3 - 2 * e);
  };
  for (const key of ['x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, key, { get: () => at(key), enumerable: true });
  return shot;
};
// `raw` places are given as the player wants them (the point at height 0 that the eye looks through), for looking down a steep hill.
const shots = [
  // Dawn on McPherson's Ridge, behind Buford's troopers at their fence: mist in the low ground, the pike running on to Herr's Ridge,
  // and Heth's column coming over it.
  walk(0, [0, from({ ex: -20.9, ez: -32.6, h: 3.8, yaw: 1.0, pitch: 0.33 })], [0.7, from({ ex: -21.6, ez: -34.2, h: 3, yaw: 0.97, pitch: 0.31 })], [1, from({ ex: -21.6, ez: -34.2, h: 3, yaw: 0.97, pitch: 0.31 })]),
  // Behind the line as Heth comes on; then from the south end of the First Corps's line, looking along it.
  walk(1, [0, from({ ex: -21.6, ez: -34.2, h: 3, yaw: 0.97, pitch: 0.31 })], [0.25, from({ ex: -21.8, ez: -34.6, h: 2.8, yaw: 0.94, pitch: 0.29 })], [0.5, { raw: 1, x: -14.8, z: -48.5, dist: 24.8, yaw: -0.24, pitch: 0.22 }], [1, { raw: 1, x: -14.9, z: -48.8, dist: 23.8, yaw: -0.2, pitch: 0.22 }]),
  // From the north, behind Early's and Rodes's men as they come down on the Eleventh Corps; after it to the edge of the town; then over
  // the roofs to the south side, where the beaten men climb Cemetery Hill.
  walk(2, [0, { x: 12, z: -37, dist: 13, yaw: 2.9, pitch: 0.22 }], [0.5, { x: 11, z: -36, dist: 13, yaw: 3.0, pitch: 0.2 }], [0.68, { x: 11, z: -31, dist: 11, yaw: 3.1, pitch: 0.2 }], [0.86, { raw: 1, x: 10.5, z: -4.6, dist: 20.4, yaw: 3.14, pitch: 0.32 }], [1, { raw: 1, x: 11.5, z: -3, dist: 19, yaw: 3.2, pitch: 0.3 }]),
  // The fishhook, from high enough to see its shape; then down onto Cemetery Ridge.
  walk(3, [0, { x: 10, z: 6, dist: 92, yaw: 0.45, pitch: 0.66 }], [0.62, { x: 9, z: 8, dist: 80, yaw: 0.2, pitch: 0.6 }], [1, { x: 3, z: 9, dist: 26, yaw: 1.25, pitch: 0.28 }]),
  // The Peach Orchard, then the Wheatfield.
  walk(4, [0, { x: -11, z: 40, dist: 26, yaw: 1.3, pitch: 0.28 }], [0.45, from({ ex: -7.5, ez: 40.3, h: 3.2, yaw: 1.5, pitch: 0.24 })], [1, { x: -10, z: 44.5, dist: 12, yaw: 1.95, pitch: 0.21 }]),
  // Little Round Top: above and behind Vincent's men, looking down the bare face at Hood's men among the boulders.
  walk(5, [0, { raw: 1, x: -10.1, z: 54.6, dist: 21, yaw: 2.1, pitch: 0.46 }], [0.5, { raw: 1, x: -10.1, z: 54.6, dist: 20.7, yaw: 2.07, pitch: 0.47 }], [1, { raw: 1, x: -10.2, z: 54.7, dist: 20.4, yaw: 2.04, pitch: 0.48 }]),
  // Culp's Hill at dusk, from the open ground at its north-west foot: Greene's log walls up the slope, Johnson's men coming at them; then with the guns on Cemetery Hill as Early's men reach them.
  walk(6, [0, from({ ex: 21.9, ez: -13.1, h: 4.7, yaw: -2.47, pitch: 0.29 })], [0.55, from({ ex: 22.1, ez: -12.9, h: 4.5, yaw: -2.47, pitch: 0.29 })], [0.64, { x: 19, z: -9, dist: 30, yaw: -1.5, pitch: 0.5 }], [0.75, { x: 15.2, z: -9.4, dist: 18, yaw: -0.6, pitch: 0.27 }], [1, { x: 15.2, z: -9.4, dist: 17, yaw: -0.45, pitch: 0.26 }]),
  // Culp's Hill again in the morning; then along the line of Confederate guns as they open, and up over
  // their smoke to look across the open fields at the wall and the copse.
  walk(7, [0, { raw: 1, x: 30.7, z: 1.7, dist: 16.5, yaw: -0.85, pitch: 0.3 }], [0.1, { raw: 1, x: 30.7, z: 1.7, dist: 15.6, yaw: -0.85, pitch: 0.3 }], [0.24, { x: -17.3, z: 9, dist: 13, yaw: -0.22, pitch: 0.17 }], [0.8, { x: -17.2, z: 12, dist: 11, yaw: -0.5, pitch: 0.17 }], [0.9, from({ ex: -19.5, ez: 12, h: 8.5, yaw: -1.5, pitch: 0.3 })], [1, from({ ex: -18.5, ez: 11.8, h: 8, yaw: -1.52, pitch: 0.29 })]),
  // Behind the stone wall at the Angle, looking west, as the close-up does.
  walk(8, [0, { x: -1, z: 10.5, dist: 19, yaw: 1.5, pitch: 0.25 }], [1, { x: -2, z: 10.5, dist: 21, yaw: 1.5, pitch: 0.26 }]),
  // The same wall when it is over; the field the morning after; then the pike on Seminary Ridge on 4 July, the wagons of wounded going west in the rain.
  walk(9, [0, { x: -3, z: 10.5, dist: 22, yaw: 1.5, pitch: 0.27 }], [0.36, { x: -3.5, z: 10.5, dist: 20, yaw: 1.5, pitch: 0.25 }], [0.56, { x: -7, z: 7, dist: 14, yaw: 1.45, pitch: 0.2 }], [0.76, from({ ex: -17, ez: -33.5, h: 2.2, yaw: 1.03, pitch: 0.17 })], [1, from({ ex: -20.5, ez: -35.9, h: 2, yaw: 0.95, pitch: 0.16 })]),
];
const whole = { x: 2, z: 4, dist: 150, yaw: 0.3, pitch: 0.7 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, closest: 12, lowest: 0.14 });
window.battle = player;
// Pickett's Charge on a pieced quilt that unfolds as they walk (field.js, cloth.js). It is let down from the top of the picture.
mountMoment({ player, ...battle.MOMENT, art: drawn(cloth, viewFor), reveal: (box, k) => { box.style.transform = k < 1 ? `translateY(${(k - 1) * 100}%)` : ''; } });
mountLessons({ player, battle, sides: ['union', 'confederacy'], again: 0 });

// The hour in the corner of the picture. The player has no hook for this, so follow its slider.
const caption = document.getElementById('hour'), scrub = document.getElementById('scrub');
let shown = '';
function tell() {
  const { day, hour } = battle.hourAt(Number(scrub.value));
  const h = Math.floor(hour), text = `${day} July, ${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
  if (text !== shown) caption.textContent = shown = text;
  requestAnimationFrame(tell);
}
tell();
