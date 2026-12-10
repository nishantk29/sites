// Two Truths in a room: everyone plays on their own phone. The storyteller marks the lie on their phone (and may
// type the three statements so everyone can read them), the table talks while the clock runs, then each guesser
// votes on their own phone. Nobody sees which statement is the lie, or anyone else's vote, until the answer shows.
// The state is plain data (no functions), because the room server stores it between messages.
import { makeRoom } from '../rooms/core.js';
import {
  MAX_PLAYERS, MIN_PLAYERS, ROTATION_OPTIONS, SECONDS_OPTIONS, DEFAULT_SETTINGS,
  drawFromDeck, normaliseSettings, promptById, shuffle, standings, winnerLine,
} from './engine.js';
import { PROMPTS } from './prompts.js';

export const STATEMENT_MAX = 100;
const OPTIONS = [0, 1, 2];

export function settings(current, input) {
  const next = { ...current };
  if ('seconds' in input) {
    if (!SECONDS_OPTIONS.includes(input.seconds)) return { error: 'Pick 1 minute, 90 seconds or 2 minutes.' };
    next.seconds = input.seconds;
  }
  if ('rotations' in input) {
    if (!ROTATION_OPTIONS.includes(input.rotations)) return { error: 'Pick once or twice.' };
    next.rotations = input.rotations;
  }
  return next;
}

// Everyone but the storyteller, except someone who joined while this vote was under way: they heard none of the
// questions, so they vote from the next round (RULES.md 7), and the vote doesn't wait for them.
const guessers = (state) => state.players.filter((p) => p.id !== state.teller && !(p.from > state.round)).map((p) => p.id);
// A phone's clock can run a little ahead of the server's, so a vote sent as its clock hits zero still counts.
const CLOCK_SLACK = 1000;
const votingOpen = (state, now, slack = 0) => state.phase === 'ask' && (state.voting || now >= state.deadline - slack);

function draw(state, rng) {
  const { id, deck } = drawFromDeck(state.deck, rng);
  return { ...state, deck, prompt: id };
}

// The next storyteller takes the floor with a fresh prompt, or the game ends when nobody is left to tell.
function nextTeller(state, rng) {
  const queue = state.queue.filter((id) => state.players.some((p) => p.id === id));
  if (!queue.length || state.players.length < 2) return { ...state, queue: [], teller: null, phase: 'done', statements: null, lie: null, votes: {}, deadline: null, voting: false };
  const [teller, ...rest] = queue;
  return draw({ ...state, queue: rest, teller, phase: 'write', statements: null, lie: null, votes: {}, deadline: null, voting: false, result: null, round: state.round + 1 }, rng);
}

function reveal(state) {
  const right = [], wrong = [];
  for (const id of guessers(state)) {
    if (!(id in state.votes)) continue;
    (state.votes[id] === state.lie ? right : wrong).push(id);
  }
  const gained = Object.fromEntries(state.players.map((p) => [p.id, 0]));
  for (const id of right) gained[id] += 1;
  gained[state.teller] += wrong.length;
  const scores = { ...state.scores };
  for (const [id, n] of Object.entries(gained)) scores[id] = (scores[id] || 0) + n;
  return { ...state, phase: 'reveal', scores, result: { right, wrong, gained } };
}

const allVoted = (state) => guessers(state).every((id) => id in state.votes);

export function startGame({ players, settings: s, rng }) {
  const { seconds, rotations } = normaliseSettings(s);
  const ids = players.map((p) => p.id);
  const all = PROMPTS.map((p) => p.id);
  const state = {
    seconds, rotations,
    players: players.map((p) => ({ id: p.id, name: p.name })),
    queue: Array.from({ length: rotations }, () => ids).flat(),
    deck: { all, remaining: shuffle(all, rng), lastId: null },
    scores: Object.fromEntries(ids.map((id) => [id, 0])),
    round: 0, phase: 'write', teller: null, prompt: null, statements: null, lie: null,
    deadline: null, voting: false, votes: {}, result: null,
  };
  return { state: nextTeller(state, rng) };
}

const cleanStatement = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, STATEMENT_MAX);

