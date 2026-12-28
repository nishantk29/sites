// Property Deal screens: home, setup (pass the phone or play the computer), the table, the curtain, card answers and the
// result. Rules live in engine.js; this file only draws the state and sends moves. The curtain renders with no cards,
// names of plots or card ids in it, so a hand is never on screen while the phone is passed.
import { homeHtml, startMascot } from './home.js';
import { emblem } from './emblem.js';
import { buildingArt, cardArt } from './art.js';
import { streetArt } from './street.js';
import { tell } from './story.js';
import { arrive, moveOn } from './moved.js';
import { keepFresh } from './fresh.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, lastSetup, enterStarts } from './play.js';
import { newGame, apply, legalMoves, actorOf, rentFor, fullColours, roofsOf, surveyCount, loosePlots, InvalidMove } from './engine.js';
import { computerMoveAsync } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { COLOURS, ACTION_NAMES, ACTION_TEXT, HAND_LIMIT, PLAYS_PER_TURN, SHED_BONUS, TOWER_BONUS, roofsToWin } from './cards-data.js';
import { SKIN_CHOICES, DEFAULT_SKIN, isSkin, loadSkin, saveSkin, cardName, setName } from './skins.js';

const app = document.getElementById('app');
// Player-typed names go into the home's HTML, so they are escaped.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const saved = savedGame({ key: 'property-deal', version: 1 });

