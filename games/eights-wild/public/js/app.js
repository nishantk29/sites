// Eights Wild screens: home, setup (pass the phone or play the computer), the table, the curtain, the suit picker and the
// round result. Rules live in engine.js; this file draws the state and sends moves. The curtain draws no cards, so no card
// id or face is on screen while the phone is passed.
import { homeHtml } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { emblem } from './emblem.js';
import { snapshot, play } from './card-table/motion.js';
import { dress, arcHand, lifted, lift, repaint } from './card-table/faces.js';
import { fanLayout, SUIT_GLYPH, cardName, SUITS } from './card-table/index.js';
import { computerMoveAsync } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { newGame, apply, legalMoves, publicView, playableCards, InvalidMove, TARGET, MIN_PLAYERS, MAX_PLAYERS } from './engine.js';

const app = document.getElementById('app');
// Player-typed names go into the home's HTML, so they are escaped.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const saved = savedGame({ key: 'eights-wild', version: 1 });

// The game in progress: { game, mode, names, shownFor, selected, message }. game is null on the home screen.
let session = null;
let botTimer = null;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const SUIT_WORD = { clubs: 'clubs', diamonds: 'diamonds', hearts: 'hearts', spades: 'spades' };

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const level = () => loadLevel('eights-wild');
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} ew-btn`, onclick, ...extra }, label);

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && session.game.phase !== 'game-over' });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

function persist() {
  if (session) saved.save({ game: session.game, mode: session.mode, names: session.names, shownFor: null });
}

function startGame(mode, names) {
  saved.clear();
  const list = mode === 'bot' ? ['You', ...names] : names;
  session = { game: newGame({ names: list, seed: `${Date.now()}` }), mode, names: list, shownFor: null, selected: null, message: '', lastMove: '' };
  session.motion = dealMotion();
  persist();
  go('table');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = { game: rec.game, mode: rec.mode, names: rec.names, shownFor: null, selected: null, message: '', lastMove: '' };
  go('table');
}

function dispatch(move) {
  if (!session) return;
  try {
    const who = session.names[session.game.turn];
    const playedCard = move.type === 'play' ? session.game.hands[session.game.turn].find((c) => c.id === move.id) : null;
    const before = session.game;
    session.game = apply(session.game, move);
    session.motion = motionFor(before, session.game, move) || {};
    session.lastMove = move.type === 'play'
      ? `${who} played the ${cardName(playedCard)}${playedCard.rank === '8' ? ` and named ${SUIT_WORD[move.suit]}` : ''}.`
      : move.type === 'draw' ? `${who} drew a card.` : move.type === 'pass' ? `${who} passed.` : '';
    session.message = '';
    session.selected = null;
    // Every move ends a turn, so the next player gets the curtain again and nobody sees the last hand.
    session.shownFor = null;
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.message = err.message;
  }
  persist();
  draw();
}

// ---------- motion ----------
// Your cards glide by id (hand to the top card); a drawn card comes off the stock; a computer's play flies in from its
// row in the player list and its draw goes from the stock to that row, face down. Select taps get no hints.
const seatZone = (seat) => `seat-${seat}`;
const dealMotion = () => ({ deal: true, enter: (el) => (el.closest('.ew-hand') ? 'stock' : null) });
function motionFor(before, after, move) {
  if (move.type === 'nextRound') return dealMotion();
  const seat = before.turn;
  const shown = session.mode === 'bot' && seat === 0;
  if (move.type === 'draw') {
    if (!shown) return { ghosts: [{ from: 'stock', to: seatZone(seat) }] };
    const had = new Set(before.hands[seat].map((c) => c.id));
    return { enter: (el) => (!had.has(el.dataset.id) && el.closest('.ew-hand') ? 'stock' : null) };
  }
  if (move.type === 'play' && !shown) return { enter: (el) => (el.dataset.id === move.id ? seatZone(seat) : null) };
  return null;
}

// The seat whose hand is on screen, and whether the phone must be passed to them first.
const actor = () => session.game.turn;
const isBotTurn = () => session.mode === 'bot' && session.game.phase === 'play' && actor() !== 0;
const needsCurtain = () => session.mode === 'pass' && session.game.phase === 'play' && actor() !== session.shownFor;

// ---------- screens ----------

// Computer level: three buttons on the setup screen (home holds no settings), remembered for next time.
function paintLevels(box) {
  const now = level();
  box.replaceChildren(
    h('p', { class: 'f-text ew-level__label', id: 'level-label' }, 'Computer level'),
    h('div', { class: 'ew-level__row', role: 'group', 'aria-labelledby': 'level-label' },
      ...LEVELS.map((l) => btn(LEVEL_WORD[l], () => { saveLevel('eights-wild', l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, l === now ? 'primary' : 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
}

const levelBox = () => { const box = h('div', { class: 'ew-level' }); paintLevels(box); return box; };

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const rec = resume && saved.load();
    const at = rec && rec.game && rec.names ? `${rec.names.map((n, i) => `${esc(n)} ${rec.game.scores[i]}`).join(', ')}.` : 'Pick up where you left off.';
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Eights Wild',
      tagline: 'Match the top card by suit or rank, play an eight to change the suit, and be the first to run out of cards.',
      emblem: emblem('eights-wild'),
      facts: [`${MIN_PLAYERS} to ${MAX_PLAYERS} players`, 'Solo or pass the phone', `First to ${TARGET}`],
      steps: [{ icon: 'match', text: 'Match the suit or the rank' }, { icon: 'play', text: 'Play an eight to name a suit' }, { icon: 'crown', text: 'First to empty their hand' }],
      primary: resume ? { label: 'Resume game', act: 'resume', detail: at } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    let mode = 'pass';
    let seats = 3;
    const names = h('div', { class: 'ew-names' });
    const inputs = [];
    const drawNames = () => {
      names.replaceChildren();
      inputs.length = 0;
      const howMany = mode === 'bot' ? seats - 1 : seats;
      for (let i = 0; i < howMany; i += 1) {
        const label = mode === 'bot' ? `Computer ${i + 1}` : `Player ${i + 1}`;
        const input = h('input', { class: 'ew-input', type: 'text', maxlength: 20, value: label, 'aria-label': `Name for seat ${i + 1}`, autocomplete: 'off' });
        inputs.push(input);
        names.append(h('label', { class: 'ew-field' }, h('span', { class: 'f-text' }, mode === 'bot' ? `Opponent ${i + 1}` : `Name ${i + 1}`), input));
      }
    };
    const modeRow = h('div', { class: 'ew-modes', role: 'group', 'aria-label': 'How to play' });
    const levels = levelBox();
    const paintModes = () => {
      levels.hidden = mode === 'pass'; // people passing one phone have no computer to set
      modeRow.replaceChildren(
        btn('Pass the phone', () => { mode = 'pass'; paintModes(); drawNames(); }, mode === 'pass' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'pass' }),
        btn('Play the computer', () => { mode = 'bot'; paintModes(); drawNames(); }, mode === 'bot' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'bot' }),
      );
    };
    const count = h('select', { class: 'ew-select', 'aria-label': 'Number of players', onchange: (e) => { seats = Number(e.target.value); drawNames(); } },
      ...[2, 3, 4, 5, 6].map((n) => h('option', { value: n, selected: n === seats ? true : null }, `${n} players`)));
    paintModes();
    drawNames();
    return h('main', { class: 'screen ft-setup', id: 'main' },
      h('h1', { class: 'ew-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, 'Pass the phone between players, or play one seat against the computer.'),
      modeRow,
      h('label', { class: 'ew-field' }, h('span', { class: 'f-text' }, 'How many seats'), count),
      h('details', { class: 'f-more' }, h('summary', {}, 'Names (optional)'), names),
      levels,
      h('div', { class: 'ft-pin' }, btn('Deal the cards', () => startGame(mode, inputs.map((i, k) => i.value.trim() || `Player ${k + 1}`)))));
  },

  table: () => {
    const g = session.game;
    if (g.phase === 'game-over') return resultScreen();
    if (g.phase === 'round-over') return resultScreen();
    if (needsCurtain()) return curtainScreen(actor());
    return tableScreen();
  },
};

// The curtain is the only thing on screen while the phone is passed. It shows the name, the last move (a played card is on
// the table anyway) and card counts, never a card from anyone's hand.
function curtainScreen(seat) {
  const name = session.names[seat];
  return h('main', { class: 'screen ew-curtain ft-curtain', id: 'main' },
    h('div', { class: 'ew-curtain__panel' },
      h('div', { class: 'ft-curtain__cards', 'aria-hidden': 'true' }, ...[0, 1, 2].map(() => h('div', { class: 'ct-card ct-card--back ct-card--static' }))),
      h('p', { class: 'ew-eyebrow' }, 'Pass the phone'),
      h('h1', { class: 'ew-h1' }, `Hand to ${name}`),
      h('p', { class: 'f-text' }, 'Everyone else look away. Your cards show once you lift the curtain.'),
      session.lastMove ? h('p', { class: 'ew-last', role: 'status' }, session.lastMove) : null,
      btn(`I am ${name}, show my cards`, () => {
        session.shownFor = seat;
        draw();
      })));
}

// Bot turns keep the table on screen (your hand stays put, the buttons rest) so the game never flashes to a blank page.
function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  botTimer = setTimeout(() => {
    botTimer = null;
    if (!session || !isBotTurn()) return;
    const game = session.game;
    // The search runs in slices so the page stays responsive; an answer for a position that has moved on is dropped.
    computerMoveAsync(game, level()).then((move) => { if (session && session.game === game && isBotTurn()) dispatch(move); });
  }, 900);
}

const isRed = (suit) => suit === 'hearts' || suit === 'diamonds';

// Card faces are real buttons with the kit's card classes. A card is tapped to select it, then Play sends it.
function cardNode(card, { selected = false, state = '', onTap = null } = {}) {
  const node = h(onTap ? 'button' : 'div', {
    ...(onTap ? { type: 'button', onclick: () => onTap(card.id), 'aria-pressed': selected ? 'true' : 'false' } : { role: 'img' }),
    class: `ct-card ew-card${isRed(card.suit) ? ' ct-card--red' : ''}${selected ? ' ct-card--selected' : ''}${state ? ` ew-card--${state}` : ''}${onTap ? '' : ' ct-card--static'}`,
    'data-id': card.id,
    'aria-label': cardName(card),
  });
  const corner = (cls) => h('span', { class: `ct-card__corner ${cls}`, 'aria-hidden': 'true' },
    h('span', { class: 'ct-card__rank' }, card.rank), h('span', { class: 'ct-card__suit' }, SUIT_GLYPH[card.suit]));
  node.append(corner('ct-card__corner--top'), h('span', { class: 'ew-pip', 'aria-hidden': 'true' }, SUIT_GLYPH[card.suit]), corner('ct-card__corner--bottom'));
  return dress(node, card);
}

// Place the fan from the box's real width. Runs on load and on every resize, so phone, tablet and laptop all get a layout that
// keeps every card's exposed strip at 44px or more (wrapping onto a second row rather than squeezing).
const ROW_GAP = 16; // a lifted (selected) card must clear the row above it
// The sizes the last hand was laid out with. A new hand starts from them, so it is right before the browser first draws it.
let lastSizes = null;
const measureFan = (box) => [box.clientWidth, ...['--ew-cw', '--ct-gap', '--ct-flat'].map((name) => parseFloat(getComputedStyle(box).getPropertyValue(name)))];
function placeFan(box, nodes, sizes = measureFan(box)) {
  const [width, cw, gap, flat] = sizes;
  if (!width) return;
  // Stop if nothing changed: a redraw asks twice, and laying the hand out again is the slow part.
  if (box.dataset.fit === sizes.join()) return;
  box.dataset.fit = sizes.join();
  lastSizes = sizes;
  const layout = fanLayout({ count: nodes.length, width, cardWidth: cw || 72, rowGap: Number.isNaN(gap) ? ROW_GAP : gap });
  box.style.height = `${layout.height}px`;
  nodes.forEach((node, i) => {
    const p = layout.positions[i];
    // each row sits in the middle of the table, not against its left edge
    const row = layout.positions.filter((q) => q.y === p.y);
    const inset = (width - (row.at(-1).x - row[0].x + layout.cardWidth)) / 2 - row[0].x;
    Object.assign(node.style, { left: `${p.x + inset}px`, top: `${p.y}px`, width: `${layout.cardWidth}px`, height: `${layout.cardHeight}px`, zIndex: String(i + 1) });
  });
  arcHand(box, nodes, layout, flat === 1);
}

function handFan(seat, resting) {
  const g = session.game;
  const hand = g.hands[seat];
  const mine = new Set(playableCards(g, seat).map((c) => c.id));
  const box = h('div', { class: 'ew-hand ct-hand', role: 'group', 'aria-label': 'Your hand' });
  const nodes = hand.map((card) => cardNode(card, {
    selected: session.selected === card.id,
    state: resting ? '' : mine.has(card.id) ? 'ok' : 'rest',
    onTap: resting ? null : (id) => {
      // One tap lifts a card, a second tap on it plays it (an eight then asks for its suit).
      if (session.selected === id && mine.has(id)) return playSelected(seat);
      session.selected = session.selected === id ? null : id;
      session.message = '';
      draw();
    },
  }));
  box.append(...nodes);
  if (resting) nodes.forEach((n) => { n.removeAttribute('aria-pressed'); });
  if (lastSizes) placeFan(box, nodes, lastSizes);
  new ResizeObserver(() => placeFan(box, nodes)).observe(box);
  queueMicrotask(() => placeFan(box, nodes));
  return box;
}

function suitBadge(suit) {
  return h('div', { class: `ew-suitbadge${isRed(suit) ? ' ew-suitbadge--red' : ''}`, 'aria-live': 'polite' },
    h('span', { class: 'ew-suitbadge__glyph', 'aria-hidden': 'true' }, SUIT_GLYPH[suit]),
    h('span', { class: 'ew-suitbadge__text' }, h('span', { class: 'ew-cap' }, 'Suit in play'), h('strong', {}, SUIT_WORD[suit])));
}

// The table: stock (face down) and the top card (face up) side by side, with the suit in play beside them.
function board() {
  const g = session.game;
  const top = publicView(g).top;
  const stockCard = h('div', { class: 'ct-card ct-card--back ct-card--static ew-card ew-back', role: 'img', 'aria-label': `Stock, ${plural(g.stock.length, 'card')}`, 'data-zone': 'stock' },
    h('span', { class: 'ew-back__n' }, String(g.stock.length)));
  return h('div', { class: 'ew-board' },
    h('div', { class: 'ew-pile' }, stockCard, h('p', { class: 'ew-cap' }, `Stock, ${plural(g.stock.length, 'card')}`)),
    h('div', { class: 'ew-pile' }, cardNode(top), h('p', { class: 'ew-cap' }, 'Top card')),
    suitBadge(g.suit));
}

function playerRow() {
  const g = session.game;
  const v = publicView(g);
  return h('ul', { class: 'ew-players', 'aria-label': 'Players' },
    ...session.names.map((name, seat) => h('li', { class: `ew-player${seat === g.turn ? ' ew-player--turn' : ''}`, 'aria-current': seat === g.turn ? 'true' : null, 'data-zone': seatZone(seat) },
      h('span', { class: 'ew-player__name' }, name),
      h('span', { class: 'ew-player__meta' }, plural(v.counts[seat], 'card')),
      h('span', { class: 'ew-player__meta', 'data-count': `score-${seat}` }, plural(g.scores[seat], 'point')))));
}

function tableScreen() {
  const g = session.game;
  const resting = isBotTurn();
  const seat = session.mode === 'pass' ? actor() : 0;
  const myPlays = new Set(playableCards(g, seat).map((c) => c.id));
  const selected = session.selected;
  const canPlay = !resting && selected && myPlays.has(selected);
  const legal = resting ? [] : legalMoves(g);
  const canDraw = legal.some((m) => m.type === 'draw');
  const canPass = legal.some((m) => m.type === 'pass');
  if (resting) scheduleBot();

  const bar = h('div', { class: 'ew-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });

  const hint = resting ? `${session.names[g.turn]} is thinking. Computers: ${LEVEL_WORD[level()]}.`
    : canDraw ? 'Nothing in your hand matches. Draw a card.'
    : canPass ? 'Nothing to play and the stock is empty. Pass.'
    : canPlay ? 'Tap it again to play it.'
    : 'Match the suit or the rank. Eights match anything.';
  const actions = h('div', { class: 'ew-actions' },
    btn('Play', () => playSelected(seat), 'primary', { disabled: canPlay ? null : true }),
    btn('Draw a card', () => dispatch({ type: 'draw' }), 'secondary', { disabled: canDraw ? null : true }),
    canPass ? btn('Pass', () => dispatch({ type: 'pass' }), 'secondary') : null);

  return h('main', { class: 'screen ew-table ft-screen', id: 'main' },
    bar,
    h('div', { class: 'ft-grid ft-grid--solo' },
      h('section', { class: 'ft-felt', 'aria-label': 'The table' },
        playerRow(),
        board(),
        h('p', { class: 'ft-note', role: 'status' }, session.lastMove || `First to ${TARGET} points.`)),
      h('div', { class: 'ft-dock' },
        h('div', { class: 'ft-status' },
          h('h1', { class: 'ew-h2 ew-turn' }, resting ? `${session.names[g.turn]} is playing` : session.mode === 'pass' ? `${session.names[g.turn]}, your turn` : 'Your turn'),
          session.message ? h('p', { class: 'ew-message', role: 'alert' }, session.message) : h('p', { class: 'ew-hint', role: 'status' }, hint)),
        handFan(seat, resting),
        actions)));
}

function playSelected(seat) {
  const g = session.game;
  const card = g.hands[seat].find((c) => c.id === session.selected);
  if (!card) return;
  if (card.rank === '8') return suitSheet(card.id);
  dispatch({ type: 'play', id: card.id });
}

// The suit picker for an eight. The eight is only played once a suit is named.
function suitSheet(id) {
  const close = () => { sheet.close(); sheet.remove(); };
  const sheet = h('dialog', { class: 'f-sheet ew-sheet', 'aria-labelledby': 'ew-sheet-title' },
    h('h2', { class: 'ew-h2', id: 'ew-sheet-title' }, 'Name the suit'),
    h('p', { class: 'f-text' }, 'The next card must match this suit, or be an eight.'),
    h('div', { class: 'ew-suits' }, ...SUITS.map((suit) => h('button', {
      type: 'button',
      class: `f-btn f-btn--secondary ew-btn ew-suitbtn${isRed(suit) ? ' ew-suitbtn--red' : ''}`,
      onclick: () => { close(); dispatch({ type: 'play', id, suit }); },
    }, h('span', { class: 'ew-suitbtn__glyph', 'aria-hidden': 'true' }, SUIT_GLYPH[suit]), SUIT_WORD[suit]))),
    btn('Cancel', close, 'secondary', { class: 'f-btn f-btn--secondary ew-btn ew-cancel' }));
  document.body.append(sheet);
  sheet.addEventListener('cancel', () => sheet.remove());
  sheet.showModal();
}

function resultScreen() {
  const g = session.game;
  const over = g.phase === 'game-over';
  const last = g.last;
  const winnerName = over ? session.names[g.winner] : session.names[last.winner];
  const you = winnerName === 'You';
  const roundWinner = last ? last.winner : null;
  const rows = h('ul', { class: 'ew-scores' },
    ...session.names.map((name, seat) => h('li', { class: `ew-score${seat === (over ? g.winner : roundWinner) ? ' ew-score--win' : ''}` },
      h('span', { class: 'ew-score__name' }, name),
      h('span', { class: 'ew-score__left' }, last ? (seat === roundWinner ? (last.reason === 'blocked' ? `Lowest hand, ${plural(last.left[seat], 'point')} left` : 'No cards left') : `${plural(last.left[seat], 'point')} left in hand`) : ''),
      h('span', { class: 'ew-score__total' }, plural(g.scores[seat], 'point')))));
  const why = last && last.reason === 'blocked' ? 'Nobody could play or draw, so the lowest hand won the round.' : you ? 'You emptied your hand first.' : 'Emptied their hand first.';
  return h('main', { class: 'screen ew-result', id: 'main' },
    h('div', { class: 'ft-headline' },
      h('p', { class: 'ew-eyebrow' }, over ? `Game over after ${plural(g.round, 'round')}` : `Round ${g.round} over`),
    h('h1', { class: 'ew-h1' }, over ? `${winnerName} ${you ? 'win' : 'wins'} the game` : `${winnerName} ${you ? 'win' : 'wins'} the round`),
    last ? h('p', { class: 'f-text' }, `${why} ${winnerName} ${you ? 'score' : 'scores'} ${plural(last.gain, 'point')} from the other hands.`) : null,
    h('p', { class: 'f-text' }, over ? `${winnerName} reached ${TARGET} points first.` : `First to ${TARGET} points wins the game.`)),
    rows,
    h('div', { class: 'ft-pin' }, over
      ? btn('New game', () => { saved.clear(); session = null; go('setup'); })
      : btn('Next round', () => dispatch({ type: 'nextRound' }))));
}

// ---------- routing ----------

let drawn = null; // the position now on the page
function show(name) {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  const build = name === 'table' && session ? screens.table : screens[name] ?? screens.home;
  const hints = session?.motion || null; // only a move animates
  if (session) session.motion = null;
  const snap = snapshot(app);
  const up = lifted(app);
  const next = build();
  // The same position drawn again (a card picked up or put down) keeps its table and hand on the page.
  const same = name === 'table' && session && !hints && drawn === session.game && repaint(app.firstElementChild, next);
  if (!same) app.replaceChildren(next);
  drawn = name === 'table' && session ? session.game : null;
  const main = app.querySelector('main');
  if (main) main.setAttribute('tabindex', '-1');
  play(app, snap, hints);
  if (!hints) lift(app, up);
}

// show() draws a screen; go() also adds a history entry, so Back returns to the screen before it.
function go(name) {
  window.scrollTo(0, 0); // a new screen starts at its top, not where the last one was scrolled to
  show(name);
  if (name !== 'home') stack.push(name);
}

function draw() {
  if (!session) return show('home');
  show('table');
}

show('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
