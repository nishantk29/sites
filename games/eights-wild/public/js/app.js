// Eights Wild screens: home, setup (pass the phone or play the computer), the table, the curtain, the suit picker and the
// round result. Rules live in engine.js; this file draws the state and sends moves. The curtain draws no cards, so no card
// id or face is on screen while the phone is passed.
import { homeHtml } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { fanLayout, SUIT_GLYPH, cardName, SUITS } from './card-table/index.js';
import { newGame, apply, legalMoves, botMove, publicView, playableCards, InvalidMove, TARGET, MIN_PLAYERS, MAX_PLAYERS } from './engine.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'eights-wild', version: 1 });

// The game in progress: { game, mode, names, shownFor, selected, message }. game is null on the home screen.
let session = null;
let botTimer = null;

const SUIT_WORD = { clubs: 'clubs', diamonds: 'diamonds', hearts: 'hearts', spades: 'spades' };
const RANK_WORD = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' };

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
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
  session = { game: newGame({ names: list, seed: `${Date.now()}` }), mode, names: list, shownFor: null, selected: null, message: '' };
  persist();
  go('table');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = { game: rec.game, mode: rec.mode, names: rec.names, shownFor: null, selected: null, message: '' };
  go('table');
}

function dispatch(move) {
  if (!session) return;
  try {
    session.game = apply(session.game, move);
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

// The seat whose hand is on screen, and whether the phone must be passed to them first.
const actor = () => session.game.turn;
const isBotTurn = () => session.mode === 'bot' && session.game.phase === 'play' && actor() !== 0;
const needsCurtain = () => session.mode === 'pass' && session.game.phase === 'play' && actor() !== session.shownFor;

// ---------- screens ----------

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Eights Wild',
      tagline: 'Match the suit or the rank. Eights are wild.',
      players: `For ${MIN_PLAYERS} to ${MAX_PLAYERS} players, or you and the computer`,
      primary: resume ? { label: 'Resume game', act: 'resume', note: 'Pick up where you left off.' } : { label: 'Start a game', act: 'setup' },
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
    const paintModes = () => {
      modeRow.replaceChildren(
        btn('Pass the phone', () => { mode = 'pass'; paintModes(); drawNames(); }, mode === 'pass' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'pass' }),
        btn('Play the computer', () => { mode = 'bot'; paintModes(); drawNames(); }, mode === 'bot' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'bot' }),
      );
    };
    const count = h('select', { class: 'ew-select', 'aria-label': 'Number of players', onchange: (e) => { seats = Number(e.target.value); drawNames(); } },
      ...[2, 3, 4, 5, 6].map((n) => h('option', { value: n, selected: n === seats ? true : null }, `${n} players`)));
    paintModes();
    drawNames();
    return h('main', { class: 'screen', id: 'main' },
      h('h1', { class: 'ew-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, 'Pass the phone between players, or play one seat against the computer.'),
      modeRow,
      h('label', { class: 'ew-field' }, h('span', { class: 'f-text' }, 'How many seats'), count),
      names,
      btn('Deal the cards', () => startGame(mode, inputs.map((i, k) => i.value.trim() || `Player ${k + 1}`))));
  },

  table: () => {
    const g = session.game;
    if (g.phase === 'game-over') return resultScreen();
    if (g.phase === 'round-over') return resultScreen();
    if (isBotTurn()) return botWaitScreen();
    if (needsCurtain()) return curtainScreen(actor());
    return tableScreen();
  },
};

// The curtain is the only thing on screen while the phone is passed. It shows the name and counts, never a card.
function curtainScreen(seat) {
  const name = session.names[seat];
  return h('main', { class: 'screen ew-curtain', id: 'main' },
    h('p', { class: 'f-text ew-eyebrow' }, 'Pass the phone'),
    h('h1', { class: 'ew-h1' }, `Hand to ${name}`),
    h('p', { class: 'f-text' }, 'Everyone else look away. Your cards show once you lift the curtain.'),
    btn(`I am ${name}, show my cards`, () => {
      session.shownFor = seat;
      draw();
    }));
}

function botWaitScreen() {
  scheduleBot();
  return h('main', { class: 'screen', id: 'main' },
    h('h1', { class: 'ew-h1' }, `${session.names[actor()]} is playing`),
    h('p', { class: 'f-text', role: 'status' }, 'Waiting for the computer.'));
}

function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  botTimer = setTimeout(() => {
    botTimer = null;
    if (!session || !isBotTurn()) return;
    dispatch(botMove(session.game));
  }, 700);
}

// Card faces are real buttons with the kit's card classes. A card is tapped to select it, then Play sends it.
function cardNode(card, selected, onTap) {
  const red = card.suit === 'hearts' || card.suit === 'diamonds';
  const node = h('button', {
    type: 'button',
    class: `ct-card${red ? ' ct-card--red' : ''}${selected ? ' ct-card--selected' : ''}`,
    'data-id': card.id,
    'aria-label': cardName(card),
    'aria-pressed': selected ? 'true' : 'false',
    onclick: () => onTap(card.id),
  });
  const corner = (cls) => h('span', { class: `ct-card__corner ${cls}`, 'aria-hidden': 'true' },
    h('span', { class: 'ct-card__rank' }, card.rank), h('span', { class: 'ct-card__suit' }, SUIT_GLYPH[card.suit]));
  node.append(corner('ct-card__corner--top'), corner('ct-card__corner--bottom'));
  return node;
}

