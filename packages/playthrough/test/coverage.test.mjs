// Every game with an engine plays seeded playthroughs in its own npm test, or is listed here with the reason it does not.
// A new game with a public/js/engine.js or rules.js fails this until it gets test/playthrough.test.js and an adapter.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const games = join(dirname(fileURLToPath(import.meta.url)), '../../../games');
const EXEMPT = {
  'quest-night': 'its own seeded whole-game sims with invariant oracles (test/sim-invariants.test.js)',
  'council-night': 'its own seeded whole-game sims with invariant oracles (test/sim-invariants.test.js)',
  'mafia-night': 'its own seeded whole-game sims with invariant oracles (test/sim-invariants.test.js, test/sim-oracles.test.js)',
  'brass-wallet': 'its own seeded table sims under the shared game-invariants kit (test/game-invariants.test.js)',
  arcade: 'real-time games on 1/60 s steps, played by its own seeded bots (test/playthrough.test.js)',
};

test('every game with an engine has seeded playthroughs, or a reason it does not', () => {
  const missing = [];
  for (const app of readdirSync(games)) {
    const js = join(games, app, 'public/js');
    if (!existsSync(join(js, 'engine.js')) && !existsSync(join(js, 'rules.js'))) continue;
    const has = existsSync(join(games, app, 'test/playthrough.test.js')) && existsSync(join(games, app, 'test/playthrough.adapter.js'));
    if (has) assert.ok(!EXEMPT[app], `${app} has playthroughs now: take it off the exempt list`);
    else if (!EXEMPT[app]) missing.push(app);
  }
  assert.deepEqual(missing, [], 'add test/playthrough.adapter.js and test/playthrough.test.js (see packages/playthrough/README.md)');
});
