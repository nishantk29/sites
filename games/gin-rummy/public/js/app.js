// Gin Rummy screens: home, setup, the table, the curtain, the showdown (knock, layoff) and the hand and game score. Rules and the
// computer player live in engine.js; this file draws the state and sends moves. The curtain draws no cards, so no hand is on
// screen while the phone is passed.
import { homeHtml, startMascot } from './home.js';
import { emblem } from './emblem.js';
import { chooseMoveAsync, GAME_KEY } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, lastSetup, enterStarts } from './play.js';
import { fanLayout, SUIT_GLYPH, cardName } from './card-table/index.js';
import {
  newGame, apply, botMove, bestMelds, bestDiscard, discardChoices, layoffOptions, InvalidMove, sum,
  TARGET, KNOCK_MAX, GIN_BONUS, UNDERCUT_BONUS, LINE_BONUS,
} from './engine.js';
import { snapshot, play, dealDelays, STAGGER } from './card-table/motion.js';
import { dress, arcHand, lifted, lift } from './card-table/faces.js';

const app = document.getElementById('app');
// Player-typed names go into the home's HTML, so they are escaped.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const saved = savedGame({ key: 'gin-rummy', version: 1 });

// The game in progress: { game, humans, names, shownFor, viewer, selected, message, lastMove }. null on the home screen.
let session = null;
let botTimer = null;
let botTicket = 0;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const isRed = (suit) => suit === 'hearts' || suit === 'diamonds';
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} gr-btn`, onclick, ...extra }, label);

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && !session.game.final });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

const MODES = {
  solo: { label: 'You and the computer', humans: [true, false], names: ['You', 'Computer'], note: 'You play the computer. It looks only at its own cards and the discard pile.' },
  two: { label: 'Two players', humans: [true, true], names: ['Player 1', 'Player 2'], note: 'Pass the phone between turns. A curtain hides the cards until the right player lifts it.' },
};

const humanCount = () => session.humans.filter(Boolean).length;
const solo = () => humanCount() === 1;
const youName = (seat) => (solo() && seat === 0 ? 'You' : session.names[seat]);
const poss = (seat) => (solo() && seat === 0 ? 'Your' : `${session.names[seat]}'s`);

function persist() {
  if (session) saved.save({ game: session.game, humans: session.humans, names: session.names, viewer: session.viewer, lastMove: session.lastMove });
}

function fresh(game, humans, names, extra = {}) {
  return { game, humans, names, shownFor: null, viewer: humans.indexOf(true), selected: null, message: '', lastMove: '', ...extra };
}

function startGame(mode, names) {
  saved.clear();
  const m = MODES[mode];
  session = fresh(newGame({ names, seed: `${Date.now()}`, dealer: 1 }), m.humans.slice(), names);
  session.motion = dealMotion();
  persist();
  go('table');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = fresh(rec.game, rec.humans, rec.names, { viewer: rec.viewer ?? rec.humans.indexOf(true), lastMove: rec.lastMove || '' });
  go('table');
}

function said(g, move) {
  const who = youName(g.turn);
  const you = solo() && g.turn === 0;
  switch (move.type) {
    case 'take': return `${who} ${you ? 'took' : 'took'} the ${cardName(g.upcard)}.`;
    case 'pass': return `${who} passed on the first card.`;
    case 'draw': return move.from === 'stock' ? `${who} ${you ? 'drew' : 'drew'} from the stock.` : `${who} took the ${cardName(g.discard.at(-1))}.`;
    case 'discard': return `${who} discarded the ${cardName(g.hands[g.turn].find((c) => c.id === move.id))}.`;
    case 'knock': return `${who} ${you ? 'knocked' : 'knocked'}.`;
    default: return '';
  }
}

