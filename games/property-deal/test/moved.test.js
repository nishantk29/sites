// The move from propertydeal to rooftops loses no saved game, and leaves the old address's copies alone.
import assert from 'node:assert/strict';
import test from 'node:test';
import { savedGame } from '../public/js/play.js';
import { newGame } from '../public/js/engine.js';
import { pack, unpack, arrive, moveOn, OLD_HOST, NEW_ORIGIN } from '../public/js/moved.js';

const shelf = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), all: () => Object.fromEntries(m) }; };
const gameAt = (names, seed) => ({ game: newGame({ names, seed }), mode: 'pass', names, skin: 'london', log: ['Zoë banked 3.'], shownFor: null });
const slot = (storage, at = Date.now()) => savedGame({ key: 'property-deal', version: 1, storage, now: () => at });
const oldShelf = (at) => {
  const s = shelf({ 'property-deal:skin': 'london', 'gn:ai-level:property-deal': 'easy', 'property-deal:last-setup': '{"mode":"pass","seats":2,"names":["Zoë","Bo #2"]}' });
  slot(s, at).save(gameAt(['Zoë', 'Bo #2'], 'a'));
  return s;
};
const window_ = (href, localStorage, over = {}) => {
  const u = new URL(href); const went = [];
  return { went, localStorage, navigator: {}, matchMedia: () => ({ matches: false }), fetch: async () => ({}), history: { state: null, replaceState: (_s, _t, to) => { u.href = new URL(to, u).href; } },
    location: { get hash() { return u.hash; }, get hostname() { return u.hostname; }, get pathname() { return u.pathname; }, get search() { return u.search; }, get href() { return u.href; }, replace: (to) => went.push(to) }, ...over };
};

test('a saved game and the settings arrive whole, and the old copies stay', async () => {
  const from = oldShelf(); const before = from.all();
  const old = window_(`https://${OLD_HOST}/`, from);
  assert.equal(await moveOn({ win: old }), true);
  assert.deepEqual(from.all(), before);
  const to = shelf(); const now = window_(old.went[0], to);
  assert.ok(old.went[0].startsWith(`${NEW_ORIGIN}/#`));
  arrive(now);
  assert.deepEqual(slot(to).load(), slot(from).load());
  for (const k of Object.keys(before)) assert.equal(to.getItem(k), before[k], k);
  assert.equal(now.location.href, `${NEW_ORIGIN}/`);
});

test('a game already on the new address is never replaced, and a finished one is not brought back', () => {
  const link = pack(oldShelf());
  const busy = shelf(); slot(busy).save(gameAt(['Ann', 'Cy'], 'b')); const mine = busy.getItem('gk:property-deal:save');
  unpack(link, busy);
  assert.equal(busy.getItem('gk:property-deal:save'), mine);
  const to = shelf(); unpack(link, to); slot(to).clear(); unpack(link, to);
  assert.equal(slot(to).has(), false);
  unpack(pack(oldShelf(Date.now() + 5000)), to);
  assert.equal(slot(to).has(), true, 'a newer game still comes over');
});

test('a link that is broken or made up changes nothing', () => {
  const to = shelf();
  for (const bad of ['', '#moved=', '#moved=%', '#moved=null', '#other', `#moved=${encodeURIComponent(JSON.stringify({ 'gk:property-deal:save': '{"v":1,"at":1,"state":{"game":{}}}', 'other:key': 'x' }))}`]) assert.deepEqual(unpack(bad, to), []);
  assert.deepEqual(to.all(), {});
});

test('the old page stays put offline, on the home screen, mid-tap and on any other address', async () => {
  const s = oldShelf(); const at = `https://${OLD_HOST}/`;
  const stays = async (win, more = {}) => { assert.equal(await moveOn({ win, ...more }), false); assert.deepEqual(win.went, []); };
  await stays(window_(at, s, { fetch: async () => { throw new TypeError('offline'); } }));
  await stays(window_(at, s, { navigator: { standalone: true } }));
  await stays(window_(at, s, { matchMedia: () => ({ matches: true }) }));
  await stays(window_(at, s), { idle: () => false });
  await stays(window_(`${NEW_ORIGIN}/`, s));
  await stays(window_('http://127.0.0.1:8000/', s));
});

test('where storage is refused, the move still happens with nothing to carry', async () => {
  const win = window_(`https://${OLD_HOST}/`); Object.defineProperty(win, 'localStorage', { get() { throw new Error('insecure'); } });
  assert.equal(await moveOn({ win }), true);
  assert.deepEqual(win.went, [`${NEW_ORIGIN}/`]);
});
