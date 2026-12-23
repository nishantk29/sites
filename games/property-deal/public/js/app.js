// Property Deal screens: home, setup (pass the phone or play the computer), the table, the curtain, card answers and the
// result. Rules live in engine.js; this file only draws the state and sends moves. The curtain renders with no cards,
// names of plots or card ids in it, so a hand is never on screen while the phone is passed.
import { homeHtml, startMascot } from './home.js';
import { emblem } from './emblem.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, lastSetup, enterStarts } from './play.js';
import { newGame, apply, legalMoves, viewFor, actorOf, rentFor, InvalidMove } from './engine.js';
import { computerMoveAsync } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { COLOURS, ACTION_NAMES, HAND_LIMIT, PLAYS_PER_TURN, PLOT_VALUE } from './cards-data.js';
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

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

function persist() {
  if (session) saved.save({ game: session.game, mode: session.mode, names: session.names, skin: session.skin, shownFor: null });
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
    ...freshUi(),
  };
  persist();
  go('play');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = { game: rec.game, mode: rec.mode, names: rec.names, skin: isSkin(rec.skin) ? rec.skin : DEFAULT_SKIN, humans: rec.mode === 'bot' ? [0] : rec.names.map((_, i) => i), shownFor: null, message: '', ...freshUi() };
  go('play');
}

// Per-view state that is never saved: the selected card, discard picks, and undo history for this turn.
function freshUi() {
  return { selected: null, picks: new Set(), history: [] };
}

