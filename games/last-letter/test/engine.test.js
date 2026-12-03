import assert from 'node:assert/strict';
import test from 'node:test';
import {
  acceptWord, alivePlayers, cleanNames, currentPlayer, loseLife, newGame, nextAlive,
  normaliseTimer, playAgain, speechLine, turnTimeLeft, winnerName, isLetter,
  CHAIN_LENGTH, LIVES, TIMER_CHOICES, DEFAULT_TIMER, CATEGORIES, LETTERS,
} from '../public/js/engine.js';

const game = (names = ['Priya', 'Sam', 'Jo'], extra = {}) =>
  newGame({ names, category: 'Animals', timer: 10, startLetter: 'M', ...extra });

// Short helpers so a move sequence reads like a turn log.
const ok = (g, letter = 'E') => acceptWord(g, letter); // word accepted, next letter given
const lose = (g, reason = 'timeout') => loseLife(g, reason);

test('a new game gives every player three lives and starts on the first player', () => {
  const g = game();
  assert.equal(LIVES, 3);
  assert.deepEqual(g.players.map((p) => p.lives), [3, 3, 3]);
  assert.equal(g.turn, 0);
  assert.equal(g.status, 'playing');
  assert.equal(g.winner, null);
  assert.equal(currentPlayer(g).name, 'Priya');
});

test('turn order goes round the table and wraps back to the first player', () => {
  let g = game();
  const order = [];
  for (let i = 0; i < 4; i++) {
    order.push(currentPlayer(g).name);
    g = ok(g);
  }
  assert.deepEqual(order, ['Priya', 'Sam', 'Jo', 'Priya']);
});

test('an accepted word sets the next letter from the last letter tapped', () => {
  const g = ok(game(), 'r');
  assert.equal(g.letter, 'R');
  assert.equal(currentPlayer(g).name, 'Sam');
  assert.equal(g.last.type, 'accepted');
  assert.equal(g.last.player, 'Priya');
  assert.equal(g.last.letter, 'R');
});

test('the used letters chain keeps only the most recent letters', () => {
  let g = game();
  for (let i = 0; i < CHAIN_LENGTH + 3; i++) g = ok(g, LETTERS[i]);
  assert.equal(g.chain.length, CHAIN_LENGTH);
  assert.equal(g.chain.at(-1), g.letter);
  assert.equal(g.chain.at(-1), LETTERS[CHAIN_LENGTH + 2]);
});

test('losing a life keeps the letter and passes the turn on', () => {
  const g = lose(game(), 'not-a-word');
  assert.equal(g.players[0].lives, 2);
  assert.equal(g.letter, 'M');
  assert.equal(currentPlayer(g).name, 'Sam');
  assert.equal(g.last.type, 'not-a-word');
  assert.equal(g.last.eliminated, false);
});

test('each loss reason costs exactly one life', () => {
  for (const reason of ['timeout', 'not-a-word', 'already-said']) {
    assert.equal(lose(game(), reason).players[0].lives, LIVES - 1, reason);
  }
});

test('an unknown loss reason is refused', () => {
  assert.throws(() => loseLife(game(), 'daydreaming'), TypeError);
});

test('a player with no lives is skipped in the turn order', () => {
  // A1 loses all three lives over three of their own turns; B2 and C3 keep playing.
  let g = game(['A1', 'B2', 'C3']);
  g = lose(g);           // A1 2 lives, turn B2
  g = ok(g);             // B2 accepts, turn C3
  g = ok(g);             // C3 accepts, turn A1
  g = lose(g);           // A1 1 life, turn B2
  g = ok(g);             // B2, turn C3
  g = ok(g);             // C3, turn A1
  g = lose(g);           // A1 out, turn passes to B2
  assert.deepEqual(g.players.map((p) => p.lives), [0, 3, 3]);
  assert.equal(g.last.eliminated, true);
  assert.equal(currentPlayer(g).name, 'B2');
  g = ok(g);             // B2, turn C3
  assert.equal(currentPlayer(g).name, 'C3');
  g = ok(g);             // C3, turn skips A1 and comes back to B2
  assert.equal(currentPlayer(g).name, 'B2');
  assert.equal(g.status, 'playing');
});

test('the player who runs out of lives is marked eliminated', () => {
  let g = game(['A1', 'B2', 'C3']);
  g = lose(g); g = ok(g); g = ok(g);
  g = lose(g); g = ok(g); g = ok(g);
  assert.equal(g.last.eliminated, false); // one life left, not out yet
  g = lose(g);
  assert.equal(g.players[0].lives, 0);
  assert.equal(g.last.eliminated, true);
  assert.equal(g.last.player, 'A1');
});

test('the game ends when one player is left, and that player wins', () => {
  // Every loss passes the turn, so losses cycle A1, B2, C3. Eight losses knock out A1 and B2.
  let g = game(['A1', 'B2', 'C3']);
  for (let i = 0; i < 8; i++) g = lose(g);
  assert.equal(g.status, 'over');
  assert.equal(winnerName(g), 'C3');
  assert.deepEqual(g.players.map((p) => p.lives), [0, 0, 1]);
  assert.deepEqual(alivePlayers(g).map((p) => p.name), ['C3']);
});

