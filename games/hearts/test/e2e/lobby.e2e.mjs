// The standard host, join and lobby flow (scripts/e2e-lobby.mjs) in Hearts. Needs `npx wrangler dev --port 8787`.
//   node test/e2e/lobby.e2e.mjs        BROWSER=webkit W=1280 H=800 for the other engine and a laptop
import { lobbyFlow } from '../../../../scripts/e2e-lobby.mjs';

await lobbyFlow({
  game: 'Hearts', min: 1,
  hostSettings: async (host) => { await host.getByRole('button', { name: 'Easy' }).click(); },
  guestSees: async (guest) => { await guest.getByText('Computers: Easy.').waitFor({ timeout: 5000 }); },
  inGame: async (page) => (await page.locator('.ht-hand [data-id]').count()) === 13,
});
