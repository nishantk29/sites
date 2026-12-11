// The standard host, join and lobby on The Gilded Chamber (scripts/e2e-lobby.mjs). Run: `npx wrangler dev --local --port 18832` here,
// then `BASE=http://localhost:18832 BROWSER=webkit node test/e2e/lobby.e2e.mjs` (and BROWSER=brave, W=1280 H=800).
import { lobbyFlow } from '../../../../scripts/e2e-lobby.mjs';
import { assert, tap } from '../../../../scripts/e2e-lib.mjs';

let guestPage;
await lobbyFlow({
  game: 'council-night',
  startLabel: 'Next: Table rules',
  min: 5,
  guests: 4,
  joinPath: (code) => `/#/play/${code}`,
  guestSees: async (guest) => { guestPage = guest; },
  // The Host sets up in four steps: members, table rules, seating, then Deal with Advanced. Votes as totals (off by default) must reach the guest.
  start: async (host) => {
    await tap(host, 'Next: Table rules'); await tap(host, 'Next: Seating'); await tap(host, 'Next: Review');
    await host.locator('.gs-advbtn').click();
    await host.locator('input[data-k="anonVotes"]').check();
    await host.waitForTimeout(400);
    await tap(host, /Deal \d+ roles/);
  },
});