// The game in progress: { game, mode, humans, shownFor, message }. game is the engine state; null on the home screen.
let session = null;
let botTimer = null;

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
const level = () => loadLevel('property-deal');
// Skins rename sets and plots on screen only; the engine and the computer players see the same cards in every skin.
const nm = (card) => cardName(card, session?.skin);
const sn = (colour) => setName(colour, session?.skin);
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} pd-btn`, onclick, ...extra }, label);

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && !session.game.over });

// New game is in the menu from the first card to the last. It opens the setup screen; the game on the table stays saved
// until the new cards are dealt, so changing your mind loses nothing.
const menuFor = (over) => ({
  items: ['home', 'help', 'end'],
  labels: { end: 'End game' },
  extra: [{ id: 'fresh', label: 'New game', confirm: !over }],
  confirm: { fresh: { title: 'Start a new game?', body: 'This game stays saved until you deal the new one.', ok: 'New game', cancel: 'Keep playing' } },
});

// A finished game is over, not something to resume.
function persist() {
  if (session?.game.over) saved.clear();
  else if (session) saved.save({ game: session.game, mode: session.mode, names: session.names, skin: session.skin, log: session.log, shownFor: null });
}

function startGame(mode, names, skin = DEFAULT_SKIN) {
  saved.clear();
  const seed = `${Date.now()}`;
  const list = mode === 'bot' ? ['You', ...names] : names;
  session = {
    game: newGame({ names: list, seed }),
    mode,
    skin,
    names: list,
    humans: mode === 'bot' ? [0] : list.map((_, i) => i),
    shownFor: null,
    message: '',
    log: [],
    ...freshUi(),
  };
  persist();
  go('play');
}

// Picks the saved game up again. False when there is none.
function restore() {
  const rec = saved.load();
  if (!rec || !rec.game) return false;
  session = { game: rec.game, mode: rec.mode, names: rec.names, skin: isSkin(rec.skin) ? rec.skin : DEFAULT_SKIN, humans: rec.mode === 'bot' ? [0] : rec.names.map((_, i) => i), shownFor: null, message: '', log: Array.isArray(rec.log) ? rec.log : [], ...freshUi() };
  return true;
}
function resumeGame() { go(restore() ? 'play' : 'home'); }

// One tap from the front page to a dealt hand: the computer players of last time, or one of them the first time.
const setups = lastSetup('property-deal');
function dealQuick() {
  const last = setups.load();
  const names = last?.mode === 'bot' && Array.isArray(last.names) ? last.names.filter((n) => typeof n === 'string' && n).slice(0, 4) : [];
  startGame('bot', names.length ? names : ['Computer 1'], loadSkin());
}

// Nothing here may end in a button that does nothing. If a screen can't be drawn (a damaged save, a browser that lacks
// something), say so and offer two ways on. The save stays where it is until new cards are dealt.
function troubleScreen(err) {
  console.error(err);
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  session = null;
  app.replaceChildren(h('main', { class: 'screen pd-setup', id: 'main' },
    h('h1', { class: 'pd-h1' }, 'That didn\u2019t open'),
    h('p', { class: 'f-text', role: 'alert' }, 'Something went wrong with this game. Deal a new one, or load a fresh copy of Rooftops and try again.'),
    btn('Deal a new game', dealQuick),
    btn('Load a fresh copy', () => (window.freshCopy ? window.freshCopy() : window.location.reload()), 'secondary')));
}

// Per-view state that is never saved: the selected card, discard picks, and undo history for this turn.
function freshUi() {
  return { selected: null, picks: new Set(), history: [], fresh: new Set(), arrived: new Set(), seen: null };
}

const LOG_KEEP = 24;

// Applies a move, keeps the story of it, and marks cards that have just arrived in the hand.
function play(move) {
  const before = session.game;
  const next = apply(before, move);
  const lines = tell(before, move, next, { card: nm, set: sn });
  const seat = session.mode === 'bot' ? 0 : actorOf(before);
  const had = new Set(before.players[seat].hand.map((c) => c.id));
  const got = next.players[seat].hand.filter((c) => !had.has(c.id)).map((c) => c.id);
  if (got.length) { session.fresh = new Set(got); session.arrived = new Set(got); }
  session.game = next;
  return { before, lines };
}

function dispatch(move) {
  if (!session) return;
  try {
    session.fresh = new Set();
    const { before, lines } = play(move);
    // Undo is for your own plays this turn: remember the state before each play, clear it when the turn ends, a card is
    // answered or new cards arrive.
    if (before.phase === 'turn' && move.type !== 'end' && session.game.turn === before.turn && !session.fresh.size && session.game.phase === 'turn') session.history.push({ game: before, log: session.log });
    else session.history = [];
    session.log = [...session.log, ...lines].slice(-LOG_KEEP);
    session.selected = null;
    session.picks = new Set();
    session.message = '';
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.message = err.message;
  }
  persist();
  draw();
}

// ---------- screens ----------

// Computer level: three buttons on the setup screen (home holds no settings), remembered for next time.
function paintLevels(box) {
  const now = level();
  box.replaceChildren(
    h('p', { class: 'f-text pd-level__label', id: 'level-label' }, 'Computer level'),
    h('div', { class: 'pd-level__row', role: 'group', 'aria-labelledby': 'level-label' },
      ...LEVELS.map((l) => btn(LEVEL_WORD[l], () => { saveLevel('property-deal', l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
}

const levelBox = () => { const box = h('div', { class: 'pd-level' }); paintLevels(box); return box; };

// Skin: one list on the setup screen (too many for a row of buttons), grouped, remembered on this device for every mode.
// A line under it shows three of the skin's names, so the pick is clear before the deal.
function skinBox() {
  const preview = h('p', { class: 'f-text pd-skin__preview', 'aria-live': 'polite' });
  const groups = [...new Set(SKIN_CHOICES.map((s) => s.group))];
  const select = h('select', { id: 'pd-skin', class: 'pd-select', 'aria-describedby': 'pd-skin-preview' },
    ...groups.map((g) => h('optgroup', { label: g }, ...SKIN_CHOICES.filter((s) => s.group === g).map((s) => h('option', { value: s.id }, s.title)))));
  select.value = loadSkin();
  preview.id = 'pd-skin-preview';
  const paint = () => { preview.textContent = `Sets like ${['brick', 'sand', 'frost'].map((c) => setName(c, select.value)).join(', ')}.`; };
  select.addEventListener('change', () => { saveSkin(select.value); paint(); });
  paint();
  return h('div', { class: 'pd-level pd-skin' },
    h('label', { class: 'f-text pd-level__label', for: 'pd-skin' }, 'Skin'), select, preview);
}

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const rec = resume && saved.load();
    const at = rec && rec.game && rec.names ? `Turn ${rec.game.turns}, ${esc(rec.names[rec.game.turn] ?? 'next player')} to play.` : 'Pick up where you left off.';
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Rooftops',
      tagline: 'Build a town from cards, charge your neighbours rent, and be first to raise your roofs.',
      emblem: emblem('property-deal'),
      // With a game to resume there are two ways in; the facts step aside so both are on a small phone's first screen.
      facts: resume ? [] : ['2 to 5 players', 'Solo or pass the phone', 'First to raise the roofs'],
      steps: [{ icon: 'draw', text: 'Draw two, play up to three' }, { icon: 'cash', text: 'Bank coins and charge rent' }, { icon: 'house', text: 'Finish quarters for roofs' }],
      primary: resume ? { label: 'Resume game', act: 'resume', detail: at } : { label: 'Play the computer', act: 'quick' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'Pass the phone, or change level', act: 'setup' }, { label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="quick"]')?.addEventListener('click', dealQuick);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    // Opens as last time (mode, seats, names). Seats are four chips, not a select; names and skin are optional and tucked
    // away, so a returning player goes Start, Deal: two taps, and Deal is on screen without scrolling.
    const last = setups.load();
    let mode = last && (last.mode === 'bot' || last.mode === 'pass') ? last.mode : 'bot';
    let seats = last && [2, 3, 4, 5].includes(last.seats) ? last.seats : 3;
    const names = h('div', { class: 'pd-names' });
    const count = h('div', { class: 'pd-modes pd-seats', role: 'group', 'aria-labelledby': 'pd-seats-label' });
    const paintSeats = () => count.replaceChildren(...[2, 3, 4, 5].map((n) => btn(String(n), () => { seats = n; paintSeats(); drawNames(); }, 'secondary', { 'aria-pressed': String(n === seats), 'aria-label': `${n} players` })));
    const inputs = [];
    const drawNames = () => {
      names.replaceChildren();
      inputs.length = 0;
      const howMany = mode === 'bot' ? seats - 1 : seats;
      for (let i = 0; i < howMany; i += 1) {
        const label = mode === 'bot' ? `Computer ${i + 1}` : `Player ${i + 1}`;
        const input = h('input', { class: 'pd-input', type: 'text', maxlength: 20, value: (last?.mode === mode && last.names?.[i]) || label, 'aria-label': `Name for player ${i + 1}`, autocomplete: 'off', enterkeyhint: 'go' });
        inputs.push(input);
        names.append(h('label', { class: 'pd-field' }, h('span', { class: 'f-text' }, mode === 'bot' ? `Opponent ${i + 1}` : `Name ${i + 1}`), input));
      }
      enterStarts(inputs, deal);
    };
    const deal = () => {
      const clean = inputs.map((i, k) => i.value.trim() || `Player ${k + 1}`);
      setups.save({ mode, seats, names: clean });
      startGame(mode, clean, loadSkin());
    };
    const modeButtons = h('div', { class: 'pd-modes', role: 'group', 'aria-label': 'How to play' });
    const levels = levelBox();
    const paintModes = () => {
      levels.hidden = mode === 'pass'; // only people are playing: no computer to set
      modeButtons.replaceChildren(
        btn('Pass the phone', () => { mode = 'pass'; paintModes(); drawNames(); }, 'secondary', { 'aria-pressed': String(mode === 'pass') }),
        btn('Play the computer', () => { mode = 'bot'; paintModes(); drawNames(); }, 'secondary', { 'aria-pressed': String(mode === 'bot') }),
      );
    };
    paintModes();
    paintSeats();
    drawNames();
    return h('main', { class: 'screen pd-setup', id: 'main' },
      h('h1', { class: 'pd-h1' }, 'Set up the game'),
      saved.has() ? h('p', { class: 'f-text' }, 'Dealing replaces your saved game.')
        : last ? h('p', { class: 'f-text' }, 'Set up as last time. Change anything, or deal.') : null,
      modeButtons,
      h('div', { class: 'pd-field' }, h('span', { class: 'f-text', id: 'pd-seats-label' }, 'How many seats'), count),
      levels,
      btn('Deal the cards', deal),
      h('details', { class: 'f-more' }, h('summary', {}, 'Names and skin (optional)'), names, skinBox()));
  },

  play: () => {
    const g = session.game;
    const actor = actorOf(g);
    if (g.over) return resultScreen();
    if (session.mode === 'pass' && actor !== session.shownFor) return curtainScreen(actor);
    return tableScreen();
  },
};

// The plots a player holds, quarter by quarter, and which of them were not there the last time the table was drawn.
const plotsOf = (player, colour) => player.pieces.filter((x) => x.colour === colour && x.card.kind !== 'building');
function quarters(seat) {
  const player = session.game.players[seat];
  return Object.keys(COLOURS).map((colour) => {
    const mine = plotsOf(player, colour);
    return { colour, plots: mine.length, size: COLOURS[colour].size, fresh: isNew(mine),
      built: player.pieces.filter((x) => x.colour === colour && x.card.kind === 'building').length };
  }).filter((q) => q.plots);
}
const isNew = (pieces) => (session.seen ? pieces.filter((x) => !session.seen.has(x.card.id)).length : 0);
const markSeen = () => { session.seen = new Set(session.game.players.flatMap((p) => p.pieces.map((x) => x.card.id))); session.arrived = new Set(); };

// A town as a picture. The lists beside it say the same in words, so it is hidden from screen readers.
const street = (seat, cls = '') => h('div', { class: `pd-street ${cls}`, 'aria-hidden': 'true' }, picture(streetArt(quarters(seat))));

function curtainScreen(seat) {
  const name = session.names[seat];
  return h('main', { class: 'screen pd-curtain', id: 'main' },
    street(seat, 'pd-street--lead'),
    h('p', { class: 'f-text pd-eyebrow' }, 'Pass the phone'),
    h('h1', { class: 'pd-h1' }, `Hand to ${name}`),
    h('p', { class: 'f-text' }, 'Everyone else look away. The cards show once you lift the curtain.'),
    session.log.length ? ticker(4) : null,
    btn(`I am ${name}, show my cards`, () => {
      session.shownFor = seat;
      draw();
    }),
  );
}

const HEX = { brick: '#A93226', sky: '#2562A0', moss: '#47702D', plum: '#6E3A86', sand: '#8A6420', ink: '#2B3150', rose: '#B03A6C', teal: '#14756A', ember: '#B4501B', frost: '#2F7590' };
const pluralCards = (n) => `${n}\u00a0${n === 1 ? 'card' : 'cards'}`;
// A building from art.js, as an element.
const picture = (markup) => document.adoptNode(new DOMParser().parseFromString(markup, 'text/html').body.firstElementChild);

// What an action does, in a few words that fit its face. The full wording shows under the hand once it is picked.
const SHORT = { pocket: 'Draw 2 to 4', switch: 'Trade plots', takeover: 'Break a quarter', pickpocket: 'Take a plot', party: 'All pay 2', gift: 'One pays 3', veto: 'Stops a card', twice: 'Double rent' };

const part = (cls, ...kids) => h('span', { class: cls }, ...kids);
const style = (colour) => `--a:${HEX[colour]}`;

// The rent ladder of a quarter: one rung for each plot you could hold, filled squares for the plots, the rent at the end.
// The last rung is the finished quarter, which charges double.
function ladder(colour) {
  const { size } = COLOURS[colour];
  return part('pd-ladder', part('pd-ladder__title', 'Rent'), ...Array.from({ length: size }, (_, i) => {
    const n = i + 1;
    return part(`pd-rung${n === size ? ' pd-rung--full' : ''}`, part('pd-slots', ...Array.from({ length: n }, () => part('pd-slot pd-slot--on'))), part('pd-rent', String(rentIf(colour, n))));
  }));
}
const rentIf = (colour, n) => rentFor({ pieces: Array.from({ length: n }, () => ({ colour, card: { kind: 'plot' } })) }, colour);

// The inside of each kind of card. `me` is whose hand it is, so a rent card can show what it would collect today.
const FACES = {
  plot: (card) => [
    part('pd-head', picture(buildingArt(card.colours[0])), part('pd-name', nm(card).replace(/ plot$/, ''))),
    ladder(card.colours[0]),
  ],
  money: (card) => [part('pd-plaque', part('pd-sum', String(card.value))), part('pd-unit', card.value === 1 ? 'coin' : 'coins')],
  wild: (card) => (card.colours.length > 2
    ? [part('pd-any', part('pd-name', 'Any colour'), part('pd-note', 'Wild plot'))]
    : [...card.colours.map((c) => h('span', { class: 'pd-half', style: style(c) }, picture(buildingArt(c)), part('pd-name', sn(c)))), part('pd-badge', 'or')]),
  toll: (card, me) => [
    h('span', { class: 'pd-half', style: style(card.colours[0]) }, part('pd-name', sn(card.colours[0])), part('pd-big', String(rentFor(me, card.colours[0]) || '–'))),
    part('pd-badge', 'Rent'),
    h('span', { class: 'pd-half', style: style(card.colours[1]) }, part('pd-big', String(rentFor(me, card.colours[1]) || '–')), part('pd-name', sn(card.colours[1]))),
  ],
  action: (card) => [picture(cardArt(card.action)), part('pd-name', ACTION_NAMES[card.action]), part('pd-note', SHORT[card.action])],
  building: (card) => [picture(cardArt(card.action)), part('pd-name', ACTION_NAMES[card.action]), part('pd-big', `+${card.action === 'shed' ? SHED_BONUS : TOWER_BONUS}`), part('pd-note', 'rent')],
};

// What a screen reader hears after the card's name.
function faceLine(card, me) {
  if (card.kind === 'money') return 'bank it';
  if (card.kind === 'plot') return `rent ${Array.from({ length: COLOURS[card.colours[0]].size }, (_, i) => rentIf(card.colours[0], i + 1)).join(', ')}`;
  if (card.kind === 'wild') return 'wild plot';
  if (card.kind === 'toll') return `rent today ${card.colours.map((c) => `${sn(c)} ${rentFor(me, c)}`).join(', ')}`;
  return card.kind === 'building' ? `+${card.action === 'shed' ? SHED_BONUS : TOWER_BONUS} rent` : SHORT[card.action];
}

// A card in the hand. Each kind has its own shape, so a fanned hand reads at a glance.
function face(card, { me, order = 0, selected = false, pressed = null, onclick = null, note = null, fresh = false } = {}) {
  const kindClass = card.kind === 'action' && card.action === 'veto' ? ' pd-face--veto' : card.kind === 'money' && card.value === 10 ? ' pd-face--ten' : '';
  const attrs = { type: 'button', class: `pd-face pd-face--${card.kind}${kindClass}${selected ? ' pd-face--selected' : ''}${note ? ' pd-face--idle' : ''}${session.arrived.has(card.id) ? ' is-new' : ''}`, 'data-id': card.id, 'aria-label': `${nm(card)}, ${faceLine(card, me)}${fresh ? ', new' : ''}${note ? `, ${note}` : ''}` };
  attrs.style = `--i:${order}${card.kind === 'plot' ? `;${style(card.colours[0])}` : ''}`;
  if (pressed !== null) attrs['aria-pressed'] = String(pressed);
  if (onclick) attrs.onclick = onclick;
  return h('button', attrs, ...FACES[card.kind](card, me), fresh ? part('pd-face__new', 'New') : null);
}

// The last few things that happened, newest last.
function ticker(count) {
  const lines = session.log.slice(-count);
  return h('div', { role: 'log', 'aria-label': 'What just happened' }, h('ol', { class: 'pd-ticker' },
    ...(lines.length ? lines : [`Cards are dealt. First to ${roofsToWin(session.game.players.length)} roofs wins.`]).map((t) => h('li', {}, t))));
}

// How far to the goal: the number, and a thin bar that fills as roofs are raised.
function goal(n) {
  const need = roofsToWin(session.game.players.length);
  const got = Math.min(n, need);
  return h('span', { class: 'pd-goal' }, h('span', { class: 'pd-goal__bar', style: `--done:${got / need}`, 'aria-hidden': 'true' }), `${got}/${need} roofs`);
}

// The sets a player has on the table. Each one shows its building, how many plots it needs and what rent it charges.
function town(seat, { detail = true } = {}) {
  const player = session.game.players[seat];
  const colours = Object.keys(COLOURS).filter((c) => player.pieces.some((x) => x.colour === c));
  if (!colours.length) return detail && session.game.turns <= session.game.players.length ? h('p', { class: 'f-text pd-none' }, 'Play a plot card to start your town.') : null;
  return h('ul', { class: `pd-town${detail ? '' : ' pd-town--small'}` }, ...colours.map((c) => {
    const plots = player.pieces.filter((x) => x.colour === c && x.card.kind !== 'building').length;
    const built = player.pieces.filter((x) => x.colour === c && x.card.kind === 'building').length;
    const size = COLOURS[c].size;
    const full = plots >= size;
    const rent = rentFor(player, c);
    const label = `${sn(c)}: ${plots} of ${size}${full ? ', full set' : ''}${built ? ', built on' : ''}, rent ${rent}`;
    const slots = part('pd-slots', ...Array.from({ length: size }, (_, i) => part(`pd-slot${i < plots ? ' pd-slot--on' : ''}`)));
    const attrs = { class: `pd-lot${full ? ' pd-lot--full' : ''}${isNew(plotsOf(player, c)) ? ' is-new' : ''}`, style: style(c), 'aria-label': label };
    if (!detail) return h('li', attrs, picture(buildingArt(c)), slots);
    return h('li', attrs,
      part('pd-head', picture(buildingArt(c)), part('pd-name', sn(c))),
      slots,
      part('pd-lot__rent', part('pd-lot__word', 'Rent'), part('pd-big', String(rent))),
      built ? part('pd-lot__built', `${built} built`) : null);
  }));
}

const coins = (n) => `${n}\u00a0${n === 1 ? 'coin' : 'coins'}`;
const bankOf = (p) => p.bank.reduce((n, c) => n + c.value, 0);

function rival(seat) {
  const g = session.game;
  const p = g.players[seat];
  const acting = actorOf(g) === seat;
  return h('li', { class: `pd-opp${acting ? ' pd-opp--turn' : ''}` },
    h('p', { class: 'pd-opp__head' }, h('strong', {}, p.name), goal(roofsOf(p)),
      h('span', { class: 'pd-opp__meta' }, `${coins(bankOf(p))} · ${pluralCards(p.hand.length)}`)),
    town(seat, { detail: false }));
}

// The seat whose cards are on screen: you against the computer, otherwise whoever just lifted the curtain.
const viewSeat = () => (session.mode === 'bot' ? 0 : session.shownFor ?? 0);

function tableScreen() {
  const g = session.game;
  const seat = viewSeat();
  const me = g.players[seat];
  const mine = actorOf(g) === seat;
  const table = h('div', { class: 'pd-side pd-side--table' },
    h('ul', { class: 'pd-opps', 'aria-label': 'Other players' }, ...g.players.map((_, i) => i).filter((i) => i !== seat).map(rival)),
    ticker(3),
    h('section', { class: 'pd-own', 'aria-label': 'Your sets' },
      h('p', { class: 'pd-own__title' }, h('strong', {}, me.name === 'You' ? 'Your town' : `${me.name}'s town`), goal(roofsOf(me)),
        h('span', { class: 'pd-opp__meta' }, `Bank ${coins(bankOf(me))} · ${g.stock.length} in the deck`)),
      street(seat),
      town(seat)));
  const hand = h('div', { class: 'pd-side pd-side--hand' },
    h('section', { class: 'pd-hand', 'aria-label': 'Your hand' }, handFan(seat)));
  return h('main', { class: 'screen pd-table', id: 'main' }, table, hand, dock(seat, mine));
}

