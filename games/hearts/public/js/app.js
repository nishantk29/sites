// Hearts screens: home, setup (pass the phone or play the computer), the pass, the table, the curtain and the hand result.
// Rules live in engine.js; this file draws the state and sends moves. The curtain draws no cards, so no card id or face from a
// hand is on screen while the phone is passed.
import { homeHtml } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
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
const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const level = () => loadLevel('hearts');

// The game in progress: { game, mode, names, shownFor, selected: [ids], message, lastMove }. game is null on the home screen.
let session = null;
let botTimer = null;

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

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && session.game.phase !== 'game-over' });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };
const DIRECTION_WORD = { left: 'left', right: 'right', across: 'across', hold: 'no pass' };

function persist() {
  if (session) saved.save({ game: session.game, mode: session.mode, names: session.names });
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
  const card = before.hands[before.turn].find((c) => c.id === move.id);
  let text = `${who} played the ${cardName(card)}.`;
  if (after.lastTrick && after.trickNo > before.trickNo) {
    const t = after.lastTrick;
    text += ` ${nameOf(t.winner)} took the trick${t.points ? ` and ${plural(t.points, 'point')}` : ''}.`;
  }
  return text;
}

function dispatch(move) {
  if (!session) return;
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
  const shown = session.mode === 'bot' && before.turn === 0;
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
    const rec = resume && saved.load();
    const at = rec && rec.game && rec.names ? `Hand ${rec.game.round}: ${rec.names.map((n, i) => `${esc(n)} ${rec.game.scores[i]}`).join(', ')}.` : 'Pick up where you left off.';
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Hearts',
      tagline: 'Four players try to take as few hearts as they can, and nobody wants the queen of spades.',
      emblem: emblem('hearts'),
      facts: ['4 players', 'Solo or pass the phone', `Ends at ${TARGET}`],
      steps: [{ icon: 'steal', text: 'Pass three cards' }, { icon: 'trick', text: 'Follow suit, win tricks' }, { icon: 'avoid', text: 'Fewest points wins' }],
      primary: resume ? { label: 'Resume game', act: 'resume', detail: at } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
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
    const paintModes = () => {
      modeRow.replaceChildren(
        btn('Play the computer', () => { mode = 'bot'; paintModes(); drawNames(); }, mode === 'bot' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'bot' }),
        btn('Pass the phone', () => { mode = 'pass'; paintModes(); drawNames(); }, mode === 'pass' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'pass' }),
      );
    };
    paintModes();
    drawNames();
    return h('main', { class: 'screen', id: 'main' },
      h('h1', { class: 'ht-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, last ? 'Set up as last time. Change anything, or deal.' : 'Hearts is for four: you and three computers, or four people passing one phone.'),
      modeRow,
      h('details', { class: 'f-more' }, h('summary', {}, 'Names (optional)'), names),
      levelBox(),
      btn('Deal the cards', deal));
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
  return h('main', { class: 'screen ht-curtain', id: 'main' },
    h('div', { class: 'ht-curtain__panel' },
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
  return node;
}

// Place the fan from the box's real width, on load and on every resize, so each card's exposed strip stays 44px or more
// (wrapping onto more rows rather than squeezing). A lifted (selected) card must clear the row above it.
const ROW_GAP = 24;
function placeFan(box, nodes) {
  const width = box.clientWidth;
  if (!width) return;
  const cw = parseFloat(getComputedStyle(box).getPropertyValue('--ht-cw')) || 72;
  const layout = fanLayout({ count: nodes.length, width, cardWidth: cw, rowGap: ROW_GAP });
  box.style.height = `${layout.height}px`;
  nodes.forEach((node, i) => {
    const p = layout.positions[i];
    Object.assign(node.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${layout.cardWidth}px`, height: `${layout.cardHeight}px`, zIndex: String(i + 1) });
  });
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
  new ResizeObserver(() => placeFan(box, nodes)).observe(box);
  queueMicrotask(() => placeFan(box, nodes));
  return box;
}

// The trick on the table: one slot per seat, in seat order. Between tricks the last trick stays up, dimmed, with who took it.
function board() {
  const g = session.game;
  const v = publicView(g);
  const showLast = !g.trick.length && g.lastTrick && g.phase === 'play';
  const plays = showLast ? g.lastTrick.plays : g.trick;
  const bySeat = new Map(plays.map((p) => [p.seat, p.card]));
  const slots = session.names.map((name, seat) => {
    const c = bySeat.get(seat);
    return h('div', { class: `ht-slot${showLast && g.lastTrick.winner === seat ? ' ht-slot--won' : ''}` },
      c ? cardNode(c) : h('div', { class: 'ht-slot__empty', 'aria-hidden': 'true' }, ''),
      h('span', { class: `ht-slot__who${seat === g.turn && g.phase === 'play' ? ' ht-slot__who--turn' : ''}`, 'data-zone': seatZone(seat) },
        h('strong', {}, name), h('span', {}, `${g.scores[seat]} pts`), h('span', { 'data-count': `taken-${seat}` }, `+${v.taken[seat]} now`)));
  });
  const caption = showLast
    ? `Last trick: ${nameOf(g.lastTrick.winner)} took it${g.lastTrick.points ? `, ${plural(g.lastTrick.points, 'point')}` : ''}.`
    : g.trickNo === 0 && !g.trick.length ? 'The 2 of clubs leads the first trick.' : `Trick ${g.trickNo + 1} of 13.`;
  const broken = g.broken ? 'Hearts are broken.' : 'Hearts are not broken yet.';
  return h('div', { class: `ht-board${showLast ? ' ht-board--done' : ''}`, 'aria-label': 'The trick' },
    h('div', { class: 'ht-trick', 'data-zone': 'deck' }, ...slots),
    h('p', { class: 'ht-facts', 'aria-live': 'polite' }, `${caption} ${broken} Hand ${g.round}, pass: ${DIRECTION_WORD[g.direction]}.${session.mode === 'bot' ? ` Computers: ${LEVEL_WORD[level()]}.` : ''}`));
}

function menuBar() {
  const bar = h('div', { class: 'ht-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });
  return bar;
}

function tableScreen() {
  const g = session.game;
  const resting = isBotTurn();
  const seat = session.mode === 'pass' ? actor() : 0;
  if (resting) scheduleBot();
  if (g.phase === 'pass') return passScreen(seat, resting);

  const legal = resting ? [] : legalPlays(g, seat);
  const picked = session.selected[0];
  const canPlay = !resting && picked && legal.some((c) => c.id === picked);
  const hint = resting ? `${nameOf(g.turn)} is thinking.`
    : canPlay ? 'Press Play, or tap another card.'
    : g.trickNo === 0 && !g.trick.length ? 'Tap the 2 of clubs to lead.'
    : 'Tap a highlighted card. Follow the suit led if you can.';
  const actions = h('div', { class: 'ht-actions' }, btn('Play', () => dispatch({ type: 'play', id: picked }), 'primary', { disabled: canPlay ? null : true }));

  return h('main', { class: 'screen ht-table', id: 'main' },
    menuBar(),
    h('div', { class: 'ht-layout' },
      h('section', { class: 'ht-centre', 'aria-label': 'The table' },
        h('h1', { class: 'ht-h1' }, resting ? `${nameOf(g.turn)} is playing` : `${nameOf(g.turn)} to play`),
        session.lastMove ? h('p', { class: 'ht-last', role: 'status' }, session.lastMove) : null,
        board()),
      h('section', { class: 'ht-mine' },
        h('h2', { class: 'ht-h2' }, `${nameOf(seat)}, your hand (${g.hands[seat].length})`),
        handFan(seat, { resting, pick: 1, legal }),
        session.message ? h('p', { class: 'ht-message', role: 'alert' }, session.message) : h('p', { class: 'ht-hint', role: 'status' }, hint),
        actions)));
}

// The pass: choose three cards for the player in the pass direction. Computers choose as soon as it is their turn.
function passScreen(seat, resting) {
  const g = session.game;
  const target = nameOf(passTarget(seat, g.direction));
  const ready = !resting && session.selected.length === 3;
  const left = 3 - session.selected.length;
  const hint = resting ? `${nameOf(g.turn)} is choosing three cards.`
    : ready ? `Press Pass to give these three to ${target}.`
    : `Choose ${plural(left, 'more card')} to pass. Tap a card again to take it back.`;
  return h('main', { class: 'screen ht-table', id: 'main' },
    menuBar(),
    h('div', { class: 'ht-layout' },
      h('section', { class: 'ht-centre', 'aria-label': 'The pass' },
        h('p', { class: 'ht-eyebrow', 'data-zone': 'deck' }, `Hand ${g.round}`),
        h('h1', { class: 'ht-h1' }, resting ? `${nameOf(g.turn)} is passing` : `Pass three cards ${DIRECTION_WORD[g.direction]}`),
        h('p', { class: 'f-text' }, `${session.mode === 'bot' ? 'You pass' : `${nameOf(seat)} passes`} to ${target}. Keep the low cards and send away the Queen of Spades, high spades and high hearts.`),
        session.lastMove ? h('p', { class: 'ht-last', role: 'status' }, session.lastMove) : null,
        h('p', { class: 'ht-facts' }, `Scores: ${session.names.map((n, i) => `${n} ${g.scores[i]}`).join(', ')}.`)),
      h('section', { class: 'ht-mine' },
        h('h2', { class: 'ht-h2' }, `${nameOf(seat)}, your hand (${g.hands[seat].length})`),
        handFan(seat, { resting, pick: 3, legal: g.hands[seat] }),
        session.message ? h('p', { class: 'ht-message', role: 'alert' }, session.message) : h('p', { class: 'ht-hint', role: 'status' }, hint),
        h('div', { class: 'ht-actions' }, btn(`Pass to ${target}`, () => dispatch({ type: 'passCards', ids: session.selected.slice() }), 'primary', { disabled: ready ? null : true })))));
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
  return h('main', { class: 'screen ht-result', id: 'main' },
    h('p', { class: 'ht-eyebrow' }, over ? `Game over after ${plural(g.round, 'hand')}` : `Hand ${g.round} over`),
    h('h1', { class: 'ht-h1' }, over ? `${nameOf(g.winner)} wins the game` : 'Scores so far'),
    moonLine ? h('p', { class: 'f-text' }, moonLine) : null,
    h('p', { class: 'f-text' }, over
      ? `The game ends when someone reaches ${TARGET}. ${nameOf(g.winner)} has the lowest score, ${plural(lowest, 'point')}.`
      : tie ? `Someone passed ${TARGET}, but the lowest score is tied, so one more hand is played.`
      : `Lowest score wins. The game ends when someone reaches ${TARGET}.`),
    rows,
    over
      ? btn('New game', () => { saved.clear(); session = null; go('setup'); })
      : btn('Next hand', () => dispatch({ type: 'nextRound' })));
}

// ---------- routing ----------

function show(name) {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  const build = name === 'table' && session ? screens.table : screens[name] ?? screens.home;
  const hints = session?.motion || null; // only a move animates
  if (session) session.motion = null;
  const snap = snapshot(app);
  app.replaceChildren(build());
  const main = app.querySelector('main');
  if (main) main.setAttribute('tabindex', '-1');
  play(app, snap, hints);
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
