// The games in the pack, as the lobby describes them. Rules live in each game's own file; this is only the menu.
export const CATALOG = [
  { id: 'lines', name: 'Line by Line', line: 'Draw on your phone. The TV plays each drawing back. Name it early for more.', players: '2 to 8', time: 'About 10 minutes' },
  { id: 'hands', name: 'Show of Hands', line: 'Say yes or no in secret, then guess how many hands are up.', players: '3 to 8', time: 'About 5 minutes' },
  { id: 'words', name: 'Last Word', line: 'Finish the sentence on your phone. The room picks the best ending.', players: '3 to 8', time: 'About 8 minutes' },
];
export const info = (id) => CATALOG.find((g) => g.id === id) || CATALOG[0];
