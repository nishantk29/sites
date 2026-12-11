// The standard host, join and lobby on Brass Wallet (scripts/e2e-lobby.mjs). Run: `npx wrangler dev --local --port 18811` here,
// then `BASE=http://localhost:18811 BROWSER=webkit node test/e2e/lobby.e2e.mjs` (also BROWSER=brave, W=1280 H=800).
// Brass has no host settings step, so "non-default settings reach the guest" is the Host picking a seat colour.
import { lobbyFlow } from '../../../../scripts/e2e-lobby.mjs';
import { tap, assert } from '../../../../scripts/e2e-lib.mjs';

const PICK = 'teal';
await lobbyFlow({
  game: 'brass-wallet',
  startLabel: 'Start the canal era',
  min: 2,
  codeLen: 4,
  guests: 2,
  hostSettings: async (host) => {
    await tap(host, 'Edit');
    await host.locator(`.sheet button[data-colour="${PICK}"]`).click();
    await host.waitForTimeout(300);
    await tap(host, 'Done');
    assert.equal(await host.locator(`.rm-player .tok[data-colour="${PICK}"]`).count(), 1, 'the Host’s own row shows the colour picked');
  },
  guestSees: async (guest) => {
    const row = guest.locator('.rm-player', { hasText: 'Asha' });
    assert.equal(await row.locator(`.tok[data-colour="${PICK}"]`).count(), 1, 'the guest sees the Host’s seat colour');
  },
  inGame: async (page) => (await page.locator('.bal').count()) === 1,
});
