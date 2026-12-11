// The standard host, join and lobby on Mafia Night (scripts/e2e-lobby.mjs). Run: `npx wrangler dev --local --port 18841` here,
// then `BASE=http://localhost:18841 BROWSER=webkit node test/e2e/lobby.e2e.mjs` (and BROWSER=brave, W=1280 H=800).
// Mafia's Host runs the night and does not play, the room needs 5 players, and the Host's "Start" is the setup: Next: Pick roles,
// Next: Seating, Next: Review, then Deal N roles. beforeStart walks the first three; the flow clicks the deal.
import { lobbyFlow } from '../../../../scripts/e2e-lobby.mjs';
import { assert, tap } from '../../../../scripts/e2e-lib.mjs';

await lobbyFlow({
  game: 'mafia-night',
  startLabel: '(?:Next: Pick roles|Deal \\d+ roles)',
  min: 5,
  guests: 4, // Ben and three more, plus Cara added by the Host: five players
  hostPlays: false, // the Host runs the night and is not in the count
  countListed: true,
  // the Host seats Cara by name on the Host phone (Enter adds it, in Safari too); every lobby lists her
  hostSettings: async (host) => {
    await host.locator('#add-name').fill('Cara');
    await host.keyboard.press('Enter');
    await host.locator('.rm-player', { hasText: 'Cara' }).waitFor({ timeout: 5000 });
    assert.match(await host.locator('.rm-player', { hasText: 'Cara' }).innerText(), /on the Host phone/, 'Cara is on the Host phone');
  },
  guestSees: async (guest) => {
    await guest.locator('.rm-player', { hasText: 'Cara' }).waitFor({ timeout: 5000 });
    assert.match(await guest.locator('.rm-status').innerText(), /Waiting for|The Host starts/, 'the guest has the standard status line');
  },
  beforeStart: async (host) => {
    for (const label of ['Next: Pick roles', 'Next: Seating', 'Next: Review']) await tap(host, label);
    await host.locator('button:visible', { hasText: /^\s*Deal \d+ roles\s*$/ }).waitFor({ timeout: 5000 });
  },
  inGame: async (page) => (await page.locator('.rm-qr').count()) === 0 && (await page.locator('.hand').count()) === 1,
});
