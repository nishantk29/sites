// Hearts screens: home, setup (pass the phone or play the computer), the pass, the table, the curtain and the hand result.
// A room (everyone on their own phone) draws on the same screens as mode 'room': the server has the real game and
// sends this phone its own view of it. That code (online.js and /rooms/) loads only when it is asked for.
// Rules live in engine.js; this file draws the state and sends moves. The curtain draws no cards, so no card id or face from a
// hand is on screen while the phone is passed.
import { homeHtml } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, settingsSheet } from './play.js';
import { fanLayout, SUIT_GLYPH, cardName } from './card-table/index.js';
import { makeDraggable } from './card-table/drag.js';
import { computerMove, computerMoveAsync } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { newGame, apply, legalPlays, publicView, passTarget, InvalidMove, TARGET } from './engine.js';

const app = document.getElementById('app');
// Player-typed names go into the home's HTML, so they are escaped.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const saved = savedGame({ key: 'hearts', version: 1 });
import { emblem } from './emblem.js';
import { lastSetup, enterStarts } from './play.js';
// Card motion (packages/card-table/motion.js). Kept apart from the imports above so card-drag (#326) merges cleanly.
import { snapshot, play } from './card-table/motion.js';
import { dress, arcHand, lifted, lift, repaint } from './card-table/faces.js';
const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const level = () => loadLevel('hearts');

