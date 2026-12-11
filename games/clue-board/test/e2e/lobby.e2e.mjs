// The standard host, join and lobby on Clue Board (scripts/e2e-lobby.mjs). Run: `npx wrangler dev --local --port 8941` here,
// then `BASE=http://localhost:8941 BROWSER=webkit node test/e2e/lobby.e2e.mjs`.
import { lobbyFlow } from '../../../../scripts/e2e-lobby.mjs';
import { tap, assert } from '../../../../scripts/e2e-lib.mjs';

await lobbyFlow({
  game: 'clue-board',
  min: 2,
  guests: 2,
  hostPlays: false, // the Host judges and is not in the count
  countListed: true,
  beforeStart: async (host) => { await tap(host, 'Everyone for themselves'); await tap(host, 'One round'); },
  hostSettings: async (host) => { await tap(host, 'Teams'); },
  guestSees: async (guest) => { assert.equal(await guest.locator('select[aria-label^="Team for"]').count() > 0, true, 'the guest sees the Host’s Teams setting'); },
});