function handFan(seat) {
  const g = session.game;
  const hand = g.hands[seat];
  const box = h('div', { class: 'ew-hand ct-hand', role: 'group', 'aria-label': 'Your hand' });
  const width = Math.min(640, Math.max(200, (typeof window !== 'undefined' && window.innerWidth ? window.innerWidth - 40 : 350)));
  const layout = fanLayout({ count: hand.length, width, cardWidth: 64 });
  box.style.height = `${layout.height}px`;
  hand.forEach((card, i) => {
    const node = cardNode(card, session.selected === card.id, (id) => {
      session.selected = session.selected === id ? null : id;
      session.message = '';
      draw();
    });
    const p = layout.positions[i];
    Object.assign(node.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${layout.cardWidth}px`, height: `${layout.cardHeight}px` });
    box.append(node);
  });
  return box;
}

function topCardNode() {
  const top = publicView(session.game).top;
  if (!top) return h('p', { class: 'f-text' }, 'Empty');
  return h('div', { class: 'ew-top' }, cardNode(top, false, () => {}), h('p', { class: 'f-text' }, `On the table: ${RANK_WORD[top.rank] ?? top.rank} of ${SUIT_WORD[top.suit]}`));
}

function suitLine() {
  const g = session.game;
  const word = SUIT_WORD[g.suit];
  return h('p', { class: 'ew-suit f-text', 'aria-live': 'polite' }, `Play ${word} ${SUIT_GLYPH[g.suit]}, a matching rank, or an eight.`);
}

function playerRow() {
  const g = session.game;
  const v = publicView(g);
  return h('ul', { class: 'ew-players' },
    ...session.names.map((name, seat) => h('li', { class: `ew-player${seat === g.turn ? ' ew-player--turn' : ''}` },
      h('span', { class: 'ew-player__name' }, name),
      h('span', { class: 'ew-player__meta f-text' }, `${v.counts[seat]} ${v.counts[seat] === 1 ? 'card' : 'cards'}, ${g.scores[seat]} pts`))));
}

function tableScreen() {
  const g = session.game;
  const seat = session.mode === 'pass' ? actor() : 0;
  const myPlays = new Set(playableCards(g, seat).map((c) => c.id));
  const selected = session.selected;
  const canPlay = selected && myPlays.has(selected);
  const legal = legalMoves(g);
  const canDraw = legal.some((m) => m.type === 'draw');
  const canPass = legal.some((m) => m.type === 'pass');

  const bar = h('div', { class: 'ew-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });

  const actions = h('div', { class: 'ew-actions' },
    btn('Play', () => playSelected(seat), 'primary', { disabled: canPlay ? null : true }),
    canDraw ? btn('Draw one', () => dispatch({ type: 'draw' }), 'secondary') : null,
    canPass ? btn('Pass', () => dispatch({ type: 'pass' }), 'secondary') : null);

  return h('main', { class: 'screen ew-table', id: 'main' },
    bar,
    h('div', { class: 'ew-layout' },
      h('section', { class: 'ew-centre' },
        h('h1', { class: 'ew-h1 ew-turn' }, `${session.names[g.turn]} to play`),
        suitLine(),
        h('div', { class: 'ew-piles' },
          topCardNode(),
          h('p', { class: 'f-text ew-stock' }, `Stock: ${g.stock.length} ${g.stock.length === 1 ? 'card' : 'cards'} left`)),
        playerRow(),
        session.message ? h('p', { class: 'ew-message', role: 'alert' }, session.message) : null),
      h('section', { class: 'ew-mine' },
        h('h2', { class: 'ew-h2' }, `${session.names[seat]}, your hand`),
        handFan(seat),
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
  const sheet = h('dialog', { class: 'f-sheet ew-sheet', 'aria-labelledby': 'ew-sheet-title' },
    h('h2', { class: 'ew-h2', id: 'ew-sheet-title' }, 'Name the suit'),
    h('p', { class: 'f-text' }, 'The next card must match this suit, or be an eight.'),
    h('div', { class: 'ew-suits' }, ...SUITS.map((suit) => btn(`${SUIT_GLYPH[suit]} ${SUIT_WORD[suit]}`, () => {
      sheet.close();
      sheet.remove();
      dispatch({ type: 'play', id, suit });
    }, 'secondary'))),
    btn('Cancel', () => { sheet.close(); sheet.remove(); }, 'secondary'));
  document.body.append(sheet);
  sheet.showModal();
}

function resultScreen() {
  const g = session.game;
  const over = g.phase === 'game-over';
  const last = g.last;
  const winnerName = over ? session.names[g.winner] : session.names[last.winner];
  const rows = h('ul', { class: 'ew-scores' },
    ...session.names.map((name, seat) => h('li', { class: 'ew-score' },
      h('span', { class: 'ew-score__name' }, name),
      h('span', { class: 'f-text' }, last ? `${last.left[seat]} left in hand` : ''),
      h('span', { class: 'ew-score__total' }, `${g.scores[seat]} pts`))));
  return h('main', { class: 'screen ew-result', id: 'main' },
    h('h1', { class: 'ew-h1' }, over ? `${winnerName} wins the game` : `${winnerName} wins the round`),
    h('p', { class: 'f-text' }, last && !over
      ? `${last.reason === 'blocked' ? 'Nobody could play or draw, so the lowest hand won.' : 'Hand emptied.'} ${last.gain} points added.`
      : `First to ${TARGET} points.`),
    rows,
    over
      ? btn('New game', () => { saved.clear(); session = null; go('setup'); })
      : btn('Next round', () => dispatch({ type: 'nextRound' })));
}

// ---------- routing ----------

function show(name) {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  const build = name === 'table' && session ? screens.table : screens[name] ?? screens.home;
  app.replaceChildren(build());
  const main = app.querySelector('main');
  if (main) main.setAttribute('tabindex', '-1');
}

// show() draws a screen; go() also adds a history entry, so Back returns to the screen before it.
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}

function draw() {
  if (!session) return show('home');
  show('table');
}

show('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
