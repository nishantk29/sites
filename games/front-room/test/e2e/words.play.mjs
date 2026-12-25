// Last Word, played once through by three phones and a TV. party.mjs calls play() from the lobby.
export async function play({ tv, phones, tap, until, has, shot, fits, step, sleep, assert }) {
  const [host, small, third] = phones;
  const live = (sel) => `${sel}:not(.is-leaving)`;
  const everyPhone = (sel, what) => until(async () => { for (const p of phones) if (!(await has(p, live(sel)))) return false; return true; }, what);

  step('Last Word: one round, which is three openers');
  const choose = host.locator('.fr-options button:has-text("Last Word")');
  if (await choose.count()) await choose.click();
  await until(async () => (await tv.locator('.fr-pick__game').innerText()).trim() === 'Last Word', 'the TV shows the game picked');
  await host.getByRole('button', { name: '1 round', exact: true }).click();
  await until(() => host.getByRole('button', { name: '1 round', exact: true }).getAttribute('aria-pressed').then((v) => v === 'true'), 'one round chosen');
  await shot(host, 'words-phone-lobby');
  await tap(host, 'Start game');

  const endings = [
    ['Soggy Biscuit', 'The Unsinkable Regret, second of its name and still leaking', 'Dave'],
    ['Four hundred ducks and one very small trombone', 'my cousin', 'My cousin!'],
    ['Tuesday', 'Three raccoons in a raincoat', 'Something with far too many buttons'],
  ];
  const seen = new Set();
  for (let n = 1; n <= 3; n++) {
    step(`opener ${n}: everyone finishes the sentence; the TV shows who is done, never what`);
    await everyPhone('.wd-writing', `opener ${n} on the phones`);
    const opener = (await host.locator(`${live('.wd-writing')} h1`).innerText()).trim();
    seen.add(opener);
    await until(async () => (await tv.locator(`${live('.wd-round')} h1`).innerText()).trim() === opener, 'the same opener on the TV');
    for (const [i, p] of phones.entries()) await fits(p, '.wd-form .f-btn--primary', `Hand it in on phone ${i + 1}`);
    if (n === 1) { await shot(tv, 'words-tv-opener'); await shot(small, 'words-phone-write-small-dark', 0); }
    for (const [i, p] of phones.entries()) await p.getByLabel('Your ending').fill(endings[n - 1][i]);
    if (n === 1) await shot(host, 'words-phone-write', 0);
    await tap(host, 'Hand it in');
    await tap(small, 'Hand it in');
    await until(async () => (await tv.locator('.fr-chip.is-on').count()) === 2, 'the TV marks two in');
    if (n === 1) {
      const tvText = await tv.locator('.fr-canvas').innerText();
      for (const t of endings[0]) assert.ok(!tvText.includes(t), 'the TV does not show an ending while people write');
      await shot(tv, 'words-tv-two-in', 300); await shot(small, 'words-phone-handed-in', 0);
      await tap(small, 'Change it');
      await until(() => has(small, live('.wd-writing')), 'the form again');
      assert.equal(await small.locator(`${live('.wd-writing')} input`).inputValue(), endings[0][1]);
      await fits(small, '.wd-form .f-btn--primary', 'Hand it in, changing');
      await shot(small, 'words-phone-change', 300);
      await tap(small, 'Hand it in');
    }
    await tap(third, 'Hand it in');

    step(`opener ${n}: the endings, unsigned; nobody can pick their own`);
    await everyPhone('.wd-voting', 'the endings on the phones');
    await until(() => has(tv, '.wd-round[data-phase="vote"] .wd-lines li'), 'the endings on the TV');
    const lines = n === 2 ? 2 : 3;
    assert.equal(await tv.locator('.wd-lines li').count(), lines, 'matching endings are one line');
    for (const p of phones) { assert.equal(await p.locator(`${live('.wd-voting')} .wd-choice:disabled`).count(), 1); await fits(p, '.wd-choices', 'every ending'); }
    for (const who of ['Mira', 'Theo', 'Priyanka']) assert.ok(!(await tv.locator('.fr-canvas').innerText()).includes(who), 'no names yet');
    if (n === 1) { await shot(tv, 'words-tv-endings', 1200); await shot(host, 'words-phone-vote', 0); await shot(small, 'words-phone-vote-small-dark', 0); }
    // Openers 1 and 3: the Host's line wins. Opener 2: Theo and Priyanka-Louise wrote the same thing and share the points.
    const pick = (p, text) => p.locator(live('.wd-voting')).locator('.wd-choice').filter({ hasText: text }).first().click();
    await pick(small, endings[n - 1][0]);
    if (n === 1) { await until(() => has(small, '.wd-choice[aria-pressed="true"]'), 'the pick is marked'); await shot(small, 'words-phone-picked', 300); }
    await pick(host, endings[n - 1][1]);
    await pick(third, endings[n - 1][0]);

    step(`opener ${n}: whose was whose`);
    await until(() => has(tv, '.wd-win'), 'the best line on the TV');
    await everyPhone('.wd-reveal', 'the result on the phones');
    assert.match(await tv.locator('.wd-win').innerText(), /Mira, 2 votes/);
    assert.ok(await has(host, live('.wd-reveal.is-good')), 'the winner hears it');
    if (n === 1) { await shot(tv, 'words-tv-reveal', 1200); await shot(host, 'words-phone-won', 0); await shot(small, 'words-phone-reveal-small-dark', 0); await shot(third, 'words-phone-reveal', 0); }
    if (n === 2) { assert.match(await tv.locator('.wd-round').last().innerText(), /Theo and Priyanka-Louise|Priyanka-Louise and Theo/); await shot(tv, 'words-tv-reveal-shared', 1200); }
    await sleep(300);
  }
  assert.equal(seen.size, 3, 'three different openers');

  step('final scores, and the best line of the night');
  await until(() => has(tv, '.wd-over'), 'final scores on the TV');
  await everyPhone('.wd-ranks', 'final scores on the phones');
  await shot(tv, 'words-tv-final', 1200);
  await shot(host, 'words-phone-final-host', 0);
  await shot(small, 'words-phone-final-small-dark', 0);
  await fits(host, '.wd-ranks .fr-actions .f-btn--primary', 'Play again');
  assert.match(await tv.locator('.wd-best').innerText(), /Mira, 2 votes/);
  const scores = (await tv.locator('.wd-over .fr-rank__score').allInnerTexts()).map(Number);
  assert.deepEqual(scores, [1200, 450, 250]);
}
