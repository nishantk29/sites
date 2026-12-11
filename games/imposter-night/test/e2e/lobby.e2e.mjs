// The standard host, join and lobby on Imposter Night (scripts/e2e-lobby.mjs). Run: `npx wrangler dev --local --port 8941` here,
// then `BASE=http://localhost:8941 BROWSER=webkit node test/e2e/lobby.e2e.mjs`.
import { lobbyFlow } from '../../../../scripts/e2e-lobby.mjs';
import { assert } from '../../../../scripts/e2e-lib.mjs';

await lobbyFlow({
  game: 'imposter-night',
  min: 4,
  guests: 3,
  hostSettings: async (host) => { await host.selectOption('#cfg-turns', '1'); await host.selectOption('#cfg-target', { index: 1 }).catch(() => {}); },
  guestSees: async (guest) => { assert.match(await guest.locator('.rm-note').first().innerText().catch(() => ''), /./); assert.match(await guest.locator('body').innerText(), /1 turn each/, 'the guest sees the Host’s turns setting'); },
});
