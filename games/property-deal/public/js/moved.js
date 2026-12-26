// The game's address changed from propertydeal to rooftops. A browser keeps saved games per address, so a visit to the old
// one carries them along: the old page puts copies in the link's #part (which is never sent to a server) and the new page
// takes them in. Nothing on the old address is deleted. The old page only leaves when the new address answers, so offline,
// or if the new address is ever down, the game plays on where it is. A copy on the home screen also stays: iOS would open
// the new address in a browser sheet over it.
export const OLD_HOST = 'propertydeal.hatethespurs.com';
export const NEW_ORIGIN = 'https://rooftops.hatethespurs.com';
const SAVE = 'gk:property-deal:save';
const SETTINGS = ['property-deal:last-setup', 'property-deal:skin', 'gn:ai-level:property-deal'];
const TAKEN = 'property-deal:moved-at'; // when the last save taken in was made, so an old link never brings a finished game back
const MARK = '#moved=';

const read = (storage, key) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };
const write = (storage, key, value) => { try { storage?.setItem(key, value); return true; } catch { return false; } };

// The #part for the new address: every kept value, or '' when there is nothing to carry.
export function pack(storage) {
  const kept = Object.fromEntries([SAVE, ...SETTINGS].map((k) => [k, read(storage, k)]).filter(([, v]) => v !== null));
  return Object.keys(kept).length ? MARK + encodeURIComponent(JSON.stringify(kept)) : '';
}

// Anyone can write a link, so only a value that has the shape of one of ours is taken.
const isSave = (text) => {
  try {
    const { at, state } = JSON.parse(text);
    const { game, names } = state;
    return typeof at === 'number' && ['bot', 'pass'].includes(state.mode) && Array.isArray(names) && names.every((n) => typeof n === 'string')
      && names.length >= 2 && Array.isArray(game.players) && game.players.length === names.length && Array.isArray(game.stock)
      && game.players.every((p) => ['hand', 'bank', 'pieces'].every((k) => Array.isArray(p[k])));
  } catch { return false; }
};

// Takes the values in. A game or a setting already on this address always wins. Returns what was taken.
export function unpack(hash, storage) {
  if (!hash.startsWith(MARK)) return [];
  let kept;
  try { kept = JSON.parse(decodeURIComponent(hash.slice(MARK.length))); } catch { return []; }
  if (!kept || typeof kept !== 'object') return [];
  const taken = SETTINGS.filter((k) => typeof kept[k] === 'string' && kept[k].length < 2000 && read(storage, k) === null && write(storage, k, kept[k]));
  if (typeof kept[SAVE] === 'string' && isSave(kept[SAVE]) && read(storage, SAVE) === null) {
    const { at } = JSON.parse(kept[SAVE]);
    if (at > Number(read(storage, TAKEN) || 0) && write(storage, SAVE, kept[SAVE])) { write(storage, TAKEN, String(at)); taken.push(SAVE); }
  }
  return taken;
}

// On the new address: take in what the link carries, then tidy the address bar. Call it before the first screen is drawn.
export function arrive(win = globalThis.window, storage) {
  if (!win.location.hash.startsWith(MARK)) return;
  try { unpack(win.location.hash, storage ?? win.localStorage); } catch { /* storage blocked: nothing to keep it in */ }
  win.history.replaceState(win.history.state, '', win.location.pathname + win.location.search);
}

const installed = (win) => win.navigator.standalone === true || !!win.matchMedia?.('(display-mode: standalone)').matches;

// On the old address: go to the new one if it answers in time and the player has not started anything meanwhile.
export async function moveOn({ win = globalThis.window, idle = () => true, ms = 2500 } = {}) {
  if (win.location.hostname !== OLD_HOST || installed(win)) return false;
  try { await win.fetch(`${NEW_ORIGIN}/icons/favicon.svg`, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(ms) }); } catch { return false; }
  if (!idle()) return false;
  let hash = '';
  try { hash = pack(win.localStorage); } catch { /* storage blocked: nothing to carry */ }
  win.location.replace(`${NEW_ORIGIN}/${win.location.search}${hash}`);
  return true;
}
