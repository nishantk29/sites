import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ballotFor, ballotMove } from '../src/ballot.js';

const room = () => ({ phase: 'day', day: 1, gameNo: 1, dayStage: { day: 1, stage: 'vote' }, players: ['a', 'b', 'c', 'd'].map((id) => ({ id, alive: id !== 'd', offline: false })) });
const vote = (r, b, playerId, target) => ballotMove(r, b, { who: 'player', playerId }, { type: 'vote', target });

test('no pick is shown to anyone until every living phone has voted', () => {
  const r = room(); let b = vote(r, null, 'a', 'b').ballot; b = vote(r, b, 'b', 'a').ballot;
  for (const who of [null, 'a', 'b', 'c', 'd']) assert.equal(ballotFor(r, b, who).picks, null);
  assert.equal(ballotFor(r, b, 'c').mine, null, 'a phone sees only its own pick');
  b = vote(r, b, 'c', 'none').ballot;
  assert.deepEqual(ballotFor(r, b, 'd').picks, { a: 'b', b: 'a', c: 'none' });
  assert.equal(vote(r, b, 'a', 'c').error, 'The votes are already showing.');
});

test('only the living vote, only for the living, never for themselves', () => {
  const r = room();
  assert.ok(vote(r, null, 'd', 'a').error);
  assert.ok(vote(r, null, 'a', 'd').error);
  assert.ok(vote(r, null, 'a', 'a').error);
  assert.equal(ballotFor(r, null, 'd').canVote, false);
});

test('only the Host shows or clears the votes; another day starts empty', () => {
  const r = room(); const b = vote(r, null, 'a', 'b').ballot;
  assert.equal(ballotMove(r, b, { who: 'player', playerId: 'a' }, { type: 'showVotes' }).error, 'Host only.');
  assert.equal(ballotFor(r, ballotMove(r, b, { who: 'host' }, { type: 'showVotes' }).ballot).shown, true);
  assert.equal(ballotMove(r, b, { who: 'host' }, { type: 'clearVotes' }).ballot, null);
  const next = { ...r, day: 2, dayStage: { day: 2, stage: 'vote' } };
  assert.equal(ballotFor(next, b).cast, 0);
});

test('there is no ballot outside the vote step', () => {
  for (const patch of [{ phase: 'night' }, { dayStage: { day: 1, stage: 'talk' } }, { condemnedDay: 1 }]) assert.equal(ballotFor({ ...room(), ...patch }, null), null);
});
