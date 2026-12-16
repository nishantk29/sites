// Waystone screens: home, setup (pass the phone or play the computers), the table, the curtain and the result.
// Rules live in engine.js; this file draws the state and sends moves. The curtain shows no hand, so nothing private is on
// screen while the phone is passed.
import { homeHtml } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { computerMove, computerMoveAsync } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import {
  newGame, apply, legalMoves, currentSeat, buildOptions, points, handSize, handLimit, bankRate, canPay, InvalidMove,
  RESOURCES, COSTS, TARGET, MIN_PLAYERS, MAX_PLAYERS,
} from './engine.js';
import { ICONS, RESOURCE_WORD, BUILD_WORD, BUILD_NOTE, EVENT_TEXT } from './art.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'waystone', version: 1 });
const KEY = 'waystone';

// The game in progress: { game, mode, shownFor, message, sheet }. null on the home screen.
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
const icon = (name, cls = '') => { const s = h('span', { class: `ws-icon ws-icon--${name} ${cls}`, 'aria-hidden': 'true' }); s.innerHTML = ICONS[name]; return s; };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const level = () => loadLevel(KEY);
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} ws-btn`, onclick, ...extra }, label);
const costText = (cost) => Object.entries(cost).map(([r, k]) => `${k} ${RESOURCE_WORD[r].toLowerCase()}`).join(', ');

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && session.game.phase === 'play' });
const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

function persist() {
  if (session) saved.save({ game: session.game, mode: session.mode });
}

function startGame(mode, names) {
  saved.clear();
  session = { game: newGame({ names, seed: `${Date.now()}` }), mode, shownFor: null, message: '', sheet: null };
  persist();
  go('table');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = { game: rec.game, mode: rec.mode, shownFor: null, message: '', sheet: null };
  go('table');
}

// Human seats: every seat when the phone is passed, only seat 0 against the computers.
const isHuman = (seat) => session.mode === 'pass' || seat === 0;
const actor = () => currentSeat(session.game);
const isBotTurn = () => session.game.phase === 'play' && !isHuman(actor());
const needsCurtain = () => session.mode === 'pass' && session.game.phase === 'play' && actor() !== session.shownFor;
const viewer = () => (session.mode === 'pass' ? (session.shownFor ?? actor()) : 0);

function dispatch(move) {
  if (!session) return;
  try {
    session.game = apply(session.game, move);
    session.message = '';
    session.sheet = null;
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.message = err.message;
  }
  persist();
  draw();
}

// ---------- setup ----------

function paintLevels(box) {
  const now = level();
  box.replaceChildren(
    h('p', { class: 'f-text ws-label', id: 'level-label' }, 'Computer level'),
    h('div', { class: 'ws-row3', role: 'group', 'aria-labelledby': 'level-label' },
      ...LEVELS.map((l) => btn(LEVEL_WORD[l], () => { saveLevel(KEY, l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, l === now ? 'primary' : 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
}

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Waystone',
      tagline: 'Trade, build and race to seven.',
      players: `For ${MIN_PLAYERS} or ${MAX_PLAYERS} players, or you and the computers`,
      primary: resume ? { label: 'Resume game', act: 'resume', note: 'Pick up where you left off.' } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    let mode = 'bot';
    let seats = 3;
    const names = h('div', { class: 'ws-names' });
    const inputs = [];
    const levelBox = h('div', { class: 'ws-level' });
    const drawNames = () => {
      names.replaceChildren();
      inputs.length = 0;
      for (let i = 0; i < seats; i += 1) {
        const bot = mode === 'bot' && i > 0;
        const value = mode === 'bot' ? (i === 0 ? 'You' : ['Ada', 'Bram', 'Cora'][i - 1]) : `Player ${i + 1}`;
        const input = h('input', { class: 'ws-input', type: 'text', maxlength: 16, value, 'aria-label': `Name for seat ${i + 1}`, autocomplete: 'off' });
        inputs.push(input);
        names.append(h('label', { class: 'ws-field' }, h('span', { class: 'f-text' }, bot ? `Computer ${i}` : mode === 'bot' ? 'Your name' : `Player ${i + 1}`), input));
      }
      levelBox.hidden = mode !== 'bot';
    };
    const modeRow = h('div', { class: 'ws-row2', role: 'group', 'aria-label': 'How to play' });
    const paintModes = () => modeRow.replaceChildren(
      btn('Play the computers', () => { mode = 'bot'; paintModes(); drawNames(); }, mode === 'bot' ? 'primary' : 'secondary', { 'aria-pressed': String(mode === 'bot') }),
      btn('Pass the phone', () => { mode = 'pass'; paintModes(); drawNames(); }, mode === 'pass' ? 'primary' : 'secondary', { 'aria-pressed': String(mode === 'pass') }));
    const seatRow = h('div', { class: 'ws-row2', role: 'group', 'aria-label': 'Players' });
    const paintSeats = () => seatRow.replaceChildren(...[3, 4].map((n) => btn(`${n} players`, () => { seats = n; paintSeats(); drawNames(); }, n === seats ? 'primary' : 'secondary', { 'aria-pressed': String(n === seats) })));
    paintModes(); paintSeats(); paintLevels(levelBox); drawNames();
    return h('main', { class: 'screen ws-setup', id: 'main' },
      h('h1', { class: 'ws-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, 'Play against two or three computers, or pass one phone around the table.'),
      modeRow, seatRow, names, levelBox,
      btn('Deal the cards', () => startGame(mode, inputs.map((i, k) => i.value.trim() || `Player ${k + 1}`))));
  },

  table: () => {
    const g = session.game;
    if (g.phase !== 'play') return resultScreen();
    if (needsCurtain()) return curtainScreen(actor());
    return tableScreen();
  },
};

// The log names the human "You" against the computers: keep it grammatical mid-sentence ("Ada offered you ...", "for your clay").
const lastLine = (g) => g.log[g.log.length - 1].replace(/(\S) You's/g, '$1 your').replace(/(\S) You\b/g, '$1 you');

// ---------- curtain ----------

function whyTurn(seat) {
  const g = session.game;
  if (g.pending.length) return g.pending[0].kind === 'discard' ? 'Bandits: choose cards to discard.' : 'Alms: choose a card to give.';
  if (g.offer) return `${g.names[g.offer.from]} offers you a swap.`;
  return seat === g.turn ? 'Your turn.' : '';
}

function curtainScreen(seat) {
  const g = session.game;
  return h('main', { class: 'screen ws-curtain', id: 'main' },
    h('div', { class: 'ws-curtain__panel' },
      h('p', { class: 'ws-eyebrow' }, 'Pass the phone'),
      h('h1', { class: 'ws-h1' }, `Hand to ${g.names[seat]}`),
      h('p', { class: 'f-text' }, `${whyTurn(seat)} Everyone else look away.`),
      g.log.length ? h('p', { class: 'ws-last', role: 'status' }, lastLine(g)) : null,
      btn(`I am ${g.names[seat]}, show my cards`, () => { session.shownFor = seat; draw(); })));
}

// ---------- the table ----------

function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  botTimer = setTimeout(() => {
    botTimer = null;
    if (!session || !isBotTurn()) return;
    const game = session.game;
    const quick = game.pending.length || game.offer;
    const pick = quick ? Promise.resolve(computerMove(game, 'easy')) : computerMoveAsync(game, level());
    pick.then((move) => { if (session && session.game === game && isBotTurn()) dispatch(move); });
  }, 700);
}

function resourceTile(r, n, extra = null) {
  return h('li', { class: `ws-res ws-res--${r}` }, icon(r),
    h('span', { class: 'ws-res__name' }, RESOURCE_WORD[r]),
    h('span', { class: 'ws-res__n', 'aria-label': `${n} ${RESOURCE_WORD[r]}` }, String(n)), extra);
}

function costPips(cost) {
  return h('span', { class: 'ws-cost', 'aria-label': `Costs ${costText(cost)}` },
    ...Object.entries(cost).flatMap(([r, k]) => Array.from({ length: k }, () => icon(r, 'ws-pip'))));
}

// The market: five building cards face up, plus the Capital pile. A card you can afford now is a button.
function market(seat, live) {
  const g = session.game;
  const can = live && seat === g.turn && !g.pending.length && !g.offer ? buildOptions(g) : [];
  const card = (kind, at, left = null) => {
    const ok = can.some((m) => m.kind === kind);
    const body = [icon(kind, 'ws-bicon'), h('span', { class: 'ws-bname' }, BUILD_WORD[kind]), h('span', { class: 'ws-bnote' }, BUILD_NOTE[kind]), costPips(COSTS[kind]),
      left !== null ? h('span', { class: 'ws-bnote' }, `${left} left`) : null];
    return ok
      ? h('button', { type: 'button', class: `ws-bcard ws-bcard--ok ws-bcard--${kind}`, onclick: () => dispatch({ type: 'build', kind, at }), 'aria-label': `Build ${BUILD_WORD[kind]}, costs ${costText(COSTS[kind])}` }, ...body)
      : h('div', { class: `ws-bcard ws-bcard--${kind}`, role: 'img', 'aria-label': `${BUILD_WORD[kind]}, costs ${costText(COSTS[kind])}` }, ...body);
  };
  return h('section', { class: 'ws-market', 'aria-label': 'Market' },
    h('h2', { class: 'ws-h2' }, 'Market', h('span', { class: 'ws-sub' }, ` ${plural(g.buildDeck.length, 'card')} in the deck`)),
    h('div', { class: 'ws-market__row' }, ...g.market.map((k, i) => card(k, i)), card('capital', undefined, g.capitals)));
}

function playerList() {
  const g = session.game;
  const turn = g.turn;
  const stat = (name, n) => (n ? h('span', { class: 'ws-stat', title: `${BUILD_WORD[name]}: ${n}` }, icon(name, 'ws-sicon'), h('span', {}, String(n))) : null);
  return h('ul', { class: 'ws-players', 'aria-label': 'Players' },
    ...g.players.map((p, seat) => h('li', { class: `ws-player${seat === turn ? ' ws-player--turn' : ''}`, 'aria-current': seat === turn ? 'true' : null },
      h('div', { class: 'ws-player__top' },
        h('span', { class: 'ws-player__name' }, g.names[seat]),
        h('span', { class: 'ws-player__vp' }, `${points(g, seat)} of ${TARGET}`)),
      h('div', { class: 'ws-player__stats', 'aria-label': `${plural(handSize(p.hand), 'card')}, ${plural(p.hamlets, 'hamlet')}, ${plural(p.towns, 'town')}, ${plural(p.capitals, 'capital')}, ${plural(p.trails, 'trail')}, ${plural(p.guards, 'guard')}` },
        h('span', { class: 'ws-stat ws-stat--cards' }, plural(handSize(p.hand), 'card')),
        stat('hamlet', p.hamlets), stat('town', p.towns), stat('capital', p.capitals), stat('trail', p.trails), stat('guard', p.guards)),
      (g.trailBanner === seat || g.guardBanner === seat) ? h('div', { class: 'ws-banners' },
        g.trailBanner === seat ? h('span', { class: 'ws-banner' }, icon('banner', 'ws-sicon'), 'Longest trail, 2 points') : null,
        g.guardBanner === seat ? h('span', { class: 'ws-banner' }, icon('banner', 'ws-sicon'), 'Strongest watch, 2 points') : null) : null)));
}

// A stepper grid for choosing cards (discard, give, swap, bank). Returns the box and a getter.
function picker(hand, total, onChange) {
  const pick = Object.fromEntries(RESOURCES.map((r) => [r, 0]));
  const box = h('ul', { class: 'ws-hand ws-hand--pick' });
  const paint = () => {
    const sum = RESOURCES.reduce((t, r) => t + pick[r], 0);
    box.replaceChildren(...RESOURCES.map((r) => resourceTile(r, hand[r], h('span', { class: 'ws-step' },
      h('button', { type: 'button', class: 'ws-stepbtn', 'aria-label': `One fewer ${RESOURCE_WORD[r]}`, disabled: pick[r] ? null : true, onclick: () => { pick[r] -= 1; paint(); } }, '−'),
      h('span', { class: 'ws-step__n', 'aria-live': 'polite' }, String(pick[r])),
      h('button', { type: 'button', class: 'ws-stepbtn', 'aria-label': `One more ${RESOURCE_WORD[r]}`, disabled: pick[r] < hand[r] && sum < total ? null : true, onclick: () => { pick[r] += 1; paint(); } }, '+')))));
    onChange(sum);
  };
  paint();
  return { box, value: () => ({ ...pick }) };
}

function choiceRow(label, options, current, set, word = (x) => RESOURCE_WORD[x]) {
  return h('div', { class: 'ws-choice' }, h('p', { class: 'ws-label' }, label),
    h('div', { class: 'ws-choice__row', role: 'group', 'aria-label': label },
      ...options.map((x) => h('button', { type: 'button', class: `ws-chip${x === current ? ' ws-chip--on' : ''}`, 'aria-pressed': String(x === current), onclick: () => set(x) },
        RESOURCES.includes(x) ? icon(x, 'ws-sicon') : null, word(x)))));
}

// The action panel changes with what the seat must decide.
function actionPanel(seat) {
  const g = session.game;
  const p = g.players[seat];
  if (g.pending.length && g.pending[0].seat === seat) {
    const job = g.pending[0];
    const send = btn(job.kind === 'discard' ? `Discard ${job.count}` : 'Give 1 card', () => dispatch({ type: job.kind, cards: chooser.value() }), 'primary', { disabled: true });
    const chooser = picker(p.hand, job.count, (sum) => { send.disabled = sum !== job.count; });
    const title = job.kind === 'discard' ? `Bandits! Discard ${job.count} of your ${handSize(p.hand)} cards` : `Alms: give 1 card to ${g.names[job.to]}`;
    return h('section', { class: 'ws-panel', 'aria-label': 'Your answer' }, h('h2', { class: 'ws-h2' }, title), chooser.box, send);
  }
  if (g.offer && g.offer.to === seat) {
    const o = g.offer;
    const have = p.hand[o.take] > 0;
    return h('section', { class: 'ws-panel', 'aria-label': 'Swap offer' },
      h('h2', { class: 'ws-h2' }, `${g.names[o.from]} offers 1 ${RESOURCE_WORD[o.give].toLowerCase()} for 1 ${RESOURCE_WORD[o.take].toLowerCase()}`),
      h('p', { class: 'f-text' }, have ? 'If you accept you also draw a bonus card.' : `You have no ${RESOURCE_WORD[o.take].toLowerCase()} to give.`),
      h('div', { class: 'ws-row2' }, btn('Accept', () => dispatch({ type: 'accept' }), 'primary', { disabled: have ? null : true }), btn('Decline', () => dispatch({ type: 'decline' }), 'secondary')));
  }
  if (seat !== g.turn || g.pending.length || g.offer) {
    const who = g.names[currentSeat(g)];
    return h('section', { class: 'ws-panel ws-panel--wait', 'aria-label': 'Waiting' }, h('p', { class: 'ws-hint', role: 'status' }, `${who} is ${g.offer ? 'answering a swap' : g.pending.length ? 'answering an event' : 'playing'}. Computers: ${LEVEL_WORD[level()]}.`));
  }
  const legal = legalMoves(g);
  const canBank = legal.some((m) => m.type === 'bank');
  const canSwap = legal.some((m) => m.type === 'offer');
  const rate = bankRate(p);
  const builds = buildOptions(g).length;
  return h('section', { class: 'ws-panel', 'aria-label': 'Your turn' },
    h('p', { class: 'ws-hint', role: 'status' }, builds ? 'Tap a lit card in the market to build it.' : 'Nothing to build yet. Swap or trade with the bank, then end your turn.'),
    h('div', { class: 'ws-row2' },
      btn(g.traded ? 'Swapped this turn' : 'Swap a card', () => { session.sheet = 'swap'; draw(); }, 'secondary', { disabled: canSwap ? null : true }),
      btn(g.banked ? 'Banked this turn' : rate ? `Bank ${rate} for 1` : 'Bank (needs a Trail)', () => { session.sheet = 'bank'; draw(); }, 'secondary', { disabled: canBank ? null : true })),
    btn('End turn', () => dispatch({ type: 'end' })));
}

function swapSheet(seat) {
  const g = session.game;
  const p = g.players[seat];
  const others = g.players.map((_, i) => i).filter((i) => i !== seat && handSize(g.players[i].hand) > 0);
  const st = session.swap || (session.swap = { to: others[0], give: RESOURCES.find((r) => p.hand[r] > 0), take: null });
  const set = (k) => (v) => { st[k] = v; draw(); };
  const ok = st.to !== undefined && st.give && st.take && st.give !== st.take && p.hand[st.give] > 0;
  return h('section', { class: 'ws-panel', 'aria-label': 'Swap with a player' },
    h('h2', { class: 'ws-h2' }, 'Swap one card for one card'),
    h('p', { class: 'f-text' }, 'Once a turn. If they accept, they also draw a bonus card.'),
    choiceRow('With', others, st.to, set('to'), (i) => g.names[i]),
    choiceRow('You give', RESOURCES.filter((r) => p.hand[r] > 0), st.give, set('give')),
    choiceRow('You ask for', RESOURCES.filter((r) => r !== st.give), st.take, set('take')),
    h('div', { class: 'ws-row2' },
      btn('Send the offer', () => { session.swap = null; dispatch({ type: 'offer', to: st.to, give: st.give, take: st.take }); }, 'primary', { disabled: ok ? null : true }),
      btn('Cancel', () => { session.swap = null; session.sheet = null; draw(); }, 'secondary')));
}

function bankSheet(seat) {
  const g = session.game;
  const p = g.players[seat];
  const rate = bankRate(p);
  const st = session.bank || (session.bank = { give: RESOURCES.find((r) => p.hand[r] >= rate), take: null });
  const set = (k) => (v) => { st[k] = v; draw(); };
  const legal = legalMoves(g).filter((m) => m.type === 'bank');
  const ok = legal.some((m) => m.give === st.give && m.take === st.take);
  return h('section', { class: 'ws-panel', 'aria-label': 'Bank trade' },
    h('h2', { class: 'ws-h2' }, `Bank trade: ${rate} for 1`),
    h('p', { class: 'f-text' }, `Once a turn. Your ${plural(p.trails, 'trail')} set the rate: 1 trail 4 for 1, 2 trails 3 for 1, 3 trails 2 for 1, 4 or more 1 for 1.`),
    choiceRow(`You give ${rate}`, RESOURCES.filter((r) => p.hand[r] >= rate), st.give, set('give')),
    choiceRow('You take 1', RESOURCES.filter((r) => r !== st.give), st.take, set('take')),
    h('div', { class: 'ws-row2' },
      btn('Trade', () => { session.bank = null; dispatch({ type: 'bank', give: st.give, take: st.take }); }, 'primary', { disabled: ok ? null : true }),
      btn('Cancel', () => { session.bank = null; session.sheet = null; draw(); }, 'secondary')));
}

function eventNote() {
  const g = session.game;
  if (!g.lastEvent) return null;
  const [name, text] = EVENT_TEXT[g.lastEvent];
  return h('p', { class: 'ws-event', role: 'status' }, h('strong', {}, `Event: ${name}. `), text);
}

function tableScreen() {
  const g = session.game;
  const seat = viewer();
  const live = isHuman(actor()) && (session.mode !== 'pass' || session.shownFor === actor());
  if (isBotTurn()) scheduleBot();
  const p = g.players[seat];
  const bar = h('div', { class: 'ws-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });
  const panel = live && seat === actor() && session.sheet === 'swap' ? swapSheet(seat)
    : live && seat === actor() && session.sheet === 'bank' ? bankSheet(seat)
    : actionPanel(live ? actor() : seat);
  const heading = g.turn === seat ? `${g.names[seat]}, your turn` : `${g.names[g.turn]}'s turn`;
  return h('main', { class: 'screen ws-table', id: 'main' },
    bar,
    h('div', { class: 'ws-layout' },
      h('div', { class: 'ws-centre' },
        h('h1', { class: 'ws-h1 ws-turn' }, heading),
        g.log.length ? h('p', { class: 'ws-last', role: 'status' }, lastLine(g)) : null,
        eventNote(),
        market(seat, live),
        playerList()),
      h('div', { class: 'ws-mine' },
        h('h2', { class: 'ws-h2' }, session.mode === 'bot' ? 'Your hand' : `${g.names[seat]}'s hand`, h('span', { class: 'ws-sub' }, ` ${plural(handSize(p.hand), 'card')}, limit ${handLimit(p)}`)),
        h('ul', { class: 'ws-hand', 'aria-label': 'Your cards' }, ...RESOURCES.map((r) => resourceTile(r, p.hand[r]))),
        session.message ? h('p', { class: 'ws-message', role: 'alert' }, session.message) : null,
        panel)));
}

