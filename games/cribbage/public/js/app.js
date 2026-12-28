// Cribbage screens: home, setup, the discard, the play, the show, the curtain and game over. Rules and the computer player
// live in engine.js; this file draws the state and sends moves. The curtain draws no cards, so no hand is on screen while
// the phone is passed.
import { homeHtml, startMascot } from './home.js';
import { chooseMoveAsync, GAME_KEY } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { fanLayout, SUIT_GLYPH, cardName } from './card-table/index.js';
import { newGame, apply, legalPlays, botMove, InvalidMove, TARGET, LIMIT, pips } from './engine.js';
import { emblem } from './emblem.js';
import { snapshot, play } from './card-table/motion.js';
import { dress, arcHand, lifted, lift } from './card-table/faces.js';

const app = document.getElementById('app');
// Player-typed names go into the home's HTML, so they are escaped.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const saved = savedGame({ key: 'cribbage', version: 1 });

// The game in progress: { game, humans, names, shownFor, viewer, selected, message, lastMove, reveal, hit }. null on the home screen.
let session = null;
let botTimer = null;
let botTicket = 0;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isRed = (suit) => suit === 'hearts' || suit === 'diamonds';
const short = (card) => `${card.rank}${SUIT_GLYPH[card.suit]}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
};
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} cb-btn`, onclick, ...extra }, label);

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && session.game.phase !== 'game-over' });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

const MODES = {
  solo: { label: 'You and the computer', humans: [true, false], names: ['You', 'Computer'], note: 'You play one computer opponent on this phone.' },
  two: { label: 'Two players', humans: [true, true], names: ['Player 1', 'Player 2'], note: 'Two people share one phone. A curtain hides your cards while the phone changes hands.' },
};

const solo = () => session.humans.filter(Boolean).length === 1;
// A seat's name as a sentence subject, and as a possessive. In a game against the computer the first seat is "You".
const who = (seat) => (solo() && seat === 0 ? 'You' : session.names[seat]);
const poss = (seat) => (solo() && seat === 0 ? 'Your' : `${session.names[seat]}'s`);

function persist() {
  if (session) saved.save({ game: session.game, humans: session.humans, names: session.names, viewer: session.viewer, reveal: session.reveal });
}

function fresh(game, humans, names, extra = {}) {
  return { game, humans, names, shownFor: null, viewer: humans.indexOf(true), selected: [], message: '', lastMove: '', reveal: false, hit: 0, ...extra };
}

function startGame(mode, names) {
  saved.clear();
  session = fresh(newGame({ names, seed: `${Date.now()}` }), MODES[mode].humans.slice(), names);
  session.motion = dealMotion();
  persist();
  go('table');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = fresh(rec.game, rec.humans, rec.names, { viewer: rec.viewer ?? rec.humans.indexOf(true), reveal: !!rec.reveal });
  go('table');
}

// What just happened, in words: the card, then each score it made.
function describe(g, next, move, seat) {
  const parts = [];
  if (move.type === 'play') parts.push(`${who(seat)} played the ${cardName(g.hands[seat].find((c) => c.id === move.id))}.`);
  if (move.type === 'discard') parts.push(`${who(seat)} put two cards in the crib.`);
  for (const e of next.events) {
    if (e.kind === 'go') parts.push(`${who(e.seat)} said go.`);
    else if (e.points) parts.push(`${who(e.seat)} scored ${e.points} for ${e.label.toLowerCase()}.`);
  }
  return parts.join(' ');
}

function dispatch(move) {
  if (!session) return;
  const g = session.game;
  try {
    const seat = g.turn;
    const next = apply(g, move);
    session.lastMove = move.type === 'next' ? '' : describe(g, next, move, seat);
    session.game = next;
    session.motion = motionFor(g, next, move, seat) || {};
    session.message = '';
    session.selected = [];
    session.reveal = false;
    session.shownFor = null;
    session.hit = 0;
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.message = err.message;
  }
  persist();
  draw();
}

