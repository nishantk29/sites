// Rules and setup fixes approved by Nishant on 2026-12-10, as wired into the screens: the dealer breaks a tie on one
// phone and on own phones, the Host can add a lap or go to the vote during the clues, the laps stepper has no cap of 5,
// Enter adds a name on phone keyboards, and a room update that changes nothing doesn't repaint the setup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('public/js/app.js'), phones = read('public/js/phones.js'), setup = read('public/js/setup.js');

test('one phone: Tie asks who is tied, then the dealer picks one of them', () => {
  assert.match(app, /data-act="tie">Tie<\/button>/);
  assert.match(app, /data-act="tiepick"/);
  assert.match(app, /tiedone\(\) \{ dispatch\(\{ type: 'VOTE', tied: T\.tie \}\)/);
  assert.match(app, /tievote: tieVoteBody/);
  assert.match(app, /data-act="breaktie"/);
  assert.match(app, /'tievote'/, 'a saved game in the tie vote still loads');
  assert.doesNotMatch(app, /data-seat="tie"/, 'Tie no longer means nobody is accused');
});

test('own phones: the dealer (or the Host for them) breaks the tie', () => {
  assert.match(phones, /tievote: tieVoteBody/);
  assert.match(phones, /breakTie: el => send\(\{ type: 'breakTie', id: el\.dataset\.id \}\)/);
  assert.match(phones, /forDealer = !mine && isHost\(v\) && \(!!dealer\?\.local \|\| !dealer\?\.online\)/);
});

test('the Host can add a lap or go to the vote during the clues, on one phone and own phones', () => {
  assert.match(app, /data-act="morelap" .{0,60}>One more lap</);
  assert.match(app, /data-act="tovote">Go to the vote</);
  assert.match(phones, /data-pa="moreLap" .{0,60}>One more lap</);
  assert.match(phones, /data-pa="toVote">Go to the vote</);
  assert.match(phones, /\$\{isHost\(v\) \? `<div class="row2"><button class="pbtn" data-pa="moreLap"/, 'Host only');
});

test('no screen says laps stop at 5', () => {
  for (const src of [app, phones, setup, read('RULES.md'), read('README.md')]) assert.doesNotMatch(src, /1 to 5|1–5|one to five|Pick \$\{E\.MIN_LAPS\} to \$\{E\.MAX_LAPS\}/);
});

test('Enter adds a name even on phone keyboards that hold the word back, and the field is read as typed', () => {
  assert.match(setup, /if \(e\.isComposing \|\| e\.keyCode === 229\) \{ composing\.submit = form\.dataset\.suForm; return; \}/);
  assert.match(setup, /addEventListener\('compositionend'/);
  assert.match(setup, /addEventListener\('focusout'/, 'the guard lets go when the keyboard closes');
  assert.match(setup, /composing.on = false; composing.submit = ''; composing.render = false; \/\/ a tap on setup always repaints/);
  assert.match(setup, /const live = document\.getElementById\('su-add'\);\s*if \(live\) T\.add = live\.value;/);
});

test('a room update that changes nothing on the setup page does not repaint it, and no repaint lands mid-word', () => {
  assert.match(app, /if \(!\(inSetup && page === setupShown && \$app\.querySelector\('main\.su'\)\)\) \$app\.innerHTML = page;/);
  assert.match(app, /Su\.composingNow\(\)\) return;/);
});
