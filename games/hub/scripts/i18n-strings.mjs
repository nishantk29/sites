// Every English line the front page can show: the words in public/index.html and the ones shelf.js and app.js write.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { translatePage } from '../../../scripts/i18n/lib.mjs';

const hub = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(hub, 'public', f), 'utf8');

export function strings() {
  const window = {};
  vm.runInNewContext(read('games.js') + read('shelf.js'), { window });
  const S = window.gnShelf, visible = window.GAMES.filter((g) => g.visible);
  const seen = new Set();
  const take = (html) => translatePage(html, (k) => void seen.add(k));
  take(read('index.html'));
  for (const s of S.shelves(visible)) take(S.shelf(s));
  take(S.shelf({ id: 'helpers', title: 'Helpers', blurb: '', games: S.helpersOf(visible) }));
  for (const g of visible) take(S.hero(g, "Today's pick") + S.details(g));
  for (const s of ['Recently played', 'Switch to light mode', 'Switch to dark mode', 'The games themselves are in English.', 'Dark mode', 'Light mode',
    '1 game', '{0} games', '1 game for 1 player', '{0} games for 1 player', '1 game for 2 players', '{0} games for 2 players',
    '1 game for 3-4 players', '{0} games for 3-4 players', '1 game for 5+ players', '{0} games for 5+ players']) seen.add(s);
  // Names of games and of the family stay as they are.
  const names = new Set([...window.GAMES.map((g) => g.name), 'Game Night', 'Made by hatethespurs']);
  return [...seen].filter((s) => !names.has(s));
}
