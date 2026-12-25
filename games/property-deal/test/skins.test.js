// Skins are names only: every skin has the same sets, and the same number of plots per set, as Classic.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SKINS, SKIN_CHOICES, DEFAULT_SKIN, cardName, setName, loadSkin, saveSkin, isSkin } from '../public/js/skins.js';
import { COLOURS, ALL_COLOURS, buildDeck } from '../public/js/cards-data.js';

test('every skin has the same structure as Classic', () => {
  for (const s of SKINS) {
    assert.ok(s.id && s.title, 'id and title');
    assert.deepEqual(Object.keys(s.sets).sort(), ALL_COLOURS.slice().sort(), s.id);
    const names = [];
    for (const c of ALL_COLOURS) {
      assert.equal(s.sets[c].length, COLOURS[c].size + 1, `${s.id} ${c}`);
      for (const n of s.sets[c]) { assert.ok(n.trim()); names.push(n); }
    }
    assert.equal(new Set(names).size, names.length, `${s.id} names are unique`);
  }
});

test('the picker offers Classic first, every city asked for, two made-up worlds and a sports skin', () => {
  assert.equal(SKIN_CHOICES[0].id, DEFAULT_SKIN);
  const titles = SKIN_CHOICES.map((s) => s.title);
  for (const t of ['New York', 'Chicago', 'Los Angeles', 'Mumbai', 'Delhi', 'Bengaluru', 'London', 'Paris', 'Berlin', 'Rome', 'Dubai', 'Istanbul', 'The Aurelian Reach', 'The Vesper Expanse', 'Stadium Circuit']) assert.ok(titles.includes(t), t);
  assert.equal(new Set(SKIN_CHOICES.map((s) => s.id)).size, SKIN_CHOICES.length);
});

test('Classic keeps the deck names; a skin renames plots, wilds and tolls only', () => {
  const deck = buildDeck();
  for (const c of deck) assert.equal(cardName(c, DEFAULT_SKIN), c.name);
  const byId = Object.fromEntries(deck.map((c) => [c.id, c]));
  assert.equal(cardName(byId['p-brick-1'], 'new-york'), 'Fordham');
  assert.equal(cardName(byId['p-frost-4'], 'london'), 'Croydon');
  assert.equal(setName('ink', 'paris'), 'Golden Triangle');
  assert.equal(cardName(byId.w1, 'chicago'), 'North Side or Riverwalk wild');
  assert.equal(cardName(byId['t-brick-sky-1'], 'mumbai'), 'Toll: South Mumbai or Marine Drive');
  assert.equal(cardName(byId['w-any'], 'rome'), byId['w-any'].name);
  for (const s of SKIN_CHOICES) {
    for (const c of deck) {
      const n = cardName(c, s.id);
      assert.ok(n && !n.includes('undefined'), `${s.id} ${c.id}`);
      if (!['plot', 'wild', 'toll'].includes(c.kind)) assert.equal(n, c.name);
    }
  }
});

test('the sports skin names no real team, league or sponsor', () => {
  const words = JSON.stringify(SKINS.find((s) => s.id === 'stadiums'));
  for (const bad of ['Yankee', 'Wrigley', 'Fenway', 'Lambeau', 'Anfield', 'Wembley', 'NFL', 'NBA', 'MLB', 'NHL', 'FIFA', 'Premier', 'Nike', 'Adidas', 'Red Mile', 'Brickyard', 'Madison Square']) assert.ok(!words.includes(bad), bad);
});

test('the chosen skin is remembered, and unknown or refused storage falls back to Classic', () => {
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(loadSkin(store), DEFAULT_SKIN);
  saveSkin('berlin', store);
  assert.equal(loadSkin(store), 'berlin');
  saveSkin('nowhere', store);
  assert.equal(loadSkin(store), 'berlin');
  assert.equal(isSkin('nowhere'), false);
  const broken = { getItem: () => { throw new Error('private'); }, setItem: () => { throw new Error('private'); } };
  assert.equal(loadSkin(broken), DEFAULT_SKIN);
  saveSkin('paris', broken);
});

// Where storage is blocked, reading localStorage itself throws. That used to kill the setup screen, so New game did nothing.
test('a browser that refuses storage still gets a skin and a computer level', async () => {
  const { loadLevel, saveLevel, DEFAULT_LEVEL } = await import('../public/js/card-table/ai/levels.js');
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('The operation is insecure.'); } });
  try {
    assert.equal(loadSkin(), DEFAULT_SKIN);
    assert.doesNotThrow(() => saveSkin('london'));
    assert.equal(loadLevel('property-deal'), DEFAULT_LEVEL);
    assert.equal(saveLevel('property-deal', 'easy'), false);
  } finally {
    if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage;
  }
});
