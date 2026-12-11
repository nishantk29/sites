// One phone, a full game with non-default settings through the browser: SIX players (the most the table seats), a
// seventh refused, a palifico round (a player on one die opens, ones are not wild, the face is locked), a Calza call
// that is exactly right (the caller wins a die back) and one that is wrong (the caller loses one), the loser opening
// the next round, no opening bid on ones, the Host menu, Back, resume after a reload, the leave guard, and a winner.
// Run: `npx wrangler dev` here, then `node test/e2e/onephone.e2e.mjs` (BASE, PW_CHROMIUM, PW_ENGINE: scripts/e2e-lib.mjs).
import { launch, openPhone, tap, buttons, back, reload, assert } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const page = await openPhone(browser);
const NAMES = ['Ada', 'Bo', 'Cy', 'Di', 'Ev', 'Fay'];

// ---- setup: six players, a seventh is refused ----
assert.match(await page.locator('.f-home__players').innerText(), /2 to 6 players/);
await tap(page, 'New game');
assert.match(await page.locator('.lede').first().innerText(), /2 to 6 players/);
// "I'm playing too" is the kit's switch row, not a black bar
const toggle = page.locator('label.f-toggle');
assert.ok(await toggle.isVisible());
assert.equal(await page.locator('input[role=switch]').isChecked(), true);
await page.fill('#host-name', NAMES[0]);
for (const name of NAMES.slice(1)) { await page.fill('#guest-name', name); await tap(page, 'Add'); }
await page.fill('#guest-name', 'Gus');
await tap(page, 'Add');
assert.match(await page.locator('#why').innerText(), /6 at most/, 'the seventh seat is refused');
await page.fill('#guest-name', '');
// the action sits right under the content on the phone too: the Next button is below the last seat, not far away
await tap(page, 'Next: Seats');
assert.equal(await page.locator('ol.seats li').count(), 6);
await back(page);
assert.match(await page.locator('h1').innerText(), /Who’s playing/, 'Back from seats goes to the players step');
await tap(page, 'Next: Seats');
await tap(page, 'Next: Deal');
await tap(page, 'Deal the dice');
await page.waitForTimeout(300);
assert.equal(await page.locator('.counts li').count(), 6);

// ---- the menu: only items that make sense ----
await tap(page, 'Menu');
assert.deepEqual(await page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu)), ['home', 'help', 'end']);
await back(page); // Back closes the menu first
assert.equal(await page.locator('dialog.f-menu[open]').count(), 0);
assert.ok(await page.locator('.counts').isVisible(), 'and the game is still there');

// ---- reload mid-round: Resume brings the same table back ----
await reload(page);
assert.ok((await buttons(page)).includes('Resume game'), 'Resume game after a reload');
await tap(page, 'Resume game');
assert.equal(await page.locator('.counts li').count(), 6);

// the logo asks before leaving a game in progress
await page.locator('.f-header-home').click();
assert.ok(await page.locator('dialog.f-confirm').isVisible(), 'the logo asks first');
await tap(page, 'Keep playing');

// Back from the table goes home with Resume; the game is not dropped
await back(page);
assert.ok((await buttons(page)).includes('Resume game'));
await tap(page, 'Resume game');

// ---- helpers ----
const dice = async () => Object.fromEntries((await page.locator('.counts li').allInnerTexts()).map((t) => { const m = /^(\w+)\s+(\d+)$/.exec(t.trim()); return [m[1], Number(m[2])]; }));
const sayLine = () => page.locator('h1.say').innerText();
const total = async () => Object.values(await dice()).reduce((a, b) => a + b, 0);
// the player to move taps Show my dice, and we read whose turn it is from the hand-off line
const turnName = async () => (await sayLine()).match(/Pass the phone to (\w+)\./)?.[1];
const faceButtons = () => page.locator('.faces .face');
async function raiseTo(qty) {
  const stepper = page.locator('.stepper b');
  for (let guard = 0; guard < 40 && Number(await stepper.innerText()) < qty; guard++) await page.locator('[data-act=qty][data-delta="1"]').click();
}
// the opener bids the whole table's worth of twos (almost never true), the next player calls liar
async function absurdRound() {
  const opener = await turnName();
  const n = await total();
  await tap(page, 'Show my dice');
  await raiseTo(n);
  await tap(page, new RegExp(`^Bid ${n} twos$`));
  await tap(page, 'Next player');
  await tap(page, 'Show my dice');
  await tap(page, 'Call liar');
  return opener;
}

