// The standard host, join and lobby on Quest Night (scripts/e2e-lobby.mjs). Run: `npx wrangler dev --local --port 18831` here,
// then `BASE=http://localhost:18831 BROWSER=webkit node test/e2e/lobby.e2e.mjs` (and BROWSER=brave, W=1280 H=800).
import { lobbyFlow } from '../../../../scripts/e2e-lobby.mjs';
import { assert, tap } from '../../../../scripts/e2e-lib.mjs';

let guestPage;
await lobbyFlow({
  game: 'quest-night',
  startLabel: 'Next: Pick roles',
  min: 5,
  guests: 4,
  joinPath: (code) => `/#/play/${code}`,
  guestSees: async (guest) => { guestPage = guest; },
  // The Host sets up in steps: roles, seating, then the Advanced house rules under Deal. Anonymous votes (off by default) must reach the guest.
  start: async (host) => {
    await tap(host, 'Next: Pick roles'); await tap(host, 'Next: Seating'); await tap(host, 'Next: Review');
    await host.locator('summary', { hasText: 'Advanced' }).click();
    await host.locator('input[data-k="anonVotes"]').check();
    await guestPage.waitForFunction(() => document.querySelector('input[data-k="anonVotes"]')?.checked === true, null, { timeout: 8000 });
    assert.ok(await guestPage.locator('input[data-k="anonVotes"]').isChecked(), 'the guest sees the Host’s house rule');
    await tap(host, /Deal \d+ roles/);
  },
});
