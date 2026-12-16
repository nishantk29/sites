// Feint screens: home, setup (you against computers, or pass the phone), the table, the privacy screen and the end.
// Rules live in engine.js and the computers in ai.js; this file draws the state and sends moves. In pass-the-phone play a hand is
// only ever drawn after the privacy screen, and only when the player has to look at it (their turn, losing a card, a swap):
// calling or blocking a claim needs no cards on screen, so those prompts need no privacy screen.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { newGame, apply, legalMoves, InvalidMove, ROLES, ROLE_NAME, ACTIONS, ACTION_NAME, PATRON, SHADE, CORSAIR, FENCE, WARDEN, aliveSeats } from './engine.js';
import { computerMoveAsync } from './ai.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'feint', version: 1 });
const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const BOT_NAMES = ['Ada', 'Bo', 'Cy', 'Di', 'Ed'];

// The game in progress: { game, mode, names, shownFor, picking, error }. null on the home and setup screens.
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
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} fn-btn`, onclick, ...extra }, label);

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && session.game.phase !== 'over' });
const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

// ---------- art: one plain icon per role, drawn with the ink colour ----------
const ICONS = [
  '<ellipse cx="24" cy="30" rx="13" ry="5"/><path d="M11 30v6c0 3 6 5 13 5s13-2 13-5v-6"/><ellipse cx="24" cy="21" rx="13" ry="5"/><path d="M11 21v3M37 21v3"/><ellipse cx="24" cy="12" rx="13" ry="5"/><path d="M11 12v3M37 12v3"/>',
  '<path d="M24 5 33 28 24 43 15 28Z"/><path d="M24 12v22M19 28h10"/>',
  '<path d="M24 6v32"/><path d="M24 8c10 4 14 12 14 22H24"/><path d="M24 14C16 18 12 24 12 30h12"/><path d="M8 40c6 4 26 4 32 0"/>',
  '<rect x="6" y="8" width="22" height="22" rx="2"/><rect x="20" y="18" width="22" height="22" rx="2"/><path d="M12 36l-4 4 4 4"/>',
  '<path d="M24 5 39 11v13c0 9-6 15-15 19C15 39 9 33 9 24V11Z"/><path d="M24 16v14M18 22h12"/>',
];
const icon = (role) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('width', '48'); s.setAttribute('height', '48'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'fn-icon'); s.innerHTML = ICONS[role]; return s; };
const ABOUT = ['Levy: take 3 coins. Blocks Aid.', 'Strike: pay 3 coins, a player loses a card.', 'Raid: take 2 coins from a player. Blocks Raids.', 'Swap: trade cards with the deck. Blocks Raids.', 'Blocks a Strike on you.'];
const roleCard = (role) => h('div', { class: 'fn-card', role: 'group', 'aria-label': `${ROLE_NAME[ROLES[role]]}. ${ABOUT[role]}` }, icon(role), h('strong', { class: 'fn-card__name' }, ROLE_NAME[ROLES[role]]), h('span', { class: 'fn-card__about' }, ABOUT[role]));
const roleName = (r) => ROLE_NAME[ROLES[r]];

// ---------- text ----------
const nameOf = (p) => session.names[p];
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function sentence(e) {
  const n = nameOf;
  switch (e.k) {
    case 'action': {
      const t = e.target >= 0 ? n(e.target) : '';
      return { income: `${n(e.by)} takes Income.`, aid: `${n(e.by)} asks for Aid.`, ouster: `${n(e.by)} pays 7 coins to oust ${t}.`,
        levy: `${n(e.by)} claims Patron to take 3 coins.`, strike: `${n(e.by)} claims Shade and strikes ${t}.`, raid: `${n(e.by)} claims Corsair and raids ${t}.`,
        swap: `${n(e.by)} claims Fence to swap cards.` }[e.type];
    }
    case 'challenge': return `${n(e.by)} challenges ${n(e.on)}.`;
    case 'proved': return `${n(e.by)} shows a real ${roleName(e.role)}, and takes a new card.`;
    case 'caught': return `${n(e.by)} has no ${roleName(e.role)}. It was a bluff.`;
    case 'lost': return `${n(e.by)} turns a ${roleName(e.role)} face up.`;
    case 'out': return `${n(e.by)} is out.`;
    case 'block': return `${n(e.by)} blocks as ${roleName(e.role)}.`;
    case 'blocked': return 'The block stands.';
    case 'took': return e.n ? `${n(e.by)} takes ${plural(e.n, 'coin')} from ${n(e.from)}.` : '';
    case 'swapped': return `${n(e.by)} swaps cards.`;
    case 'won': return `${n(e.by)} wins.`;
    default: return '';
  }
}
// "You takes" -> "You take": the player's own name is "You" in a game against the computer.
const grammar = (t) => t.replace(/\bYou (\w+?)s\b/g, (m, v) => (v === 'ha' ? 'You have' : v === 'i' ? 'You are' : `You ${v}`));
const recent = (game, count) => (game.log || []).map(sentence).filter(Boolean).map(grammar).slice(-count);

// ---------- flow ----------
const phase = () => session.game.phase;
const actor = () => session.game.who;
const isBot = () => session.mode === 'bot' && phase() !== 'over' && actor() !== 0;
const needsHand = () => ['action', 'lose', 'swap'].includes(phase());
const needsCurtain = () => session.mode === 'pass' && needsHand() && actor() !== session.shownFor;
const persist = () => { if (session) saved.save({ game: session.game, mode: session.mode, names: session.names }); };

function startGame(mode, names, players) {
  saved.clear();
  const list = mode === 'bot' ? ['You', ...BOT_NAMES.slice(0, players - 1)] : names;
  session = { game: newGame({ players: list.length, seed: `${Date.now()}` }), mode, names: list, setup: { mode, names, players }, shownFor: null, picking: null, error: '' };
  persist();
  go('table');
}
function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = { game: rec.game, mode: rec.mode, names: rec.names, shownFor: null, picking: null, error: '' };
  go('table');
}

function dispatch(move) {
  if (!session) return;
  const before = session.game.who;
  try {
    session.game = apply(session.game, move);
    session.error = '';
    session.picking = null;
    if (session.game.who !== before) session.shownFor = null;
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    session.error = `Not allowed: ${err.message}.`;
  }
  persist();
  draw();
}

function scheduleBot() {
  clearTimeout(botTimer);
  if (!session || !isBot()) return;
  const game = session.game;
  botTimer = setTimeout(() => {
    botTimer = null;
    computerMoveAsync(game, loadLevel('feint')).then((move) => { if (session && session.game === game) dispatch(move); });
  }, game.phase === 'action' ? 1100 : 700);
}

function draw() {
  clearTimeout(botTimer);
  if (!session) return;
  app.replaceChildren(screens.table());
  scheduleBot();
}

// ---------- screens ----------
function paintLevels(box) {
  const now = loadLevel('feint');
  box.replaceChildren(
    h('p', { class: 'f-text fn-label', id: 'level-label' }, 'Computer level'),
    h('div', { class: 'fn-row3', role: 'group', 'aria-labelledby': 'level-label' },
      ...LEVELS.map((l) => btn(LEVEL_WORD[l], () => { saveLevel('feint', l); paintLevels(box); box.querySelector(`[data-level="${l}"]`)?.focus(); }, l === now ? 'primary' : 'secondary', { 'aria-pressed': String(l === now), 'data-level': l }))));
}

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Feint',
      tagline: 'Claim any role. Call any lie.',
      players: 'For 2 to 6 players: you against computers, or pass one phone',
      primary: resume ? { label: 'Resume game', act: 'resume', note: 'Pick up where you left off.' } : { label: 'Start game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    let mode = 'bot';
    let players = 3;
    const body = h('div', { class: 'fn-stack' });
    const inputs = [];
    const paint = () => {
      inputs.length = 0;
      const modeRow = h('div', { class: 'fn-row2', role: 'group', 'aria-label': 'How to play' },
        btn('Play the computer', () => { mode = 'bot'; paint(); }, mode === 'bot' ? 'primary' : 'secondary', { 'aria-pressed': String(mode === 'bot') }),
        btn('Pass the phone', () => { mode = 'pass'; paint(); }, mode === 'pass' ? 'primary' : 'secondary', { 'aria-pressed': String(mode === 'pass') }));
      const countRow = h('div', { class: 'fn-counts', role: 'group', 'aria-label': 'Number of players' },
        ...[2, 3, 4, 5, 6].map((k) => btn(String(k), () => { players = k; paint(); }, k === players ? 'primary' : 'secondary', { 'aria-pressed': String(k === players), 'aria-label': `${k} players` })));
      const names = h('div', { class: 'fn-stack' });
      if (mode === 'pass') {
        for (let i = 0; i < players; i += 1) {
          const input = h('input', { class: 'fn-input', type: 'text', maxlength: 20, value: `Player ${i + 1}`, 'aria-label': `Name for player ${i + 1}`, autocomplete: 'off' });
          inputs.push(input);
          names.append(h('label', { class: 'fn-field' }, h('span', { class: 'f-text' }, `Name ${i + 1}`), input));
        }
      }
      const levelBox = h('div', { class: 'fn-level' });
      if (mode === 'bot') paintLevels(levelBox);
      body.replaceChildren(modeRow, h('p', { class: 'f-text fn-label', id: 'count-label' }, mode === 'bot' ? `Players, you and ${plural(players - 1, 'computer')}` : 'Players'), countRow, names, mode === 'bot' ? levelBox : null);
    };
    paint();
    return h('main', { class: 'screen', id: 'main' },
      h('h1', { class: 'fn-h1' }, 'Set up the game'),
      h('p', { class: 'f-text' }, 'Each player holds two hidden role cards. Claim any role, true or not. Last player with a card wins.'),
      body,
      btn('Deal the cards', () => startGame(mode, inputs.map((i, k) => i.value.trim() || `Player ${k + 1}`), players)));
  },

  table: () => {
    const g = session.game;
    if (g.phase === 'over') return endScreen();
    if (needsCurtain()) return curtainScreen(actor());
    return tableScreen();
  },
};

function curtainScreen(seat) {
  const name = nameOf(seat);
  const text = { action: 'Everyone else look away. Your cards show once you lift the curtain.', lose: 'Everyone else look away. You will choose a card to turn face up.', swap: 'Everyone else look away. You will choose which cards to keep.' }[phase()];
  const last = recent(session.game, 1)[0];
  return h('main', { class: 'screen fn-curtain', id: 'main' },
    h('div', { class: 'fn-curtain__panel' },
      h('p', { class: 'fn-eyebrow' }, 'Pass the phone'),
      h('h1', { class: 'fn-h1' }, `Hand to ${name}`),
      h('p', { class: 'f-text' }, text),
      last ? h('p', { class: 'fn-last', role: 'status' }, last) : null,
      btn(`I am ${name}, show my cards`, () => { session.shownFor = seat; draw(); })));
}

// One row per player: name, coins and their cards (a face-up card shows its role; a hidden one only that it is there).
function playerList(g) {
  return h('ul', { class: 'fn-players', 'aria-label': 'Players' }, ...g.hands.map((hand, p) => {
    const out = hand.length === 0;
    const turn = g.turn === p && g.phase !== 'over';
    const chips = [...g.lost[p].map((r) => h('span', { class: 'fn-chip fn-chip--up' }, roleName(r))), ...hand.map(() => h('span', { class: 'fn-chip' }, 'Hidden'))];
    return h('li', { class: `fn-player${out ? ' fn-player--out' : ''}${turn ? ' fn-player--turn' : ''}`, 'aria-current': turn ? 'true' : null },
      h('span', { class: 'fn-player__name' }, nameOf(p), turn ? h('span', { class: 'fn-player__tag' }, ' (turn)') : null, out ? h('span', { class: 'fn-player__tag' }, ' (out)') : null),
      h('span', { class: 'fn-player__coins' }, plural(g.coins[p], 'coin')),
      h('span', { class: 'fn-player__cards' }, ...chips));
  }));
}

function handCards(seat) {
  return h('div', { class: 'fn-hand', 'aria-label': 'Your cards' }, ...session.game.hands[seat].map(roleCard));
}

// The prompt panel: whatever the player who must act can do right now.
function prompt() {
  const g = session.game;
  const who = actor();
  if (isBot()) return h('div', { class: 'fn-prompt', role: 'status' }, h('p', { class: 'fn-h2' }, `${nameOf(who)} is thinking`), h('p', { class: 'f-text' }, 'The computers are deciding.'));
  const you = session.mode === 'bot' ? 'You' : nameOf(who);
  const claim = g.phase === 'challenge' ? { by: g.act.actor, role: g.act.claim } : g.phase === 'blockChallenge' ? { by: g.block.by, role: g.block.role } : null;
  const box = h('div', { class: 'fn-prompt' });
  const put = (...kids) => box.append(...kids.filter((x) => x != null));
  const targets = (type) => aliveSeats(g).filter((p) => p !== who && (type !== 'raid' || g.coins[p] > 0));
  switch (g.phase) {
    case 'action': {
      put(h('p', { class: 'fn-h2' }, session.mode === 'bot' ? 'Your move' : `${nameOf(who)}, your move`));
      if (session.picking) {
        put(h('p', { class: 'f-text' }, `${ACTION_NAME[session.picking]}: who?`),
          h('div', { class: 'fn-actions' }, ...targets(session.picking).map((t) => btn(`${nameOf(t)} (${plural(g.coins[t], 'coin')}, ${plural(g.hands[t].length, 'card')})`, () => dispatch({ type: session.picking, target: t }), 'secondary')),
            btn('Cancel', () => { session.picking = null; draw(); }, 'secondary')));
        break;
      }
      const legal = legalMoves(g, who);
      const can = (t) => legal.some((m) => m.type === t);
      const act = (type, label, note) => {
        const el = btn(label, () => { if (ACTIONS[type].target) { session.picking = type; draw(); } else dispatch({ type }); }, type === 'levy' ? 'primary' : 'secondary', { disabled: !can(type), title: note });
        return h('div', { class: 'fn-act' }, el, h('span', { class: 'fn-act__note' }, note));
      };
      if (g.coins[who] >= 10) put(h('p', { class: 'f-text' }, 'You have 10 coins or more, so you must oust a player.'));
      put(h('div', { class: 'fn-actlist' },
        act('income', 'Income', 'Take 1 coin.'),
        act('aid', 'Aid', 'Take 2 coins. A Patron can block it.'),
        act('levy', 'Levy', 'Claim Patron. Take 3 coins.'),
        act('swap', 'Swap', 'Claim Fence. Trade cards with the deck.'),
        act('raid', 'Raid', 'Claim Corsair. Take 2 coins from a player.'),
        act('strike', 'Strike', 'Claim Shade. Pay 3. A player loses a card.'),
        act('ouster', 'Ouster', 'Pay 7. A player loses a card. No block.')));
      break;
    }
    case 'challenge': case 'blockChallenge': {
      const what = grammar(g.phase === 'challenge' ? sentence({ k: 'action', by: g.act.actor, type: g.act.type, target: g.act.target }) : sentence({ k: 'block', by: g.block.by, role: g.block.role }));
      put(h('p', { class: 'fn-h2' }, session.mode === 'bot' ? what : `${nameOf(who)}, your call`),
        session.mode === 'bot' ? null : h('p', { class: 'f-text' }, what),
        h('p', { class: 'f-text' }, `Do you think ${nameOf(claim.by)} really has a ${roleName(claim.role)}?`),
        h('div', { class: 'fn-actions' }, btn(`Challenge ${nameOf(claim.by)}`, () => dispatch({ type: 'challenge' }), 'primary'), btn('Let it stand', () => dispatch({ type: 'pass' }), 'secondary')));
      break;
    }
    case 'block': {
      const spec = ACTIONS[g.act.type];
      const what = grammar(sentence({ k: 'action', by: g.act.actor, type: g.act.type, target: g.act.target }));
      put(h('p', { class: 'fn-h2' }, session.mode === 'bot' ? what : `${nameOf(who)}, block it?`),
        session.mode === 'bot' ? null : h('p', { class: 'f-text' }, what),
        h('p', { class: 'f-text' }, 'You may claim a role to stop it, true or not.'),
        h('div', { class: 'fn-actions' }, ...spec.blockWith.map((r) => btn(`Block as ${roleName(r)}`, () => dispatch({ type: 'block', role: r }), 'primary')), btn('Let it happen', () => dispatch({ type: 'pass' }), 'secondary')));
      break;
    }
    case 'lose':
      put(h('p', { class: 'fn-h2' }, `${you === 'You' ? 'You lose' : `${you} loses`} a card`), h('p', { class: 'f-text' }, 'Pick the card to turn face up. Everyone will see it.'),
        h('div', { class: 'fn-actions' }, ...legalMoves(g, who).map((m) => btn(`Turn up ${roleName(m.role)}`, () => dispatch(m), 'secondary'))));
      break;
    case 'swap':
      put(h('p', { class: 'fn-h2' }, 'Swap: choose your cards'), h('p', { class: 'f-text' }, `You drew 2 cards. Keep ${plural(g.hands[who].length, 'card')}. The rest go back in the deck.`),
        h('div', { class: 'fn-actions' }, ...legalMoves(g, who).map((m) => btn(`Keep ${m.keep.map(roleName).join(' and ')}`, () => dispatch(m), 'secondary'))));
      break;
    default: break;
  }
  if (session.error) put(h('p', { class: 'fn-message', role: 'alert' }, session.error));
  return box;
}

function tableScreen() {
  const g = session.game;
  const bar = h('div', { class: 'f-playbar' });
  mountMenu({
    mount: bar, config: MENU, stack,
    ctx: () => ({ inProgress: true, roundOver: true }),
    on: { home: () => { session = null; show('home'); stack.reset(); }, newRound: () => { const s = session.setup; startGame(s.mode, s.names, s.players); }, end: () => { saved.clear(); session = null; stack.reset(); show('home'); } },
  });
  const seat = session.mode === 'bot' ? 0 : actor();
  const showHand = session.mode === 'bot' ? g.hands[0].length > 0 : needsHand();
  const log = recent(g, 6);
  return h('main', { class: 'screen fn-table', id: 'main' }, bar,
    h('div', { class: 'fn-layout' },
      h('div', { class: 'fn-side' }, playerList(g), h('p', { class: 'fn-facts' }, `Deck: ${g.deck.length} cards`)),
      h('div', { class: 'fn-main' },
        prompt(),
        log.length ? h('ol', { class: 'fn-log', 'aria-label': 'What happened', 'aria-live': 'polite' }, ...log.map((t) => h('li', {}, t))) : null,
        showHand ? h('div', { class: 'fn-mine' }, h('h2', { class: 'fn-h2' }, session.mode === 'bot' ? 'Your cards' : `${nameOf(seat)}'s cards`), handCards(seat), session.game.phase === 'swap' ? h('div', { class: 'fn-pool' }, h('p', { class: 'f-text' }, 'Drawn from the deck'), h('div', { class: 'fn-hand' }, ...g.pool.slice(g.hands[seat].length).map(roleCard))) : null) : null)));
}

function endScreen() {
  const g = session.game;
  const win = g.winner;
  const s = session.setup;
  return h('main', { class: 'screen fn-result', id: 'main' },
    h('p', { class: 'fn-eyebrow' }, 'Game over'),
    h('h1', { class: 'fn-h1' }, session.mode === 'bot' ? (win === 0 ? 'You win' : `${nameOf(win)} wins`) : `${nameOf(win)} wins`),
    h('p', { class: 'f-text' }, grammar(`${nameOf(win)} is the last player with a card.`)),
    playerList(g),
    h('ol', { class: 'fn-log', 'aria-label': 'What happened' }, ...recent(g, 6).map((t) => h('li', {}, t))),
    btn('Play again', () => { if (s) startGame(s.mode, s.names, s.players); else go('setup'); }),
    btn('Back to home', () => { saved.clear(); session = null; stack.reset(); show('home'); }, 'secondary'));
}

function show(name) {
  if (name === 'home') session = null;
  if (name === 'table' && !session) name = 'home';
  clearTimeout(botTimer);
  app.replaceChildren(screens[name]());
  window.scrollTo(0, 0);
  if (name === 'table') scheduleBot();
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}
startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
