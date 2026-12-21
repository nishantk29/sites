// The arcade's one list. Adding a game is one folder (js/games/<id>.js) and one line here: the service worker reads the `id:` values
// below to precache each game's code, and the home grid is built from this list.
const e = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="currentColor">${body}</svg>`;
export const GAMES = [
  { id: 'breakwall', name: 'Breakwall', tag: 'Break the wall, catch the power-ups.', accent: '#E39A78', emblem: e('<rect x="5" y="7" width="12" height="7" rx="1"/><rect x="18" y="7" width="12" height="7" rx="1"/><rect x="31" y="7" width="12" height="7" rx="1"/><rect x="5" y="16" width="12" height="7" rx="1"/><rect x="31" y="16" width="12" height="7" rx="1"/><circle cx="24" cy="30" r="3"/><rect x="14" y="40" width="20" height="4" rx="2"/>') },
  { id: 'coil', name: 'Coil', tag: 'Grow a line. Do not touch it.', accent: '#9CCB8F', emblem: e('<path d="M8 38V12h24v18H18V20h8" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="square"/><circle cx="38" cy="38" r="4"/>') },
  { id: 'dropline', name: 'Dropline', tag: 'Stack falling blocks, clear lines.', accent: '#8FB5E0', emblem: e('<rect x="19" y="4" width="10" height="10"/><rect x="19" y="15" width="10" height="10"/><rect x="8" y="26" width="10" height="10"/><rect x="19" y="26" width="10" height="10"/><rect x="30" y="26" width="10" height="10"/><rect x="8" y="37" width="32" height="7" opacity=".5"/>') },
  { id: 'starfall', name: 'Starfall', tag: 'Hold the lane. Beat the boss.', accent: '#B9A6E0', emblem: e('<path d="M24 6 33 30H15Z"/><rect x="22" y="33" width="4" height="9"/><circle cx="10" cy="14" r="3"/><circle cx="38" cy="18" r="3"/><circle cx="12" cy="30" r="2"/>') },
  { id: 'rally', name: 'Rally', tag: 'A paddle duel with the computer.', accent: '#EFCB6A', emblem: e('<rect x="12" y="5" width="24" height="5" rx="2"/><circle cx="30" cy="24" r="4"/><rect x="12" y="38" width="24" height="5" rx="2"/><path d="M8 24h10" stroke="currentColor" stroke-width="3" stroke-dasharray="3 4"/>') },
  { id: 'stackfall', name: 'Stackfall', tag: 'Dig through rock. Beat the rising floor.', accent: '#C9A27E', emblem: e('<rect x="19" y="4" width="10" height="10"/><rect x="30" y="4" width="10" height="10"/><rect x="30" y="15" width="10" height="10"/><rect x="6" y="28" width="36" height="7" opacity=".55"/><rect x="6" y="37" width="14" height="7" opacity=".55"/><rect x="28" y="37" width="14" height="7" opacity=".55"/>') },
];
// The how-to-play text per game lives in each game module; the registry only names it and loads it on demand.
const LEVELED = new Set(['breakwall', 'coil', 'dropline', 'starfall', 'rally', 'stackfall']);
GAMES.forEach((g) => { g.levels = LEVELED.has(g.id); g.load = () => import(`./games/${g.id}.js`); });
export const byId = (id) => GAMES.find((g) => g.id === id) || null;