// ---- the opening bid can't be on ones ----
{
  await tap(page, 'Show my dice');
  const ones = faceButtons().first();
  assert.equal(await ones.isDisabled(), true, 'ones are not offered as the opening bid');
  assert.match(await page.locator('.bid-now').innerText(), /except ones/);
  await raiseTo(1);
  await tap(page, /^Bid 1 two$/);
  await tap(page, 'Next player');
  await tap(page, 'Show my dice');
  await tap(page, 'Call liar');
  await tap(page, 'Next round');
}

// ---- the loser opens the next round; the same player loses 4 dice and reaches one: palifico ----
let loser = null;
for (let round = 0; round < 8; round++) {
  const before = await dice();
  const hero = await sayLine();
  const opener = await absurdRound();
  const after = (await sayLine()) + ' ' + (await page.locator('.f-pane--side .note').innerText());
  assert.match(after, /called liar\. The bid was too high\./);
  // the bidder lost a die and the same player bids first next round
  assert.match(after, new RegExp(`${opener} loses a die\\. ${opener} bids first next round\\.`));
  await tap(page, 'Next round');
  const now = await dice();
  assert.equal(now[opener], (before[opener] ?? 5) - 1);
  assert.match(await sayLine(), new RegExp(`Pass the phone to ${opener}\\.`), 'the loser bids first');
  void hero;
  loser ||= opener;
  if (now[opener] === 1) {
    assert.equal(opener, loser);
    break;
  }
}
const palifico = loser;
assert.equal((await dice())[palifico], 1);
assert.match(await page.locator('.palifico').innerText(), new RegExp(`Palifico round: ${palifico} is down to one die`));

// ---- the palifico round: the one-die player opens and may open on ones; the face is then locked ----
await tap(page, 'Show my dice');
assert.equal(await faceButtons().first().isDisabled(), false, 'ones may open a palifico round');
await page.locator('.faces .face', { hasText: /threes/ }).click();
await raiseTo(1);
await tap(page, /^Bid 1 three$/);
await tap(page, 'Next player');
await tap(page, 'Show my dice');
const enabled = await faceButtons().evaluateAll((els) => els.filter((e) => !e.disabled).map((e) => e.textContent.trim()));
assert.deepEqual(enabled, ['threes'], 'only the locked face can be bid');
assert.match(await page.locator('.bid-now').innerText(), /Palifico/);
await tap(page, /^Bid 2 threes$/);
await tap(page, 'Next player');
// everyone raises the quantity by one until it is the one-die player's turn again, who may not change the face either
for (let qty = 3; !(await sayLine()).includes(`Pass the phone to ${palifico}`); qty++) {
  await tap(page, 'Show my dice');
  await raiseTo(qty);
  await tap(page, new RegExp(`^Bid ${qty} threes$`));
  await tap(page, 'Next player');
}
await tap(page, 'Show my dice');
assert.deepEqual(await faceButtons().evaluateAll((els) => els.filter((e) => !e.disabled).map((e) => e.textContent.trim())), ['threes']);
await tap(page, 'Call liar');
const palNote = await page.locator('.f-pane--side .note').innerText();
assert.doesNotMatch(palNote, /counting ones/, 'no wild ones in a palifico round');
await tap(page, 'Next round');
assert.equal(await page.locator('.palifico').count(), 0, 'the next round is an ordinary round');

