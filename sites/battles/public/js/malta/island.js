// The date, and a small map of the whole island for what happens outside the picture. Places are on a 320 by 303 map.
import { DURATION, dateAt, dayAt } from './battle.js';

const LAST_DAY = dayAt(DURATION);
// Who moves on the small map: [time, x, y], drawn between the first and the last time.
export const TOKENS = [
  { id: 'fleet', side: 'ottoman', ship: true, path: [[0, 318, 128], [2, 306, 236], [3.5, 226, 288], [5, 112, 246], [6, 34, 178], [7, 26, 128], [9, 112, 250], [11, 226, 292], [13, 276, 244], [66, 276, 244], [68, 306, 210], [70, 262, 132], [73, 234, 146], [151, 234, 146], [154, 176, 74], [158, 122, 66], [162, 200, 60], [165.5, 318, 96]] },
  { id: 'army', side: 'ottoman', path: [[10, 262, 226], [16, 210, 176], [151, 210, 176], [153, 204, 140], [156, 156, 124], [159.5, 118, 82]] },
  { id: 'little', side: 'order', path: [[69, 54, 118], [71, 108, 160], [73, 108, 160], [78, 246, 168], [82, 236, 162]] },
  { id: 'mdina', side: 'order', path: [[108.5, 112, 164], [113.5, 200, 174], [116, 200, 174], [121, 112, 164]] },
  { id: 'relief fleet', side: 'order', ship: true, path: [[135, 60, 2], [140, 42, 24], [142, 46, 20], [145, 150, 40], [148, 170, 0]] },
  { id: 'relief', side: 'order', path: [[140, 40, 34], [148, 110, 158], [152, 112, 158], [155.5, 146, 126], [160, 120, 88], [166, 120, 88]] },
];
export function tokenAt({ path }, t) {
  if (t < path[0][0] || t > path.at(-1)[0]) return null;
  let i = 0;
  while (i < path.length - 2 && path[i + 1][0] <= t) i++;
  const [a, x, y] = path[i], [b, p, q] = path[i + 1], u = Math.min(1, (t - a) / (b - a));
  return [x + (p - x) * u, y + (q - y) * u];
}
const NEWS = [
  [0, 'The fleet rounds the island'], [8, 'The army lands at Marsaxlokk'], [14, 'The besiegers camp on the Marsa'], [28, 'Dragut arrives from Tripoli'], [64, 'St Elmo is taken'], [68, 'The fleet moves into Marsamxett'],
  [73, 'About 700 men slip in from Mdina'], [83, 'Boats are hauled overland'], [88, 'Attack by land and water'], [103, 'Weeks of shelling'], [109, 'Riders leave Mdina for the camp'], [114.5, 'The riders burn the camp'], [121, 'The harbour towns hold out'],
  [135, 'The relief fleet nears from Sicily'], [140, '8,000 men land in the north'], [148, 'The relief army is at Mdina'], [155.5, 'The last fight, near Naxxar'], [160, 'The fleet sails away'],
];

export function mountIsland(battle) {
  const map = document.getElementById('island'), date = document.getElementById('date'), day = document.getElementById('day'), news = document.getElementById('news');
  if (!map) return;
  const marks = TOKENS.map((k) => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    g.setAttribute('class', `mark mark--${k.side}`);
    g.setAttribute('d', k.ship ? 'M-10 1L10 1L6 7L-6 7ZM-1 -1L-1 -13L9 -1Z' : 'M0 -8L8 0L0 8L-8 0Z');
    map.append(g);
    return { k, g };
  });
  let last = -1;
  const say = (el, words) => { if (el.textContent !== words) el.textContent = words; };
  (function follow() {
    requestAnimationFrame(follow);
    const { t } = battle;
    if (t === last) return;
    last = t;
    say(date, `${dateAt(t)} 1565`);
    say(day, `Day ${dayAt(t)} of ${LAST_DAY}`);
    say(news, NEWS.filter(([from]) => from <= t).at(-1)[1]);
    for (const { k, g } of marks) {
      const at = tokenAt(k, t);
      g.style.display = at ? '' : 'none';
      if (at) g.setAttribute('transform', `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`);
    }
  })();
}