function dispatch(move) {
  if (!session) return;
  try {
    const before = session.game;
    const next = apply(before, move);
    // Undo is for your own plays this turn: remember the state before each play, clear it when the turn ends or a card is answered.
    if (before.phase === 'turn' && move.type !== 'end' && next.turn === before.turn) session.history.push(before);
    else session.history = [];
    session.game = next;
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
      ...LEVELS.map((l) => btn(LEVEL_WORD[l], () => { saveLevel('property-deal', l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, l === now ? 'primary' : 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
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
      title: 'Property Deal',
      tagline: 'A property card game for two to five players: bank money, charge rent and be the first to finish three sets.',
      emblem: emblem('property-deal'),
      facts: ['2 to 5 players', 'Solo or pass the phone', 'First to three sets'],
      steps: [{ icon: 'draw', text: 'Draw two, play up to three' }, { icon: 'cash', text: 'Bank money and charge rent' }, { icon: 'house', text: 'Complete three sets to win' }],
      primary: resume ? { label: 'Resume game', act: 'resume', detail: at } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    // Opens as last time (mode, seats, names). Seats are four chips, not a select; names and skin are optional and tucked
    // away, so a returning player goes Start, Deal: two taps, and Deal is on screen without scrolling.
    const setups = lastSetup('property-deal');
    const last = setups.load();
    let mode = last && (last.mode === 'bot' || last.mode === 'pass') ? last.mode : 'pass';
    let seats = last && [2, 3, 4, 5].includes(last.seats) ? last.seats : 3;
    const names = h('div', { class: 'pd-names' });
    const count = h('div', { class: 'pd-modes pd-seats', role: 'group', 'aria-labelledby': 'pd-seats-label' });
    const paintSeats = () => count.replaceChildren(...[2, 3, 4, 5].map((n) => btn(String(n), () => { seats = n; paintSeats(); drawNames(); }, n === seats ? 'primary' : 'secondary', { 'aria-pressed': String(n === seats), 'aria-label': `${n} players` })));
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
    const paintModes = () => {
      modeButtons.replaceChildren(
        btn('Pass the phone', () => { mode = 'pass'; paintModes(); drawNames(); }, mode === 'pass' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'pass' }),
        btn('Play the computer', () => { mode = 'bot'; paintModes(); drawNames(); }, mode === 'bot' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'bot' }),
      );
    };
    paintModes();
    paintSeats();
    drawNames();
    return h('main', { class: 'screen pd-setup', id: 'main' },
      h('h1', { class: 'pd-h1' }, 'Set up the game'),
      last ? h('p', { class: 'f-text' }, 'Set up as last time. Change anything, or deal.') : null,
      modeButtons,
      h('div', { class: 'pd-field' }, h('span', { class: 'f-text', id: 'pd-seats-label' }, 'How many seats'), count),
      levelBox(),
      btn('Deal the cards', deal),
      h('details', { class: 'f-more' }, h('summary', {}, 'Names and skin (optional)'), names, skinBox()));
  },

  play: () => {
    const g = session.game;
    const actor = actorOf(g);
    if (g.over) return resultScreen();
    if (session.mode === 'pass' && actor !== session.shownFor) return curtainScreen(actor);
    if (session.mode === 'bot' && actor !== 0) return botWaitScreen();
    return tableScreen();
  },
};

function curtainScreen(seat) {
  const name = session.names[seat];
  return h('main', { class: 'screen pd-curtain', id: 'main' },
    h('p', { class: 'f-text pd-eyebrow' }, 'Pass the phone'),
    h('h1', { class: 'pd-h1' }, `Hand to ${name}`),
    h('p', { class: 'f-text' }, 'Everyone else look away. The cards show once you lift the curtain.'),
    btn(`I am ${name}, show my cards`, () => {
      session.shownFor = seat;
      draw();
    }),
  );
}

function botWaitScreen() {
  return h('main', { class: 'screen', id: 'main' },
    h('h1', { class: 'pd-h1' }, `${session.names[actorOf(session.game)]} is thinking`),
    h('p', { class: 'f-text', role: 'status' }, 'The computer is taking its turn.'));
}


const HEX = { brick: '#B23A2E', sky: '#2F6FB0', moss: '#4E7A35', plum: '#6E3A86', sand: '#B8914A', ink: '#2B3150', rose: '#C84C7E', teal: '#1F8A7D', ember: '#D0622A', frost: '#7FB8CF' };
const LETTER = { brick: 'B', sky: 'S', moss: 'M', plum: 'P', sand: 'D', ink: 'I', rose: 'R', teal: 'T', ember: 'E', frost: 'F' };
const PATTERN = ['pd-pat-stripes', 'pd-pat-dots', 'pd-pat-grid'];
const pluralCards = (n) => `${n} ${n === 1 ? 'card' : 'cards'}`;
const luminous = (hex) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const patternOf = (colour) => PATTERN[Object.keys(COLOURS).indexOf(colour) % PATTERN.length];

// A card face. Plots show their set letter, pattern and colour name; money shows its amount; every face shows its name.
function face(card, { selected = false, pressed = null, onclick = null, extra = null } = {}) {
  const colours = card.colours ?? (card.colour ? [card.colour] : []);
  let band; let letter = ''; let label = '';
  const fgFor = (hex) => (luminous(hex) > 0.35 ? '#111113' : '#FFFFFF');
  if (card.kind === 'plot' || card.kind === 'wild') {
    const a = colours[0];
    const b = colours[1] ?? colours[0];
    band = { a: HEX[a], b: HEX[b], fg: fgFor(HEX[a]) };
    letter = card.kind === 'wild' ? 'W' : LETTER[a];
    label = card.kind === 'wild' ? 'Wild' : (session?.skin && session.skin !== DEFAULT_SKIN ? sn(a) : 'Plot');
  } else if (card.kind === 'money') {
    band = { a: '#2B3150', b: '#2B3150', fg: '#FFFFFF' };
    letter = String(card.value);
    label = 'Money';
  } else if (card.kind === 'toll') {
    band = { a: HEX[colours[0]], b: HEX[colours[1]], fg: '#FFFFFF' };
    letter = 'R';
    label = 'Rent';
  } else if (card.kind === 'building') {
    band = { a: '#111113', b: '#111113', fg: '#F3F4F6' };
    letter = card.action === 'shed' ? '+3' : '+4';
    label = 'Building';
  } else {
    band = { a: '#F2C14E', b: '#F2C14E', fg: '#111113' };
    letter = 'A';
    label = 'Action';
  }
  const kindPattern = card.kind === 'plot' ? patternOf(colours[0]) : (card.kind === 'wild' || card.kind === 'toll') ? 'pd-pat-stripes' : '';
  const amount = card.kind === 'plot' || card.kind === 'wild' ? `Worth ${card.value ?? 2}` : '';
  const attrs = { type: 'button', class: `pd-face pd-face--${card.kind}${selected ? ' pd-face--selected' : ''}`, 'aria-label': `${nm(card)}${amount ? `, ${amount}` : ''}` };
  if (pressed !== null) attrs['aria-pressed'] = String(pressed);
  if (onclick) attrs.onclick = onclick;
  const bandEl = h('span', { class: `pd-band ${kindPattern}`, style: `--a:${band.a};--b:${band.b};--fg:${band.fg}`, 'aria-hidden': 'true' },
    h('span', { class: 'pd-letter' }, letter));
  return h('button', attrs, bandEl,
    h('span', { class: 'pd-face__kind' }, label),
    h('span', { class: 'pd-face__name' }, nm(card)),
    amount ? h('span', { class: 'pd-face__amount' }, amount) : null,
    extra);
}

function tableScreen() {
  const g = session.game;
  const view = viewFor(g, session.shownFor ?? 0);
  const seat = view.phase === 'respond' ? view.pending.target : g.turn;
  const me = g.players[seat];
  const withPrompt = view.phase === 'respond' || view.phase === 'discard';

  const opps = h('ul', { class: 'pd-opps', 'aria-label': 'Other players' },
    ...view.players.filter((p) => p.seat !== seat).map((p) => oppRow(p, g.turn)));
  const centre = h('section', { class: 'pd-centre', 'aria-label': 'Table' },
    h('div', { class: 'pd-pile' },
      h('p', { class: 'f-text pd-pile__stock' }, `Stock ${view.stockCount}`),
      view.discardTop ? face(g.discard[g.discard.length - 1], {}) : h('p', { class: 'f-text pd-pile__none' }, 'Discard is empty')),
    h('p', { class: 'f-text pd-status', role: 'status' }, statusText(view, me, seat)),
    h('div', { class: 'pd-own' }, h('p', { class: 'pd-own__title' }, me.name === 'You' ? 'Your sets' : `${me.name}'s sets`), trackerFor(view.players[seat])));
  const parts = [opps, centre];
  if (view.phase === 'respond') parts.push(h('section', { class: 'pd-prompt', 'aria-label': 'Answer' }, responsePanel(seat)));
  if (view.phase === 'discard') parts.push(h('section', { class: 'pd-prompt', 'aria-label': 'Discard' }, discardPanel(seat)));
  parts.push(h('section', { class: 'pd-hand', 'aria-label': 'Your hand' }, handFan(seat), view.phase === 'turn' ? actionBar(seat) : null));
  if (session.message) parts.push(h('p', { class: 'f-text pd-error', role: 'alert' }, session.message));
  if (session.mode === 'pass') parts.push(h('p', { class: 'pd-pass' }, btn('Pass the phone', () => { session.shownFor = null; session.selected = null; draw(); }, 'secondary')));
  return h('main', { class: `screen pd-table${withPrompt ? ' pd-table--prompt' : ''}`, id: 'main' }, ...parts);
}

function statusText(view, me, seat) {
  if (view.phase === 'respond') return `${me.name}, answer ${session.game.players[view.pending.from].name}'s card below.`;
  if (view.phase === 'discard') return `${me.name}: discard ${pluralCards(me.hand.length - HAND_LIMIT)} to get down to seven.`;
  const left = PLAYS_PER_TURN - session.game.plays;
  return `${me.name}, ${left} ${left === 1 ? 'play' : 'plays'} left. Tap a card, then pick what to do with it.${session.mode === 'bot' ? ` Computers: ${LEVEL_WORD[level()]}.` : ''}`;
}

function oppRow(p, turn) {
  return h('li', { class: `pd-opp${p.seat === turn ? ' pd-opp--turn' : ''}` },
    h('p', { class: 'pd-opp__name' }, h('strong', {}, p.name), p.seat === turn ? ' (turn)' : ''),
    h('p', { class: 'f-text pd-opp__meta' }, `${pluralCards(p.handCount)} · bank ${p.bankTotal} · ${p.full.length} of 3 full`),
    trackerFor(p));
}

// Mini set tracker: one row per colour the player holds. Dots fill as plots arrive; a full set is marked.
function trackerFor(p) {
  const colours = Object.keys(COLOURS).filter((c) => p.pieces.some((x) => x.colour === c));
  if (!colours.length) return h('p', { class: 'f-text pd-none' }, 'No sets yet');
  return h('div', { class: 'pd-tracker' }, ...colours.map((c) => {
    const plots = p.pieces.filter((x) => x.colour === c && x.kind !== 'building').length;
    const built = p.pieces.some((x) => x.colour === c && x.kind === 'building');
    const size = COLOURS[c].size;
    const full = plots >= size;
    const dots = Array.from({ length: size }, (_, i) => h('span', { class: `pd-dot${i < plots ? ' pd-dot--on' : ''}`, 'aria-hidden': 'true' }));
    return h('span', { class: `pd-mini${full ? ' pd-mini--full' : ''}`, 'aria-label': `${sn(c)} ${plots} of ${size}${full ? ', full' : ''}${built ? ', built' : ''}` },
      h('span', { class: 'pd-mini__letter', style: `--band:${HEX[c]};--fg:${luminous(HEX[c]) > 0.35 ? '#111113' : '#FFFFFF'}`, 'aria-hidden': 'true' }, LETTER[c]),
      h('span', { class: 'pd-mini__name' }, sn(c)),
      h('span', { class: 'pd-dots' }, ...dots),
      h('span', { class: 'pd-mini__count' }, `${plots}/${size}${built ? ' +' : ''}`));
  }));
}

function handFan(seat) {
  const g = session.game;
  const hand = g.players[seat].hand;
  const moves = legalMoves(g).filter((m) => m.type !== 'end');
  if (!hand.length) return h('p', { class: 'f-text' }, 'Your hand is empty.');
  const discarding = g.phase === 'discard';
  return h('div', { class: 'pd-fan' }, ...hand.map((card) => {
    if (discarding) {
      return face(card, { pressed: session.picks.has(card.id), selected: session.picks.has(card.id), onclick: () => togglePick(card.id, hand.length - HAND_LIMIT) });
    }
    const selected = session.selected === card.id;
    const playable = moves.some((m) => m.id === card.id);
    return face(card, { selected, pressed: selected, onclick: () => { session.selected = selected ? null : card.id; draw(); }, extra: playable ? null : h('span', { class: 'pd-face__note' }, 'No play') });
  }));
}

function togglePick(id, need) {
  if (session.picks.has(id)) session.picks.delete(id);
  else if (session.picks.size < need) session.picks.add(id);
  draw();
}

// One action bar for the selected card: every legal way to play it, plus end turn and undo.
function actionBar(seat) {
  const g = session.game;
  const card = session.selected ? g.players[seat].hand.find((c) => c.id === session.selected) : null;
  const options = card ? legalMoves(g).filter((m) => m.id === card.id) : [];
  const bar = h('div', { class: 'pd-bar' });
  if (!card) {
    bar.append(h('p', { class: 'f-text pd-bar__hint' }, 'Tap a card to choose what to do with it.'));
  } else if (!options.length) {
    bar.append(h('p', { class: 'f-text pd-bar__hint' }, `${nm(card)} cannot be played right now.`));
  } else {
    bar.append(h('p', { class: 'f-text pd-bar__hint' }, `${nm(card)}:`));
    const row = h('div', { class: 'pd-options' });
    for (const m of options.slice(0, 12)) row.append(btn(moveLabel(m, g), () => { session.selected = null; dispatch(m); }, 'secondary'));
    if (options.length > 12) row.append(h('p', { class: 'f-text' }, `${options.length - 12} more choices: pick a different target from the list.`));
    bar.append(row);
  }
  bar.append(h('div', { class: 'pd-options pd-bar__global' },
    btn('End my turn', () => { session.selected = null; dispatch({ type: 'end' }); }, 'primary'),
    btn('Undo last play', undo, 'secondary', { disabled: session.history.length === 0 ? true : null })));
  return bar;
}

function undo() {
  if (!session.history.length) return;
  session.game = session.history.pop();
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
    h('h2', { class: 'pd-h2' }, 'Discard to seven'),
    h('p', { class: 'f-text pd-counter', role: 'status' }, `Picked ${have} of ${need}. Tap cards in your hand to choose.`),
    go);
}

function responsePanel(seat) {
  const g = session.game;
  const pd = g.pending;
  const t = g.players[seat];
  const from = g.players[pd.from].name;
  const wrap = h('div', { class: 'pd-panel' });
  wrap.append(h('h2', { class: 'pd-h2' }, `${from} played ${cardLabel(pd.card)}`));
  const veto = t.hand.find((c) => c.action === 'veto');
  const holds = veto ? [btn('Veto it', () => dispatch({ type: 'veto', id: veto.id }), 'secondary')] : [];
  if (pd.kind === 'toll' || pd.kind === 'party' || pd.kind === 'gift') {
    const assets = [...t.bank.map((c) => ({ id: c.id, value: c.value, card: c })), ...t.pieces.filter((x) => x.card.kind !== 'building').map((x) => ({ id: x.card.id, value: PLOT_VALUE, card: x.card }))];
    const total = assets.reduce((n, a) => n + a.value, 0);
    const need = Math.min(pd.amount, total);
    const picked = new Set();
    const counter = h('p', { class: 'f-text pd-counter', role: 'status' });
    const pay = btn('Pay', () => dispatch({ type: 'pay', ids: [...picked] }), 'primary', { disabled: true });
    const sync = () => {
      const sum = assets.filter((a) => picked.has(a.id)).reduce((n, a) => n + a.value, 0);
      counter.textContent = `Picked ${sum} of ${need} owed${total < pd.amount ? ` (you hold ${total}, so you give everything)` : ''}.`;
      pay.disabled = sum < need;
      pay.toggleAttribute('disabled', sum < need);
    };
    const list = h('div', { class: 'pd-options' });
    for (const a of assets) {
      const b = h('button', { type: 'button', class: 'f-btn f-btn--secondary pd-btn pd-pick', 'aria-pressed': 'false', onclick: () => {
        if (picked.has(a.id)) picked.delete(a.id); else picked.add(a.id);
        b.setAttribute('aria-pressed', String(picked.has(a.id)));
        sync();
      } }, a.card.kind === 'money' ? `${a.card.value} million` : nm(a.card));
      list.append(b);
    }
    sync();
    wrap.append(h('p', { class: 'f-text' }, `Pay ${pd.amount} to ${from}. Overpaying is fine; no change is given.`), list, counter, pay, ...holds);
  } else {
    wrap.append(h('p', { class: 'f-text' }, `${from} wants to ${pd.kind === 'takeover' ? 'take a full set' : 'take a plot'} from you.`));
    wrap.append(btn('Let it happen', () => dispatch({ type: 'accept' }), 'secondary'), ...holds);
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
    case 'bank': return `Bank ${card.value} million`;
    case 'play':
      return card.kind === 'building' ? `Build on ${sn(m.colour)}` : `Add to ${sn(m.colour)}`;
    case 'act': {
      if (card.kind === 'toll') return `Collect ${sn(m.arg.colour)} rent (${rentFor(me, m.arg.colour) * (g.double ? 2 : 1)})`;
      switch (card.action) {
        case 'pocket': return 'Draw two';
        case 'twice': return 'Double your next toll';
        case 'party': return 'Block Party: each pays 2';
        case 'gift': return `Gift Round: ${name(m.arg.seat)} pays 3`;
        case 'takeover': return `Take ${sn(m.arg.colour)} from ${name(m.arg.seat)}`;
        case 'pickpocket': {
          const piece = g.players[m.arg.seat].pieces.find((x) => x.card.id === m.arg.piece);
          return `Take ${piece ? nm(piece.card) : 'a plot'} from ${name(m.arg.seat)}`;
        }
        case 'switch': {
          const theirs = g.players[m.arg.seat].pieces.find((x) => x.card.id === m.arg.theirs);
          return `Swap with ${name(m.arg.seat)}'s ${theirs ? nm(theirs.card) : 'plot'}`;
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
  const why = g.endReason === 'sets' ? `${w.name} completed three full sets.` : 'The turn limit was reached. Most full sets, then the most value, wins.';
  return h('main', { class: 'screen', id: 'main' },
    h('p', { class: 'f-text pd-eyebrow' }, 'Game over'),
    h('h1', { class: 'pd-h1' }, `${w.name} wins`),
    h('p', { class: 'f-text' }, why),
    btn('New game', () => { saved.clear(); session = null; go('setup'); }));
}

// show() draws a screen; go() also adds a history entry, so Back returns to the screen before it.
function show(name) {
  if (name === 'home') session = null;
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  app.replaceChildren(screens[name]());
  window.scrollTo(0, 0);
  if (name === 'play') scheduleBot();
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}
function draw() {
  if (!session) return show('home');
  const bar = h('div', { class: 'f-playbar' });
  const screen = screens.play();
  screen.prepend(bar);
  app.replaceChildren(screen);
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: !session?.game.over, roundOver: session?.game.over }),
    on: { home: () => { session = null; show('home'); stack.reset(); }, newRound: () => go('setup'), end: () => { saved.clear(); session = null; stack.reset(); show('home'); } } });
  scheduleBot();
  window.scrollTo(0, 0);
}

// The computer plays its seats on a short delay, so each move can be read.
function scheduleBot() {
  if (!session || session.mode !== 'bot' || session.game.over) return;
  const actor = actorOf(session.game);
  if (actor === 0) return;
  if (botTimer) clearTimeout(botTimer);
  botTimer = setTimeout(() => {
    botTimer = null;
    const game = session.game;
    // The search runs in slices so the page stays responsive; an answer for a position that has moved on is dropped.
    computerMoveAsync(game, level()).then((m) => {
      if (!m || !session || session.game !== game) return;
      try {
        session.game = apply(session.game, m);
      } catch (err) {
        if (!(err instanceof InvalidMove)) throw err;
      }
      persist();
      draw();
    });
  }, 450);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