function dispatch(move) {
  if (!session) return;
  const g = session.game;
  try {
    const text = said(g, move);
    const next = apply(g, move);
    session.game = next;
    session.motion = motionFor(g, next, move) || {};
    if (text) session.lastMove = text;
    if (move.type === 'nextHand') session.lastMove = '';
    session.message = '';
    session.selected = null;
    if (move.type !== 'layoff' && move.type !== 'done') session.shownFor = null;
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.message = err.message;
  }
  persist();
  draw();
}

const live = () => ['offer', 'draw', 'discard', 'layoff'].includes(session.game.phase);
const actor = () => session.game.turn;
const isHuman = (seat) => session.humans[seat];
const isBotTurn = () => live() && !isHuman(actor());
const needsCurtain = () => live() && !solo() && isHuman(actor()) && session.shownFor !== actor();
const handSeat = () => (solo() ? session.humans.indexOf(true) : session.shownFor);

// Computer level: three buttons on the setup screen (home holds no settings), remembered for next time.
const LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
function paintLevels(box) {
  const now = loadLevel(GAME_KEY);
  box.replaceChildren(
    h('p', { class: 'f-text gr-level__label', id: 'level-label' }, 'Computer level'),
    h('div', { class: 'gr-level__row', role: 'group', 'aria-labelledby': 'level-label' },
      ...LEVELS.map((l) => btn(LEVEL_NAMES[l], () => { saveLevel(GAME_KEY, l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
}
const levelBox = () => { const box = h('div', { class: 'gr-level' }); paintLevels(box); return box; };

// ---------- screens ----------

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const rec = resume && saved.load();
    const at = rec && rec.game && rec.names ? `Deal ${rec.game.deals}: ${esc(rec.names[0])} ${rec.game.scores[0]}, ${esc(rec.names[1])} ${rec.game.scores[1]}.` : 'Pick up where you left off.';
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Gin Rummy',
      tagline: 'A two-player rummy game: build runs and sets, then knock when your leftover cards add up to 10 or less.',
      emblem: emblem('gin-rummy'),
      facts: ['2 players', 'Solo or pass the phone', `First to ${TARGET}`],
      steps: [{ icon: 'draw', text: 'Draw from the stock or the discard' }, { icon: 'meld', text: 'Build runs and sets' }, { icon: 'knock', text: `Knock at ${KNOCK_MAX} or less` }],
      primary: resume ? { label: 'Resume game', act: 'resume', detail: at } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    // Opens as last time (mode and names), so a returning player goes Start, Deal: two taps to the table.
    const setups = lastSetup('gin-rummy');
    const last = setups.load();
    let mode = last && MODES[last.mode] ? last.mode : 'solo';
    const names = h('div', { class: 'gr-names' });
    const note = h('p', { class: 'f-text gr-note' });
    const modeRow = h('div', { class: 'gr-modes', role: 'group', 'aria-label': 'Who is playing' });
    const inputs = [];
    const levels = levelBox();
    const paint = () => {
      levels.hidden = MODES[mode].humans.every(Boolean); // only people are playing: no computer to set
      modeRow.replaceChildren(...Object.entries(MODES).map(([key, m]) => btn(m.label, () => { mode = key; paint(); }, 'secondary', { 'aria-pressed': String(mode === key) })));
      note.textContent = MODES[mode].note;
      names.replaceChildren();
      inputs.length = 0;
      if (mode === 'solo') return;
      MODES[mode].humans.forEach((_, seat) => {
        const input = h('input', { class: 'gr-input', type: 'text', maxlength: 14, value: (last?.mode === mode && last.names?.[seat]) || MODES[mode].names[seat], 'aria-label': `Name for player ${seat + 1}`, autocomplete: 'off', enterkeyhint: 'go', 'data-seat': seat });
        inputs.push(input);
        names.append(h('label', { class: 'gr-field' }, h('span', { class: 'f-text' }, `Player ${seat + 1}`), input));
      });
      enterStarts(inputs, deal);
    };
    const deal = () => {
      const list = MODES[mode].names.slice();
      inputs.forEach((i) => { list[Number(i.dataset.seat)] = i.value.trim() || list[Number(i.dataset.seat)]; });
      setups.save({ mode, names: list });
      startGame(mode, list);
    };
    paint();
    return h('main', { class: 'screen gr-setup ft-setup', id: 'main' },
      h('h1', { class: 'gr-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, last ? 'Set up as last time. Change anything, or deal.' : `Ten cards each. First to ${TARGET} points wins the game.`),
      modeRow, note, names,
      levels,
      h('div', { class: 'ft-pin' }, btn('Deal the cards', deal)));
  },

  table: () => {
    const g = session.game;
    if (g.phase === 'hand-over') return scoreScreen();
    if (needsCurtain()) return curtainScreen(actor());
    return tableScreen();
  },
};

function curtainScreen(seat) {
  const name = session.names[seat];
  return h('main', { class: 'screen gr-curtain ft-curtain', id: 'main' },
    h('div', { class: 'gr-curtain__panel' },
      h('div', { class: 'ft-curtain__cards', 'aria-hidden': 'true' }, ...[0, 1, 2].map(() => h('div', { class: 'ct-card ct-card--back ct-card--static' }))),
      h('p', { class: 'gr-cap' }, 'Pass the phone'),
      h('h1', { class: 'gr-h1' }, `Hand to ${name}`),
      h('p', { class: 'f-text' }, 'Your opponent looks away. Your cards show once you lift the curtain.'),
      session.lastMove ? h('p', { class: 'gr-last', role: 'status' }, session.lastMove) : null,
      btn(`I am ${name}, show my cards`, () => { session.shownFor = seat; session.viewer = seat; draw(); })));
}

function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  const g = session.game;
  const wait = calm() ? 80 : g.phase === 'layoff' ? 500 : g.phase === 'discard' ? 900 : 800;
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
  }, 20);
}

// ---------- motion ----------
// What each move looks like (packages/card-table/motion.js): your own cards glide by id; the computer's draws and discards
// fly from and to its seat in the strip, and a face-down card goes from the stock to it. Only moves animate: a tap that
// selects a card, a resume or a lifted curtain gets no hints.
const seatZone = (seat) => `seat-${seat}`;
const added = (a, b) => b.filter((c) => !a.some((x) => x.id === c.id)).map((c) => c.id);

function dealMotion() {
  const other = 1 - (handSeat() ?? 0);
  const n = 10;
  return {
    deal: true,
    enter: (el) => (el.closest('.gr-hand') ? 'stock' : null),
    ghosts: dealDelays(n).map((d) => ({ from: 'stock', to: seatZone(other), delay: d + Math.round(STAGGER / 2) })),
  };
}

function motionFor(before, after, move) {
  if (move.type === 'nextHand') return after.phase === 'hand-over' ? null : dealMotion();
  const seat = before.turn;
  const shown = seat === handSeat();
  if (move.type === 'draw' && move.from === 'stock') {
    if (!shown) return { ghosts: [{ from: 'stock', to: seatZone(seat) }] };
    const got = added(before.hands[seat], after.hands[seat]);
    return { enter: (el) => (got.includes(el.dataset.id) && el.closest('.gr-hand') ? 'stock' : null) };
  }
  if (!shown && (move.type === 'take' || (move.type === 'draw' && move.from === 'discard'))) {
    const got = added(before.hands[seat], after.hands[seat]);
    return { leave: (id) => (got.includes(id) ? seatZone(seat) : null) };
  }
  if (!shown && move.type === 'discard') return { enter: (el) => (el.dataset.id === move.id ? seatZone(seat) : null) };
  return null;
}

// ---------- cards ----------

function cardNode(card, { selected = false, tint = false, onTap = null, extra = '' } = {}) {
  const node = h(onTap ? 'button' : 'div', {
    ...(onTap ? { type: 'button', onclick: () => onTap(card.id), 'aria-pressed': selected ? 'true' : 'false' } : { role: 'img' }),
    class: `ct-card gr-card${isRed(card.suit) ? ' ct-card--red' : ''}${selected ? ' ct-card--selected' : ''}${tint ? ' gr-card--meld' : ''}${onTap ? '' : ' ct-card--static'}${extra}`,
    'data-id': card.id,
    'aria-label': cardName(card),
  });
  const corner = (cls) => h('span', { class: `ct-card__corner ${cls}`, 'aria-hidden': 'true' },
    h('span', { class: 'ct-card__rank' }, card.rank), h('span', { class: 'ct-card__suit' }, SUIT_GLYPH[card.suit]));
  node.append(corner('ct-card__corner--top'), h('span', { class: 'gr-pip', 'aria-hidden': 'true' }, SUIT_GLYPH[card.suit]), corner('ct-card__corner--bottom'));
  return dress(node, card);
}

const backNode = (extra = '', attrs = {}) => h('div', { class: `ct-card ct-card--back ct-card--static gr-card gr-back${extra}`, role: 'img', 'aria-label': 'Face-down card', ...attrs });

const ROW_GAP = 16; // a lifted (selected) card must clear the row above it
function placeFan(box, nodes) {
  const width = box.clientWidth;
  if (!width) return;
  const cw = parseFloat(getComputedStyle(box).getPropertyValue('--gr-cw')) || 72;
  const gap = parseFloat(getComputedStyle(box).getPropertyValue('--ct-gap'));
  const layout = fanLayout({ count: nodes.length, width, cardWidth: cw, rowGap: Number.isNaN(gap) ? ROW_GAP : gap });
  box.style.height = `${layout.height}px`;
  nodes.forEach((node, i) => {
    const p = layout.positions[i];
    const row = layout.positions.filter((q) => q.y === p.y);
    const inset = (width - (row.at(-1).x - row[0].x + layout.cardWidth)) / 2 - row[0].x;
    Object.assign(node.style, { left: `${p.x + inset}px`, top: `${p.y}px`, width: `${layout.cardWidth}px`, height: `${layout.cardHeight}px`, zIndex: String(i + 1) });
  });
  arcHand(box, nodes, layout);
}

// The hand, melds first and then the loose cards. Cards in a meld are tinted so you can see what you have.
function arranged(cards) {
  const m = bestMelds(cards);
  const meldIds = new Set(m.melds.flat().map((c) => c.id));
  return { order: [...m.melds.flat(), ...m.deadwood], meldIds, m };
}

function handFan(seat, pickable) {
  const g = session.game;
  const { order, meldIds } = arranged(g.hands[seat]);
  const box = h('div', { class: 'gr-hand ct-hand', role: 'group', 'aria-label': 'Your hand' });
  const nodes = order.map((card) => cardNode(card, {
    selected: session.selected === card.id,
    tint: meldIds.has(card.id),
    onTap: pickable && card.id !== g.from ? (id) => {
      if (session.selected === id) return dispatch({ type: 'discard', id });
      session.selected = id;
      session.message = '';
      draw();
    } : null,
  }));
  box.append(...nodes);
  new ResizeObserver(() => placeFan(box, nodes)).observe(box);
  queueMicrotask(() => placeFan(box, nodes));
  return box;
}

const miniRow = (cards, { tint = false, pickable = false } = {}) => cards.map((card) => cardNode(card, {
  extra: ' gr-mini', tint,
  selected: pickable && session.selected === card.id,
  onTap: pickable ? (id) => { session.selected = session.selected === id ? null : id; draw(); } : null,
}));

// ---------- the table ----------

// A player at the table: name, cards and points. Whose turn it is gets the accent.
function who(seat, shown) {
  const g = session.game;
  const turn = live() && seat === g.turn;
  return h('div', { class: `ft-place${turn ? ' ft-place--turn' : ''}`, 'aria-current': turn ? 'true' : null, 'data-zone': seatZone(seat) },
    h('div', { class: 'ft-who' },
      h('span', { class: 'ft-who__name' }, youName(seat)),
      h('span', { class: 'ft-who__meta' }, `${shown ? '' : `${plural(g.hands[seat].length, 'card')}, `}${plural(g.scores[seat], 'point')}${g.dealer === seat ? ', deals' : ''}`)));
}

function scoreboard() {
  const g = session.game;
  return h('section', { class: 'gr-board ft-score', 'aria-label': 'Score' },
    h('p', { class: 'gr-cap' }, `Deal ${g.deals}. First to ${TARGET} points. Knock with ${KNOCK_MAX} or less deadwood.`),
    h('ul', { class: 'gr-teams' }, ...[0, 1].map((s) => h('li', { class: 'gr-team' },
      h('span', { class: 'gr-team__name' }, session.names[s]),
      h('span', { class: 'gr-team__score', 'data-count': `score-${s}` }, String(g.scores[s])),
      h('span', { class: 'gr-team__meta' }, `${plural(g.handsWon[s], 'hand')} won`)))));
}

function pileArea(mine) {
  const g = session.game;
  const top = g.phase === 'offer' ? g.upcard : g.discard[g.discard.length - 1];
  const canDraw = mine && g.phase === 'draw';
  const canTake = canDraw && !g.stockOnly && top;
  const stockCol = h('div', { class: 'gr-pile' },
    backNode('', { 'data-zone': 'stock' }),
    h('p', { class: 'gr-cap' }, `Stock, ${g.stock.length} left`),
    canDraw ? btn('Draw from stock', () => dispatch({ type: 'draw', from: 'stock' }), 'primary') : null);
  let discardCol;
  if (g.phase === 'offer') {
    discardCol = h('div', { class: 'gr-pile' }, cardNode(top, { extra: ' gr-pilecard' }), h('p', { class: 'gr-cap' }, 'The first card'),
      mine ? btn(`Take the ${top.rank}${SUIT_GLYPH[top.suit]}`, () => dispatch({ type: 'take' }), 'primary') : null,
      mine ? btn('Pass', () => dispatch({ type: 'pass' }), 'secondary') : null);
    // No stock on show during the offer, so the deal comes from the pile itself.
    return h('div', { class: 'gr-piles gr-piles--one', role: 'group', 'aria-label': 'The piles', 'data-zone': 'stock' }, discardCol);
  }
  discardCol = h('div', { class: 'gr-pile' },
    top ? cardNode(top, { extra: ' gr-pilecard' }) : h('span', { class: 'gr-slot__empty', 'aria-hidden': 'true' }),
    h('p', { class: 'gr-cap' }, 'Discard pile'),
    canTake ? btn(`Take the ${top.rank}${SUIT_GLYPH[top.suit]}`, () => dispatch({ type: 'draw', from: 'discard' }), 'secondary') : null);
  return h('div', { class: 'gr-piles', role: 'group', 'aria-label': 'The piles' }, stockCol, discardCol);
}

function tableScreen() {
  const g = session.game;
  const seat = handSeat();
  const mine = live() && isHuman(actor()) && (solo() || session.shownFor === actor());
  if (g.phase === 'layoff') return layoffScreen(mine);
  if (isBotTurn()) scheduleBot();

  const bar = h('div', { class: 'gr-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });

  const turnText = mine
    ? ({ offer: 'Take the first card?', draw: 'Draw a card', discard: 'Discard or knock' }[g.phase])
    : `${youName(g.turn)} ${g.phase === 'offer' ? 'is deciding' : g.phase === 'draw' ? 'is drawing' : 'is playing'}`;
  const showHand = seat != null && (solo() || session.shownFor === seat);
  let info = null;
  let actions = null;
  if (showHand) {
    const { m } = arranged(g.hands[seat]);
    const choices = g.phase === 'discard' && mine ? discardChoices(g, seat) : [];
    const pick = session.selected ? choices.find((c) => c.card.id === session.selected) : null;
    const hasHand = g.hands[seat].length === 11 && mine;
    info = pick
      ? `Discard the ${cardName(pick.card)} and you keep ${pick.deadwood} deadwood.${pick.deadwood <= KNOCK_MAX ? (pick.deadwood === 0 ? ' That is gin.' : ' You can knock.') : ''}`
      : hasHand ? `Tap a card to throw away, then tap it again. Tinted cards are melds.` : `Deadwood ${m.total}. Tinted cards are melds.`;
    if (mine && g.phase === 'discard') {
      const canKnock = pick && pick.deadwood <= KNOCK_MAX;
      actions = h('div', { class: 'gr-actions' },
        btn('Discard', () => dispatch({ type: 'discard', id: session.selected }), 'primary', { disabled: pick ? null : true }),
        btn(pick && pick.deadwood === 0 ? 'Go gin' : 'Knock', () => dispatch({ type: 'knock', id: session.selected }), 'secondary', { disabled: canKnock ? null : true }),
        btn('Hint', () => {
          const best = bestDiscard(g, seat);
          session.selected = best.card.id;
          session.message = `Hint: discard the ${cardName(best.card)}. You keep ${best.deadwood} deadwood${best.deadwood <= KNOCK_MAX ? ', so you can knock' : ''}.`;
          draw();
        }, 'secondary'));
    }
  }

  // Your own place is at the bottom of the table; the other player sits across.
  const near = showHand ? seat : g.turn;
  return h('main', { class: 'screen gr-table ft-screen', id: 'main' },
    bar,
    h('div', { class: 'ft-grid' },
      scoreboard(),
      h('section', { class: 'ft-felt', 'aria-label': 'The table' },
        who(1 - near, false),
        pileArea(mine),
        h('p', { class: 'ft-note', role: 'status' }, session.lastMove || (solo() ? `Computer level: ${LEVEL_NAMES[loadLevel(GAME_KEY)]}` : '')),
        who(near, showHand)),
      h('div', { class: 'ft-dock' },
        h('div', { class: 'ft-status' },
          h('h1', { class: 'gr-h2 gr-turn' }, turnText),
          showHand && session.message ? h('p', { class: 'gr-message', role: 'status' }, session.message) : null,
          showHand && !session.message ? h('p', { class: 'gr-cap', role: 'status' }, info) : null),
        showHand ? handFan(seat, mine && g.phase === 'discard') : null,
        actions)));
}

// ---------- the showdown: knock, layoff, and the score ----------

const handName = (r) => (r.kind === 'gin' ? 'went gin' : 'knocked');

function meldGroup(meld, label, { target = null } = {}) {
  return h('div', { class: 'gr-meld', role: 'group', 'aria-label': label },
    h('div', { class: 'gr-row' }, ...miniRow(meld, { tint: true })),
    target);
}

// Both hands laid out: melds, then loose cards. view carries knocker, melds, deadwood, defMelds, defDead and laid.
function pane(view, seat, { role, interactive = false }) {
  const knocker = seat === view.knocker;
  const melds = knocker ? view.melds : view.defMelds;
  const dead = knocker ? view.deadwood : view.defDead;
  const g = session.game;
  const opts = interactive && !knocker ? new Map(layoffOptions(g).map((o) => [o.card.id, o.melds])) : null;
  return h('section', { class: 'gr-pane', 'aria-label': `${session.names[seat]}'s cards` },
    h('h2', { class: 'gr-h2' }, `${youName(seat)}${role ? `, ${role}` : ''}`),
    melds.length ? h('div', { class: 'gr-melds' }, ...melds.map((m, i) => {
      const sel = session.selected;
      const can = interactive && knocker && sel && (layoffOptions(g).find((o) => o.card.id === sel)?.melds || []).includes(i);
      return meldGroup(m, `Meld ${i + 1}`, { target: can ? btn(`Add the ${sel.slice(0, -1)}`, () => dispatch({ type: 'layoff', id: sel, meld: i }), 'secondary', { class: 'f-btn f-btn--secondary gr-btn gr-add' }) : null });
    })) : h('p', { class: 'gr-cap' }, 'No melds.'),
    dead.length ? h('div', { class: 'gr-dead' },
      h('p', { class: 'gr-cap' }, `Deadwood ${sum(dead)}`),
      h('div', { class: 'gr-row' }, ...miniRow(dead, { pickable: !!opts && dead.some((c) => opts.has(c.id)) ? true : false }))) : h('p', { class: 'gr-cap' }, 'No deadwood.'),
    !knocker && view.laid.length ? h('p', { class: 'gr-cap' }, `Laid off: ${view.laid.map((c) => `${c.rank}${SUIT_GLYPH[c.suit]}`).join(' ')}`) : null);
}

function layoffScreen(mine) {
  const g = session.game;
  const lo = g.layoff;
  if (!mine) scheduleBot();
  const options = layoffOptions(g);
  const sel = session.selected;
  const bar = h('div', { class: 'gr-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });
  const def = g.turn;
  const view = lo;
  // selectable deadwood: only cards that fit somewhere
  const fits = new Set(options.map((o) => o.card.id));
  const pickable = mine && fits.size > 0;
  const kp = pane(view, lo.knocker, { role: 'knocked', interactive: mine });
  const dp = h('section', { class: 'gr-pane', 'aria-label': `${session.names[def]}'s cards` },
    h('h2', { class: 'gr-h2' }, `${youName(def)}, defending`),
    lo.defMelds.length ? h('div', { class: 'gr-melds' }, ...lo.defMelds.map((m, i) => meldGroup(m, `Meld ${i + 1}`))) : h('p', { class: 'gr-cap' }, 'No melds.'),
    lo.defDead.length ? h('div', { class: 'gr-dead' }, h('p', { class: 'gr-cap' }, `Deadwood ${sum(lo.defDead)}`),
      h('div', { class: 'gr-row' }, ...lo.defDead.map((card) => cardNode(card, {
        extra: ' gr-mini', selected: sel === card.id,
        onTap: pickable && fits.has(card.id) ? (id) => { session.selected = sel === id ? null : id; draw(); } : null,
      })))) : h('p', { class: 'gr-cap' }, 'No deadwood.'),
    lo.laid.length ? h('p', { class: 'gr-cap' }, `Laid off: ${lo.laid.map((c) => `${c.rank}${SUIT_GLYPH[c.suit]}`).join(' ')}`) : null);
  return h('main', { class: 'screen gr-show', id: 'main' },
    bar,
    h('p', { class: 'gr-cap' }, `${youName(lo.knocker)} knocked with ${sum(lo.deadwood)} deadwood`),
    h('h1', { class: 'gr-h1' }, mine ? 'Lay off your loose cards' : `${youName(def)} is laying off`),
    mine ? h('p', { class: 'f-text' }, options.length ? 'A loose card that fits the other player\'s melds can be added to them, which lowers your deadwood. Tap a card, then the meld.' : 'None of your loose cards fit the melds.') : null,
    h('div', { class: 'gr-panes' }, kp, dp),
    mine ? h('div', { class: 'gr-actions ft-pin' },
      btn('Done', () => dispatch({ type: 'done' }), 'primary'),
      options.length ? btn('Lay off all that fit', () => {
        let g2 = session.game;
        for (let n = 0; n < 12; n += 1) {
          const o = layoffOptions(g2)[0];
          if (!o) break;
          g2 = apply(g2, { type: 'layoff', id: o.card.id, meld: o.melds[0] });
        }
        session.game = g2; session.selected = null; persist(); draw();
      }, 'secondary') : null) : null);
}

function scoreScreen() {
  const g = session.game;
  const s = g.summary;
  const over = !!g.final;
  const bar = h('div', { class: 'gr-bar' });
  let headline;
  let why;
  if (s.kind === 'draw') {
    headline = 'The stock ran out: no score';
    why = `The stock fell to 2 cards after ${youName(s.discarder)} discarded, so nobody scores and the same dealer deals again.`;
  } else {
    const w = youName(s.winner);
    const pw = solo() && s.winner === 0;
    headline = s.kind === 'gin' ? `${w} ${pw ? 'went' : 'went'} gin: ${signed(s.gain)}` : s.kind === 'knock' ? `${w} ${pw ? 'win' : 'wins'} the hand: ${signed(s.gain)}` : `Undercut! ${w} ${pw ? 'score' : 'scores'} ${signed(s.gain)}`;
    why = s.kind === 'gin' ? `${youName(s.knocker)} used every card. That is ${GIN_BONUS} for gin plus the other player's ${s.dd} deadwood.`
      : s.kind === 'knock' ? `${youName(s.knocker)} knocked with ${s.kd}. ${youName(1 - s.knocker)} ${solo() && s.knocker === 1 ? 'had' : 'had'} ${s.dd} left after laying off. The difference is ${s.gain}.`
        : `${youName(s.knocker)} knocked with ${s.kd}, but ${youName(1 - s.knocker)} had ${s.dd}. That is the ${s.kd - s.dd} difference plus a ${UNDERCUT_BONUS} bonus.`;
  }
  const rows = (s.kind === 'draw' ? [] : [
    [`${poss(s.knocker)} deadwood`, String(s.kd)],
    [`${poss(1 - s.knocker)} deadwood${s.laid.length ? ' after laying off' : ''}`, String(s.dd)],
    s.bonus ? [s.kind === 'gin' ? 'Gin bonus' : 'Undercut bonus', signed(s.bonus)] : null,
    ['Points this hand', signed(s.gain)],
  ].filter(Boolean));
  rows.push(...[0, 1].map((x) => [`${poss(x)} total`, `${g.scores[x]} of ${TARGET}`]));

  const panes = s.kind === 'draw' ? null : h('div', { class: 'gr-panes' },
    pane(s, 0, { role: s.knocker === 0 ? handName(s) : 'defending' }),
    pane(s, 1, { role: s.knocker === 1 ? handName(s) : 'defending' }));

  let tally = null;
  if (over) {
    const f = g.final;
    tally = h('section', { class: 'gr-result gr-result--win', 'aria-label': 'Final score' },
      h('h2', { class: 'gr-h2' }, 'Final score'),
      h('dl', { class: 'gr-dl' }, ...[0, 1].flatMap((x) => [
        h('dt', {}, `${poss(x)} hand points`), h('dd', {}, String(f.parts[x].score)),
        f.parts[x].game ? [h('dt', {}, `${poss(x)} game bonus${f.shutout ? ' (shutout, doubled)' : ''}`), h('dd', {}, signed(f.parts[x].game))] : null,
        h('dt', {}, `${poss(x)} line bonus (${LINE_BONUS} for each of ${plural(f.parts[x].hands, 'hand')} won)`), h('dd', {}, signed(f.parts[x].line)),
        h('dt', {}, `${poss(x)} final total`), h('dd', {}, String(f.totals[x])),
      ].flat().filter(Boolean))),
      h('p', { class: 'gr-result__gain' }, `${youName(f.winner)} ${solo() && f.winner === 0 ? 'win' : 'wins'} by ${f.margin}`));
  }

  return h('main', { class: 'screen gr-result-screen', id: 'main' },
    bar,
    h('div', { class: 'ft-headline' },
      h('p', { class: 'gr-cap' }, over ? `Game over after ${plural(g.deals, 'deal')}` : `Deal ${g.deals} scored`),
    h('h1', { class: 'gr-h1' }, over ? `${youName(g.final.winner)} ${solo() && g.final.winner === 0 ? 'win' : 'wins'} the game` : headline),
    h('p', { class: 'f-text' }, over ? `${headline}. ${why}` : why)),
    panes,
    h('section', { class: 'gr-result', 'aria-label': 'Score' },
      h('dl', { class: 'gr-dl' }, ...rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))),
    tally,
    h('div', { class: 'ft-pin' }, over ? btn('New game', () => { saved.clear(); session = null; go('setup'); }) : btn('Next deal', () => dispatch({ type: 'nextHand' }))));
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