export function act(state, action, { now, rng }) {
  const me = action.by;
  switch (action.type) {
    case 'skip':
      if (state.phase !== 'write') return { error: 'You can only skip before the timer starts.' };
      if (me !== state.teller) return { error: 'Only the storyteller can skip the prompt.' };
      return { state: draw(state, rng) };
    case 'tell': {
      if (state.phase !== 'write') return { error: 'The timer is already running.' };
      if (me !== state.teller) return { error: 'Only the storyteller can start the timer.' };
      if (!OPTIONS.includes(action.lie)) return { error: 'Pick which statement is the lie.' };
      const typed = Array.isArray(action.statements) ? OPTIONS.map((i) => cleanStatement(action.statements[i])) : ['', '', ''];
      return { state: { ...state, phase: 'ask', lie: action.lie, statements: typed, deadline: now + state.seconds * 1000, voting: false } };
    }
    case 'ready':
      if (state.phase !== 'ask') return { error: 'There is nothing to vote on yet.' };
      return { state: { ...state, voting: true } };
    case 'vote': {
      if (!votingOpen(state, now, CLOCK_SLACK)) return { error: 'Voting opens when the timer ends or someone taps Ready to vote.' };
      if (me === state.teller) return { error: 'The storyteller does not vote.' };
      if (!guessers(state).includes(me)) return { error: 'You joined during this vote. You vote from the next round.' };
      if (!OPTIONS.includes(action.pick)) return { error: 'Pick statement 1, 2 or 3.' };
      const next = { ...state, voting: true, votes: { ...state.votes, [me]: action.pick } };
      return { state: allVoted(next) ? reveal(next) : next };
    }
    case 'reveal':
      if (!votingOpen(state, now, CLOCK_SLACK)) return { error: 'Wait for the vote.' };
      if (me !== state.teller && !action.host) return { error: 'Only the storyteller or the Host can show the answer.' };
      return { state: reveal(state) };
    case 'next':
      // Two phones may tap Next round at once; each names the round it saw, so the second tap does nothing.
      if (state.phase !== 'reveal' || action.round !== state.round) return { state };
      return { state: nextTeller(state, rng) };
    default:
      return { error: 'Unknown move.' };
  }
}

// What one phone may see. The lie shows only to the storyteller until the answer is out; votes show only to
// the phone that cast them, plus who has voted.
export function viewGame(state, playerId, now) {
  const names = Object.fromEntries(state.players.map((p) => [p.id, p.name]));
  const open = state.phase === 'reveal' || state.phase === 'done';
  const prompt = promptById(state.prompt);
  const view = {
    phase: state.phase,
    round: state.round,
    total: state.round + state.queue.length,
    seconds: state.seconds,
    teller: state.teller,
    tellerName: names[state.teller] || null,
    prompt: prompt ? { category: prompt.category, text: prompt.text } : null,
    statements: state.statements,
    lie: open || playerId === state.teller ? state.lie : null,
    deadline: state.deadline,
    voting: votingOpen(state, now),
    guessers: guessers(state),
    voted: Object.keys(state.votes),
    myVote: playerId && playerId in state.votes ? state.votes[playerId] : null,
    votes: open ? state.votes : null,
    result: state.result,
    players: state.players,
    scores: state.scores,
  };
  if (state.phase === 'done' && state.players.length) {
    const game = { names: state.players.map((p) => p.name), scores: Object.fromEntries(state.players.map((p) => [p.name, state.scores[p.id] || 0])) };
    view.standings = standings(game);
    view.winner = winnerLine(game);
  }
  return view;
}

// Someone who joins mid-game guesses from the next vote and tells once before the game ends. Someone who joins
// after the last round just watches the standings until the Host starts again.
export function joinGame(state, player) {
  if (state.phase === 'done') return { state };
  return {
    state: {
      ...state,
      players: [...state.players, state.phase === 'ask' ? { id: player.id, name: player.name, from: state.round + 1 } : { id: player.id, name: player.name }],
      queue: [...state.queue, player.id],
      scores: { ...state.scores, [player.id]: 0 },
    },
  };
}

// A player who leaves or is removed: their turns go, their vote goes, and if they were telling, the next
// storyteller starts. A vote that was waiting only on them shows the answer.
export function leaveGame(state, id, rng) {
  const { [id]: _gone, ...votes } = state.votes;
  let next = { ...state, players: state.players.filter((p) => p.id !== id), queue: state.queue.filter((q) => q !== id), votes };
  if (state.phase === 'done') return { state: next };
  if (state.teller === id && state.phase !== 'reveal') return { state: nextTeller(next, rng) };
  if (next.players.length < 2) return { state: { ...next, phase: 'done', queue: [] } };
  if (next.phase === 'ask' && Object.keys(next.votes).length && allVoted(next)) next = reveal(next);
  return { state: next };
}

export const room = makeRoom({
  min: MIN_PLAYERS,
  max: MAX_PLAYERS,
  defaults: { ...DEFAULT_SETTINGS },
  settings,
  start: startGame,
  act,
  view: (state, playerId, { now }) => viewGame(state, playerId, now),
  isOver: (state) => state.phase === 'done',
  settingsMidGame: true, // the Host menu's Settings: same room and seats; the game in progress keeps its time, the next game uses the new settings
  roundWord: 'game', // "End this game": a storyteller's turn is a round, and ending it ends the whole game
  lateJoin: (state, player) => joinGame(state, player),
  leave: (state, id, { rng }) => leaveGame(state, id, rng),
});
