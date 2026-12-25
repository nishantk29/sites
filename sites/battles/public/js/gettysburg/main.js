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
const walk = (i, ...stops) => {
  const places = stops.map(([u, v]) => [u, on(v)]), a = battle.CHAPTERS[i].t, b = battle.CHAPTERS[i + 1]?.t ?? battle.DURATION, shot = {};
  const at = (key) => {
    const u = Math.min(1, Math.max(0, (Number(document.getElementById('scrub')?.value || 0) - a) / (b - a))); let k = 0;
    while (k < places.length - 2 && places[k + 1][0] <= u) k++;
    const [u0, p] = places[k], [u1, q] = places[k + 1] ?? places[k], e = Math.min(1, Math.max(0, (u - u0) / (u1 - u0 || 1)));
    return p[key] + (q[key] - p[key]) * e * e * (3 - 2 * e);
  };
  for (const key of ['x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, key, { get: () => at(key), enumerable: true });
  return shot;
};
const shots = [
  // Dawn on the Chambersburg pike, behind Buford's troopers at their fence: mist in the low ground, and Heth's column coming on.
  walk(0, [0, { x: -29, z: -42.5, dist: 17, yaw: 1.03, pitch: 0.22 }], [0.6, { x: -29, z: -42.5, dist: 12.5, yaw: 1.1, pitch: 0.19 }], [1, { x: -27, z: -41, dist: 14, yaw: 1.35, pitch: 0.21 }]),
  // Behind the line as Heth comes on; then with the First Corps as it takes over the ridge.
  walk(1, [0, { x: -27, z: -41, dist: 14, yaw: 1.35, pitch: 0.21 }], [0.35, { x: -25, z: -40, dist: 15, yaw: 1.5, pitch: 0.22 }], [1, { x: -22.5, z: -38, dist: 16, yaw: 1.3, pitch: 0.22 }]),
  // North of the town with the Eleventh Corps as Early and Rodes come down on it; then at the foot of Baltimore Street as the
  // beaten men come out between the houses; then up on Cemetery Hill with them.
  walk(2, [0, { x: 7, z: -46, dist: 20, yaw: 0.4, pitch: 0.24 }], [0.33, { x: 10, z: -42, dist: 20, yaw: 0.15, pitch: 0.24 }], [0.5, { x: 9.8, z: -18, dist: 11, yaw: 0.12, pitch: 0.18 }], [0.82, { x: 10, z: -15.5, dist: 10, yaw: 0.05, pitch: 0.18 }], [1, { x: 12.5, z: -8, dist: 18, yaw: 0.1, pitch: 0.26 }]),
  // The fishhook, from high enough to see its shape; then down onto Cemetery Ridge.
  walk(3, [0, { x: 10, z: 6, dist: 92, yaw: 0.45, pitch: 0.66 }], [0.62, { x: 9, z: 8, dist: 80, yaw: 0.2, pitch: 0.6 }], [1, { x: 3, z: 9, dist: 26, yaw: 1.25, pitch: 0.28 }]),
  // The Peach Orchard, then the Wheatfield.
  walk(4, [0, { x: -11, z: 40, dist: 30, yaw: 1.3, pitch: 0.3 }], [0.5, { x: -14.5, z: 41, dist: 16, yaw: 1.5, pitch: 0.22 }], [1, { x: -10, z: 44.5, dist: 13, yaw: 1.95, pitch: 0.22 }]),
  // Little Round Top: beside Vincent's men and a little above them, looking down the bare face at Hood's men among the boulders.
  walk(5, [0, { x: -1.4, z: 53, dist: 15, yaw: 2.6, pitch: 0.36 }], [0.5, { x: -1.6, z: 53.2, dist: 11, yaw: 2.35, pitch: 0.42 }], [1, { x: -2.2, z: 53.4, dist: 10, yaw: 2.2, pitch: 0.44 }]),
  // Culp's Hill at dusk, behind Greene's log walls as Johnson's men come up at them; then with the guns on Cemetery Hill as Early's men reach them.
  walk(6, [0, { x: 28.6, z: -5.3, dist: 10, yaw: -1.05, pitch: 0.34 }], [0.55, { x: 28.4, z: -5, dist: 8, yaw: -1.2, pitch: 0.34 }], [0.75, { x: 15.2, z: -9.4, dist: 18, yaw: -0.6, pitch: 0.27 }], [1, { x: 15.2, z: -9.4, dist: 17, yaw: -0.45, pitch: 0.26 }]),
  // Culp's Hill again in the morning; then along the line of Confederate guns as they open, and across the open fields to the wall and the copse.
  walk(7, [0, { x: 27, z: 5, dist: 15, yaw: -1.25, pitch: 0.3 }], [0.2, { x: 27.6, z: 4.4, dist: 13, yaw: -1.05, pitch: 0.3 }], [0.34, { x: -17.3, z: 9, dist: 13, yaw: -0.22, pitch: 0.17 }], [0.72, { x: -17.2, z: 12, dist: 11, yaw: -0.5, pitch: 0.17 }], [0.9, { x: -10, z: 11.5, dist: 17, yaw: -1.5, pitch: 0.2 }], [1, { x: -8, z: 11, dist: 17, yaw: -1.5, pitch: 0.2 }]),
  // Behind the stone wall at the Angle, looking west, as the close-up does.
  walk(8, [0, { x: -1, z: 10.5, dist: 19, yaw: 1.5, pitch: 0.25 }], [1, { x: -2, z: 10.5, dist: 21, yaw: 1.5, pitch: 0.26 }]),
  // The same wall when it is over; the field the morning after; then the pike on Seminary Ridge on 4 July, the wagons of wounded going west in the rain.
  walk(9, [0, { x: -3, z: 10.5, dist: 22, yaw: 1.5, pitch: 0.27 }], [0.36, { x: -3.5, z: 10.5, dist: 20, yaw: 1.5, pitch: 0.25 }], [0.56, { x: -6.5, z: 11, dist: 13, yaw: 1.35, pitch: 0.2 }], [0.76, { x: -19, z: -37, dist: 15, yaw: 1.03, pitch: 0.21 }], [1, { x: -23, z: -39.4, dist: 13, yaw: 1.0, pitch: 0.19 }]),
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
