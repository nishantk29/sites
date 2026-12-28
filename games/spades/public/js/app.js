// Spades screens: home, setup, bidding, the table, the curtain, the hand score and game over. Rules and the computer
// players live in engine.js; this file draws the state and sends moves. The curtain draws no cards, so no hand is on
// screen while the phone is passed.
import { homeHtml, startMascot } from './home.js';
import { computerMove, computerMoveAsync, chooseBid } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { emblem } from './emblem.js';
import { snapshot, play } from './card-table/motion.js';
import { dress, arcHand, lifted, lift, repaint } from './card-table/faces.js';
import { fanLayout, SUIT_GLYPH, cardName } from './card-table/index.js';
import { newGame, apply, legalPlays, InvalidMove, TARGET, LOSE_AT, BAG_LIMIT, teamOf, partnerOf, dealerFor, publicView } from './engine.js';

const app = document.getElementById('app');
// Player-typed names go into the home's HTML, so they are escaped.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const saved = savedGame({ key: 'spades', version: 1 });
const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const level = () => loadLevel('spades');

// The game in progress: { game, humans, names, shownFor, viewer, selected, bid, message, lastMove, reveal }. null on the home screen.
let session = null;
let botTimer = null;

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
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} sp-btn`, onclick, ...extra }, label);

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && session.game.phase !== 'game-over' });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

const MODES = {
  solo: { label: 'You and the computer', humans: [true, false, false, false], names: ['You', 'West', 'North', 'East'], note: 'You sit South. North is your partner; West and East are your opponents. All three are the computer.' },
  two: { label: 'Two players', humans: [true, false, true, false], names: ['Player 1', 'West', 'Player 2', 'East'], note: 'Two people are partners and pass the phone. West and East are the computer.' },
  four: { label: 'Four players', humans: [true, true, true, true], names: ['Player 1', 'Player 2', 'Player 3', 'Player 4'], note: 'Pass the phone round the table. Seats 1 and 3 are partners, and so are 2 and 4.' },
};

const teamName = (names, team) => `${names[team]} and ${names[team + 2]}`;
const humanCount = () => session.humans.filter(Boolean).length;
const solo = () => humanCount() === 1;

function persist() {
  if (session) saved.save({ game: session.game, humans: session.humans, names: session.names, viewer: session.viewer, reveal: session.reveal });
}

function fresh(game, humans, names, extra = {}) {
  return { game, humans, names, shownFor: null, viewer: humans.indexOf(true), selected: null, bid: null, message: '', lastMove: '', reveal: false, ...extra };
}

function startGame(mode, names) {
  saved.clear();
  const m = MODES[mode];
  session = fresh(newGame({ names, seed: `${Date.now()}` }), m.humans.slice(), names);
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

function dispatch(move) {
  if (!session) return;
  const g = session.game;
  try {
    const who = session.names[g.turn];
    let said = '';
    if (move.type === 'bid') said = `${who} bid ${move.bid === 0 ? 'Nil' : move.bid}.`;
    if (move.type === 'play') said = `${who} played the ${cardName(g.hands[g.turn].find((c) => c.id === move.id))}.`;
    const next = apply(g, move);
    if (move.type === 'play' && next.lastTrick && next.lastTrick !== g.lastTrick) said += ` ${session.names[next.lastTrick.winner]} took the trick.`;
    session.game = next;
    session.motion = motionFor(g, next, move) || {};
    session.lastMove = said;
    session.message = '';
    session.selected = null;
    session.bid = null;
    session.reveal = false;
    session.shownFor = null;
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.message = err.message;
  }
  persist();
  draw();
}

// ---------- motion ----------
// Your cards glide by id (hand to trick); another seat's card flies in from its place in the seat strip; a finished trick
// sweeps to the winner when the next one starts; a new hand is dealt from the middle. Select taps get no hints.
const seatZone = (seat) => `seat-${seat}`;
const dealMotion = () => ({ deal: true, enter: (el) => (el.closest('.sp-hand') ? 'deck' : null) });
function motionFor(before, after, move) {
  if (move.type === 'nextHand') return dealMotion();
  if (move.type !== 'play') return null;
  const shown = solo() && before.turn === session.viewer;
  const swept = !before.trick.length && before.lastTrick && before.trickNo > 0 ? before.lastTrick : null;
  const ids = swept ? swept.cards.map((p) => p.card.id) : [];
  return {
    enter: (el) => (!shown && el.dataset.id === move.id ? seatZone(before.turn) : null),
    leave: (id) => (ids.includes(id) ? seatZone(swept.winner) : null),
  };
}

const actor = () => session.game.turn;
const isHuman = (seat) => session.humans[seat];
const live = () => ['bid', 'play'].includes(session.game.phase);
const isBotTurn = () => live() && !isHuman(actor());
const needsCurtain = () => live() && !solo() && isHuman(actor()) && session.shownFor !== actor();
// The seat whose cards are on screen. In solo play that is always you; with the phone passed, whoever lifted the curtain.
const handSeat = () => (solo() ? session.humans.indexOf(true) : session.shownFor);
const orient = () => (solo() ? handSeat() : session.shownFor ?? session.viewer);

// ---------- screens ----------

// Computer level: three buttons on the setup screen (home holds no settings), remembered for next time.
function paintLevels(box) {
  const now = level();
  box.replaceChildren(
    h('p', { class: 'f-text sp-level__label', id: 'level-label' }, 'Computer level'),
    h('div', { class: 'sp-level__row', role: 'group', 'aria-labelledby': 'level-label' },
      ...LEVELS.map((l) => btn(LEVEL_WORD[l], () => { saveLevel('spades', l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
}

const levelBox = () => { const box = h('div', { class: 'sp-level' }); paintLevels(box); return box; };

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const rec = resume && saved.load();
    const at = rec && rec.game && rec.names ? `Hand ${rec.game.hand}: ${esc(teamName(rec.names, 0))} ${rec.game.scores[0]}, ${esc(teamName(rec.names, 1))} ${rec.game.scores[1]}.` : 'Pick up where you left off.';
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Spades',
      tagline: 'Two teams of two bid how many tricks they will take, and spades beat every other suit.',
      emblem: emblem('spades'),
      facts: ['4 players, 2 teams', 'Computers fill empty seats', `First to ${TARGET}`],
      steps: [{ icon: 'score', text: 'Bid the tricks you will win' }, { icon: 'trick', text: 'Follow suit; spades trump' }, { icon: 'crown', text: 'Make your bid together' }],
      primary: resume ? { label: 'Resume game', act: 'resume', detail: at } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    let mode = 'solo';
    const names = h('div', { class: 'sp-names' });
    const note = h('p', { class: 'f-text sp-note' });
    const modeRow = h('div', { class: 'sp-modes', role: 'group', 'aria-label': 'Who is playing' });
    const inputs = [];
    const levels = levelBox();
    const paint = () => {
      levels.hidden = MODES[mode].humans.every(Boolean); // only people are playing: no computer to set
      modeRow.replaceChildren(...Object.entries(MODES).map(([key, m]) => btn(m.label, () => { mode = key; paint(); }, 'secondary', { 'aria-pressed': String(mode === key) })));
      note.textContent = MODES[mode].note;
      names.replaceChildren();
      inputs.length = 0;
      MODES[mode].humans.forEach((human, seat) => {
        if (!human || (mode === 'solo')) return;
        const input = h('input', { class: 'sp-input', type: 'text', maxlength: 14, value: MODES[mode].names[seat], 'aria-label': `Name for seat ${seat + 1}`, autocomplete: 'off', 'data-seat': seat });
        inputs.push(input);
        names.append(h('label', { class: 'sp-field' }, h('span', { class: 'f-text' }, `Seat ${seat + 1}`), input));
      });
    };
    paint();
    return h('main', { class: 'screen sp-setup ft-setup', id: 'main' },
      h('h1', { class: 'sp-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, `Four players, two teams. First side to ${TARGET} points wins.`),
      modeRow, note, names, levels,
      h('div', { class: 'ft-pin' }, btn('Deal the cards', () => {
        const list = MODES[mode].names.slice();
        inputs.forEach((i) => { list[Number(i.dataset.seat)] = i.value.trim() || list[Number(i.dataset.seat)]; });
        startGame(mode, list);
      })));
  },

  table: () => {
    const g = session.game;
    if (g.phase === 'game-over' || g.phase === 'hand-over') return session.reveal ? scoreScreen() : tableScreen();
    if (needsCurtain()) return curtainScreen(actor());
    return tableScreen();
  },
};

function curtainScreen(seat) {
  const name = session.names[seat];
  return h('main', { class: 'screen sp-curtain ft-curtain', id: 'main' },
    h('div', { class: 'sp-curtain__panel' },
      h('div', { class: 'ft-curtain__cards', 'aria-hidden': 'true' }, ...[0, 1, 2].map(() => h('div', { class: 'ct-card ct-card--back ct-card--static' }))),
      h('p', { class: 'sp-cap' }, 'Pass the phone'),
      h('h1', { class: 'sp-h1' }, `Hand to ${name}`),
      h('p', { class: 'f-text' }, 'Everyone else look away. Your cards show once you lift the curtain.'),
      session.lastMove ? h('p', { class: 'sp-last', role: 'status' }, session.lastMove) : null,
      btn(`I am ${name}, show my cards`, () => { session.shownFor = seat; session.viewer = seat; draw(); })));
}

function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  const g = session.game;
  // After a finished trick the table rests for a moment so everyone sees who took it.
  const afterTrick = g.phase === 'play' && g.trick.length === 0 && g.lastTrick;
  const wait = calm() ? 80 : afterTrick ? 1500 : g.phase === 'bid' ? 650 : 750;
  botTimer = setTimeout(() => {
    botTimer = null;
    if (!session || !isBotTurn()) return;
    const game = session.game;
    const lvl = level();
    // The search runs in slices (computerMoveAsync) so the page stays responsive; a stale answer is dropped.
    const ask = game.phase === 'play' ? computerMoveAsync(game, lvl) : Promise.resolve(computerMove(game, lvl));
    ask.then((move) => { if (session && session.game === game && isBotTurn()) dispatch(move); });
  }, wait);
}

// ---------- cards ----------

function cardNode(card, { selected = false, state = '', onTap = null, extra = '' } = {}) {
  const node = h(onTap ? 'button' : 'div', {
    ...(onTap ? { type: 'button', onclick: () => onTap(card.id), 'aria-pressed': selected ? 'true' : 'false' } : { role: 'img' }),
    class: `ct-card sp-card${isRed(card.suit) ? ' ct-card--red' : ''}${selected ? ' ct-card--selected' : ''}${state ? ` sp-card--${state}` : ''}${onTap ? '' : ' ct-card--static'}${extra}`,
    'data-id': card.id,
    'aria-label': cardName(card),
  });
  const corner = (cls) => h('span', { class: `ct-card__corner ${cls}`, 'aria-hidden': 'true' },
    h('span', { class: 'ct-card__rank' }, card.rank), h('span', { class: 'ct-card__suit' }, SUIT_GLYPH[card.suit]));
  node.append(corner('ct-card__corner--top'), h('span', { class: 'sp-pip', 'aria-hidden': 'true' }, SUIT_GLYPH[card.suit]), corner('ct-card__corner--bottom'));
  return dress(node, card);
}

const ROW_GAP = 16; // a lifted (selected) card must clear the row above it
// The sizes the last hand was laid out with. A new hand starts from them, so it is right before the browser first draws it.
let lastSizes = null;
const measureFan = (box) => [box.clientWidth, ...['--sp-cw', '--ct-gap', '--ct-flat'].map((name) => parseFloat(getComputedStyle(box).getPropertyValue(name)))];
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

function handFan(seat, mode) {
  const g = session.game;
  const ok = new Set(mode === 'play' ? legalPlays(g, seat).map((c) => c.id) : []);
  const box = h('div', { class: 'sp-hand ct-hand', role: 'group', 'aria-label': 'Your hand' });
  const nodes = g.hands[seat].map((card) => cardNode(card, {
    selected: session.selected === card.id,
    state: mode === 'play' ? (ok.has(card.id) ? 'ok' : 'rest') : '',
    // One tap lifts a card, a second tap plays it. The Play button does the same for anyone who prefers it.
    onTap: mode === 'play' ? (id) => {
      if (session.selected === id && ok.has(id)) return dispatch({ type: 'play', id });
      session.selected = session.selected === id ? null : id;
      session.message = '';
      draw();
    } : null,
  }));
  box.append(...nodes);
  if (mode !== 'play') nodes.forEach((n) => { n.setAttribute('role', 'img'); });
  if (lastSizes) placeFan(box, nodes, lastSizes);
  new ResizeObserver(() => placeFan(box, nodes)).observe(box);
  queueMicrotask(() => placeFan(box, nodes));
  return box;
}

// ---------- the table ----------


// The table: one place per player, where they sit. Each place holds their name, bid and tricks, and the card they have
// played to the trick. A finished trick stays until the next lead.
const PLACES = ['s', 'w', 'n', 'e'];
function tablePlaces(from) {
  const g = session.game;
  const v = publicView(g);
  const showing = g.trick.length ? g.trick : g.lastTrick && g.trickNo > 0 ? g.lastTrick.cards : [];
  const done = !g.trick.length && showing.length > 0;
  return h('div', { class: 'ft-places', role: 'list', 'aria-label': 'Players' },
    ...[0, 1, 2, 3].map((k) => {
      const seat = (from + k) % 4;
      const bid = v.bids[seat];
      const turn = live() && seat === g.turn;
      const bidText = bid === null ? (g.phase === 'bid' ? (turn ? 'Bidding' : 'To bid') : 'No bid') : bid === 0 ? 'Nil' : `Bid ${bid}`;
      const played = showing.find((p) => p.seat === seat);
      const win = done && g.lastTrick.winner === seat;
      return h('div', { class: `ft-place ft-place--${PLACES[k]}${turn ? ' ft-place--turn' : ''}${win ? ' sp-slot--win' : ''}`, role: 'listitem', 'aria-current': turn ? 'true' : null, 'data-zone': seatZone(seat) },
        h('div', { class: 'ft-who' },
          h('span', { class: 'ft-who__name' }, seat === from && solo() ? 'You' : session.names[seat]),
          h('span', { class: 'ft-who__meta' }, g.phase === 'bid' || bid === null ? bidText : `${bidText}, won ${v.taken[seat]}`)),
        h('div', { class: 'ft-slot' }, played ? cardNode(played.card, { extra: ' sp-trickcard' }) : h('span', { class: 'ft-slot__empty', 'aria-hidden': 'true' })));
    }));
}

function felt(from, panel) {
  const g = session.game;
  const showing = g.trick.length || (g.lastTrick && g.trickNo > 0);
  const done = !g.trick.length && g.lastTrick && g.trickNo > 0;
  const caption = g.phase === 'bid' ? `Hand ${g.hand}: bidding. ${session.names[dealerFor(g.hand)]} dealt.`
    : done ? `${session.names[g.lastTrick.winner]} took the trick`
      : showing && g.trick.length ? `Trick ${g.trickNo + 1} of 13${g.broken ? ', spades are broken' : ''}`
        : g.phase === 'play' ? (session.names[g.turn] === 'You' ? 'You lead' : `${session.names[g.turn]} leads`) : '';
  // While bidding nothing has been played, so the empty card places are left out and your bid sits in the middle of the table.
  return h('section', { class: `ft-felt${done ? ' sp-trick--done' : ''}${g.phase === 'bid' ? ' ft-felt--bare' : ''}`, 'aria-label': 'The table', 'data-zone': 'deck' },
    tablePlaces(from),
    panel || h('p', { class: `ft-note${done ? ' ft-note--big' : ''}`, 'aria-live': 'polite' }, caption));
}

function scoreboard() {
  const g = session.game;
  const rows = [0, 1].map((team) => {
    const bids = [team, team + 2].map((s) => g.bids[s]);
    const done = bids.every((b) => b !== null);
    const contract = bids.reduce((n, b) => n + (b || 0), 0);
    const won = g.taken[team] + g.taken[team + 2];
    const mineTeam = !solo() ? team === teamOf(session.viewer) : team === 0;
    return h('li', { class: `sp-team${mineTeam ? ' sp-team--mine' : ''}` },
      h('span', { class: 'sp-team__name' }, teamName(session.names, team)),
      h('span', { class: 'sp-team__score', 'data-count': `score-${team}` }, String(g.scores[team])),
      h('span', { class: 'sp-team__meta' }, `${done ? `Bid ${contract}, won ${won}. ` : ''}${plural(g.bags[team], 'bag')}`));
  });
  return h('section', { class: 'sp-board ft-score', 'aria-label': 'Score' },
    h('ul', { class: 'sp-teams' }, ...rows),
    h('p', { class: 'sp-cap sp-board__rule' }, `First to ${TARGET}. A side at ${LOSE_AT} or less loses. ${BAG_LIMIT} bags cost 100.`));
}

// The bid starts on the computer's own reading of the hand, so a new player can simply press Bid.
function suggestedBid(seat) {
  const key = `${session.game.hand}:${seat}`;
  if (session.suggest?.key !== key) session.suggest = { key, bid: chooseBid(session.game, seat, 'medium') };
  return session.suggest.bid;
}

function bidPanel(seat) {
  const fair = suggestedBid(seat);
  const chosen = session.bid ?? fair;
  const grid = h('div', { class: 'sp-bids', role: 'group', 'aria-label': 'Choose your bid' },
    ...Array.from({ length: 14 }, (_, n) => h('button', {
      type: 'button', class: 'f-btn f-btn--secondary sp-btn sp-bidbtn', 'aria-pressed': String(chosen === n),
      onclick: () => { session.bid = n; session.message = ''; draw(); },
    }, n === 0 ? 'Nil' : String(n))));
  // On a narrow phone the confirm button fills the fifteenth square; wider, it runs under the numbers.
  grid.append(btn(chosen === 0 ? 'Bid Nil' : `Bid ${chosen}`, () => dispatch({ type: 'bid', bid: chosen }), 'primary', { class: 'f-btn f-btn--primary sp-btn sp-bidgo' }));
  return h('section', { class: 'sp-bidpanel', 'aria-label': 'Your bid' },
    grid);
}

function tableScreen() {
  const g = session.game;
  const seat = handSeat();
  const showHand = live() && seat != null && (solo() || session.shownFor === seat);
  const mine = live() && isHuman(actor()) && (solo() || session.shownFor === actor());
  const from = orient();
  const over = !live();
  if (isBotTurn()) scheduleBot();

  const bar = h('div', { class: 'sp-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });

  const turnText = over ? 'The hand is over' : mine ? (g.phase === 'bid' ? (solo() ? 'Your bid' : `${session.names[g.turn]}, your bid`) : solo() ? 'Your turn' : `${session.names[g.turn]}, your turn`) : `${session.names[g.turn]} is ${g.phase === 'bid' ? 'bidding' : 'playing'}`;
  const selected = session.selected;
  const canPlay = mine && g.phase === 'play' && selected && legalPlays(g, actor()).some((c) => c.id === selected);
  const partnerBid = mine && g.phase === 'bid' ? g.bids[partnerOf(seat)] : null;
  const hint = over ? '' : mine && g.phase === 'bid'
    ? `How many tricks will you take? ${partnerBid === null ? 'Your partner adds theirs after.' : `${session.names[partnerOf(seat)]} bid ${partnerBid || 'Nil'}.`} A fair bid is ${suggestedBid(seat) || 'Nil'}.`
    : mine && g.phase === 'play'
      ? (canPlay ? 'Tap it again to play it.' : g.trick.length ? 'Follow suit if you can.' : g.broken ? 'Lead any card.' : 'Lead any card except a spade.')
      : session.lastMove || '';
  const handBox = showHand ? handFan(seat, mine && g.phase === 'play' ? 'play' : 'show') : null;

  const actions = over
    ? h('div', { class: 'sp-actions' }, btn(g.phase === 'game-over' ? 'See the final score' : 'See the hand score', () => { session.reveal = true; persist(); draw(); }))
    : mine && g.phase === 'play' ? h('div', { class: 'sp-actions' }, btn('Play', () => dispatch({ type: 'play', id: selected }), 'primary', { disabled: canPlay ? null : true })) : null;

  return h('main', { class: 'screen sp-table ft-screen', id: 'main' },
    bar,
    h('div', { class: 'ft-grid' },
      scoreboard(),
      felt(from, mine && g.phase === 'bid' ? bidPanel(actor()) : null),
      h('div', { class: 'ft-dock' },
        h('div', { class: 'ft-status' },
          h('h1', { class: 'sp-h2 sp-turn' }, turnText),
          session.message ? h('p', { class: 'sp-message', role: 'alert' }, session.message) : hint ? h('p', { class: 'sp-cap', role: 'status' }, hint) : null),
        handBox,
        actions)));
}

// ---------- the hand score and game over ----------

function teamCard(r, win) {
  const names = session.names;
  const pair = [r.team, r.team + 2];
  const bidOf = (s) => (session.game.summary.bids[s] === 0 ? 'Nil' : String(session.game.summary.bids[s]));
  const rows = [
    ['Bids', pair.map((s) => `${names[s]} ${bidOf(s)}`).join(', ')],
    ['Tricks won', String(r.tricks)],
  ];
  if (r.contract > 0) rows.push([`Bid of ${r.contract}`, `${r.made ? 'made' : 'missed'}, ${signed(r.points)}`]);
  if (r.over > 0) rows.push(['Overtricks', `${r.over}, counted in the ${signed(r.points)}`]);
  r.nilResults.forEach((n) => rows.push([`${names[n.seat]} Nil`, `${n.made ? 'made' : 'failed'}, ${signed(n.points)}`]));
  if (r.newBags) rows.push(['Bags this hand', String(r.newBags)]);
  if (r.penalty) rows.push([`${BAG_LIMIT} bags`, signed(-r.penalty)]);
  return h('section', { class: `sp-result${win ? ' sp-result--win' : ''}`, 'aria-label': teamName(names, r.team) },
    h('h2', { class: 'sp-h2' }, teamName(names, r.team)),
    h('dl', { class: 'sp-dl' }, ...rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
    h('p', { class: 'sp-result__gain' }, `${signed(r.gain)} this hand`),
    h('p', { class: 'sp-result__total' }, `${session.game.scores[r.team]} points, ${plural(r.bags, 'bag')} carried`));
}

function scoreScreen() {
  const g = session.game;
  const over = g.phase === 'game-over';
  const s = g.summary;
  const winTeam = over ? g.winner : s.teams[0].gain >= s.teams[1].gain ? 0 : 1;
  const youWin = over && (solo() ? g.winner === 0 : null);
  const headline = over ? (solo() ? (youWin ? 'You and North win the game' : `${teamName(session.names, g.winner)} win the game`) : `${teamName(session.names, g.winner)} win the game`) : `Hand ${g.hand} scored`;
  const why = over ? (g.scores[g.winner] >= TARGET ? `${teamName(session.names, g.winner)} reached ${TARGET} points.` : `${teamName(session.names, 1 - g.winner)} fell to ${LOSE_AT} points or below.`) : `First side to ${TARGET} wins. A side at ${LOSE_AT} or less loses.`;
  return h('main', { class: 'screen sp-result-screen', id: 'main' },
    h('div', { class: 'ft-headline' },
      h('p', { class: 'sp-cap' }, over ? `Game over after ${plural(g.hand, 'hand')}` : `Hand ${g.hand} of the game`),
    h('h1', { class: 'sp-h1' }, headline),
    h('p', { class: 'f-text' }, why)),
    h('div', { class: 'sp-results' }, teamCard(s.teams[0], over && g.winner === 0), teamCard(s.teams[1], over && g.winner === 1)),
    h('div', { class: 'ft-pin' }, over ? btn('New game', () => { saved.clear(); session = null; go('setup'); }) : btn('Next hand', () => dispatch({ type: 'nextHand' }))));
}

// ---------- routing ----------

let drawn = null; // the position now on the page
function show(name) {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  const build = name === 'table' && session ? screens.table : screens[name] ?? screens.home;
  const snap = snapshot(app);
  const up = lifted(app);
  const next = build();
  // The same position drawn again (a card picked up or put down) keeps its table and hand on the page.
  const same = name === 'table' && session && !session.motion && drawn === session.game && repaint(app.firstElementChild, next);
  if (!same) app.replaceChildren(next);
  drawn = name === 'table' && session ? session.game : null;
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
