// The colour of the hour. The light over the picture follows the real clock of 4 June 1942, from before sunrise to night, the way
// a print artist cut one sheet for dawn, another for noon and another for dusk.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
// zen, mid and hor are the sky from the top down; deep, sea and far the water from near to far; shade is the block printed over
// everything the sun does not reach, light the colour of what it does.
const NAMES = ['zen', 'mid', 'hor', 'deep', 'sea', 'far', 'foam', 'sun', 'shade', 'light'];
const INKS = [
  [4.5, '#27386a', '#84709a', '#f5a873', '#16305a', '#30567f', '#c48d86', '#e9cfc4', '#ffc27a', '#565c8c', '#dcbcae'],
  [5.3, '#3f669b', '#cfa79c', '#fdc684', '#17406a', '#356b94', '#e2ab86', '#fbe6cc', '#ffe09a', '#6a7199', '#fadcb8'],
  [6.6, '#2f71b0', '#8fbdd2', '#f6e3b4', '#114878', '#257aa6', '#a7cfca', '#fbf3df', '#fff0c0', '#6d80a8', '#fff2da'],
  [10, '#1a5fac', '#62a9d4', '#e6ecd8', '#0c3c72', '#1a6da6', '#84c0d0', '#fbf6e8', '#fff6d8', '#6b82ad', '#fff9ec'],
  [14, '#1f64a8', '#7db3cc', '#f0e8c8', '#0e4172', '#23739f', '#9ac4c4', '#fbf3e2', '#fff0c4', '#6e80a6', '#fff4dc'],
  [16.8, '#33659b', '#d0b78c', '#fbc56c', '#143f6c', '#366f8c', '#e6b574', '#ffe9c4', '#ffd070', '#666c92', '#ffe0a8'],
  [18.5, '#2b2d62', '#a34f70', '#f86f38', '#162752', '#454b7e', '#e27452', '#ffd0a6', '#ffa850', '#52547f', '#f4a680'],
  [19.4, '#151c46', '#48386a', '#b84e56', '#0d1b3e', '#223362', '#76466a', '#d6acac', '#e87048', '#424a78', '#ac8c9e'],
  [21.5, '#081130', '#152752', '#33496f', '#081535', '#132c56', '#2a416d', '#93abcc', '#c8d4e6', '#34446f', '#8398bc'],
].map(([h, ...c]) => [h, ...c.map(rgb)]);
/** The inks at an hour of the day. */
export function inksAt(h) {
  let i = 0; while (i < INKS.length - 2 && INKS[i + 1][0] <= h) i++;
  const a = INKS[i], b = INKS[i + 1], u = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  return Object.fromEntries(NAMES.map((n, k) => [n, a[k + 1].map((v, j) => v + (b[k + 1][j] - v) * u)]));
}
/** The way to the sun: up a little before 5 in the north-east, down about 18:45 in the north-west. `turn` is the way the picture's own north points. After dark it is the moon's, high in the south. */
export function sunAt(h, turn = 0) {
  const night = h > 19.1, u = night ? 0.42 : Math.min(1.02, Math.max(-0.02, (h - 4.95) / 13.8)), high = Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
  const az = ((63 + 234 * u) * Math.PI) / 180 - turn, el = h < 4.95 ? (h - 4.95) * 0.24 + 0.015 : 0.015 + high * 0.98;
  return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
}
