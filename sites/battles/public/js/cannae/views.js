// Where the reader stands. One camera path runs through the day: near the ground and close, on one or two companies at
// a time, always gliding a little. It rises for the seconds where the shape is the lesson (the bow of the centre, the
// pocket, the ring), and where the floor lays itself again in the close-up (40 to 82), so that the two pictures join.
// A line that repeats a time is a cut to another part of the field.
export const VIEWS = [ // seconds, looking at x and z, how far off, turned, tipped
  [0, 0, 4, 84, 0.0, 0.78], [3.5, 0, 5, 70, 0.05, 0.66], [7, 0, 3, 21, 0.12, 0.26], [10.5, 4, 1, 20, 0.5, 0.25], [14, 10, -2, 20, 0.95, 0.25],
  [14, 12, 1.5, 19, 1.42, 0.24], [18.5, 0, 2, 19, 1.5, 0.24],
  [18.5, -38, 10, 22, 0.55, 0.26], [23, -39, 0, 20, 0.7, 0.25], [28, -39, -8, 20, 0.5, 0.26], [31, -38, -13, 24, 0.35, 0.28],
  [31, 8, 2.5, 18, 1.32, 0.24], [35, 0, 4, 18, 1.0, 0.25], [37.6, 0, 7, 24, 0.4, 0.3], [39.3, 0, -1, 88, 0.0, 1.42],
  [44, 0, -1, 88, 0, 1.42], [48, -22, 12, 30, -0.55, 0.34], [58, -20, 6, 26, -0.9, 0.3], [63, 0, -6, 60, 2.9, 0.55], [72, 4, -12, 30, 3.0, 0.32], [79, 0, -1, 88, 0, 1.42],
  [83, 0, -1, 88, 0, 1.42], [87, 0, 4, 50, 0.25, 0.55], [93, 5, 7, 24, 0.5, 0.28], [100, 9, 5, 20, 0.72, 0.25],
];
const NAMES = ['x', 'z', 'dist', 'yaw', 'pitch'], smooth = (u) => u * u * (3 - 2 * u);
/** The view at a moment, before the camera's own easing. */
export function viewAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1][0] <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], u = b[0] > a[0] ? smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))) : 1;
  NAMES.forEach((n, k) => { out[n] = a[k + 1] + (b[k + 1] - a[k + 1]) * u; });
  return out;
}
