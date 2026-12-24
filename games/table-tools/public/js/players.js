// Who is at the table. Each seat keeps one flat colour, used by all three tools, with an ink that reads on it (4.5:1).
export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 10;

export const COLOURS = [
  ['#B3261E', '#FFFFFF'], ['#1D4ED8', '#FFFFFF'], ['#F2B705', '#1B1A17'], ['#15803D', '#FFFFFF'], ['#6D28D9', '#FFFFFF'],
  ['#F07A22', '#1B1A17'], ['#0F766E', '#FFFFFF'], ['#F5A9C8', '#1B1A17'], ['#38BDF8', '#1B1A17'], ['#374151', '#FFFFFF'],
];

// A new player takes the lowest free seat number, which gives the colour.
export function addPlayer(players) {
  if (players.length >= MAX_PLAYERS) return players;
  let id = 0;
  while (players.some((p) => p.id === id)) id++;
  return [...players, { id, name: '' }];
}

export const nameOf = (p) => p.name.trim() || `Player ${p.id + 1}`;
export const colourOf = (p) => COLOURS[p.id % COLOURS.length];
export const startingPlayers = () => [0, 1, 2, 3].map((id) => ({ id, name: '' }));