// The game in progress: { game, mode, names, shownFor, selected: [ids], message, lastMove }. game is null on the home screen.
// mode is 'bot', 'pass' or 'room'; a room adds { view, tags, waiting } from the server's last word.
let session = null;
let botTimer = null;
let online = null; // the open room: { table, ...online.js }, else null
let homeNote = ''; // one line on the home screen, such as why a room closed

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
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} ht-btn`, onclick, ...extra }, label);

const stack = backStack({ onBack: (depth, screen) => (online ? online.table.away() : show(depth === 0 ? 'home' : screen || 'home')) });
const reloadHome = () => { if (location.pathname === '/' && !location.hash) location.reload(); else location.href = '/'; };
guardLeave({ inProgress: () => session !== null && session.game.phase !== 'game-over', goHome: () => (online ? online.table.away() : reloadHome()) });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };
const DIRECTION_WORD = { left: 'left', right: 'right', across: 'across', hold: 'no pass' };

function persist() {
  if (session && session.mode !== 'room') saved.save({ game: session.game, mode: session.mode, names: session.names });
}

function freshSession(game, mode, names) {
  return { game, mode, names, shownFor: null, selected: [], message: '', lastMove: '' };
}

function startGame(mode, names) {
  saved.clear();
  const list = mode === 'bot' ? ['You', ...names] : names;
  session = freshSession(newGame({ names: list, seed: `${Date.now()}` }), mode, list);
  session.motion = dealMotion();
  persist();
  go('table');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = freshSession(rec.game, rec.mode, rec.names);
  go('table');
}

const nameOf = (seat) => session.names[seat];

// One line about what just happened, built from the state before and after a move.
function describe(before, after, move) {
  const who = nameOf(before.turn);
  if (move.type === 'passCards') {
    return `${who} passed three cards ${DIRECTION_WORD[before.direction]}.`;
  }
  if (move.type !== 'play') return '';
  const { card } = [...after.trick, ...(after.lastTrick?.plays || [])].find((p) => p.card.id === move.id);
  let text = `${who} played the ${cardName(card)}.`;
  if (after.lastTrick && after.trickNo > before.trickNo) {
    const t = after.lastTrick;
    text += ` ${nameOf(t.winner)} took the trick${t.points ? ` and ${plural(t.points, 'point')}` : ''}.`;
  }
  return text;
}

function dispatch(move) {
  if (!session) return;
  if (session.mode === 'room') return sendMove(move);
  try {
    const before = session.game;
    session.game = apply(before, move);
    session.motion = motionFor(before, session.game, move) || {};
    session.lastMove = describe(before, session.game, move);
    if (before.phase === 'pass' && session.game.phase === 'play') {
      const got = session.game.received?.[0];
      if (session.mode === 'bot' && got) session.lastMove = `You were passed ${got.map(cardName).join(', ')}.`;
    }
    session.message = '';
    session.selected = [];
    // Every move ends a turn, so the next player gets the curtain again and nobody sees the last hand.
    session.shownFor = null;
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.message = `Not allowed: ${err.message}.`;
  }
  persist();
  draw();
}

// ---------- motion ----------
// Your cards glide by id (hand to trick); a computer's card flies in from its seat; a finished trick sweeps to the
// winner's seat when the next one starts; a new hand is dealt from the middle. Only moves animate, never a select tap.
const seatZone = (seat) => `seat-${seat}`;
const dealMotion = () => ({ deal: true, enter: (el) => (el.closest('.ht-hand') ? 'deck' : null) });

function motionFor(before, after, move) {
  if (move.type === 'nextRound') return dealMotion();
  if (move.type === 'passCards') {
    const to = seatZone(passTarget(before.turn, before.direction));
    return { leave: (id) => (move.ids.includes(id) ? to : null) };
  }
  if (move.type !== 'play') return null;
  const shown = session.mode !== 'pass' && before.turn === 0;
  const swept = !before.trick.length && before.lastTrick ? before.lastTrick : null;
  const sweptIds = swept ? swept.plays.map((p) => p.card.id) : [];
  return {
    enter: (el) => (!shown && el.dataset.id === move.id ? seatZone(before.turn) : null),
    leave: (id) => (sweptIds.includes(id) ? seatZone(swept.winner) : null),
  };
}

const actor = () => session.game.turn;
const phase = () => session.game.phase;
const isBotTurn = () => session.mode === 'bot' && (phase() === 'pass' || phase() === 'play') && actor() !== 0;
// In a room: is the table waiting for this phone?
const myMove = () => session.waiting.includes(0);
const needsCurtain = () => session.mode === 'pass' && (phase() === 'pass' || phase() === 'play') && actor() !== session.shownFor;

// ---------- screens ----------

// Computer level: three buttons on the setup screen (home holds no settings), remembered for next time.
function paintLevels(box) {
  const now = level();
  box.replaceChildren(
    h('p', { class: 'f-text ht-level__label', id: 'level-label' }, 'Computer level'),
    h('div', { class: 'ht-level__row', role: 'group', 'aria-labelledby': 'level-label' },
      ...LEVELS.map((l) => btn(LEVEL_WORD[l], () => { saveLevel('hearts', l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, l === now ? 'primary' : 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
}

const levelBox = () => { const box = h('div', { class: 'ht-level' }); paintLevels(box); return box; };

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const room = savedRoom();
    const rec = resume && saved.load();
    const at = rec && rec.game && rec.names ? `Hand ${rec.game.round}: ${rec.names.map((n, i) => `${esc(n)} ${rec.game.scores[i]}`).join(', ')}.` : 'Pick up where you left off.';
    const starts = [
      resume ? { label: 'Resume game', act: 'resume', detail: at } : null,
      room ? { label: `Rejoin room ${room}`, act: 'rejoin', note: 'Back to your seat at the table.' } : null,
      { label: 'Host a game', act: 'host', note: 'Everyone plays on their own phone. Needs an internet connection.' },
      { label: 'Join a game', act: 'join' },
      { label: 'Play on one phone', act: 'setup', note: 'Against the computer, or pass the phone. Works offline.' },
    ].filter(Boolean);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Hearts',
      tagline: 'Four players try to take as few hearts as they can, and nobody wants the queen of spades.',
      emblem: emblem('hearts'),
      facts: ['1 to 4 players', 'One phone or your own', `Ends at ${TARGET}`],
      steps: [{ icon: 'steal', text: 'Pass three\u00a0cards' }, { icon: 'trick', text: 'Follow suit, win tricks' }, { icon: 'avoid', text: 'Fewest points wins' }],
      // What this phone can go back to comes first, then the standard order (docs/design-standard.md).
      primary: starts[0], secondary: starts.slice(1),
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    main.querySelector('[data-act="host"]').addEventListener('click', () => openRoom((t) => t.host()));
    main.querySelector('[data-act="join"]').addEventListener('click', () => openRoom((t) => t.join()));
    main.querySelector('[data-act="rejoin"]')?.addEventListener('click', () => openRoom((t) => t.resume()));
    if (homeNote) main.querySelector('.f-home__actions').prepend(h('p', { class: 'ht-message', role: 'alert' }, homeNote));
    homeNote = '';
    return main;
  },

  setup: () => {
    // Opens as last time (mode and names); the names are optional and tucked away, so Deal is on screen without scrolling.
    const setups = lastSetup('hearts');
    const last = setups.load();
    let mode = last && (last.mode === 'bot' || last.mode === 'pass') ? last.mode : 'bot';
    const names = h('div', { class: 'ht-names' });
    const inputs = [];
    const drawNames = () => {
      names.replaceChildren();
      inputs.length = 0;
      const howMany = mode === 'bot' ? 3 : 4;
      const defaults = mode === 'bot' ? ['Ada', 'Bo', 'Cy'] : ['Player 1', 'Player 2', 'Player 3', 'Player 4'];
      for (let i = 0; i < howMany; i += 1) {
        const input = h('input', { class: 'ht-input', type: 'text', maxlength: 20, value: (last?.mode === mode && last.names?.[i]) || defaults[i], 'aria-label': `Name for seat ${i + (mode === 'bot' ? 2 : 1)}`, autocomplete: 'off', enterkeyhint: 'go' });
        inputs.push(input);
        names.append(h('label', { class: 'ht-field' }, h('span', { class: 'f-text' }, mode === 'bot' ? `Computer ${i + 1}` : `Name ${i + 1}`), input));
      }
      enterStarts(inputs, deal);
    };
    const deal = () => {
      const list = inputs.map((i, k) => i.value.trim() || `Player ${k + 1}`);
      setups.save({ mode, names: list });
      startGame(mode, list);
    };
    const modeRow = h('div', { class: 'ht-modes', role: 'group', 'aria-label': 'How to play' });
    const levels = levelBox();
    const paintModes = () => {
      levels.hidden = mode === 'pass'; // people passing one phone have no computer to set
      modeRow.replaceChildren(
        btn('Play the computer', () => { mode = 'bot'; paintModes(); drawNames(); }, mode === 'bot' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'bot' }),
        btn('Pass the phone', () => { mode = 'pass'; paintModes(); drawNames(); }, mode === 'pass' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'pass' }),
      );
    };
    paintModes();
    drawNames();
    return h('main', { class: 'screen ft-setup', id: 'main' },
      h('h1', { class: 'ht-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, last ? 'Set up as last time. Change anything, or deal.' : 'Hearts is for four: you and three computers, or four people passing one phone.'),
      modeRow,
      h('details', { class: 'f-more' }, h('summary', {}, 'Names (optional)'), names),
      levels,
      h('div', { class: 'ft-pin' }, btn('Deal the cards', deal)));
  },

  table: () => {
    const g = session.game;
    if (g.phase === 'game-over' || g.phase === 'round-over') return resultScreen();
    if (needsCurtain()) return curtainScreen(actor());
    return tableScreen();
  },
};

// The curtain is the only thing on screen while the phone is passed: a name and what just happened, never a card from a hand.
function curtainScreen(seat) {
  const name = nameOf(seat);
  const passing = phase() === 'pass';
  return h('main', { class: 'screen ht-curtain ft-curtain', id: 'main' },
    h('div', { class: 'ht-curtain__panel' },
      h('div', { class: 'ft-curtain__cards', 'aria-hidden': 'true' }, ...[0, 1, 2].map(() => h('div', { class: 'ct-card ct-card--back ct-card--static' }))),
      h('p', { class: 'ht-eyebrow' }, 'Pass the phone'),
      h('h1', { class: 'ht-h1' }, `Hand to ${name}`),
      h('p', { class: 'f-text' }, passing ? 'Everyone else look away. You will choose three cards to pass.' : 'Everyone else look away. Your cards show once you lift the curtain.'),
      session.lastMove ? h('p', { class: 'ht-last', role: 'status' }, session.lastMove) : null,
      btn(`I am ${name}, show my cards`, () => { session.shownFor = seat; draw(); })));
}

// Bot turns keep the table on screen (your hand stays put, the buttons rest) so the game never flashes to a blank page.
function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  const slow = phase() === 'play' && session.game.trick.length === 0 && session.game.lastTrick;
  botTimer = setTimeout(() => {
    botTimer = null;
    if (!session || !isBotTurn()) return;
    const game = session.game;
    const lvl = level();
    // The search runs in slices (computerMoveAsync) so the page stays responsive; a stale answer is dropped.
    const ask = game.phase === 'pass' ? Promise.resolve(computerMove(game, lvl)) : computerMoveAsync(game, lvl);
    ask.then((move) => { if (session && session.game === game && isBotTurn()) dispatch(move); });
  }, slow ? 1400 : 900);
}

const isRed = (suit) => suit === 'hearts' || suit === 'diamonds';

// Card faces are real buttons with the kit's card classes. A card is tapped to select it, then Play sends it.
function cardNode(card, { selected = false, state = '', onTap = null } = {}) {
  const node = h(onTap ? 'button' : 'div', {
    ...(onTap ? { type: 'button', onclick: () => onTap(card.id), 'aria-pressed': selected ? 'true' : 'false' } : { role: 'img' }),
    class: `ct-card ht-card${isRed(card.suit) ? ' ct-card--red' : ''}${selected ? ' ct-card--selected' : ''}${state ? ` ht-card--${state}` : ''}${onTap ? '' : ' ct-card--static'}`,
    'data-id': card.id,
    'aria-label': cardName(card),
  });
  const corner = (cls) => h('span', { class: `ct-card__corner ${cls}`, 'aria-hidden': 'true' },
    h('span', { class: 'ct-card__rank' }, card.rank), h('span', { class: 'ct-card__suit' }, SUIT_GLYPH[card.suit]));
  node.append(corner('ct-card__corner--top'), h('span', { class: 'ht-pip', 'aria-hidden': 'true' }, SUIT_GLYPH[card.suit]), corner('ct-card__corner--bottom'));
  return dress(node, card);
}

// Place the fan from the box's real width, on load and on every resize, so each card's exposed strip stays 44px or more
// (wrapping onto more rows rather than squeezing). A lifted (selected) card must clear the row above it.
const ROW_GAP = 16;
// The sizes the last hand was laid out with. A new hand starts from them, so it is right before the browser first draws it.
let lastSizes = null;
const measureFan = (box) => [box.clientWidth, ...['--ht-cw', '--ct-gap', '--ct-flat'].map((name) => parseFloat(getComputedStyle(box).getPropertyValue(name)))];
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
    const row = layout.positions.filter((q) => q.y === p.y);
    const inset = (width - (row.at(-1).x - row[0].x + layout.cardWidth)) / 2 - row[0].x;
    Object.assign(node.style, { left: `${p.x + inset}px`, top: `${p.y}px`, width: `${layout.cardWidth}px`, height: `${layout.cardHeight}px`, zIndex: String(i + 1) });
  });
  arcHand(box, nodes, layout, flat === 1);
}

// mode 'pass' lets up to three cards be picked; mode 'play' picks one. resting draws the hand with no taps.
function handFan(seat, { resting, pick, legal }) {
  const g = session.game;
  const ok = new Set(legal.map((c) => c.id));
  const box = h('div', { class: 'ht-hand ct-hand', role: 'group', 'aria-label': 'Your hand' });
  const nodes = g.hands[seat].map((card) => cardNode(card, {
    selected: session.selected.includes(card.id),
    state: resting ? '' : ok.has(card.id) ? 'ok' : 'rest',
    onTap: resting ? null : (id) => {
      const on = session.selected.includes(id);
      // One tap lifts a card, a second tap on the same card plays it.
      if (pick === 1 && on && ok.has(id)) return dispatch({ type: 'play', id });
      if (pick === 1) session.selected = on ? [] : [id];
      else session.selected = on ? session.selected.filter((x) => x !== id) : session.selected.length < pick ? [...session.selected, id] : session.selected;
      session.message = '';
      draw();
    },
  }));
  box.append(...nodes);
  // Drag a card onto the trick to play it: the drop is the Play button's own action, and only legal cards have a target.
  if (!resting && g.phase === 'play') {
    nodes.forEach((n) => makeDraggable(n, {
      targets: () => (ok.has(n.dataset.id) ? [document.querySelector('.ht-board')] : []),
      onDrop: () => dispatch({ type: 'play', id: n.dataset.id }),
    }));
  }
  if (resting) nodes.forEach((n) => n.removeAttribute('aria-pressed'));
  if (lastSizes) placeFan(box, nodes, lastSizes);
  new ResizeObserver(() => placeFan(box, nodes)).observe(box);
  queueMicrotask(() => placeFan(box, nodes));
  return box;
}

// The table: each player's card lies where they sit, you at the bottom and play passing to your left. Between tricks the last
// trick stays up with who took it. Names, scores and this hand's points live at each place, so there is no second score list.
const PLACES = ['s', 'w', 'n', 'e'];
function felt(viewer, { passing = false, note = null } = {}) {
  const g = session.game;
  const taken = g.points || publicView(g).taken; // a room sends the totals, never who took which card
  const showLast = !g.trick.length && g.lastTrick && g.phase === 'play';
  const plays = showLast ? g.lastTrick.plays : g.trick;
  const bySeat = new Map(plays.map((p) => [p.seat, p.card]));
  const places = [0, 1, 2, 3].map((k) => {
    const seat = (viewer + k) % 4;
    const c = bySeat.get(seat);
    const turn = !passing && seat === g.turn && g.phase === 'play';
    const won = showLast && g.lastTrick.winner === seat;
    const away = session.tags?.[seat] === 'away';
    return h('div', { class: `ft-place ft-place--${PLACES[k]}${turn ? ' ft-place--turn' : ''}${won ? ' ht-slot--won' : ''}`, role: 'listitem', 'aria-current': turn ? 'true' : null, 'data-zone': seatZone(seat) },
      h('div', { class: 'ft-who' },
        h('span', { class: 'ft-who__name' }, nameOf(seat)),
        h('span', { class: 'ft-who__meta' }, away ? 'away' : h('span', {}, plural(g.scores[seat], 'point'), passing ? null : h('span', { 'data-count': `taken-${seat}` }, taken[seat] ? `+${taken[seat]} now` : '')))),
      h('div', { class: 'ft-slot' }, c ? cardNode(c) : h('span', { class: 'ft-slot__empty', 'aria-hidden': 'true' })));
  });
  const caption = note ?? (showLast
    ? `${nameOf(g.lastTrick.winner)} took it${g.lastTrick.points ? `, ${plural(g.lastTrick.points, 'point')}` : ''}.`
    : g.trickNo === 0 ? `Hand ${g.round}, pass: ${DIRECTION_WORD[g.direction]}. The 2 of clubs leads.` : `Trick ${g.trickNo + 1} of 13${g.broken ? ', hearts are broken' : ''}.`);
  return h('section', { class: `ft-felt ht-board${passing ? ' ft-felt--bare' : ''}${showLast ? ' ht-board--done' : ''}`, 'aria-label': 'The table', 'data-zone': 'deck' },
    h('div', { class: 'ft-places ht-trick', role: 'list', 'aria-label': 'Players' }, ...places),
    h('p', { class: `ft-note${showLast ? ' ft-note--big' : ''}`, 'aria-live': 'polite' }, `${caption}${session.mode === 'room' ? computersLine() : ''}`));
}

const computersLine = () => {
  if (session.mode === 'bot') return ` Computers: ${LEVEL_WORD[level()]}.`;
  // In a room some of the names are people, so say which are not.
  const names = session.names.filter((_, seat) => session.tags?.[seat] === 'computer');
  return names.length ? ` ${listNames(names)} ${names.length === 1 ? 'is a computer' : 'are computers'} (${LEVEL_WORD[session.view.level]}).` : '';
};

function menuBar() {
  const bar = h('div', { class: 'ht-bar' });
  if (session?.mode === 'room') return roomBar(bar);
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });
  return bar;
}

// One screen: the table, then your status, hand and button under your thumb.
function playScreen(table, status, hand, action) {
  return h('main', { class: 'screen ht-table ft-screen', id: 'main' },
    menuBar(),
    h('div', { class: 'ft-grid ft-grid--solo' },
      table,
      h('div', { class: 'ft-dock' },
        h('div', { class: 'ft-status' }, ...status),
        hand,
        h('div', { class: 'ht-actions' }, action))));
}

const statusLine = (hint) => (session.message
  ? h('p', { class: 'ht-message', role: 'alert' }, session.message)
  : h('p', { class: 'ht-hint', role: 'status' }, hint));

function tableScreen() {
  const g = session.game;
  const room = session.mode === 'room';
  const resting = room ? !myMove() : isBotTurn();
  const seat = session.mode === 'pass' ? actor() : 0;
  if (resting && !room) scheduleBot();
  if (g.phase === 'pass') return passScreen(seat, resting);

  const legal = resting ? [] : legalPlays(g, seat);
  const picked = session.selected[0];
  const canPlay = !resting && picked && legal.some((c) => c.id === picked);
  const hint = resting ? (room ? (g.turn ? waitingFor(g.turn) : 'Playing your card.') : session.lastMove || `${nameOf(g.turn)} is thinking.`)
    : canPlay ? 'Tap it again to play it.'
    : g.trickNo === 0 && !g.trick.length ? 'Tap the 2 of clubs to lead.'
    : 'Follow the suit led if you can.';
  const title = room ? roomHeading(resting ? (g.turn ? `${nameOf(g.turn)} is playing` : 'You played') : 'Your turn', !resting)
    : h('h1', { class: 'ht-h2 ht-turn' }, resting ? `${nameOf(g.turn)} is playing` : session.mode === 'pass' ? `${nameOf(g.turn)}, your turn` : 'Your turn');
  return playScreen(felt(seat), [title, statusLine(hint)],
    handFan(seat, { resting, pick: 1, legal }),
    btn('Play', () => dispatch({ type: 'play', id: picked }), 'primary', { disabled: canPlay ? null : true }));
}

// The pass: choose three cards for the player in the pass direction. Computers choose as soon as it is their turn.
function passScreen(seat, resting) {
  const g = session.game;
  const target = nameOf(passTarget(seat, g.direction));
  const ready = !resting && session.selected.length === 3;
  const left = 3 - session.selected.length;
  const room = session.mode === 'room';
  const hint = resting ? (room ? `Your cards are on their way to ${target}. ${waitingLine('to pass')}` : `${nameOf(g.turn)} is choosing three cards.`)
    : ready ? 'Ready. Press the button to pass them.'
    : `Choose ${plural(left, 'more card')}. High hearts and spades are good ones to lose.`;
  const title = room ? roomHeading(resting ? 'Cards passed' : `Pass three cards ${DIRECTION_WORD[g.direction]}`, !resting)
    : h('h1', { class: 'ht-h2 ht-turn' }, resting ? `${nameOf(g.turn)} is passing` : `Pass three cards ${DIRECTION_WORD[g.direction]}`);
  const note = `Hand ${g.round}, pass: ${DIRECTION_WORD[g.direction]}. ${session.mode === 'pass' ? `${nameOf(seat)} passes` : 'You pass'} to ${target}.`;
  return playScreen(felt(seat, { passing: true, note }), [title, statusLine(hint)],
    handFan(seat, { resting, pick: 3, legal: g.hands[seat] }),
    btn(`Pass to ${target}`, () => dispatch({ type: 'passCards', ids: session.selected.slice() }), 'primary', { disabled: ready ? null : true }));
}

function resultScreen() {
  const g = session.game;
  const over = g.phase === 'game-over';
  const last = g.last;
  const order = session.names.map((_, seat) => seat).sort((a, b) => g.scores[a] - g.scores[b] || a - b);
  const best = over ? g.winner : null;
  const rows = h('ol', { class: 'ht-scores' },
    ...order.map((seat) => h('li', { class: `ht-score${seat === best ? ' ht-score--win' : ''}` },
      h('span', { class: 'ht-score__name' }, nameOf(seat)),
      h('span', { class: 'ht-score__left' }, last.moon === seat ? 'Shot the moon: 0 this hand' : `${plural(last.gain[seat], 'point')} this hand${last.moon !== null ? ' (moon)' : ''}`),
      h('span', { class: 'ht-score__total' }, plural(g.scores[seat], 'point')))));
  const moonLine = last.moon !== null ? `${nameOf(last.moon)} took every heart and the Queen of Spades: shot the moon. The other three each add 26.` : null;
  const lowest = Math.min(...g.scores);
  const tie = !over && Math.max(...g.scores) >= TARGET;
  const room = session.mode === 'room';
  const beat = (seat) => (nameOf(seat) === 'You' ? 'You win' : `${nameOf(seat)} wins`);
  return h('main', { class: 'screen ht-result ft-result', id: 'main' },
    room ? roomBar(h('div', { class: 'ht-bar' })) : null,
    h('div', { class: 'ft-headline' },
      h('p', { class: 'ht-eyebrow' }, over ? `Game over after ${plural(g.round, 'hand')}` : `Hand ${g.round} over`),
    h('h1', { class: 'ht-h1' }, over ? `${beat(g.winner)} the game` : 'Scores so far'),
    moonLine ? h('p', { class: 'f-text' }, moonLine) : null,
    h('p', { class: 'f-text' }, over
      ? `The game ends when someone reaches ${TARGET}. ${nameOf(g.winner)} ${nameOf(g.winner) === 'You' ? 'have' : 'has'} the lowest score, ${plural(lowest, 'point')}.`
      : tie ? `Someone passed ${TARGET}, but the lowest score is tied, so one more hand is played.`
      : `Lowest score wins. The game ends when someone reaches ${TARGET}.`)),
    rows,
    room ? roomNext(over) : h('div', { class: 'ft-pin' }, over
      ? btn('New game', () => { saved.clear(); session = null; go('setup'); })
      : btn('Next hand', () => dispatch({ type: 'nextRound' }))));
}

// ---------- rooms ----------
// The room this phone still has a seat in, or null. Read here, so asking costs nothing (rooms/client.js writes it).
function savedRoom() {
  try { const s = JSON.parse(localStorage.getItem('hearts:room')); return s?.playerId ? s.code : null; } catch { return null; }
}

// start(table) opens a room, joins one or goes back into one.
let opening = false;
async function openRoom(start) {
  if (opening || online) return;
  opening = true;
  try {
    const mod = await import('./online.js');
    const table = mod.seatTable({
      key: 'hearts', gameName: 'Hearts', seats: 4,
      onScreen: (node) => {
        session = null;
        app.replaceChildren(h('main', { class: 'screen ht-room', id: 'main', tabindex: '-1' }, node));
      },
      onTable: drawRoom,
      onClosed: (note) => { online = null; session = null; homeNote = note; stack.reset(); show('home'); },
    });
    await table.ready;
    online = { ...mod, table };
    stack.push('room');
    await start(table);
  } catch (err) {
    console.error(err);
    homeNote = 'Rooms need an internet connection. Try again in a moment.';
    show('home');
  } finally { opening = false; }
}

// A new view from the room. The same screens draw it; what moved is worked out from the state before it.
function drawRoom(view, { refused, sent, newTurn }) {
  const v = view.game;
  const next = online.toLocal(v);
  const was = session?.mode === 'room' ? session : null;
  if (!was || was.view.table.round !== v.table.round) {
    session = freshSession(next, 'room', []);
    if (v.table.trickNo === 0 && !v.table.trick.length) session.motion = dealMotion();
  } else {
    const said = v.said;
    if (said && v.n === was.view.n + 1 && said.type === 'play') {
      const move = { type: 'play', id: said.id };
      // My own card moved when I tapped it, so only someone else's needs to fly in.
      if (!was.sent) session.motion = motionFor(was.game, next, move) || {};
      session.lastMove = describe({ ...was.game, turn: (said.seat - (v.seat ?? 0) + 4) % 4, trickNo: was.view.table.trickNo }, next, move);
    } else if (was.game.phase === 'pass' && next.phase === 'play' && next.received) {
      const got = next.received[0].map((c) => c.id);
      session.motion = { enter: (el) => (got.includes(el.dataset.id) ? seatZone((4 - PASS_FROM[next.direction]) % 4) : null) };
      session.lastMove = `You were passed ${next.received[0].map(cardName).join(', ')}.`;
    }
    if (!sent) session.game = next; // while a card is on its way, keep showing it on the table
  }
  Object.assign(session, online.toSeats(v, view.lobby.players), { view: v, sent, newTurn });
  if (refused) session.message = refused;
  const hand = new Set(session.game.hands[0].map((c) => c.id));
  session.selected = session.selected.filter((id) => hand.has(id));
  redrawRoom();
}
const PASS_FROM = { left: 1, right: 3, across: 2, hold: 0 };

// Other people's moves redraw the table while you look at your cards, so the card with keyboard focus keeps it.
function redrawRoom() {
  const at = document.activeElement?.closest?.('#app') && document.activeElement.dataset.id;
  draw();
  if (at) app.querySelector(`.ht-hand [data-id="${at}"]`)?.focus({ preventScroll: true });
}

function sendMove(move) {
  if (session.sent) return;
  const before = session.game;
  const after = online.predict(before, move);
  session.motion = motionFor(before, after, move) || {};
  Object.assign(session, { game: after, sent: true, message: '', selected: [], waiting: session.waiting.filter((s) => s !== 0) });
  const { type, ...fields } = move;
  online.table.send(type, fields);
  draw();
}

const listNames = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const waitingLine = (what) => {
  const names = session.waiting.filter((s) => s !== 0).map(nameOf);
  return names.length ? `Waiting for ${listNames(names)} ${what}.` : '';
};

// Who the table is waiting for, and what happens if their phone is away.
const waitingFor = (seat) => (session.tags[seat] === 'away' ? `${nameOf(seat)}’s phone is away. A computer plays for them if they are not back soon.` : `Waiting for ${nameOf(seat)}.`);

// "Your turn" is a filled band; anyone else's turn is a plain heading.
const roomHeading = (text, mine) => h('h1', { class: `ht-h1${mine ? ` st-turn${session.newTurn ? ' st-turn--new' : ''}` : ''}`, 'aria-live': 'polite' }, text);

function roomBar(bar) {
  mountMenu({ mount: bar, stack,
    config: { room: true, items: ['home', 'help'], hints: { home: 'Your seat is kept' },
      confirm: { home: { title: 'Go to the game’s home page?', body: 'Your seat is kept. A computer plays for you until you come back.', ok: 'Go home', cancel: 'Keep playing' } },
      extra: [{ id: 'room', label: 'Room and players', hint: 'The code, and who is here', all: true }, { id: 'leave', label: 'Leave game', all: true }] },
    ctx: () => ({ inProgress: session?.game.phase !== 'game-over', host: online?.table.isHost }),
    on: { home: () => online?.table.away(), leave: () => online?.table.leave(), room: () => settingsSheet({ title: 'Room and players', body: () => online.table.roomPanel(), stack }) } });
  bar.append(online.table.net);
  return bar;
}

// After a hand everyone taps Next hand; after a game the Host starts another with the same people.
function roomNext(over) {
  if (!over) {
    if (myMove()) return btn('Next hand', () => { session.waiting = session.waiting.filter((s) => s !== 0); online.table.send('ready'); draw(); });
    return h('p', { class: 'ht-hint', role: 'status' }, waitingLine('to be ready') || 'Dealing the next hand.');
  }
  const host = online.table.view.lobby.players.find((p) => p.host);
  if (!online.table.isHost) return h('p', { class: 'ht-hint', role: 'status' }, `${host?.name || 'The Host'} can start another game with the same people.`);
  return h('div', { class: 'ht-actions' }, btn('Play again', () => online.table.again()), btn('Back to the lobby', () => online.table.lobby(), 'secondary'));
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
// A room link opens straight into the room, and so does a reload in the middle of a game.
{
  const link = /[?&]room=|#join/.test(location.href);
  let paused = false;
  try { paused = !!sessionStorage.getItem('hearts:room-paused'); } catch { /* storage blocked */ }
  if (link || (savedRoom() && !paused)) openRoom((t) => { const code = link && online.codeFromLink(); return code ? t.join(code) : savedRoom() ? t.resume() : t.join(); });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
