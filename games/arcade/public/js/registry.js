// The arcade's one list. Adding a game is one folder (js/games/<id>.js) and one line here: the service worker reads the `id:` values
// below to precache each game's code, and the home grid is built from this list.
// `field` is the game's ground colour; its picture is public/art/<id>.webp, taken from the game itself by tools/posters.mjs.
export const GAMES = [
  { id: 'breakwall', name: 'Breakwall', tag: 'Break the wall, catch the power-ups.', accent: '#E39A78', field: '#2C1C52' },
  { id: 'coil', name: 'Coil', tag: 'Grow a line. Do not touch it.', accent: '#9CCB8F', field: '#143A30' },
  { id: 'dropline', name: 'Dropline', tag: 'Stack falling blocks, clear lines.', accent: '#8FB5E0', field: '#1B3A78' },
  { id: 'starfall', name: 'Starfall', tag: 'Hold the lane. Beat the boss.', accent: '#B9A6E0', field: '#1D1446' },
  { id: 'rally', name: 'Rally', tag: 'A paddle duel with the computer.', accent: '#EFCB6A', field: '#5E2F2A' },
  { id: 'stackfall', name: 'Stackfall', tag: 'Dig through rock. Beat the rising floor.', accent: '#C9A27E', field: '#4F3524' },
  { id: 'volley', name: 'Volley', tag: 'Aim once. Send the whole volley.', accent: '#7FC6C0', field: '#0F4450' },
  { id: 'tilefit', name: 'Tilefit', tag: 'Fit the shapes. Clear the lines.', accent: '#D9A3C7', field: '#4C2146' },
  { id: 'dashhollow', name: 'Dash Hollow', tag: 'Roll on momentum. Make the loop.', accent: '#A7C47A', field: '#1F4A5C' },
];
// The how-to-play text per game lives in each game module; the registry only names it and loads it on demand.
const LEVELED = new Set(['breakwall', 'coil', 'dropline', 'starfall', 'rally', 'stackfall', 'volley', 'tilefit', 'dashhollow']);
GAMES.forEach((g) => { g.levels = LEVELED.has(g.id); g.load = () => import(`./games/${g.id}.js`); });
export const byId = (id) => GAMES.find((g) => g.id === id) || null;
