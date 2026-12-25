// Where the reader stands. One camera path runs through the day: near the ground and close, on one or two companies at
// a time, always gliding a little. It rises for the seconds where the shape is the lesson (the bow of the centre, the
// pocket, the ring), and where the floor lays itself again in the close-up (40 to 82), so that the two pictures join.
// A line that repeats a time is a cut to another part of the field.
export const VIEWS = [ // seconds, looking at x and z, how far off, turned, tipped
  [0, 0, 3, 118, 0.0, 0.92], [3, 0, 4, 96, 0.06, 0.74], [7, 2, 9, 36, 0.3, 0.33], [10.5, 5, 6, 33, 0.62, 0.3], [14, 9, -3, 31, 0.95, 0.29],
  [14, 6, 1.5, 30, 1.15, 0.3], [18.5, -4, 2.5, 29, 1.3, 0.29],
  [18.5, -40, 8, 33, 0.55, 0.31], [23, -41, -3, 30, 0.7, 0.3], [28, -41, -10, 31, 0.5, 0.31], [31, -40, -15, 36, 0.35, 0.33],
  [31, 6, 1.5, 27, 1.32, 0.27], [35, -2, 3, 27, 1.0, 0.29], [37.6, 0, 5, 34, 0.4, 0.36], [39.3, 0, -1, 88, 0.0, 1.42],
  [44, 0, -1, 88, 0, 1.42], [48, -22, 10, 46, -0.55, 0.45], [58, -20, 5, 38, -0.9, 0.36], [63, 0, -6, 70, 2.9, 0.6], [72, 4, -14, 44, 3.0, 0.4], [79, 0, -1, 88, 0, 1.42],
  [83, 0, -1, 88, 0, 1.42], [87, 0, 2, 60, 0.25, 0.62], [93, 5, 5, 36, 0.5, 0.33], [100, 9, 3, 31, 0.72, 0.29],
];
const NAMES = ['x', 'z', 'dist', 'yaw', 'pitch'], smooth = (u) => u * u * (3 - 2 * u);
/** The view at a moment, before the camera's own easing. */
export function viewAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1][0] <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], u = b[0] > a[0] ? smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))) : 1;
  NAMES.forEach((n, k) => { out[n] = a[k + 1] + (b[k + 1] - a[k + 1]) * u; });
  return out;
}
