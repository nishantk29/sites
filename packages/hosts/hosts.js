// Every app's public address, in one place. Each app's canonical host matches its name (Nishant, 2026-12-09).
// The old hosts stay attached to the same Worker so saved links, QR codes and installed home-screen apps keep
// working: a page load on an old host gets a 301 to the same path on the new host, while room, API and
// WebSocket calls are still served on the old host so a game already running there doesn't drop.

export const APPS = {
  'games/mafia-night': { canonical: 'mafianight.hatethespurs.com', old: ['mafia.hatethespurs.com'] },
  'games/quest-night': { canonical: 'questnight.hatethespurs.com', old: ['avalon.hatethespurs.com'] },
  'games/council-night': {
    canonical: 'gildedchamber.hatethespurs.com',
    old: ['gilded.hatethespurs.com', 'secrethitler.hatethespurs.com'],
  },
  'games/brass-wallet': { canonical: 'brasswallet.hatethespurs.com', old: ['brass.hatethespurs.com'] },
  'games/bluff-dice': { canonical: 'bluffdice.hatethespurs.com', old: ['bluff.hatethespurs.com'] },
  'games/two-truths': { canonical: 'twotruths.hatethespurs.com', old: ['truths.hatethespurs.com'] },
  'games/table-questions': { canonical: 'tablequestions.hatethespurs.com', old: ['table.hatethespurs.com'] },
  'games/imposter-night': { canonical: 'imposternight.hatethespurs.com', old: ['imposter.hatethespurs.com'] },
  'sites/nyc-trains': { canonical: 'nyctrains.hatethespurs.com', old: ['trains.hatethespurs.com'] },
  'sites/promise-tracker': { canonical: 'receipts.hatethespurs.com', old: ['promises.hatethespurs.com'] },
  'sites/reelmap': { canonical: 'reelmap.hatethespurs.com', old: ['watch.hatethespurs.com'] },
  // Already named after themselves; listed so every address lives here.
  'games/hub': { canonical: 'gamenight.hatethespurs.com', old: ['games.hatethespurs.com'] },
  'games/odd-card': { canonical: 'oddcard.hatethespurs.com', old: [] },
  'games/clue-board': { canonical: 'clueboard.hatethespurs.com', old: [] },
  'games/code-breaker': { canonical: 'codebreaker.hatethespurs.com', old: [] },
  'games/last-letter': { canonical: 'lastletter.hatethespurs.com', old: [] },
  'games/property-deal': { canonical: 'propertydeal.hatethespurs.com', old: [] },
  'games/eights-wild': { canonical: 'eightswild.hatethespurs.com', old: [] },
  'games/number-path': { canonical: 'numberpath.hatethespurs.com', old: [] },
  'games/rare-answer': { canonical: 'rareanswer.hatethespurs.com', old: [] },
  'games/word-ladder': { canonical: 'wordladder.hatethespurs.com', old: [] },
  'games/whodunit-grid': { canonical: 'whodunit.hatethespurs.com', old: [] },
  'sites/power': { canonical: 'power.hatethespurs.com', old: [] },
  'sites/sites-hub': { canonical: 'sites.hatethespurs.com', old: [] },
};

const NEW_HOST = new Map();
for (const { canonical, old } of Object.values(APPS)) for (const h of old) NEW_HOST.set(h, canonical);

// A page load is a GET or HEAD that a browser marks as a navigation. A request with no Sec-Fetch-Mode (curl, crawlers,
// old browsers) counts too. Fetches from a page already open on the old host (rooms, API, assets) and WebSocket
// upgrades are left alone.
export function isPageLoad(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  if ((request.headers.get('upgrade') || '').toLowerCase() === 'websocket') return false;
  const mode = request.headers.get('sec-fetch-mode');
  return mode === null || mode === 'navigate';
}

// Returns a 301 to the new host for a page load on an old host, or null to carry on as usual.
export function redirectOldHost(request) {
  const url = new URL(request.url);
  const to = NEW_HOST.get(url.hostname);
  if (!to || !isPageLoad(request)) return null;
  return new Response(null, {
    status: 301,
    headers: { location: `https://${to}${url.pathname}${url.search}`, 'cache-control': 'max-age=3600' },
  });
}
