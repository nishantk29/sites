// Table Questions for the seeded playthrough harness (packages/playthrough). It has no winner, so a playthrough is a
// fixed-length evening: 150 taps of next, pass, reshuffle, a level change or a crowd change, chosen at random. The state
// is the game's own save (sessionToJSON) and every move loads it with sessionFromJSON first, so every move is also a
// save-and-resume. Randomness for a reshuffle travels in the move as a seed.
import { createSession, setLevel, setCrowd, nextQuestion, passQuestion, reshuffle, cardsFor, sessionToJSON, sessionFromJSON, LEVEL_OPTIONS, CROWDS } from '../public/js/engine.js';
import { rngFor, pickOne, canonical } from '../../../packages/playthrough/index.mjs';

const EVENING = 150;

export default {
  name: 'table-questions',
  stepCap: EVENING + 1,
  create(seed) {
    const session = createSession({ crowd: pickOne(CROWDS, rngFor(seed)), rng: rngFor(`${seed}:deck`) });
    setLevel(session, pickOne(LEVEL_OPTIONS, rngFor(`${seed}:level`)));
    return { taps: 0, save: sessionToJSON(session), seen: [session.decks[session.level].current] };
  },
  isOver: (s) => s.taps >= EVENING,
  apply(s, m) {
    const session = sessionFromJSON(s.save, rngFor(m.seed));
    if (!session) throw new Error('the save did not load');
    const before = session.level;
    if (m.type === 'next') nextQuestion(session);
    else if (m.type === 'pass') passQuestion(session);
    else if (m.type === 'reshuffle') reshuffle(session);
    else if (m.type === 'level') setLevel(session, m.level);
    else if (m.type === 'crowd') setCrowd(session, m.crowd);
    const deck = session.decks[session.level];
    // `seen` lists the cards shown since this deck last started a fresh round, to prove a round never repeats a card.
    // A next on an empty queue starts a new round (a fresh shuffle), as does any other tap.
    const fresh = m.type !== 'next' || session.level !== before || s.save.decks[before].queue.length === 0;
    return { taps: s.taps + 1, save: sessionToJSON(session), seen: fresh ? [deck.current] : [...s.seen, deck.current], last: m.type };
  },
  pick(s, rng) {
    const seed = Math.floor(rng() * 2 ** 31);
    const r = rng();
    if (r < 0.7) return { type: 'next', seed };
    if (r < 0.85) return { type: 'pass', seed };
    if (r < 0.9) return { type: 'reshuffle', seed };
    if (r < 0.97) return { type: 'level', level: pickOne(LEVEL_OPTIONS, rng), seed };
    return { type: 'crowd', crowd: pickOne(CROWDS, rng), seed };
  },
  result: (s) => ({ taps: s.taps }),
  check(s, { prev }) {
    const { crowd, level, decks } = s.save;
    const ids = new Set(cardsFor(crowd, level).map((c) => c.id));
    for (const [lv, deck] of Object.entries(decks)) {
      const allowed = new Set(cardsFor(crowd, lv).map((c) => c.id));
      if (deck.queue.some((id) => !allowed.has(id)) || (deck.current !== null && !allowed.has(deck.current))) return `the ${lv} deck holds a card from another level or crowd`;
      if (new Set(deck.queue).size !== deck.queue.length) return `the ${lv} deck queues a card twice`;
      if (deck.queue.includes(deck.current)) return `the ${lv} card on screen is also waiting in the deck`;
    }
    const cur = decks[level].current;
    if (!ids.has(cur)) return 'no card on screen';
    if (new Set(s.seen).size !== s.seen.length) return `a card came back before the round was through (${s.seen.at(-1)})`;
    if (prev && ['next', 'pass', 'reshuffle'].includes(s.last) && ids.size > 1 && prev.save.level === level && prev.save.crowd === crowd && prev.save.decks[level].current === cur) return `${s.last} showed the same card again`;
    const again = sessionFromJSON(s.save);
    if (canonical(sessionToJSON(again)) !== canonical(s.save)) return 'a save does not load back to itself';
    return null;
  },
};