// ---------- motion ----------
// Your cards glide by id (hand to the count row); the computer's card flies in from its score row; cards for the crib
// go to the crib, the computer's face down; a new hand is dealt from the starter. Select taps get no hints.
const seatZone = (seat) => `seat-${seat}`;
const dealMotion = () => ({ deal: true, enter: (el) => (el.closest('.cb-hand') ? 'deck' : null) });
function motionFor(before, after, move, seat) {
  if (after.phase === 'discard' && before.phase !== 'discard') return dealMotion();
  const shown = solo() && seat === handSeat();
  if (move.type === 'discard') {
    if (shown) return { leave: (id) => (move.ids?.includes(id) ? 'crib' : null) };
    return { ghosts: [{ from: seatZone(seat), to: 'crib' }, { from: seatZone(seat), to: 'crib', delay: 60 }] };
  }
  if (move.type === 'play' && !shown) return { enter: (el) => (el.dataset.id === move.id ? seatZone(seat) : null) };
  return null;
}

const actor = () => session.game.turn;
const isHuman = (seat) => session.humans[seat];
const live = () => ['discard', 'play'].includes(session.game.phase);
const isBotTurn = () => live() && !isHuman(actor());
const needsCurtain = () => live() && !solo() && isHuman(actor()) && session.shownFor !== actor();
const handSeat = () => (solo() ? session.humans.indexOf(true) : session.shownFor);
const viewerSeat = () => (solo() ? 0 : session.shownFor ?? session.viewer);

