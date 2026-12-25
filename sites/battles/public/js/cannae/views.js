// Where the reader stands. One camera path runs through the day: near the ground and close, on one or two companies at
// a time, always gliding a little. It rises for the seconds where the shape is the lesson (the bow of the centre, the
// pocket, the ring), and where the floor lays itself again in the close-up (40 to 82), so that the two pictures join.
// A line that repeats a time is a cut to another part of the field.
export const VIEWS = [ // seconds, looking at x and z, how far off, turned, tipped
  [0, 0, 6, 140, 0.2, 0.62], [2.5, -1, -6, 98, 0.17, 0.52], [6, 0, -4, 50, 0.12, 0.42], [8.5, 0, -2, 19, 0.12, 0.25], [10.5, 5, -3, 19, 0.5, 0.24], [14, 10, -6, 19, 0.95, 0.24],
  [14, 13, -3, 17, 0.9, 0.26], [18.5, 7, -3, 17, 0.62, 0.26],
  [18.5, -40, 6, 16, 0.55, 0.24], [23, -40, -8, 15, 0.7, 0.23], [28, -40, -16, 15, 0.5, 0.24], [31, -40, -21, 21, 0.35, 0.26],
  [31, 6, 1, 17, 1.32, 0.23], [35, -2, 1, 17, 1.0, 0.24], [37.4, 0, 3, 22, 0.4, 0.3], [39.3, 0, 0, 72, 0.0, 1.25],
  [44, 0, 0, 72, 0, 1.25], [48, -22, 10, 28, -0.55, 0.32], [58, -20, 4, 24, -0.9, 0.28], [63, 0, -6, 60, 2.9, 0.55], [72, 4, -14, 28, 3.0, 0.3], [79, 0, 0, 72, 0, 1.25],
  [82.4, 0, 0, 72, 0, 1.25], [85.5, 0, 3, 36, 0.25, 0.42], [93, 4, 2, 22, 0.5, 0.27], [100, 8, 1, 19, 0.72, 0.24],
];
const NAMES = ['x', 'z', 'dist', 'yaw', 'pitch'], smooth = (u) => u * u * (3 - 2 * u);
/** The view at a moment, before the camera's own easing. */
export function viewAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1][0] <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], u = b[0] > a[0] ? smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))) : 1;
  NAMES.forEach((n, k) => { out[n] = a[k + 1] + (b[k + 1] - a[k + 1]) * u; });
  return out;
}
