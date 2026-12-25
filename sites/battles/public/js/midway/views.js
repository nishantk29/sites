// Where the eye is. It flies with the battle, low and near: beside a carrier's bow, on a squadron's wing, over the wave
// tops behind the torpedo planes. A view is a place to stand and a place to look, each either a point on the map or a
// distance kept from a ship or a squadron, and the camera passes from one to the next. Scenes far apart are cut, not flown.
const smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };

// [second, stand, look, cut?]: a point is [x, up, z]; ['akagi', x, up, z] is that far from the Akagi (up from the sea for a
// ship, from the planes for a squadron); ['@akagi', across, up, along] is measured in her own frame, to port and ahead.
export const VIEWS = [
  [0, ['akagi', -9, 4.4, 13], ['akagi', 2.5, 2.2, -1]],
  [6, ['akagi', -4, 4.6, 15], ['akagi', 5, 3, -1]],
  [11, ['valAkagi', -10, 1.6, 9], ['valAkagi', 2, -0.6, 0]],
  [16, ['valAkagi', -10, 2.2, 8], ['valAkagi', 3, -0.6, 2]],
  [19.2, ['valAkagi', -11, 2.4, 11], ['valAkagi', 3, -1, 1]],
  [22.5, [18, 7.4, 76], [35, 6.4, 64]],
  [27, [21, 5.8, 80], [35, 5.6, 64]],
  [32, [25, 7, 83], [32, 5.8, 62]],
  [32.01, ['avengers', 9, 2.4, 6], ['avengers', -3, -0.6, -3], 1],
  [35.4, ['avengers', 7, 1.6, 8], ['avengers', -4, 0, -5]],
  [38.6, ['hiryu', 14, 4.6, 12], ['hiryu', 0, 2.6, 0]],
  [43, ['hiryu', 11, 5, 14], ['hiryu', 0, 4.4, 0]],
  [47, ['hiryu', 5, 4.2, 15], ['hiryu', 1, 3.6, 0]],
  [50, ['hiryu', -4, 6, 17], ['hiryu', 0, 2.6, 0]],
  [50.01, ['toneScout', -5, 1.8, 7], ['toneScout', 1, -0.9, -2], 1],
  [54.6, ['toneScout', -2, 1.2, 8], ['toneScout', 2, -1.1, -3]],
  [54.61, ['akagi', 11, 6, -11], ['akagi', -1, 2.6, 2], 1],
  [59, ['akagi', 15, 6.4, 3], ['akagi', -1, 2.2, 0]],
  [62, ['akagi', 14, 12, 12], [-14, 1, 4]],
  [64, [-2, 46, 34], [-8, 0, 2]],
  [97.9, ['hiryu', 11, 5.6, -13], ['hiryu', -1, 3, 3], 1],
  [101, ['hiryu', 9, 5.6, -15], ['hiryu', 0, 3, 2]],
  [103.8, ['hiryuVals', -13, 3, 3], ['hiryuVals', 1, -0.4, 0]],
  [106.4, ['hiryuVals', -3, 1.2, 13], ['hiryuVals', 1, 0.3, 0]],
  [108.6, ['yorktown', 7, 4.8, 17], ['yorktown', -1, 4, 0]],
  [112, ['yorktown', 14, 4.6, 10], ['yorktown', 0, 3.6, 0]],
  [115.8, ['yorktown', 15, 5, -5], ['yorktown', 0, 3, 0]],
  [115.81, ['@hiryu', 9, 4.4, -9], ['@hiryu', 0, 2.8, 2], 1],
  [118.6, ['@hiryu', 8, 4.8, 1], ['@hiryu', -1, 3.2, 12]],
  [121.4, ['tomonaga', -8, 2.4, 11], ['tomonaga', 0, -0.2, 0]],
  [123, ['tomonaga', -10, 2.2, 9], ['tomonaga', 2, -0.4, 0]],
  [124.6, ['tomonaga', -12, 3, 10], ['tomonaga', 4, 0.4, 0]],
  [126.6, ['yorktown', -10, 4.2, 16], ['yorktown', 0, 2.6, 0]],
  [130, ['yorktown', -15, 4.8, 9], ['yorktown', 0, 2.4, 0]],
  [130.01, ['@enterprise', 7, 4.8, -12], ['@enterprise', 0, 2.6, 2], 1],
  [137, ['@enterprise', 10, 5.6, 1], ['@enterprise', -2, 5.2, 16]],
  [137.01, ['gallaher', 5, 1.4, 10], ['gallaher', 0, 0, 0], 1],
  [139.6, ['gallaher', 7, 1.6, 8], ['gallaher', -3, -0.8, 0]],
  [141.8, ['hiryu', 17, 5, 8], ['hiryu', 0, 4.6, 0]],
  [145, ['hiryu', 16, 4.6, 11], ['hiryu', 0, 4, 0]],
  [149, ['hiryu', 9, 4.6, 17], ['hiryu', 0, 3.6, 0]],
  [149.01, [16, 4.6, 1], [-8, 4, -9], 1],
  [156, [8, 4.6, -4], [-8.5, 3, -16]],
  [162, [3, 6, 31], [0.5, 3.4, 0]],
  [172, [19, 5.6, 23], [7, 3.8, 0]],
];

/** The player's camera at a second: a point on the water, how far from it, turned and tipped. */
export function viewAt(t, find, sway = 0) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1][0] <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], u = b[3] ? 0 : smooth((t - a[0]) / (b[0] - a[0]));
  const point = ([who, ...p]) => {
    if (typeof who !== 'string') return [who, ...p];
    const own = who[0] === '@', [x, y, z, yaw] = find(own ? who.slice(1) : who, t), c = own ? Math.cos(yaw) : 1, s = own ? Math.sin(yaw) : 0;
    return [x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c];
  };
  const mix = (k) => { const p = point(a[k]), q = point(b[k]); return p.map((v, j) => v + (q[j] - v) * u); };
  const eye = mix(1), look = mix(2); eye[0] += sway * 0.7; eye[1] += sway * 0.25;
  const dx = look[0] - eye[0], dz = look[2] - eye[2], flat = Math.hypot(dx, dz), up = Math.max(0.8, eye[1]);
  // The player looks at a point on the water, so a level view looks at one a long way off.
  const pitch = Math.max(0.035, Math.atan2(up - look[1], flat)), out = up / Math.tan(pitch);
  return { x: eye[0] + (dx / flat) * out, z: eye[2] + (dz / flat) * out, dist: up / Math.sin(pitch), yaw: Math.atan2(-dx, -dz), pitch };
}
/** Whether the picture jumps between two seconds: over a cut, or because the reader has skipped. */
export const cutBetween = (a, b) => Math.abs(b - a) > 1.5 || VIEWS.some(([t, , , cut]) => cut && t > Math.min(a, b) && t <= Math.max(a, b));
