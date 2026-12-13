// Property Deal screens: home, setup (pass the phone or play the computer), the table, the curtain, card answers and the
// result. Rules live in engine.js; this file only draws the state and sends moves. The curtain renders with no cards,
// names of plots or card ids in it, so a hand is never on screen while the phone is passed.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { newGame, apply, legalMoves, viewFor, actorOf, rentFor, botMove as botPick, InvalidMove } from './engine.js';
import { COLOURS, ACTION_NAMES, ACTION_TEXT, HAND_LIMIT, PLAYS_PER_TURN } from './cards-data.js';

const app = document.getElementById('app');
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
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} pd-btn`, onclick, ...extra }, label);

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && !session.game.over });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

function persist() {
  if (session) saved.save({ game: session.game, mode: session.mode, names: session.names, shownFor: null });
}

function startGame(mode, names) {
  saved.clear();
  const seed = `${Date.now()}`;
  const list = mode === 'bot' ? ['You', ...names] : names;
  session = {
    game: newGame({ names: list, seed }),
    mode,
    names: list,
    humans: mode === 'bot' ? [0] : list.map((_, i) => i),
    shownFor: null,
    message: '',
  };
  persist();
  go('play');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = { game: rec.game, mode: rec.mode, names: rec.names, humans: rec.mode === 'bot' ? [0] : rec.names.map((_, i) => i), shownFor: null, message: '' };
  go('play');
}

function dispatch(move) {
  if (!session) return;
  try {
    session.game = apply(session.game, move);
    session.message = '';
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.message = err.message;
  }
  persist();
  draw();
}

// ---------- screens ----------

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Property Deal',
      tagline: 'Collect sets, pay rent, steal a set, win with three.',
      players: 'For 2 to 5 players, or you and the computer',
      primary: resume ? { label: 'Resume game', act: 'resume', note: 'Pick up where you left off.' } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    let mode = 'pass';
    const names = h('div', { class: 'pd-names' });
    const count = h('select', { id: 'pd-count', class: 'pd-select', 'aria-label': 'Number of players' },
      ...[2, 3, 4, 5].map((n) => h('option', { value: n, selected: n === 3 ? true : null }, `${n} players`)));
    const inputs = [];
    const drawNames = () => {
      names.replaceChildren();
      inputs.length = 0;
      const n = Number(count.value);
      const howMany = mode === 'bot' ? n - 1 : n;
      for (let i = 0; i < howMany; i += 1) {
        const label = mode === 'bot' ? `Computer ${i + 1}` : `Player ${i + 1}`;
        const input = h('input', { class: 'pd-input', type: 'text', maxlength: 20, value: label, 'aria-label': `Name for player ${i + 1}`, autocomplete: 'off' });
        inputs.push(input);
        names.append(h('label', { class: 'pd-field' }, h('span', { class: 'f-text' }, mode === 'bot' ? `Opponent ${i + 1}` : `Name ${i + 1}`), input));
      }
    };
    const modeButtons = h('div', { class: 'pd-modes', role: 'group', 'aria-label': 'How to play' });
    const paintModes = () => {
      modeButtons.replaceChildren(
        btn('Pass the phone', () => { mode = 'pass'; paintModes(); drawNames(); }, mode === 'pass' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'pass' }),
        btn('Play the computer', () => { mode = 'bot'; paintModes(); drawNames(); }, mode === 'bot' ? 'primary' : 'secondary', { 'aria-pressed': mode === 'bot' }),
      );
    };
    paintModes();
    count.addEventListener('change', drawNames);
    drawNames();
    return h('main', { class: 'screen', id: 'main' },
      h('h1', { class: 'pd-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, 'Pass the phone between players, or play one seat against the computer.'),
      modeButtons,
      h('label', { class: 'pd-field' }, h('span', { class: 'f-text' }, 'How many seats'), count),
      names,
      btn('Deal the cards', () => {
        const clean = inputs.map((i, k) => i.value.trim() || `Player ${k + 1}`);
        startGame(mode, clean);
      }));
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

function tableScreen() {
  const g = session.game;
  const view = viewFor(g, session.shownFor ?? 0);
  const seat = view.phase === 'respond' ? view.pending.target : g.turn;
  const me = g.players[seat];

  const scores = h('ul', { class: 'pd-table-list', 'aria-label': 'Players and sets' }, ...view.players.map((p) => playerRow(p, g.turn)));

  const status = h('p', { class: 'f-text pd-status', role: 'status' },
    view.phase === 'respond' ? `${me.name}, answer ${g.players[g.pending.from].name}'s card below.`
      : view.phase === 'discard' ? `${me.name}: discard ${me.hand.length - HAND_LIMIT} to seven.`
        : `${me.name}, play up to ${PLAYS_PER_TURN - g.plays} more card${PLAYS_PER_TURN - g.plays === 1 ? '' : 's'}, then end your turn.`);

  const parts = [
    h('p', { class: 'f-text pd-piles' }, `Stock ${view.stockCount} · Discard top: ${view.discardTop ? view.discardTop.name : 'none'}`),
    scores,
    status,
    session.message ? h('p', { class: 'f-text pd-error', role: 'alert' }, session.message) : null,
  ];

  if (view.phase === 'respond') parts.push(responsePanel(seat));
  else if (view.phase === 'discard') parts.push(discardPanel(seat));
  else parts.push(handPanel(seat), endTurnButton());

  if (session.mode === 'pass') parts.push(h('p', { class: 'f-text' }, btn('Pass the phone', () => { session.shownFor = null; draw(); }, 'secondary')));

  return h('main', { class: 'screen pd-table', id: 'main' }, ...parts);
}

