// The words a newcomer may not know, each with a small drawing.
import { s, board, rect, dot, line, text } from './charts.js';

const W = 220, H = 96, ladder = (on) => board(W, H, Array.from({ length: 20 }, (_, i) => rect(i * 11, 8 + i * 2.6, 8, 80 - i * 2.6, on(i + 1) ? 'hi' : 'soft')));
const ball = (x, y, r, c = 'hi') => dot(x, y, r, c);
const TERMS = {
  forecast: ['Forecast', 'The rest of the season is played out 10,000 times from how strong each club has been. The chance is how often it happened.', () => board(W, H, Array.from({ length: 9 }, (_, i) => s('path', { d: `M8 48C80 48 120 ${12 + i * 9} 200 ${12 + i * 9}`, class: i < 2 ? 'run a' : 'run thin' })), ball(8, 48, 6, 'mark'))],
  relegation: ['Relegation', 'The bottom three of the twenty clubs drop to the division below, and three come up to replace them.', () => ladder((p) => p > 17)],
  points: ['Points', 'Three for a win, one for a draw, none for a defeat. The most points after 38 matches wins the league.', () => board(W, H, [['Win', 3], ['Draw', 1], ['Defeat', 0]].flatMap(([l, n], i) => [...Array.from({ length: n }, (_, j) => ball(30 + i * 74, 58 - j * 22, 9)), text(30 + i * 74, 90, l, '', 'middle')]))],
  'goal difference': ['Goal difference', 'Goals scored minus goals let in. It separates clubs that are level on points.', () => board(W, H, text(0, 18, 'Scored 6'), Array.from({ length: 6 }, (_, i) => ball(10 + i * 24, 34, 9, i < 4 ? 'soft' : 'hi')), text(0, 66, 'Let in 4'), Array.from({ length: 4 }, (_, i) => ball(10 + i * 24, 82, 9, 'ring')), text(W - 30, 42, '+2', 'big', 'end'))],
  'golden boot': ['Golden Boot', 'The prize for the player who scores the most league goals in a season.', () => board(W, H, [18, 21, 27, 17, 14].map((n, i) => rect(i * 44, H - n * 3.2, 34, n * 3.2, i === 2 ? 'hi' : 'soft')))],
  'top four': ['Top four', 'The clubs that finish in the first four places play in the Champions League, against the best in Europe, the next season.', () => ladder((p) => p < 5)],
  'clean sheet': ['Clean sheet', 'A match in which a club lets in no goals.', () => board(W, H, s('path', { d: 'M30 92V14H190V92', class: 'run w' }), ...Array.from({ length: 9 }, (_, i) => line(46 + i * 16, 16, 46 + i * 16, 92, 'grid')), ...Array.from({ length: 5 }, (_, i) => line(32, 28 + i * 15, 188, 28 + i * 15, 'grid')), ball(10, 82, 9))],
  'first division': ['First Division', 'The name of the top division from 1888 until 1992, when it became the Premier League. Titles won in it still count as league titles.', () => board(W, H, rect(0, 36, 162, 24, 'soft'), rect(164, 36, 56, 24, 'hi'), text(0, 26, 'First Division'), text(W, 82, 'Premier League', '', 'end'), text(0, 82, '1888'))],
  'hat-trick': ['Hat-trick', 'Three goals by one player in the same match.', () => board(W, H, ball(40, 48, 24), ball(108, 48, 24), ball(176, 48, 24))],
  'expected goals': ['Expected goals', 'How many goals a player’s chances would usually bring. A tap-in counts for a lot, a long shot for very little.', () => board(W, H, s('path', { d: 'M8 4V92H212V4M58 92V48H162V92M84 92V74H136V92', class: 'chalk' }), ball(110, 72, 15), ball(76, 44, 7), ball(160, 26, 4), ball(40, 16, 3))],
  percentile: ['Better than 80 in 100', 'Players in the same position are lined up from lowest to highest. The number says how many out of 100 this player is ahead of.', () => board(W, H, Array.from({ length: 50 }, (_, i) => rect(i * 4.4, 86 - i * 1.5, 3, 6 + i * 1.5, i === 40 ? 'hi' : 'soft')))],
  'heat map': ['Heat map', 'The pitch seen from above, brighter where the player touched the ball more.', () => board(W, H, ...[[0.2, 1], [0.35, 2], [0.7, 3], [1, 4], [0.6, 5]].flatMap(([a, x]) => [0, 1, 2].map((y) => s('rect', { x: x * 34, y: 4 + y * 30, width: 34, height: 30, class: 'heat', 'fill-opacity': (a * (0.35 + y * 0.32)).toFixed(2) }))), s('rect', { x: 1, y: 4, width: 218, height: 90, class: 'chalk' }), s('path', { d: 'M110 4V94', class: 'chalk' }))],
};
export const has = (t) => !!TERMS[t];
export function term(t) {
  const [name, says, art] = TERMS[t], box = document.createElement('div'), dt = document.createElement('h3'), p = document.createElement('p'), svg = art();
  box.className = 'term'; dt.textContent = name; p.textContent = says; svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'term__a');
  box.append(svg, dt, p);
  return box;
}
export const terms = Object.keys(TERMS);