// Computer level: three buttons on the setup screen (home holds no settings), remembered for next time.
const LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
function paintLevels(box) {
  const now = loadLevel(GAME_KEY);
  box.replaceChildren(
    h('p', { class: 'f-text cb-level__label', id: 'level-label' }, 'Computer level'),
    h('div', { class: 'cb-level__row', role: 'group', 'aria-labelledby': 'level-label' },
      ...LEVELS.map((l) => btn(LEVEL_NAMES[l], () => { saveLevel(GAME_KEY, l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
}
const levelBox = () => { const box = h('div', { class: 'cb-level' }); paintLevels(box); return box; };

// ---------- screens ----------

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const rec = resume && saved.load();
    const at = rec && rec.game && rec.names ? `${esc(rec.names[0])} ${rec.game.scores[0]}, ${esc(rec.names[1])} ${rec.game.scores[1]} of ${TARGET}.` : 'Pick up where you left off.';
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Cribbage',
      tagline: 'A two-player card game where pairs, runs and fifteens move your pegs round the board to 121.',
      emblem: emblem('cribbage'),
      facts: ['2 players', 'Solo or pass the phone', `First to ${TARGET}`],
      steps: [{ icon: 'deal', text: 'Six cards; two go to the crib' }, { icon: 'play', text: 'Play to 15 and 31' }, { icon: 'peg', text: 'Count your hand and peg' }],
      primary: resume ? { label: 'Resume game', act: 'resume', detail: at } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    let mode = 'solo';
    const names = h('div', { class: 'cb-names' });
    const note = h('p', { class: 'f-text cb-note' });
    const modeRow = h('div', { class: 'cb-modes', role: 'group', 'aria-label': 'Who is playing' });
    const inputs = [];
    const levels = levelBox();
    const paint = () => {
      levels.hidden = MODES[mode].humans.every(Boolean); // only people are playing: no computer to set
      modeRow.replaceChildren(...Object.entries(MODES).map(([key, m]) => btn(m.label, () => { mode = key; paint(); }, 'secondary', { 'aria-pressed': String(mode === key) })));
      note.textContent = MODES[mode].note;
      names.replaceChildren();
      inputs.length = 0;
      if (mode === 'solo') return;
      MODES[mode].names.forEach((name, seat) => {
        const input = h('input', { class: 'cb-input', type: 'text', maxlength: 14, value: name, 'aria-label': `Name for player ${seat + 1}`, autocomplete: 'off', 'data-seat': seat });
        inputs.push(input);
        names.append(h('label', { class: 'cb-field' }, h('span', { class: 'f-text' }, `Player ${seat + 1}`), input));
      });
    };
    paint();
    return h('main', { class: 'screen cb-setup ft-setup', id: 'main' },
      h('h1', { class: 'cb-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, `Six cards each. First to ${TARGET} points wins.`),
      modeRow, note, names,
      levels,
      h('div', { class: 'ft-pin' }, btn('Deal the cards', () => {
        const list = MODES[mode].names.slice();
        inputs.forEach((i) => { list[Number(i.dataset.seat)] = i.value.trim() || list[Number(i.dataset.seat)]; });
        startGame(mode, list);
      })));
  },

  table: () => {
    const g = session.game;
    if (g.phase === 'game-over' && (session.reveal || !g.show)) return overScreen();
    if (needsCurtain()) return curtainScreen(actor());
    return tableScreen();
  },
};

function curtainScreen(seat) {
  const name = session.names[seat];
  return h('main', { class: 'screen cb-curtain ft-curtain', id: 'main' },
    h('div', { class: 'cb-curtain__panel' },
      h('div', { class: 'ft-curtain__cards', 'aria-hidden': 'true' }, ...[0, 1, 2].map(() => h('div', { class: 'ct-card ct-card--back ct-card--static' }))),
      h('p', { class: 'cb-cap' }, 'Pass the phone'),
      h('h1', { class: 'cb-h1' }, `Hand to ${name}`),
      h('p', { class: 'f-text' }, 'The other player look away. Your cards show once you lift the curtain.'),
      session.lastMove ? h('p', { class: 'cb-last', role: 'status' }, session.lastMove) : null,
      btn(`I am ${name}, show my cards`, () => { session.shownFor = seat; session.viewer = seat; draw(); })));
}

function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  const g = session.game;
  const wait = calm() ? 80 : g.phase === 'discard' ? 800 : g.count === 0 && g.seq.length === 0 && g.laid.length ? 1300 : 950;
  const ticket = (botTicket += 1);
  // Think first (a search can take up to ~280 ms, so it starts right away, not at the tap that follows), then keep the usual pace.
  // The search runs in slices (chooseMoveAsync) so the page stays responsive; an answer for a position that has moved on is dropped.
  botTimer = setTimeout(() => {
    botTimer = null;
    if (!session || !isBotTurn()) return;
    const t0 = performance.now();
    const game = session.game;
    const fresh = () => ticket === botTicket && session && session.game === game && isBotTurn();
    chooseMoveAsync(game, loadLevel(GAME_KEY), { seed: `${Date.now()}-${Math.random()}` }).then((move) => {
      if (!fresh()) return;
      botTimer = setTimeout(() => {
        botTimer = null;
        if (fresh()) dispatch(move);
      }, Math.max(0, wait - (performance.now() - t0)));
    });
  }, g.phase === 'discard' && !calm() ? 500 : 20); // a discard is weighed once the dealt cards have landed
}

// ---------- cards ----------

function cardNode(card, { selected = false, state = '', onTap = null, extra = '' } = {}) {
  const node = h(onTap ? 'button' : 'div', {
    ...(onTap ? { type: 'button', onclick: () => onTap(card.id), 'aria-pressed': selected ? 'true' : 'false' } : { role: 'img' }),
    class: `ct-card cb-card${isRed(card.suit) ? ' ct-card--red' : ''}${selected ? ' ct-card--selected' : ''}${state ? ` cb-card--${state}` : ''}${onTap ? '' : ' ct-card--static'}${extra}`,
    'data-id': card.id,
    'aria-label': cardName(card),
  });
  const corner = (cls) => h('span', { class: `ct-card__corner ${cls}`, 'aria-hidden': 'true' },
    h('span', { class: 'ct-card__rank' }, card.rank), h('span', { class: 'ct-card__suit' }, SUIT_GLYPH[card.suit]));
  node.append(corner('ct-card__corner--top'), h('span', { class: 'cb-pip', 'aria-hidden': 'true' }, SUIT_GLYPH[card.suit]), corner('ct-card__corner--bottom'));
  return dress(node, card);
}

const ROW_GAP = 16; // a lifted (selected) card must clear the row above it
function placeFan(box, nodes) {
  const width = box.clientWidth;
  if (!width) return;
  const cw = parseFloat(getComputedStyle(box).getPropertyValue('--cb-cw')) || 72;
  const gap = parseFloat(getComputedStyle(box).getPropertyValue('--ct-gap'));
  const layout = fanLayout({ count: nodes.length, width, cardWidth: cw, rowGap: Number.isNaN(gap) ? ROW_GAP : gap });
  box.style.height = `${layout.height}px`;
  nodes.forEach((node, i) => {
    const p = layout.positions[i];
    // each row sits in the middle of the table, not against its left edge
    const row = layout.positions.filter((q) => q.y === p.y);
    const inset = (width - (row.at(-1).x - row[0].x + layout.cardWidth)) / 2 - row[0].x;
    Object.assign(node.style, { left: `${p.x + inset}px`, top: `${p.y}px`, width: `${layout.cardWidth}px`, height: `${layout.cardHeight}px`, zIndex: String(i + 1) });
  });
  arcHand(box, nodes, layout);
}

function handFan(seat, mode) {
  const g = session.game;
  const ok = new Set(mode === 'play' ? legalPlays(g, seat).map((c) => c.id) : []);
  const box = h('div', { class: 'cb-hand ct-hand', role: 'group', 'aria-label': 'Your hand' });
  const tap = mode === 'discard'
    ? (id) => { const s = session.selected; session.selected = s.includes(id) ? s.filter((x) => x !== id) : s.length < 2 ? [...s, id] : [s[1], id]; session.message = ''; draw(); }
    : mode === 'play' ? (id) => {
      // One tap lifts a card, a second tap on it plays it.
      if (session.selected[0] === id && ok.has(id)) return dispatch({ type: 'play', id });
      session.selected = session.selected[0] === id ? [] : [id];
      session.message = '';
      draw();
    } : null;
  const nodes = g.hands[seat].map((card) => cardNode(card, {
    selected: session.selected.includes(card.id),
    state: mode === 'play' ? (ok.has(card.id) ? 'ok' : 'rest') : '',
    onTap: tap,
  }));
  box.append(...nodes);
  new ResizeObserver(() => placeFan(box, nodes)).observe(box);
  queueMicrotask(() => placeFan(box, nodes));
  return box;
}

// ---------- the board ----------

// A scoring track of our own: three legs of 40 holes in fives, two lanes each, and a finish hole. The front peg sits on the
// score; the back peg waits where the player was before their latest score. Numbers are in the score cards, not the track.
const STEP = 7.4;
const GROUP = 4;
const X0 = 14;
const LANE = 12;
const LEG = 36;
function holePos(points, seat) {
  if (points <= 0) return { x: 5, y: 12 + seat * LANE };
  if (points >= TARGET) return { x: X0 + 39 * STEP + 7 * GROUP + 14, y: 12 + 2 * LEG + seat * LANE };
  const leg = Math.floor((points - 1) / 40);
  const i = (points - 1) % 40;
  return { x: X0 + i * STEP + Math.floor(i / 5) * GROUP, y: 12 + leg * LEG + seat * LANE };
}
function boardSvg(g) {
  const el = svg('svg', { class: 'cb-track', viewBox: '0 0 352 110', role: 'img', 'aria-label': `Scoring track. ${session.names[0]} ${g.scores[0]}, ${session.names[1]} ${g.scores[1]}, of ${TARGET}.` });
  for (let leg = 0; leg < 3; leg += 1) {
    for (let seat = 0; seat < 2; seat += 1) {
      for (let i = 0; i < 40; i += 1) {
        const { x, y } = holePos(leg * 40 + i + 1, seat);
        el.append(svg('circle', { class: 'cb-hole', cx: x, cy: y, r: (i + 1) % 5 === 0 ? 2.6 : 2 }));
      }
    }
  }
  for (let seat = 0; seat < 2; seat += 1) {
    const f = holePos(TARGET, seat);
    el.append(svg('circle', { class: 'cb-hole cb-hole--finish', cx: f.x, cy: f.y, r: 4.5 }));
  }
  for (let seat = 0; seat < 2; seat += 1) {
    const back = holePos(g.back[seat], seat);
    const front = holePos(g.scores[seat], seat);
    el.append(svg('circle', { class: `cb-peg cb-peg--back cb-peg--${seat}`, cx: back.x, cy: back.y, r: 4 }));
    el.append(svg('circle', { class: `cb-peg cb-peg--${seat}`, cx: front.x, cy: front.y, r: 5.5 }));
  }
  return el;
}

function board() {
  const g = session.game;
  const rows = [0, 1].map((seat) => h('li', { class: `cb-score cb-score--${seat}`, 'data-zone': seatZone(seat) },
    h('span', { class: 'cb-score__name' }, session.names[seat]),
    h('span', { class: 'cb-score__n', 'data-count': `score-${seat}` }, String(g.scores[seat])),
    h('span', { class: 'cb-score__meta' }, `${g.dealer === seat ? 'Deals, owns the crib' : 'Plays first'} · ${TARGET - g.scores[seat]} to go`)));
  return h('section', { class: 'cb-board ft-score', 'aria-label': 'Score' },
    h('ul', { class: 'cb-scores' }, ...rows),
    boardSvg(g),
    h('p', { class: 'cb-cap' }, `First to ${TARGET}. Large peg is the score; small peg is where it was.`));
}

// ---------- the table ----------

function playArea() {
  const g = session.game;
  const row = g.seq.length
    ? h('div', { class: 'cb-seq', role: 'group', 'aria-label': 'Cards played this count' }, ...g.laid.slice(-g.seq.length).map((p) => cardNode(p.card, { extra: ` cb-seqcard cb-seqcard--${p.seat}` })))
    : h('p', { class: 'cb-cap cb-seq__empty' }, g.laid.length ? 'The count is back to 0.' : 'No cards played yet.');
  return h('section', { class: 'cb-play', 'aria-label': 'The play' },
    h('div', { class: 'cb-count' },
      h('span', { class: 'cb-count__label' }, 'Count'),
      h('span', { class: 'cb-count__n', 'aria-live': 'polite' }, String(g.count)),
      h('span', { class: 'cb-count__max' }, `of ${LIMIT}`)),
    row,
    g.seq.length ? h('p', { class: 'cb-cap' }, solo() ? "Your cards sit high, the computer's sit low." : `${poss(0)} cards sit high, ${poss(1)} sit low.`) : null);
}

function tableInfo() {
  const g = session.game;
  const crib = g.crib.length;
  return h('div', { class: 'cb-info', 'data-zone': 'deck' },
    h('div', { class: 'cb-chip', 'data-zone': 'crib' }, h('span', { class: 'cb-chip__k' }, 'Crib'), h('span', {}, `${solo() && g.dealer === 0 ? 'Yours' : poss(g.dealer)}, ${plural(crib, 'card')}`)),
    g.starter ? h('div', { class: 'cb-chip cb-chip--starter' }, h('span', { class: 'cb-chip__k' }, 'Starter'), cardNode(g.starter, { extra: ' cb-mini' })) : h('div', { class: 'cb-chip' }, h('span', { class: 'cb-chip__k' }, 'Starter'), h('span', {}, 'Cut after the discard')));
}

function tableScreen() {
  const g = session.game;
  if (g.phase === 'show' || g.phase === 'game-over') return showScreen();
  const seat = handSeat();
  const showHand = live() && seat != null && (solo() || session.shownFor === seat);
  const mine = live() && isHuman(actor()) && (solo() || session.shownFor === actor());
  if (isBotTurn()) scheduleBot();

  const bar = h('div', { class: 'cb-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });

  const discarding = g.phase === 'discard';
  const turnText = mine ? (solo() ? 'Your turn' : `${session.names[g.turn]}, your turn`) : `${session.names[g.turn]} is ${discarding ? 'choosing a discard' : 'playing'}`;
  const sel = session.selected;
  const canPlay = mine && !discarding && sel.length === 1 && legalPlays(g, actor()).some((c) => c.id === sel[0]);
  const cribOwner = g.dealer === actor() ? 'your' : solo() ? "the computer's" : `${session.names[g.dealer]}'s`;
  const hint = !mine ? '' : discarding
    ? `Tap two cards for ${cribOwner} crib. ${g.dealer === actor() ? 'It counts for you.' : 'It counts for them, so keep your best four.'}`
    : canPlay ? 'Tap it again to play it.' : g.seq.length ? `Lay a card that keeps the count at ${LIMIT} or under. Dimmed cards would go over.` : 'Tap a card to lead.';
  const action = !mine ? null : discarding
    ? btn(sel.length === 2 ? 'Put 2 in the crib' : `Choose ${2 - sel.length} more`, () => dispatch({ type: 'discard', ids: sel }), 'primary', { disabled: sel.length === 2 ? null : true })
    : btn('Play', () => dispatch({ type: 'play', id: sel[0] }), 'primary', { disabled: canPlay ? null : true });

  return h('main', { class: 'screen cb-table ft-screen', id: 'main' },
    bar,
    h('div', { class: 'ft-grid' },
      board(),
      h('section', { class: 'ft-felt', 'aria-label': 'The table' },
        tableInfo(),
        discarding ? null : playArea(),
        h('p', { class: 'ft-note cb-last', role: 'status' }, session.lastMove || (discarding ? 'Six cards each. Two from each go in the crib.' : ''))),
      h('div', { class: 'ft-dock' },
        h('div', { class: 'ft-status' },
          h('h1', { class: 'cb-h2 cb-turn' }, turnText),
          session.message ? h('p', { class: 'cb-message', role: 'alert' }, session.message) : hint ? h('p', { class: 'cb-cap', role: 'status' }, hint) : null),
        showHand ? handFan(seat, mine ? (discarding ? 'discard' : 'play') : 'show') : null,
        showHand && action ? h('div', { class: 'cb-actions' }, action) : null)));
}

// ---------- the show ----------

// The show, one count at a time: the cards, then every score with the cards that make it. Tap a score to light its cards.
function showScreen() {
  const g = session.game;
  const s = g.show;
  const over = g.phase === 'game-over';
  const cards = [...s.cards, g.starter];
  const items = s.result.items;
  const active = items[Math.min(session.hit, items.length - 1)];
  const lit = new Set(active ? active.cards : []);
  const title = s.label === 'the crib' ? `${poss(s.seat)} crib` : `${poss(s.seat)} hand`;
  const seatWord = who(s.seat) === 'You' ? 'you' : session.names[s.seat];
  const next = over ? btn('See the result', () => { session.reveal = true; persist(); draw(); })
    : s.step === 0 ? btn(`Next: ${poss(g.dealer)} hand`, () => dispatch({ type: 'next' }))
      : s.step === 1 ? btn(`Next: ${poss(g.dealer)} crib`, () => dispatch({ type: 'next' }))
        : btn('Deal the next hand', () => dispatch({ type: 'next' }));

  const bar = h('div', { class: 'cb-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });

  return h('main', { class: 'screen cb-table cb-show', id: 'main' },
    bar,
    h('div', { class: 'cb-layout' },
      h('aside', { class: 'cb-side' }, board()),
      h('section', { class: 'cb-main', 'aria-label': 'The show' },
        h('p', { class: 'cb-cap' }, `Count ${s.step + 1} of 3`),
        h('h1', { class: 'cb-h1' }, `${title}: ${s.result.total}`),
        h('div', { class: 'cb-showcards', role: 'group', 'aria-label': `${title} and the starter` },
          ...cards.map((card, i) => h('div', { class: `cb-showslot${i === 4 ? ' cb-showslot--starter' : ''}${lit.has(card.id) ? ' cb-showslot--hit' : ''}` },
            cardNode(card),
            h('span', { class: 'cb-showslot__cap' }, i === 4 ? 'Starter' : ' ')))),
        items.length
          ? h('ul', { class: 'cb-items', 'aria-label': 'What scores' }, ...items.map((it, i) => h('li', {},
            h('button', { type: 'button', class: 'cb-item', 'aria-pressed': String(it === active), onclick: () => { session.hit = i; draw(); } },
              h('span', { class: 'cb-item__label' }, it.label),
              h('span', { class: 'cb-item__cards' }, it.cards.map((id) => short(cards.find((c) => c.id === id))).join(' ')),
              h('span', { class: 'cb-item__pts' }, `+${it.points}`)))))
          : h('p', { class: 'f-text cb-zero' }, 'Nothing here scores. No fifteens, pairs, runs or flush.'),
        h('p', { class: 'cb-hint' }, items.length ? `${plural(s.result.total, 'point')} pegged for ${seatWord}. Tap a score to see its cards.` : `No points for ${seatWord}.`),
        h('div', { class: 'cb-actions ft-pin' }, next))));
}

// ---------- game over ----------

function overScreen() {
  const g = session.game;
  const win = g.winner;
  const lose = 1 - win;
  const headline = solo() ? (win === 0 ? 'You win the game' : 'The computer wins the game') : `${session.names[win]} wins the game`;
  return h('main', { class: 'screen cb-over', id: 'main' },
    h('div', { class: 'ft-headline' },
      h('p', { class: 'cb-cap' }, `Game over after ${plural(g.round + 1, 'deal')}`),
    h('h1', { class: 'cb-h1' }, headline),
    h('p', { class: 'f-text' }, `${session.names[win]} reached ${TARGET}. ${session.names[lose]} finished on ${g.scores[lose]}, ${TARGET - g.scores[lose]} short.`)),
    board(),
    h('div', { class: 'ft-pin' }, btn('New game', () => { saved.clear(); session = null; go('setup'); })));
}

// ---------- routing ----------

function show(name) {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  const build = name === 'table' && session ? screens.table : screens[name] ?? screens.home;
  const snap = snapshot(app);
  const up = lifted(app);
  app.replaceChildren(build());
  const main = app.querySelector('main');
  if (main) main.setAttribute('tabindex', '-1');
  window.scrollTo(0, 0);
  const hints = session?.motion || null; // only a move animates
  if (session) session.motion = null;
  play(app, snap, hints);
  if (!hints) lift(app, up);
}

function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}

function draw() {
  if (!session) return show('home');
  const y = window.scrollY;
  show('table');
  window.scrollTo(0, y);
}

startMascot();
show('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
