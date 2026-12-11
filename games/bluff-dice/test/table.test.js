import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addGuest, blankSetup, cupParam, handsToShow, moveSeat, parseCup, previewSeats, problemFor, seatProblem, seatsForTable,
} from '../public/js/table.js';

test('the host can take a seat, and sitting out leaves them off the deal', () => {
  const setup = { ...blankSetup(), hostName: 'Ada', guests: [{ id: 'g1', name: 'Bo' }] };
  assert.deepEqual(seatsForTable(setup).map((seat) => seat.name), ['Ada', 'Bo']);
  assert.equal(seatsForTable(setup)[0].host, true);
  assert.deepEqual(seatsForTable({ ...setup, hostPlays: false }).map((seat) => seat.id), ['g1']);
  assert.equal(problemFor({ ...setup, hostName: '  ' }, 0), 'Add your name, or turn off I’m playing too.');
  assert.equal(problemFor({ ...setup, guests: [] }, 0), 'You need at least 2 players.');
});

test('seat order is the order the host sets, and a new name keeps that order', () => {
  const setup = {
    ...blankSetup(),
    hostName: 'Ada',
    guests: [{ id: 'g1', name: 'Bo' }, { id: 'g2', name: 'Cy' }],
    seats: [
      { id: 'g2', name: 'Cy', host: false },
      { id: 'host', name: 'Ada', host: true },
      { id: 'g1', name: 'Bo', host: false },
    ],
  };
  assert.deepEqual(moveSeat(setup.seats, 0, 1).map((seat) => seat.id), ['host', 'g2', 'g1']);
  const renamed = seatsForTable({ ...setup, hostName: 'Ace' });
  assert.deepEqual(renamed.map((seat) => [seat.id, seat.name]), [['g2', 'Cy'], ['host', 'Ace'], ['g1', 'Bo']]);
});

test('dice stay hidden until the current player is looking, and a challenge shows every cup', () => {
  assert.equal(handsToShow('handoff', 'pass'), 'none');
  assert.equal(handsToShow('qr', 'qr'), 'none');
  assert.equal(handsToShow('cover', 'pass'), 'none');
  assert.equal(handsToShow('turn', 'pass'), 'own');
  assert.equal(handsToShow('turn', 'qr'), 'none');
  assert.equal(handsToShow('result', 'pass'), 'all');
  assert.equal(handsToShow('over', 'pass'), 'all');
});

test('a cup link carries one player’s dice and nothing else', () => {
  const param = cupParam('José', [1, 6, 6], 2);
  assert.deepEqual(parseCup(param), { name: 'José', dice: [1, 6, 6], round: 2 });
  assert.equal(parseCup('%%%').error, true);
  assert.equal(parseCup(cupParam('Ada', [1, 9], 1)).error, true);
});

test('adding a player rejects an empty name, a duplicate, and a seventh seat', () => {
  let setup = blankSetup();
  setup.hostName = 'Ada';
  assert.equal(addGuest(setup, '  ', 'g1').error, 'Type a name first.');
  setup = addGuest(setup, 'Bo', 'g1');
  assert.equal(addGuest(setup, 'ada', 'g2').error, 'Someone already has that name.');
  setup = addGuest(setup, 'Cy', 'g2');
  setup = addGuest(setup, 'Di', 'g3');
  setup = addGuest(setup, 'Ev', 'g4');
  setup = addGuest(setup, 'Fay', 'g5');
  assert.equal(previewSeats(setup).length, 6);
  assert.equal(addGuest(setup, 'Gus', 'g6').error, 'This table seats 6 at most.');
  assert.equal(seatProblem(previewSeats(setup), setup), '');
});