function playerRow(p, turn) {
  const colours = Object.keys(COLOURS).filter((c) => p.pieces.some((x) => x.colour === c));
  const chips = colours.map((c) => {
    const plots = p.pieces.filter((x) => x.colour === c && x.kind !== 'building').length;
    const built = p.pieces.some((x) => x.colour === c && x.kind === 'building') ? ' +' : '';
    return h('span', { class: 'pd-chip' + (p.full.includes(c) ? ' pd-chip--full' : '') }, `${COLOURS[c].name} ${plots}/${COLOURS[c].size}${built}`);
  });
  return h('li', { class: 'pd-player' + (p.seat === turn ? ' pd-player--turn' : '') },
    h('p', { class: 'f-text' }, h('strong', {}, p.name), p.seat === turn ? ' (turn)' : ''),
    h('p', { class: 'f-text' }, `${p.handCount} ${p.handCount === 1 ? 'card' : 'cards'} · bank ${p.bankTotal} · full sets ${p.full.length} of 3`),
    h('div', { class: 'pd-chips' }, ...chips));
}

function cardLabel(id) {
  const card = [...session.game.players.flatMap((p) => p.hand), ...session.game.discard].find((c) => c.id === id);
  return card ? card.name : 'a card';
}

function handPanel(seat) {
  const g = session.game;
  const hand = g.players[seat].hand;
  const moves = legalMoves(g).filter((m) => m.type !== 'end');
  const wrap = h('section', { class: 'pd-hand', 'aria-label': 'Your hand' });
  wrap.append(h('h2', { class: 'pd-h2' }, `Your hand (${hand.length})`));
  if (!hand.length) wrap.append(h('p', { class: 'f-text' }, 'Your hand is empty.'));
  for (const card of hand) {
    const options = moves.filter((m) => m.id === card.id);
    wrap.append(cardRow(card, options, seat));
  }
  return wrap;
}

function cardRow(card, options, seat) {
  const g = session.game;
  const row = h('div', { class: 'pd-card' });
  row.append(h('p', { class: 'pd-card__name' }, card.name), h('p', { class: 'f-text pd-card__kind' }, kindText(card)));
  if (card.kind === 'action' || card.kind === 'building') row.append(h('p', { class: 'f-text' }, ACTION_TEXT[card.action] ?? ''));
  if (card.kind === 'toll') row.append(h('p', { class: 'f-text' }, `Collect rent for one of: ${card.colours.map((c) => COLOURS[c].name).join(' or ')}.`));
  if (!options.length) {
    if (card.kind === 'veto') row.append(h('p', { class: 'f-text' }, 'Veto only answers a card aimed at you.'));
    return row;
  }
  const choices = h('div', { class: 'pd-options' });
  for (const m of options.slice(0, 40)) choices.append(btn(moveLabel(m, g), () => dispatch(m), 'secondary'));
  if (options.length > 40) choices.append(h('p', { class: 'f-text' }, `${options.length - 40} more choices`));
  row.append(choices);
  return row;
}

function kindText(card) {
  return { money: 'Money', plot: 'Plot', wild: 'Wild plot', toll: 'Toll card', action: 'Action', building: 'Building' }[card.kind] ?? card.kind;
}