function handFan(seat) {
  const g = session.game;
  const hand = g.players[seat].hand;
  if (!hand.length) return h('p', { class: 'f-text' }, 'Your hand is empty. You draw five at the start of your next turn.');
  const mine = actorOf(g) === seat;
  const moves = mine && g.phase === 'turn' ? legalMoves(g).filter((m) => m.type !== 'end') : [];
  return h('div', { class: 'pd-fan' }, ...hand.map((card) => {
    const fresh = session.fresh.has(card.id);
    const order = [...session.arrived].indexOf(card.id);
    if (mine && g.phase === 'discard') {
      return face(card, { me: g.players[seat], order, fresh, pressed: session.picks.has(card.id), selected: session.picks.has(card.id), onclick: () => togglePick(card.id, hand.length - HAND_LIMIT) });
    }
    const selected = session.selected === card.id;
    const idle = mine && g.phase === 'turn' && !moves.some((m) => m.id === card.id);
    return face(card, { me: g.players[seat], order, fresh, selected, pressed: selected, note: idle ? 'cannot be played now' : null, onclick: () => { session.selected = selected ? null : card.id; draw(); } });
  }));
}

function togglePick(id, need) {
  if (session.picks.has(id)) session.picks.delete(id);
  else if (session.picks.size < need) session.picks.add(id);
  draw();
}

