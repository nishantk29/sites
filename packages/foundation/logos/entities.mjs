// Who gets a logo, and the colour each one is drawn in. The colour is the app's own: a game's is its Game Night colour,
// moved into the hub's one lightness band the same way the hub paints its tiles (shelf.js tone), so a mint and a deep red
// read as equals in a row of tabs. A site's is its own signature colour. `live` is where it stands today. `sub` marks a symbol
// for one tool inside another app (the score keeper inside Table Tools): it has no favicon of its own.
export const ENTITIES = [
  // sites
  { id: 'sites', name: 'Hate the Spurs', group: 'Sites', app: 'sites/sites-hub', colour: '#C8102E', live: 'live' },
  { id: 'battles', name: 'Battles', group: 'Sites', app: 'sites/battles', colour: '#7C2318', live: 'live' },
  { id: 'manuals', name: 'Manuals', group: 'Sites', app: 'sites/manuals', colour: '#B8860B', live: 'live' },
  { id: 'trains', name: 'NYC Trains', group: 'Sites', app: 'sites/nyc-trains', colour: '#0B5FD1', live: 'live' },
  { id: 'power', name: 'Power', group: 'Sites', app: 'sites/power', colour: '#0F766E', live: 'live' },
  { id: 'receipts', name: 'Policy Receipts', group: 'Sites', app: 'sites/promise-tracker', colour: '#8A7A3D', live: 'live' },
  { id: 'reelmap', name: 'Reelmap', group: 'Sites', app: 'sites/reelmap', colour: '#A3321F', live: 'live' },
  { id: 'watchnext', name: 'Watch Next', group: 'Sites', app: 'sites/watch-next', colour: '#6B4FBB', live: 'hidden' },
  // Game Night and its front pages
  { id: 'gamenight', name: 'Game Night', group: 'Game Night', app: 'games/hub', colour: '#6D5BD0', live: 'live' },
  { id: 'arcade', name: 'Arcade', group: 'Game Night', app: 'games/arcade', colour: '#EFCB6A', live: 'hidden' },
  // party and role games
  { id: 'mafia', name: 'Mafia Night', group: 'Party games', app: 'games/mafia-night', colour: '#A3101D', live: 'live' },
  { id: 'gilded', name: 'The Gilded Chamber', group: 'Party games', app: 'games/council-night', colour: '#F07A22', live: 'hidden' },
  { id: 'quest', name: 'Quest Night', group: 'Party games', app: 'games/quest-night', colour: '#17317E', live: 'hidden' },
  { id: 'imposter', name: 'Imposter Night', group: 'Party games', app: 'games/imposter-night', colour: '#D81E78', live: 'live' },
  { id: 'bluff', name: 'Bluff Dice', group: 'Party games', app: 'games/bluff-dice', colour: '#9A5A2B', live: 'live' },
  { id: 'feint', name: 'Feint', group: 'Party games', app: 'games/feint', colour: '#5B3A8C', live: 'building' },
  { id: 'odd', name: 'The Odd Card', group: 'Party games', app: 'games/odd-card', colour: '#0E7C7B', live: 'live' },
  { id: 'clue', name: 'Clue Board', group: 'Party games', app: 'games/clue-board', colour: '#4F6D8F', live: 'live' },
  { id: 'lastletter', name: 'Last Letter', group: 'Party games', app: 'games/last-letter', colour: '#3CC8E6', live: 'live' },
  { id: 'tablequestions', name: 'Table Questions', group: 'Party games', app: 'games/table-questions', colour: '#A77BF0', live: 'hidden' },
  { id: 'twotruths', name: 'Two Truths', group: 'Party games', app: 'games/two-truths', colour: '#8A9A2A', live: 'hidden' },
  // card table
  { id: 'hearts', name: 'Hearts', group: 'Card table', app: 'games/hearts', colour: '#FFBE98', live: 'live' },
  { id: 'spades', name: 'Spades', group: 'Card table', app: 'games/spades', colour: '#8B9CF5', live: 'live' },
  { id: 'gin', name: 'Gin Rummy', group: 'Card table', app: 'games/gin-rummy', colour: '#2DC08D', live: 'live' },
  { id: 'cribbage', name: 'Cribbage', group: 'Card table', app: 'games/cribbage', colour: '#D8C48A', live: 'live' },
  { id: 'eightswild', name: 'Eights Wild', group: 'Card table', app: 'games/eights-wild', colour: '#3F36A8', live: 'live' },
  { id: 'property', name: 'Property Deal', group: 'Card table', app: 'games/property-deal', colour: '#FF6B4A', live: 'live' },
  { id: 'rentday', name: 'Rent Day', group: 'Card table', app: 'games/rent-day', colour: '#0B7A8C', live: 'building' },
  // puzzles
  { id: 'fourgroups', name: 'Four groups', group: 'Puzzles', app: 'games/four-groups', colour: '#7A2A6B', live: 'live' },
  { id: 'wordladder', name: 'Word ladder', group: 'Puzzles', app: 'games/word-ladder', colour: '#1FA2E1', live: 'live' },
  { id: 'whodunit', name: 'Whodunit grid', group: 'Puzzles', app: 'games/whodunit-grid', colour: '#8CC63F', live: 'live' },
  { id: 'numberpath', name: 'Number path', group: 'Puzzles', app: 'games/number-path', colour: '#BFA600', live: 'live' },
  { id: 'breaker', name: 'Code Breaker', group: 'Puzzles', app: 'games/code-breaker', colour: '#FFC20E', live: 'live' },
  { id: 'duel', name: 'Code Duel', group: 'Puzzles', app: 'games/code-duel', colour: '#E0572C', live: 'placeholder' },
  { id: 'deduce', name: 'Deduce', group: 'Puzzles', app: 'games/deduce', colour: '#2E8B7A', live: 'placeholder' },
  { id: 'oddoneout', name: 'Odd One Out', group: 'Puzzles', app: 'games/odd-one-out', colour: '#C2569B', live: 'placeholder' },
  { id: 'spark', name: 'Spark', group: 'Puzzles', app: 'games/spark', colour: '#F2A33A', live: 'placeholder' },
  { id: 'waystone', name: 'Waystone', group: 'Puzzles', app: 'games/waystone', colour: '#8CC084', live: 'hidden' },
  // helpers and games being built
  { id: 'brass', name: 'Brass Wallet', group: 'Helpers', app: 'games/brass-wallet', colour: '#C98F2B', live: 'live' },
  { id: 'tabletools', name: 'Table Tools', group: 'Helpers', app: 'games/table-tools', colour: '#D0452B', live: 'building' },
  { id: 'scorekeeper', name: 'Score keeper', group: 'Helpers', app: 'games/table-tools', colour: '#2F8F5B', live: 'building', sub: true },
  { id: 'firstplayer', name: 'First player picker', group: 'Helpers', app: 'games/table-tools', colour: '#4A76C9', live: 'building', sub: true },
  { id: 'slacktide', name: 'Slack Tide', group: 'New games', app: 'games/slack-tide', colour: '#2B8FA3', live: 'building' },
  { id: 'answeringroom', name: 'The Answering Room', group: 'New games', app: 'games/answering-room', colour: '#3C4FA8', live: 'prototype' },
  { id: 'heldpane', name: 'Held Pane', group: 'New games', app: 'games/held-pane', colour: '#C7A24A', live: 'prototype' },
];