test('a two player game ends on the first elimination', () => {
  let g = game(['Priya', 'Sam']);
  g = lose(g); g = ok(g);          // Priya 2, Sam's turn, Sam accepts, Priya's turn
  g = lose(g); g = ok(g);          // Priya 1
  g = lose(g);                     // Priya 0 - out
  assert.equal(g.status, 'over');
  assert.equal(winnerName(g), 'Sam');
  assert.equal(g.last.eliminated, true);
});

test('a finished game ignores further actions', () => {
  let g = game(['Priya', 'Sam']);
  g = lose(g); g = ok(g); g = lose(g); g = ok(g); g = lose(g);
  assert.equal(g.status, 'over');
  assert.equal(acceptWord(g, 'B'), g);
  assert.equal(loseLife(g, 'timeout'), g);
});

test('the winner keeps the lives they have left', () => {
  // Losses cycle Priya, Sam, Jo. Eight losses take out Priya and Sam; Jo lost two and keeps one.
  let g = game(['Priya', 'Sam', 'Jo']);
  for (let i = 0; i < 8; i++) g = lose(g);
  assert.equal(g.status, 'over');
  assert.equal(winnerName(g), 'Jo');
  assert.equal(g.players[2].lives, 1);
});

test('nextAlive returns -1 when nobody has lives left', () => {
  assert.equal(nextAlive([{ name: 'A', lives: 0 }, { name: 'B', lives: 0 }], 0), -1);
});

test('letter handling: only A to Z, upper-cased, anything else refused', () => {
  assert.equal(ok(game(), 'q').letter, 'Q');
  assert.equal(isLetter('Q'), true);
  assert.equal(isLetter('q'), false);
  assert.equal(isLetter('7'), false);
  assert.equal(isLetter(''), false);
  assert.throws(() => acceptWord(game(), '7'), TypeError);
  assert.throws(() => acceptWord(game(), 'AB'), TypeError);
  assert.throws(() => acceptWord(game(), undefined), TypeError);
  assert.throws(() => newGame({ names: ['A', 'B'], startLetter: '!' }), TypeError);
});

test('the starting letter is random from start letters and can be pinned', () => {
  assert.equal(game().letter, 'M');
  assert.equal(newGame({ names: ['A', 'B'], random: () => 0 }).letter, 'A');
  const high = newGame({ names: ['A', 'B'], random: () => 0.999999 });
  assert.ok(isLetter(high.letter));
  assert.notEqual(high.letter, 'Q');
  assert.notEqual(high.letter, 'X');
  assert.notEqual(high.letter, 'Z');
});

test('names are trimmed, 2 to 8 in number, unique, and 16 letters at most', () => {
  assert.deepEqual(cleanNames(['  Priya ', 'Sam  Lee']).names, ['Priya', 'Sam Lee']);
  assert.match(cleanNames(['Solo']).error, /at least 2/);
  assert.match(cleanNames(['', ' ', 'One']).error, /at least 2/);
  assert.match(cleanNames(['1', '2', '3', '4', '5', '6', '7', '8', '9']).error, /Up to 8/);
  assert.equal(cleanNames(Array.from({ length: 8 }, (_, i) => `P${i}`)).names.length, 8);
  assert.match(cleanNames(['Priya', 'priya']).error, /share a name/);
  assert.match(cleanNames(['A', 'x'.repeat(17)]).error, /16 letters or fewer/);
  assert.throws(() => newGame({ names: ['Only'] }), /at least 2/);
});

test('timer setting: 5, 10, 15 and 20 are kept, anything else gives 10', () => {
  assert.deepEqual(TIMER_CHOICES, [5, 10, 15, 20]);
  assert.equal(DEFAULT_TIMER, 10);
  for (const v of [5, 10, 15, 20]) assert.equal(normaliseTimer(v), v);
  assert.equal(normaliseTimer('15'), 15);
  assert.equal(normaliseTimer(7), 10);
  assert.equal(normaliseTimer(undefined), 10);
  assert.equal(newGame({ names: ['A', 'B'], timer: 30, startLetter: 'A' }).timer, 10);
});

test('turn time left counts down and never goes below zero', () => {
  assert.equal(turnTimeLeft(10, 0), 10000);
  assert.equal(turnTimeLeft(5, 2500), 2500);
  assert.equal(turnTimeLeft(20, 25000), 0);
  assert.equal(turnTimeLeft(10, 12000), 0);
  assert.equal(turnTimeLeft(10, -50), 10000);
});

test('the category is kept only when it is on the list', () => {
  assert.equal(game().category, 'Animals');
  assert.equal(newGame({ names: ['A', 'B'], category: 'Cars', startLetter: 'A' }).category, CATEGORIES[0]);
});

test('speech line reads "Name. Letter M. Animals."', () => {
  assert.equal(speechLine(game()), 'Priya. Letter M. Animals.');
  const movies = newGame({ names: ['Jo', 'Sam'], category: 'Movies and shows', startLetter: 'T' });
  assert.equal(speechLine(movies), 'Jo. Letter T. Movies and shows.');
});

test('play again keeps players, category and timer, with fresh lives', () => {
  let g = game(['Priya', 'Sam'], { timer: 15 });
  g = lose(g);
  const again = playAgain(g, () => 0);
  assert.deepEqual(again.players.map((p) => [p.name, p.lives]), [['Priya', 3], ['Sam', 3]]);
  assert.equal(again.category, 'Animals');
  assert.equal(again.timer, 15);
  assert.equal(again.turn, 0);
  assert.equal(again.status, 'playing');
});