function resultScreen() {
  const g = session.game;
  const order = g.players.map((_, i) => i).sort((a, b) => points(g, b) - points(g, a));
  return h('main', { class: 'screen ws-result', id: 'main' },
    h('p', { class: 'ws-eyebrow' }, `Game over after ${plural(g.turns + 1, 'turn')}`),
    h('h1', { class: 'ws-h1' }, session.mode === 'bot' && g.winner === 0 ? 'You win' : `${g.names[g.winner]} wins`),
    h('p', { class: 'f-text' }, session.mode === 'bot' && g.winner === 0 ? `You reached ${points(g, 0)} points on your own turn.` : `${g.names[g.winner]} reached ${points(g, g.winner)} points on their own turn.`),
    h('ul', { class: 'ws-scores' }, ...order.map((seat) => {
      const p = g.players[seat];
      return h('li', { class: `ws-score${seat === g.winner ? ' ws-score--win' : ''}` },
        h('span', { class: 'ws-score__name' }, g.names[seat]),
        h('span', { class: 'ws-score__left' }, [plural(p.hamlets, 'hamlet'), plural(p.towns, 'town'), plural(p.capitals, 'capital'), g.trailBanner === seat ? 'longest trail' : '', g.guardBanner === seat ? 'strongest watch' : ''].filter(Boolean).join(', ')),
        h('span', { class: 'ws-score__total' }, plural(points(g, seat), 'point')));
    })),
    btn('New game', () => { saved.clear(); session = null; go('setup'); }));
}

// ---------- routing ----------

function show(name) {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  const build = name === 'table' && session ? screens.table : screens[name] ?? screens.home;
  app.replaceChildren(build());
  const main = app.querySelector('main');
  if (main) main.setAttribute('tabindex', '-1');
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}
function draw() {
  if (!session) return show('home');
  // In pass the phone, a new decision-maker gets the curtain again.
  if (session.mode === 'pass' && session.shownFor !== null && session.shownFor !== actor()) session.shownFor = null;
  show('table');
}

show('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