function moveLabel(m, g) {
  const me = g.players[g.turn];
  const card = me.hand.find((c) => c.id === m.id);
  const name = (seat) => g.players[seat].name;
  switch (m.type) {
    case 'bank': return `Bank ${card.value} million`;
    case 'play':
      return card.kind === 'building' ? `Build ${ACTION_NAMES[card.action]} on ${COLOURS[m.colour].name}` : `Add to ${COLOURS[m.colour].name}`;
    case 'act': {
      if (card.kind === 'toll') return `Collect ${COLOURS[m.arg.colour].name} rent (${rentFor(me, m.arg.colour) * (g.double ? 2 : 1)})`;
      switch (card.action) {
        case 'pocket': return 'Draw two';
        case 'twice': return 'Double your next toll';
        case 'party': return 'Block Party: each player pays 2';
        case 'gift': return `Gift Round: ${name(m.arg.seat)} pays 3`;
        case 'takeover': return `Take the ${COLOURS[m.arg.colour].name} set from ${name(m.arg.seat)}`;
        case 'pickpocket': {
          const piece = g.players[m.arg.seat].pieces.find((x) => x.card.id === m.arg.piece);
          return `Take ${piece ? piece.card.name : 'a plot'} from ${name(m.arg.seat)} into ${COLOURS[m.arg.colour].name}`;
        }
        case 'switch': {
          const theirs = g.players[m.arg.seat].pieces.find((x) => x.card.id === m.arg.theirs);
          return `Swap with ${name(m.arg.seat)}'s ${theirs ? theirs.card.name : 'plot'}`;
        }
        default: return ACTION_NAMES[card.action] ?? 'Play';
      }
    }
    default: return 'Play';
  }
}

function endTurnButton() {
  return btn('End my turn', () => dispatch({ type: 'end' }), 'secondary');
}

function discardPanel(seat) {
  const g = session.game;
  const hand = g.players[seat].hand;
  const need = hand.length - HAND_LIMIT;
  const picked = new Set();
  const list = h('div', { class: 'pd-options' });
  const go = btn(`Discard ${need}`, () => dispatch({ type: 'discard', ids: [...picked] }));
  go.disabled = true;
  const sync = () => {
    go.disabled = picked.size !== need;
    go.textContent = `Discard ${picked.size} of ${need}`;
  };
  for (const card of hand) {
    const b = h('button', { type: 'button', class: 'f-btn f-btn--secondary pd-btn', 'aria-pressed': 'false', onclick: () => {
      if (picked.has(card.id)) picked.delete(card.id);
      else if (picked.size < need) picked.add(card.id);
      b.setAttribute('aria-pressed', String(picked.has(card.id)));
      sync();
    } }, card.name);
    list.append(b);
  }
  return h('section', { class: 'pd-hand', 'aria-label': 'Discard' }, h('h2', { class: 'pd-h2' }, 'Discard to seven'), list, go);
}

function responsePanel(seat) {
  const g = session.game;
  const pd = g.pending;
  const t = g.players[seat];
  const from = g.players[pd.from].name;
  const wrap = h('section', { class: 'pd-hand', 'aria-label': 'Answer' });
  wrap.append(h('h2', { class: 'pd-h2' }, `${from} played ${cardLabel(pd.card)}`));
  const veto = t.hand.find((c) => c.action === 'veto');
  const holds = veto ? [btn('Veto it', () => dispatch({ type: 'veto', id: veto.id }))] : [];
  if (pd.kind === 'toll' || pd.kind === 'party' || pd.kind === 'gift') {
    wrap.append(h('p', { class: 'f-text' }, `Pay ${pd.amount} to ${from}. Tap cards to pay with. You may overpay; no change is given. If you hold less than ${pd.amount}, pay everything.`));
    const picked = new Set();
    const assets = [...t.bank.map((c) => ({ id: c.id, value: c.value, label: `${c.value} million` })), ...t.pieces.filter((x) => x.card.kind !== 'building').map((x) => ({ id: x.card.id, value: 2, label: x.card.name }))];
    const total = assets.reduce((n, a) => n + a.value, 0);
    const need = Math.min(pd.amount, total);
    const list = h('div', { class: 'pd-options' });
    const pay = btn('Pay', () => dispatch({ type: 'pay', ids: [...picked] }));
    const sync = () => {
      const sum = assets.filter((a) => picked.has(a.id)).reduce((n, a) => n + a.value, 0);
      pay.disabled = sum < need;
      pay.textContent = `Pay ${sum} of ${need}`;
    };
    for (const a of assets) {
      const b = h('button', { type: 'button', class: 'f-btn f-btn--secondary pd-btn', 'aria-pressed': 'false', onclick: () => {
        if (picked.has(a.id)) picked.delete(a.id);
        else picked.add(a.id);
        b.setAttribute('aria-pressed', String(picked.has(a.id)));
        sync();
      } }, a.label);
      list.append(b);
    }
    sync();
    wrap.append(list, pay, ...holds);
  } else {
    wrap.append(h('p', { class: 'f-text' }, `${from} wants to ${pd.kind === 'takeover' ? 'take a full set' : 'take a plot'} from you.`));
    wrap.append(btn('Let it happen', () => dispatch({ type: 'accept' }), 'secondary'), ...holds);
  }
  return wrap;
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
  app.replaceChildren(screens.play());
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
    const m = botPick(session.game);
    if (!m) return;
    try {
      session.game = apply(session.game, m);
    } catch (err) {
      if (!(err instanceof InvalidMove)) throw err;
    }
    persist();
    draw();
  }, 450);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