// Why a card cannot be played just now, in words.
function whyNot(card) {
  if (session.game.plays >= PLAYS_PER_TURN) return 'You have used your three plays. End your turn.';
  if (card.action === 'veto') return 'Keep it: it stops a card played against you.';
  if (card.kind === 'toll') return 'You need a plot in one of its colours before you can charge rent.';
  if (card.kind === 'building') return 'Buildings go on a finished quarter you own.';
  return 'Nothing to use it on yet.';
}

function explain(card) {
  if (card.kind === 'money') return 'Bank it. Only coins in the bank can pay what you owe.';
  if (card.kind === 'plot') {
    const { size } = COLOURS[card.colours[0]];
    return `${size} ${sn(card.colours[0])} plots finish the quarter, worth ${size} roofs.`;
  }
  if (card.kind === 'wild') return 'Counts as a plot in the colour you choose.';
  if (card.kind === 'toll') return 'Charge one player the rent for one of these colours. Finished quarters charge double.';
  return ACTION_TEXT[card.action];
}

// The bar at the foot, always on screen: whose turn it is and what just happened, then whatever you can do now. A chosen
// card opens it up into that card's own panel, over the foot of the screen, with every way to play it.
function dock(seat, mine) {
  const g = session.game;
  const card = mine && g.phase === 'turn' && session.selected ? g.players[seat].hand.find((c) => c.id === session.selected) : null;
  const box = h('div', { class: `pd-dock${card ? ' pd-dock--card' : ''}${mine && g.phase !== 'turn' ? ' pd-dock--answer' : ''}` });
  const say = (text, cls = 'pd-dock__hint') => h('p', { class: `f-text ${cls}` }, text);
  const title = (text, ...more) => h('p', { class: 'f-text pd-dock__title', role: 'status' }, text, ...more);
  // the last thing anyone did, not just whose turn it became
  const last = session.log.filter((line) => !/(^Your|'s) turn\.$/.test(line)).pop();
  if (!mine) {
    box.append(title(`${session.names[actorOf(g)]} is playing\u2026`), say(last ?? 'Their move shows here.', 'pd-dock__last'));
    return box;
  }
  if (g.phase === 'respond') { box.append(responsePanel(seat)); return box; }
  if (g.phase === 'discard') { box.append(discardPanel(seat)); return box; }
  const left = PLAYS_PER_TURN - g.plays;
  const close = () => { session.selected = null; draw(); };
  if (card) {
    const options = legalMoves(g).filter((m) => m.id === card.id);
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', nm(card));
    box.append(
      h('div', { class: 'pd-dock__row' }, title(nm(card)), btn('Close', close, 'secondary')),
      say(options.length ? explain(card) : whyNot(card), 'pd-dock__what'));
    if (options.length) box.append(h('div', { class: 'pd-options pd-options--moves' }, ...options.map((m) => btn(moveLabel(m, g), () => { session.selected = null; dispatch(m); }, 'primary'))));
    if (session.message) box.append(h('p', { class: 'f-text pd-error', role: 'alert' }, session.message));
    return box;
  }
  const pips = h('span', { class: 'pd-pips', 'aria-hidden': 'true' }, ...Array.from({ length: PLAYS_PER_TURN }, (_, i) => h('span', { class: `pd-pip${i < left ? ' pd-pip--on' : ''}` })));
  const who = seat === 0 && session.mode === 'bot' ? 'Your turn' : `${g.players[seat].name}'s turn`;
  box.append(h('div', { class: 'pd-dock__row' },
    h('div', { class: 'pd-dock__state' }, title(who, pips),
      say(left ? `Tap a card to play it. ${left}\u00a0${left === 1 ? 'play' : 'plays'}\u00a0left.` : 'No plays left. End your turn.')),
    btn('End my turn', () => { session.selected = null; dispatch({ type: 'end' }); })));
  const tip = firstTip(g, seat);
  if (tip || last) box.append(say(tip ?? last, 'pd-dock__last'));
  const extra = [
    session.history.length ? btn('Undo', undo, 'secondary') : null,
    session.mode === 'pass' ? btn('Hide my cards', () => { session.shownFor = null; session.selected = null; draw(); }, 'secondary') : null,
  ].filter(Boolean);
  if (extra.length) box.append(h('div', { class: 'pd-options pd-bar__global' }, ...extra));
  if (session.message) box.append(h('p', { class: 'f-text pd-error', role: 'alert' }, session.message));
  return box;
}

// A new player's first two turns name a card to start with, and why.
function firstTip(g, seat) {
  if (g.turns > g.players.length * 2 || g.plays) return null;
  const { hand } = g.players[seat];
  const plot = hand.find((c) => c.kind === 'plot');
  if (plot) return `Try ${nm(plot)}: plots build your town, and full quarters raise roofs.`;
  return hand.some((c) => c.kind === 'money') ? 'Try a coin card: coins in the bank pay the rent you owe.' : null;
}

function undo() {
  if (!session.history.length) return;
  const last = session.history.pop();
  session.game = last.game;
  session.log = last.log;
  session.selected = null;
  session.message = '';
  persist();
  draw();
}

function discardPanel(seat) {
  const g = session.game;
  const need = g.players[seat].hand.length - HAND_LIMIT;
  const have = session.picks.size;
  const go = btn('Discard', () => { const ids = [...session.picks]; session.picks = new Set(); dispatch({ type: 'discard', ids }); }, 'primary', { disabled: have === need ? null : true });
  return h('div', { class: 'pd-panel' },
    h('h2', { class: 'pd-h2' }, `Discard ${pluralCards(need)}`),
    h('p', { class: 'f-text pd-counter', role: 'status' }, `You can keep seven. Tap cards to throw away: ${have} of ${need} picked.`),
    h('div', { class: 'pd-options' }, go));
}

function responsePanel(seat) {
  const g = session.game;
  const pd = g.pending;
  const t = g.players[seat];
  const from = g.players[pd.from].name;
  const wrap = h('div', { class: 'pd-panel' });
  wrap.append(h('h2', { class: 'pd-h2' }, `${from} played ${cardLabel(pd.card)}`));
  const veto = t.hand.find((c) => c.action === 'veto');
  const holds = veto ? [btn('Refuse', () => dispatch({ type: 'veto', id: veto.id }), 'secondary')] : [];
  if (pd.kind === 'toll' || pd.kind === 'party' || pd.kind === 'gift') {
    const assets = t.bank.map((c) => ({ id: c.id, value: c.value }));
    const total = assets.reduce((n, a) => n + a.value, 0);
    const need = Math.min(pd.amount, total);
    const loose = total < pd.amount ? loosePlots(t) : [];
    let plot = null;
    const picked = new Set();
    const counter = h('p', { class: 'f-text pd-counter', role: 'status' });
    const pay = btn('Pay', () => dispatch({ type: 'pay', ids: [...picked, ...(plot ? [plot] : [])] }), 'primary', { disabled: true });
    const sync = () => {
      const sum = assets.filter((a) => picked.has(a.id)).reduce((n, a) => n + a.value, 0);
      const ready = sum >= need && (!loose.length || plot);
      counter.textContent = `${need ? `Picked ${sum} of ${need} coins.` : 'You have no coins.'}${loose.length ? ` ${plot ? 'Plot picked.' : 'Now pick one plot.'}` : ''}`;
      pay.textContent = need || loose.length ? 'Pay' : 'Carry on';
      pay.disabled = !ready;
      pay.toggleAttribute('disabled', !ready);
    };
    const list = h('div', { class: 'pd-options pd-options--moves' });
    for (const a of assets) {
      const b = h('button', { type: 'button', class: 'f-btn f-btn--secondary pd-btn pd-pick', 'aria-pressed': 'false', onclick: () => {
        if (picked.has(a.id)) picked.delete(a.id); else picked.add(a.id);
        b.setAttribute('aria-pressed', String(picked.has(a.id)));
        sync();
      } }, coins(a.value));
      list.append(b);
    }
    const plotButtons = loose.map((x) => h('button', { type: 'button', class: 'f-btn f-btn--secondary pd-btn pd-pick', 'aria-pressed': 'false', onclick: (e) => {
      plot = plot === x.card.id ? null : x.card.id;
      for (const other of plotButtons) other.setAttribute('aria-pressed', String(other === e.currentTarget && plot !== null));
      sync();
    } }, nm(x.card)));
    list.append(...plotButtons);
    sync();
    const why = total < pd.amount ? ` You hold ${total}, so you give it all, ${loose.length ? `and hand ${from} one plot` : `and ${from} draws a card`}.` : ' Tap what to hand over. No change is given.';
    wrap.append(h('p', { class: 'f-text' }, `Pay ${coins(pd.amount)} to ${from}.${why}`), list, counter, h('div', { class: 'pd-options' }, pay, ...holds));
  } else {
    const taken = pd.kind === 'takeover' ? `a plot slide out of your finished ${sn(pd.arg.colour)} quarter, back into your hand` : nm(t.pieces.find((x) => x.card.id === pd.arg.piece)?.card);
    wrap.append(h('p', { class: 'f-text' }, pd.kind === 'takeover' ? `${from} wants to make ${taken}.` : `${from} wants to take ${taken || 'a plot'}.`));
    wrap.append(h('div', { class: 'pd-options' }, btn('Let it happen', () => dispatch({ type: 'accept' }), 'primary'), ...holds));
  }
  return wrap;
}

function cardLabel(id) {
  const card = [...session.game.players.flatMap((p) => p.hand), ...session.game.discard].find((c) => c.id === id);
  return card ? nm(card) : 'a card';
}

function moveLabel(m, g) {
  const me = g.players[g.turn];
  const card = me.hand.find((c) => c.id === m.id);
  const name = (seat) => g.players[seat].name;
  switch (m.type) {
    case 'bank': return `Bank ${coins(card.value)}`;
    case 'play':
      return card.kind === 'building' ? `Build on ${sn(m.colour)}` : `Add to ${sn(m.colour)}`;
    case 'act': {
      if (card.kind === 'toll') return `Charge ${name(m.arg.seat)} ${rentFor(me, m.arg.colour) * (g.double ? 2 : 1)} for ${sn(m.arg.colour)}`;
      switch (card.action) {
        case 'pocket': return `Draw ${surveyCount(me)}`;
        case 'twice': return 'Double my next rent';
        case 'party': return 'Everyone pays me 2';
        case 'gift': return `${name(m.arg.seat)} pays 3`;
        case 'takeover': return `Slide ${name(m.arg.seat)}'s ${sn(m.arg.colour)}`;
        case 'pickpocket': {
          const piece = g.players[m.arg.seat].pieces.find((x) => x.card.id === m.arg.piece);
          return `Take ${piece ? nm(piece.card) : 'a plot'} from ${name(m.arg.seat)}`;
        }
        case 'switch': {
          const theirs = g.players[m.arg.seat].pieces.find((x) => x.card.id === m.arg.theirs);
          return `Swap for ${name(m.arg.seat)}'s ${theirs ? nm(theirs.card) : 'plot'}`;
        }
        default: return ACTION_NAMES[card.action] ?? 'Play';
      }
    }
    default: return 'Play';
  }
}

function resultScreen() {
  const g = session.game;
  const w = g.players[g.winner];
  const you = w.name === 'You';
  const why = g.endReason === 'turn-cap' ? 'The turn limit was reached. Most roofs, then the most value, wins.' : `${you ? 'You' : w.name} raised ${roofsOf(w)} roofs.`;
  const again = () => startGame(session.mode, session.mode === 'bot' ? session.names.slice(1) : session.names, session.skin);
  return h('main', { class: 'screen pd-result', id: 'main' },
    street(g.winner, 'pd-street--lead'),
    h('div', { class: 'pd-result__head' },
      h('p', { class: 'f-text pd-eyebrow' }, `Game over after ${g.turns} turns`),
      h('h1', { class: 'pd-h1' }, you ? 'You win' : `${w.name} wins`),
      h('p', { class: 'f-text' }, why),
      h('div', { class: 'pd-options' },
        btn('Play again', again),
        btn('Change players', () => { saved.clear(); go('setup'); }, 'secondary'))),
    h('ul', { class: 'pd-opps', 'aria-label': 'Final sets' }, ...g.players.map((p, i) => h('li', { class: `pd-opp${i === g.winner ? ' pd-opp--turn' : ''}` },
      h('p', { class: 'pd-opp__head' }, h('strong', {}, p.name), goal(roofsOf(p)), h('span', { class: 'pd-opp__meta' }, `Bank ${coins(bankOf(p))}`)),
      town(i, { detail: false })))));
}

// show() draws a screen; go() also adds a history entry, so Back returns to the screen before it.
// Away from the table there is no game in hand (it is saved after every move), so a computer still thinking can't draw its
// move over the setup screen, and Back to the table picks the saved game up again.
function show(name) {
  if (name !== 'play') session = null;
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  try {
    if (name === 'play' && !session) restore();
    if (name === 'play') draw();
    else app.replaceChildren(screens[name]());
  } catch (err) { troubleScreen(err); }
  window.scrollTo(0, 0);
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}
function draw() {
  if (!session) return show('home');
  try { paint(); } catch (err) { troubleScreen(err); }
}
function paint() {
  const bar = h('div', { class: 'f-playbar' });
  const screen = screens.play();
  screen.prepend(bar);
  app.replaceChildren(screen);
  markSeen();
  mountMenu({ mount: bar, config: menuFor(session.game.over), stack, ctx: () => ({ inProgress: !session?.game.over }),
    on: { home: () => { session = null; show('home'); stack.reset(); }, fresh: () => go('setup'), end: () => { saved.clear(); session = null; stack.reset(); show('home'); } } });
  scheduleBot();
  const log = app.querySelector('.pd-ticker');
  if (log) log.scrollTop = log.scrollHeight;
  // a new pair of eyes, or the computers' turn: back to the top, where the other players are
  const view = `${session.shownFor}:${actorOf(session.game) === viewSeat()}`;
  if (view !== session.scrolledFor || session.game.over) window.scrollTo(0, 0);
  session.scrolledFor = view;
  // room at the foot of the page for an open panel, so every card can still be scrolled above it
  const open = app.querySelector('.pd-dock--card');
  const over = open && getComputedStyle(open).position === 'fixed' ? open.offsetHeight : 0;
  if (over) app.querySelector('.pd-hand').style.paddingBottom = `${over}px`;
  // and the chosen card moves up only as far as it takes to clear the panel, never off the top
  const chosen = session.selected && app.querySelector(`[data-id="${session.selected}"]`);
  if (chosen) {
    const r = chosen.getBoundingClientRect();
    const hidden = r.bottom - (window.innerHeight - over);
    if (over && hidden > 0) window.scrollBy(0, Math.max(0, Math.min(hidden, r.top - 64)));
  }
}

// The computer plays its seats on a short delay, so each move can be read.
function scheduleBot() {
  if (!session || session.mode !== 'bot' || session.game.over) return;
  const actor = actorOf(session.game);
  if (actor === 0) return;
  if (botTimer) return;
  botTimer = setTimeout(() => {
    botTimer = null;
    const game = session.game;
    // The search runs in slices so the page stays responsive; an answer for a position that has moved on is dropped.
    // Should the search ever fail, any legal move will do: the game must not stop at "is playing".
    computerMoveAsync(game, level()).catch(() => null).then((found) => {
      if (!session || session.game !== game) return;
      const m = found ?? legalMoves(game)[0];
      try {
        const { lines } = play(m);
        session.log = [...session.log, ...lines].slice(-LOG_KEEP);
      } catch (err) {
        if (!(err instanceof InvalidMove)) throw err;
      }
      persist();
      draw();
    });
  }, 1100);
}

arrive();
if (new URLSearchParams(window.location.search).has('retry')) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.hash);
startMascot();
show('home');
document.documentElement.dataset.ready = '1'; // index.html watches for this, and helps when it never comes
const idle = () => session === null && stack.depth === 0;
moveOn({ idle });
try { if ('serviceWorker' in navigator) keepFresh({ registration: navigator.serviceWorker.register('/sw.js'), idle }); } catch { /* refused here: the game plays on without it */ }
