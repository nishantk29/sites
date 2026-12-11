// The standard host, join and lobby on The Odd Card (scripts/e2e-lobby.mjs). Run: `npx wrangler dev --local --port 18821` here,
// then `BASE=http://localhost:18821 BROWSER=webkit node test/e2e/lobby.e2e.mjs` (and BROWSER=brave, W=1280 H=800).
import { lobbyFlow } from '../../../../scripts/e2e-lobby.mjs';
import { assert } from '../../../../scripts/e2e-lib.mjs';

await lobbyFlow({
  game: 'odd-card',
  min: 4,
  guests: 3,
  // the Host sets 3 clue laps (the default is 2) and shares a name on the Host's phone
  hostSettings: async (host) => {
    await host.locator('[data-pa="lplus"]').click();
    await host.locator('#rm-local-name').fill('Zed');
    await host.keyboard.press('Enter'); // Enter adds the name, in Safari too
    await host.locator('.rm-player', { hasText: 'Zed' }).waitFor({ timeout: 5000 });
    assert.match(await host.locator('.f-stepper__value').first().innerText(), /3 laps/, 'the laps stepper says 3 laps');
  },
  guestSees: async (guest) => { assert.match(await guest.locator('body').innerText(), /three laps of clues/, 'the guest sees the Host’s laps setting'); },
  inGame: async (page) => (await page.locator('main[data-phase="pass"]').count()) === 1,
});