// ---- a save with known dice: Calza exactly right wins a die back, Calza wrong loses one ----
const players = NAMES.map((n, i) => ({ id: `p${i}`, name: n }));
const craft = (bidQty) => ({
  game: {
    players, round: 4, phase: 'bid', turn: 'p0', winnerId: null, reveal: null, log: [],
    dice: { p0: [2, 2, 3], p1: [5, 3], p2: [5, 1], p3: [4, 4, 4, 4, 4], p4: [6, 6], p5: [3, 3, 3, 4] },
    bid: { qty: bidQty, face: 5, playerId: 'p1' }, palifico: null, palificoUsed: [],
  },
  setup: { hostPlays: true, hostName: 'Ada', guests: players.slice(1).map((p) => ({ id: p.id, name: p.name })), seats: players.map((p, i) => ({ id: p.id, name: p.name, host: i === 0 })), step: 0, error: '', draft: '' },
  beat: 'handoff', look: 'pass', pick: null, guestSeq: 7,
});
const load = async (state) => {
  await page.evaluate((s) => localStorage.setItem('gk:bluff-dice:save', JSON.stringify({ v: 2, at: Date.now(), state: s })), state);
  await reload(page);
  await tap(page, 'Resume game');
};
// three fives bid; the table holds 1 + 1 + 1 wild = 3 exactly
await load(craft(3));
await tap(page, 'Show my dice');
await tap(page, 'Call exact');
assert.match(await sayLine(), /Ada called exact\. The bid was exactly right\./);
assert.match(await page.locator('.f-pane--side .note').innerText(), /Ada wins a die back\. Ada bids first next round\./);
await tap(page, 'Next round');
let d = await dice();
assert.equal(d.Ada, 4, 'the caller won a die back');
assert.equal(d.Bo, 2);
assert.equal(d.Fay, 4, 'nobody else changed');
assert.match(await sayLine(), /Pass the phone to Ada\./);
// four fives bid; the table holds 3: the call is wrong and the caller loses a die
await load(craft(4));
await tap(page, 'Show my dice');
await tap(page, 'Call exact');
assert.match(await sayLine(), /Ada called exact\. The bid was too high\./);
await tap(page, 'Next round');
d = await dice();
assert.equal(d.Ada, 2);
assert.match(await sayLine(), /Pass the phone to Ada\./, 'the caller opens either way');

// ---- Help from the top bar opens in place and Back returns to the game ----
await page.locator('.f-header-help').click();
assert.match(await page.locator('h1').innerText(), /How to play/);
assert.match(await page.locator('main').innerText(), /Call exact/);
assert.match(await page.locator('main').innerText(), /Palifico/);
await back(page);
assert.ok(await page.locator('.counts').isVisible(), 'Back from How to play returns to the game');

// ---- a winner: Play again from the menu, End game clears the save ----
const duel = craft(9);
duel.game.players = players.slice(0, 2);
duel.game.dice = { p0: [5, 2, 3], p1: [4] };
duel.game.turn = 'p1';
duel.game.bid = { qty: 1, face: 5, playerId: 'p0' };
await load(duel);
await tap(page, 'Show my dice');
await tap(page, 'Call liar');
await tap(page, 'Next round');
assert.match(await page.locator('h1').innerText(), /Ada wins/);
await tap(page, 'Menu');
assert.deepEqual(await page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu)), ['home', 'newRound', 'help', 'end']);
await tap(page, /^Play again/, { within: 'dialog.f-menu' });
await page.waitForTimeout(400);
assert.equal(await page.locator('.counts li').count(), 2, 'same players, new dice');
await tap(page, 'Menu');
await tap(page, /^End game/, { within: 'dialog.f-menu' });
await tap(page, 'End game', { within: 'dialog.f-confirm' });
await page.waitForTimeout(400);
assert.ok(!(await buttons(page)).includes('Resume game'), 'no Resume after End game');
assert.deepEqual(page.errors, []);
await browser.close();
console.log('bluff-dice one-phone e2e: ok');
