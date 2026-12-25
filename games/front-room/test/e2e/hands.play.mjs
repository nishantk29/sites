// Show of Hands in real browsers: one short game, five statements, played by three phones and a TV.
export async function play({ tv, phones, tap, until, has, shot, fits, step, sleep, assert }) {
  const live = (sel) => `${sel}:not(.is-leaving)`;
  const all = async (sel, what) => { for (const [i, p] of phones.entries()) await until(() => has(p, live(sel)), `${what} on phone ${i + 1}`); };
  const key = (p, scene, name) => p.locator(`${live(scene)} .hd-keys`).getByRole('button', { name, exact: true });

  step('Show of Hands: pick it, one round (five statements)');
  await phones[0].locator('.fr-options button:has-text("Show of Hands")').click();
  await tap(phones[0], '1 round');
  await until(async () => (await phones[0].getByRole('button', { name: '1 round', exact: true }).getAttribute('aria-pressed')) === 'true', 'one round chosen');
  await phones[0].evaluate(() => scrollTo(0, 0)); // the settings are further down; Start has to be there without them
  await fits(phones[0], '.rm-start .f-btn', 'Start game');
  await shot(phones[0], 'hands-phone-lobby-host');
  await shot(tv, 'hands-tv-lobby');
  await tap(phones[0], 'Start game');

  // Who says yes, and what each phone guesses: a split room, a lone yes, everyone, nobody, a lone no.
  const rounds = [
    { yes: [1, 1, 0], guess: [2, 1, 0] },
    { yes: [0, 1, 0], guess: [1, 1, 3] },
    { yes: [1, 1, 1], guess: [3, 3, 3] },
    { yes: [0, 0, 0], guess: [1, 0, 2] },
    { yes: [1, 0, 1], guess: [2, 2, null] },
  ];
  const seen = new Set();
  for (const [i, r] of rounds.entries()) {
    const total = r.yes.filter(Boolean).length;
    step(`statement ${i + 1}: ${total} of 3 say yes`);
    await until(async () => (await tv.locator('.hd-statement:not(.is-leaving) .fr-kicker').allInnerTexts()).includes(`Statement ${i + 1} of 5`), `statement ${i + 1} on the TV`);
    await all('.hd-answer', 'Yes and No');
    const words = (await tv.locator(`${live('.hd-statement')} h1`).innerText()).trim();
    assert.equal((await phones[1].locator(`${live('.hd-answer')} h1`).innerText()).trim(), words, 'the phone shows the statement too');
    seen.add(words);
    for (const [k, p] of phones.entries()) await fits(p, '.hd-keys', `Yes and No on phone ${k + 1}`);
    if (i === 0) { await shot(phones[0], 'hands-phone-answer'); await shot(phones[1], 'hands-phone-answer-small-dark', 0); }
    await key(phones[0], '.hd-answer', r.yes[0] ? 'Yes' : 'No').click();
    if (i === 0) {
      await until(async () => (await tv.locator('.fr-chip.is-on').count()) === 1, 'one name filled in on the TV');
      await shot(tv, 'hands-tv-answer');
      await shot(phones[0], 'hands-phone-answered', 0);
    }
    for (const k of [1, 2]) await key(phones[k], '.hd-answer', r.yes[k] ? 'Yes' : 'No').click();

    await all('.hd-guess', 'the numbers');
    assert.equal(await phones[0].locator(`${live('.hd-guess')} .hd-keys button`).count(), 4, '0 to 3');
    for (const [k, p] of phones.entries()) await fits(p, '.hd-keys', `numbers on phone ${k + 1}`);
    await key(phones[0], '.hd-guess', String(r.guess[0])).click();
    if (i === 0) {
      await shot(tv, 'hands-tv-guess'); await shot(phones[0], 'hands-phone-guessed', 0); await shot(phones[1], 'hands-phone-guess-small-dark', 0);
    }
    for (const k of [1, 2]) if (r.guess[k] !== null) await key(phones[k], '.hd-guess', String(r.guess[k])).click();

    await all('.hd-reveal', 'the count');
    if (i === 0) { await sleep(1100); await shot(tv, 'hands-tv-counting', 0); await shot(phones[1], 'hands-phone-counting', 0); }
    await until(() => has(tv, '.hd-outcome'), 'the names on the TV');
    assert.equal((await tv.locator(`${live('.hd-statement')} .fr-giant`).innerText()).trim(), String(total), 'the TV counted to the right number');
    assert.equal(await tv.locator('.hd-hand.is-up').count(), total);
    for (const [k, p] of phones.entries()) {
      await until(() => has(p, '.hd-result .hd-who'), 'the names on the phone');
      const off = r.guess[k] === null ? 9 : Math.abs(r.guess[k] - total);
      const odd = (total === 1 && r.yes[k]) || (total === 2 && !r.yes[k]);
      const pts = (off === 0 ? 300 : off === 1 ? 100 : 0) + (odd ? 100 : 0);
      assert.equal((await p.locator('.hd-result .fr-big').innerText()).trim(), pts ? `+${pts}` : 'Not this time');
      await fits(p, '.hd-who', `names on phone ${k + 1}`);
    }
    await shot(tv, `hands-tv-names-${i + 1}`, 500);
    if (i < 2) for (const [k, p] of phones.entries()) await shot(p, `hands-phone-result-${i + 1}-${k + 1}`, 0);
  }
  assert.equal(seen.size, 5, 'five different statements');

  step('the game ends on the scores');
  await until(() => has(tv, live('.hd-over')), 'final scores on the TV');
  await all('.hd-ranks', 'final scores');
  await shot(tv, 'hands-tv-final', 1200);
  await shot(phones[0], 'hands-phone-final-host', 0);
  await shot(phones[1], 'hands-phone-final-guest', 0);
  await fits(phones[0], '.hd-ranks .fr-actions .f-btn--primary', 'Play again');
  const scores = (await tv.locator('.hd-over .fr-rank__score').allInnerTexts()).map(Number);
  assert.deepEqual(scores, [1500, 1300, 400], 'the scores add up');
}
