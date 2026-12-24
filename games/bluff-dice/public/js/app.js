import { qrSvg } from './qr.js';
import { MAX_PLAYERS, MIN_PLAYERS, bidLegal, calza, challenge, continueRound, createGame, placeBid, suggestedBid, totalDice } from './rules.js';
import { bidWords, diceHtml, dieHtml, esc, faceName, holding, revealLines } from './dice.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';
import { online } from './online.js';
import { backStack, confirmSheet, guardLeave, mountMenu, resumeAction, savedGame } from './play.js';
import { addGuest, blankSetup, cupParam, handsToShow, moveSeat, parseCup, problemFor, removeGuest, seatsForTable } from './table.js';

// Every screen is a lead pane (the hero, or the line of play) and a side pane (everything you act on).
// They stack on phones and sit side by side on wide screens; styles.css has the layout.
const STEPS = ['Players', 'Seats', 'Deal'];

// The table saves after every move (kit savedGame), so a reload or an accidental close loses nothing and home offers
// Resume game. Only a game being played is saved: setup is quick to redo, and a finished game has nothing to resume.
const saved = savedGame({ key: 'bluff-dice', version: 2 });
const fresh = () => ({
  screen: 'home', setup: blankSetup(), game: null, beat: 'handoff', look: 'pass', pick: null, guestSeq: 1, howFrom: '',
});
let view = fresh();
let cupOnly = readCupPage();

function readCupPage() {
  const params = new URLSearchParams(location.search);
  if (!params.has('cup')) return null;
  const cup = parseCup(params.get('cup'));
  return cup && !cup.error ? cup : { error: true };
}

function save() {
  if (cupOnly) return;
  if (view.game && view.game.phase !== 'done') {
    saved.save({ game: view.game, setup: view.setup, beat: view.beat, look: view.look, pick: view.pick, guestSeq: view.guestSeq });
  } else {
    saved.clear();
  }
}

function rng() {
  const buf = new Uint32Array(1);
  return () => {
    crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  };
}

function nameOf(id) {
  return view.game?.players.find((player) => player.id === id)?.name || 'Player';
}

// The top bar and footer are static (index.html, from the kit), so screens draw only <main>.
// The kit's home template: hero (mascot, title, tagline, players) and one action panel. The rules are on the help page.
function homeScreen() {
  return homeHtml({
    title: 'Bluff Dice',
    tagline: 'Liar’s dice. Bid on what’s under everyone’s cups, or call liar.',
    players: `For ${MIN_PLAYERS} to ${MAX_PLAYERS} players`,
    mascot: MASCOT,
    primary: resumeAction(saved) || { label: 'New game', act: 'start', note: 'Pass one phone around. Each player peeks at their own dice.' },
    secondary: [
      ...(saved.has() ? [{ label: 'New game', act: 'start' }] : []),
      { label: 'Play on everyone’s phones', act: 'online', note: 'Make a room and share its code. Everyone keeps their dice on their own phone.' },
      { label: 'Join a game', act: 'online-join' },
    ],
  });
}

const STEP_TEXT = [
  { title: 'Who’s playing?', lede: `Add ${MIN_PLAYERS} to ${MAX_PLAYERS} players. If you’re holding the phone but not playing, turn off <strong>I’m playing too</strong>.` },
  { title: 'Seat order', lede: 'Use <strong>Up</strong> and <strong>Down</strong> to match where everyone sits. Turns go in this order, starting with a random player.' },
  { title: 'Ready to deal?', lede: 'Pass this phone to whoever’s turn it is. Their dice stay hidden until they tap <strong>Show my dice</strong>. Or tap <strong>Show a QR code</strong> so they see their dice on their own phone.' },
];

function setupScreen() {
  const setup = view.setup;
  const step = setup.step;
  const problem = problemFor(setup, step);
  const why = setup.error || problem;
  const back = step > 0 ? '<button type="button" class="f-btn f-btn--secondary" data-act="back">Back</button>' : '';
  const next = step < 2
    ? `<button type="button" class="f-btn f-btn--primary" data-act="setup-next" ${problem ? 'disabled' : ''}>${step === 0 ? 'Next: Seats' : 'Next: Deal'}</button>`
    : `<button type="button" class="f-btn f-btn--primary" data-act="deal" ${problem ? 'disabled' : ''}>Deal the dice</button>`;
  const text = STEP_TEXT[step];
  return `<main id="main" class="f-wrap under-head">
    <div class="f-pane f-pane--lead">
      <p class="progress">Step ${step + 1} of 3: ${STEPS[step]}</p>
      <h1 class="screen-title" tabindex="-1">${text.title}</h1>
      <p class="lede">${text.lede}</p>
    </div>
    <div class="f-pane f-pane--side">
      ${step === 0 ? namesStep(setup) : step === 1 ? orderStep(setup) : reviewStep(setup)}
      <div class="dock"><p class="why" id="why" aria-live="polite">${esc(why)}</p>${back}${next}</div>
    </div>
  </main>`;
}

function namesStep(setup) {
  const guests = setup.guests.map((guest) => `<li class="seat pair"><span class="seat-name">${esc(guest.name)}</span><button type="button" class="f-btn f-btn--secondary mini" data-act="remove" data-id="${esc(guest.id)}" aria-label="Remove ${esc(guest.name)}">Remove</button></li>`).join('');
  const hostField = setup.hostPlays
    ? `<label class="field" for="host-name">Your name<input id="host-name" data-field="host" maxlength="20" autocomplete="off" enterkeyhint="done" value="${esc(setup.hostName)}"></label>`
    : '';
  return `<label class="f-toggle host-toggle"><input type="checkbox" role="switch" data-field="host-plays" ${setup.hostPlays ? 'checked' : ''}><span>I’m playing too</span></label>
    ${hostField}
    ${guests ? `<ul class="seats" aria-label="Players">${guests}</ul>` : ''}
    <div class="add-row">
      <label class="field grow" for="guest-name">Add a player<input id="guest-name" data-field="guest" maxlength="20" autocomplete="off" enterkeyhint="done" value="${esc(setup.draft || '')}"></label>
      <button type="button" class="f-btn f-btn--secondary" data-act="add">Add</button>
    </div>`;
}

function orderStep(setup) {
  const last = setup.seats.length - 1;
  const rows = setup.seats.map((seat, index) => `<li class="seat">
      <span class="seat-name"><b>Seat ${index + 1}.</b> ${esc(seat.name)}${seat.host ? ' <small>You</small>' : ''}</span>
      <button type="button" class="f-btn f-btn--secondary mini" data-act="move" data-index="${index}" data-delta="-1" ${index === 0 ? 'disabled' : ''} aria-label="Move ${esc(seat.name)} up">Up</button>
      <button type="button" class="f-btn f-btn--secondary mini" data-act="move" data-index="${index}" data-delta="1" ${index === last ? 'disabled' : ''} aria-label="Move ${esc(seat.name)} down">Down</button>
    </li>`).join('');
  return `<ol class="seats" aria-label="Seats">${rows}</ol>`;
}

function reviewStep(setup) {
  const names = setup.seats.map((seat, index) => `<li>Seat ${index + 1}: ${esc(seat.name)}${seat.host ? ' (you)' : ''}</li>`).join('');
  return `<ol class="review" aria-label="Seats">${names}</ol>`;
}

function countsHtml(game) {
  const items = game.players.map((player) => {
    const now = game.phase === 'bid' && player.id === game.turn;
    return `<li${now ? ' class="now"' : ''}>${esc(player.name)} <b>${game.dice[player.id].length}</b></li>`;
  }).join('');
  return `<ul class="counts" aria-label="Dice left">${items}</ul>`;
}

function script() {
  const game = view.game;
  const who = nameOf(game.turn);
  if (view.beat === 'handoff') {
    return { say: `Pass the phone to ${who}.`, note: 'Their dice stay hidden until they tap Show my dice.', primary: 'Show my dice', act: 'have', secondary: 'Show a QR code', secondaryAct: 'show-qr' };
  }
  if (view.beat === 'qr') {
    return { say: `${who}, scan this code to see your dice.`, note: 'Once they’ve scanned it, cover the code and tap Enter their bid.', primary: 'Enter their bid', act: 'to-bid' };
  }
  if (view.beat === 'turn') {
    const blind = view.look === 'qr';
    return {
      say: blind ? `Enter ${who}’s bid, or call liar for them.` : game.bid ? `${who}, bid higher or call liar.` : `${who}, make the first bid.`,
      note: blind ? 'This phone doesn’t show their dice.' : 'Only your dice are showing.',
      primary: 'Raise',
      act: 'raise',
    };
  }
  if (view.beat === 'cover') {
    return { say: 'Your bid is in. Pass the phone on.', note: 'Tap Next player once they have it.', primary: 'Next player', act: 'next-player' };
  }
  const lines = revealLines(game, nameOf);
  return { say: lines.say, note: lines.note, primary: 'Next round', act: 'continue' };
}

function playScreen() {
  const game = view.game;
  const line = script();
  const turn = view.beat === 'turn';
  const canRaise = turn && Boolean(suggestedBid(game));
  const bidder = canRaise ? bidControls(game, handsToShow(view.beat, view.look) === 'own') : '';
  const legal = canRaise && bidLegal(game, view.pick?.qty, view.pick?.face);
  const show = handsToShow(view.beat, view.look);
  let dice = '';
  if (show === 'own') dice = `<div class="cup-only">${diceHtml(game.dice[game.turn])}</div>`;
  if (show === 'all' && view.beat === 'result') {
    dice = `<ul class="cups" aria-label="Every cup">${game.players.map((player) => `<li><span>${esc(player.name)}</span>${game.reveal.cups[player.id].length ? diceHtml(game.reveal.cups[player.id]) : '<span class="out">Out</span>'}</li>`).join('')}</ul>`;
  }
  let qr = '';
  if (view.beat === 'qr') {
    const who = nameOf(game.turn);
    const url = `${location.origin}/?cup=${cupParam(who, game.dice[game.turn], game.round)}`;
    qr = `<div class="qr-wrap">${qrSvg(url, `QR code with ${esc(who)}’s dice`)}<button type="button" class="f-btn f-btn--secondary" data-act="copy" data-url="${esc(url)}">Copy link</button><p class="note" id="copy-note" aria-live="polite"></p></div>`;
  }
  const bidLine = game.bid && view.beat !== 'result'
    ? `<p class="lede">${esc(nameOf(game.bid.playerId))} bid ${bidWords(game.bid)}.</p>`
    : '';
  const call = view.beat === 'turn' && game.bid
    ? `<div class="calls"><button type="button" class="f-btn ${line.act === 'raise' && suggestedBid(game) ? 'f-btn--secondary' : 'f-btn--primary'}" data-act="call">Call liar</button>
      <button type="button" class="f-btn f-btn--secondary" data-act="calza">Call exact</button></div>`
    : '';
  const label = turn && view.pick ? `Bid ${bidWords(view.pick)}` : line.primary;
  const primary = turn && !canRaise
    ? ''
    : `<button type="button" class="f-btn f-btn--primary" data-act="${line.act}" ${turn && !legal ? 'aria-disabled="true"' : ''}>${esc(label)}</button>`;
  let why = '';
  if (turn) {
    const text = !canRaise ? 'There is no higher bid. Call liar.' : legal ? '' : 'Go higher than the current bid.';
    why = `<p class="why" aria-live="polite">${text}</p>`;
  }
  const secondary = line.secondary
    ? `<button type="button" class="f-btn f-btn--secondary" data-act="${line.secondaryAct}">${esc(line.secondary)}</button>`
    : '';
  const dock = `<div class="dock">${why}${primary}${call}${secondary}</div>`;
  const palifico = game.palifico
    ? `<p class="lede palifico">Palifico round: ${esc(nameOf(game.palifico))} is down to one die. Ones aren’t wild, and every bid keeps the first face.</p>`
    : '';
  const note = `<p class="note">${esc(line.note)}</p>`;
  return `<main id="main" class="f-wrap f-wrap--play under-head${turn ? ' is-bidding' : view.beat === 'result' ? ' is-result' : ''}">
    <div class="f-pane f-pane--lead">
      <div class="round-row f-playbar"><p class="progress">Round ${game.round}</p></div>
      <section class="f-hero"><h1 class="say" tabindex="-1">${esc(line.say)}</h1>${bidLine}${palifico}</section>
      ${view.beat === 'result' ? note : ''}
      ${dice}
      ${qr}
    </div>
    <div class="f-pane f-pane--side">
      ${countsHtml(game)}
      ${view.beat === 'result' ? '' : note}
      ${bidder}
      <div class="spacer"></div>
      ${dock}
    </div>
  </main>`;
}

function bidControls(game, mine) {
  const pick = view.pick || suggestedBid(game) || { qty: 1, face: 2 };
  view.pick = pick;
  const total = totalDice(game);
  const locked = game.palifico && game.bid ? game.bid.face : 0; // a palifico round keeps the first face
  let opening = '';
  if (!game.bid) opening = `<p class="bid-now">${game.palifico ? 'You open this palifico round, so you pick the face. Ones aren’t wild.' : 'No bid yet. Start with any number and face except ones.'}</p>`;
  else if (locked) opening = `<p class="bid-now">Palifico: keep the face, bid more ${esc(faceName(2, locked))}.</p>`;
  const faces = [1, 2, 3, 4, 5, 6].map((face) => {
    const off = (locked && face !== locked) || (!game.bid && face === 1 && !game.palifico);
    return `<button type="button" class="f-btn f-btn--secondary face${pick.face === face ? ' on' : ''}" data-act="face" data-face="${face}" aria-pressed="${pick.face === face ? 'true' : 'false'}" ${off ? 'disabled' : ''}>${dieHtml(face, { small: true, hidden: true })}<span class="face-name">${esc(faceName(2, face))}</span></button>`;
  }).join('');
  return `<div class="bidder">
    ${opening}
    <div class="stepper">
      <button type="button" class="f-btn f-btn--secondary mini" data-act="qty" data-delta="-1" ${pick.qty <= 1 ? 'disabled' : ''} aria-label="Fewer dice">Fewer</button>
      <b>${pick.qty}${mine ? `<small class="holding" aria-live="polite">${holding(game.dice[game.turn], pick.face, game.palifico, total)}</small>` : ''}</b>
      <button type="button" class="f-btn f-btn--secondary mini" data-act="qty" data-delta="1" ${pick.qty >= total ? 'disabled' : ''} aria-label="More dice">More</button>
    </div>
    <div class="faces" role="group" aria-label="Face">${faces}</div>
  </div>`;
}

function overScreen() {
  const game = view.game;
  const winner = nameOf(game.winnerId);
  const cups = `<ul class="cups" aria-label="Final cups">${game.players.map((player) => `<li><span>${esc(player.name)}</span>${game.dice[player.id].length ? diceHtml(game.dice[player.id]) : '<span class="out">Out</span>'}</li>`).join('')}</ul>`;
  return `<main id="main" class="f-wrap f-wrap--play under-head is-result">
    <div class="f-pane f-pane--lead">
      <div class="round-row f-playbar"><p class="progress">Game over</p></div>
      <section class="f-hero">
        <h1 class="wordmark" tabindex="-1">${esc(winner)} wins</h1>
        <p class="lede">Last cup still standing.</p>
      </section>
    </div>
    <div class="f-pane f-pane--side">
      ${cups}
      <div class="spacer"></div>
      <div class="dock">
        <button type="button" class="f-btn f-btn--primary" data-act="again">Play again</button>
        <button type="button" class="f-btn f-btn--secondary" data-act="retake">Change players</button>
      </div>
    </div>
  </main>`;
}

function cupScreen(cup) {
  const page = (title, lede, side) => `<main id="main" class="f-wrap cup-page">
    <div class="f-pane f-pane--lead">
      <section class="f-hero"><h1 class="wordmark" tabindex="-1">${title}</h1><p class="lede">${lede}</p></section>
    </div>
    <div class="f-pane f-pane--side">${side}</div>
  </main>`;
  const home = '<div class="spacer"></div><div class="dock"><a class="f-btn f-btn--primary" href="/">Back to Bluff Dice</a></div>';
  if (cup.error) return page('Bluff Dice', 'This link has no dice in it. Ask for a new code.', home);
  if (cup.hidden) return page('Dice hidden', 'Scan a new code on your next turn.', home);
  return page(esc(cup.name), `Round ${cup.round}. Keep these to yourself.`,
    `${diceHtml(cup.dice)}<div class="spacer"></div><div class="dock"><button type="button" class="f-btn f-btn--primary" data-act="hide-cup">Hide my dice</button></div>`);
}

// Which page is showing. Focus goes back to the pressed control only while this stays the same.
function pageKey() {
  if (cupOnly) return `cup:${cupOnly.hidden ? 'hidden' : 'dice'}`;
  return [view.screen, view.setup.step, view.beat].join(':');
}

function focusKey(el) {
  const data = el?.dataset;
  if (!data?.act) return '';
  return ['act', 'face', 'index', 'delta', 'id']
    .filter((key) => data[key] !== undefined)
    .map((key) => `[data-${key}="${CSS.escape(data[key])}"]`)
    .join('');
}

let shownPage = '';

// focus: 'none' on first paint, a selector to aim at, or nothing to restore the pressed control (or the h1).
function render(focus) {
  const root = document.querySelector('#app');
  const key = focusKey(document.activeElement);
  const before = shownPage;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && !document.documentElement.dataset.theme) meta.content = matchMedia('(prefers-color-scheme: dark)').matches ? '#1F0F0C' : '#F9EBE9';
  if (!cupOnly && online.showing && view.screen !== 'how') {
    online.draw(root);
    shownPage = 'online';
    return;
  }
  root.innerHTML = cupOnly ? cupScreen(cupOnly) : screenHtml();
  if (!cupOnly) mountPlayMenu();
  shownPage = pageKey();
  if (focus === 'none') return;
  const target = (focus && root.querySelector(focus)) || (key && before === shownPage && root.querySelector(key));
  if (target && !target.disabled) target.focus({ preventScroll: true });
  else root.querySelector('h1')?.focus();
}

// The rules to read out before the first round, one step per line. Home shows the short version; this page is
// reachable from home and the game menu. The lines are fixed text with button names in <strong>.
const HOW_STEPS = [
  'Everyone starts with 5 dice. Only you can see yours.',
  'On your turn, guess how many dice on the whole table show one face. Ones are wild, so they count as that face too.',
  'Pick a number with <strong>Fewer</strong> and <strong>More</strong>, tap a face, then tap the bid button, such as <strong>Bid 4 fives</strong>.',
  'Each bid must go higher: more dice, or the same number of a higher face. The first bid of a round can be any face except ones.',
  'If you think the last bid is too high, tap <strong>Call liar</strong> instead. Every cup is shown. If the table has fewer than the bid, the bidder loses a die. If not, the caller loses one.',
  'If you think the last bid is exactly right, tap <strong>Call exact</strong> (Calza in the real game). If the table has exactly that many, you win a die back, up to the 5 you started with. If it has more or fewer, you lose a die.',
  'Tap <strong>Next round</strong>. Everyone rolls again. The player who lost a die bids first, or the player who called exact, right or wrong.',
];

function howScreen() {
  const back = view.howFrom === 'play' ? 'Back to the game' : view.howFrom === 'setup' ? 'Back to setup' : view.howFrom === 'over' ? 'Back' : 'Back to Bluff Dice';
  return `<main id="main" class="f-wrap under-head">
    <div class="f-pane f-pane--lead">
      <h1 class="screen-title" tabindex="-1">How to play</h1>
      <p class="lede">Be the last player with dice left.</p>
    </div>
    <div class="f-pane f-pane--side">
      <ul class="rules">
        <li>On one phone, hand it to the player whose turn it is. They tap <strong>Show my dice</strong>, bid, then pass it on. Or tap <strong>Show a QR code</strong> so they see their dice on their own phone and tell you their bid.</li>
        <li>On everyone’s phones, tap <strong>Play on everyone’s phones</strong>, then <strong>Host a game</strong> and share the room code. Everyone else taps <strong>Join a game</strong> and types it in. Each phone shows only its own dice.</li>
      </ul>
      <ol class="rules how-steps">${HOW_STEPS.map((step) => `<li>${step}</li>`).join('')}</ol>
      <p class="note">For example, Sam bids 4 fives. You have two fives and a one, so you bid 5 fives. Ana calls liar. The table has 6 fives counting ones, so Ana loses a die.</p>
      <p class="note">Bids on ones work differently, because ones aren’t wild then. You can’t open a round on ones. To switch to ones, bid at least half as many dice, rounded up. To switch back, bid more than twice as many.</p>
      <p class="note">Palifico: once per game, when you are down to one die and at least three players are still in, the next round is palifico. You bid first, ones aren’t wild, and everyone must keep your face, so bids only raise the number. A player on one die can’t change the face either.</p>
      <p class="lede">Lose your last die and you’re out. The last player with dice wins.</p>
      <div class="dock"><button type="button" class="f-btn f-btn--primary" data-act="how-back">${back}</button></div>
    </div>
  </main>`;
}

function screenHtml() {
  if (view.screen === 'how') return howScreen();
  if (view.screen === 'setup') return setupScreen();
  if (view.screen === 'play') return playScreen();
  if (view.screen === 'over') return overScreen();
  return homeScreen();
}

function commitGuest() {
  const draft = view.setup.draft || '';
  const next = addGuest(view.setup, draft, `g${view.guestSeq}`);
  if (!next.error) {
    next.draft = '';
    view.guestSeq += 1;
  } else {
    next.draft = draft;
  }
  view.setup = next;
  save();
  render('#guest-name');
}

// ---- navigation: Back, the leave guard and the Host menu (js/play.js) ----

// Back steps back through the screens (setup steps, How to play, the table) and closes the menu first; it never drops a game.
const stack = backStack({ onBack: (depth, screen) => backTo(depth, screen) });
// The logo and the Game Night link ask before leaving a game in progress (it is saved, so Resume brings it back).
guardLeave({
  inProgress: () => {
    if (cupOnly) return false;
    if (online.showing) return online.inPlay;
    return Boolean(view.game) && view.game.phase !== 'done' && view.screen !== 'home';
  },
  // the logo goes to the home screen; in a room it leaves the room screen (the seat is kept), which ends at goHome too
  goHome: async () => { if (online.showing) online.back(); else await goHome(); },
});

// Bluff Dice has no game settings, so no Settings item on one phone. Play again is offered once there is a winner.
const MENU = {
  items: ['home', 'newRound', 'help', 'end'],
  labels: { newRound: 'Play again' },
  hints: { newRound: 'Same players, new dice' },
};

function backTo(depth, screen) {
  if (online.showing) {
    if (online.inPlay) { stack.push('online'); document.querySelector('.f-nav-btn, .f-menu-btn')?.click(); } else online.back();
    return;
  }
  if (depth === 0) {
    view.screen = 'home';
  } else if (screen === 'setup') {
    view.screen = 'setup';
    view.setup.step = Math.max(0, Math.min(2, depth - 1));
  } else if (screen === 'how') {
    view.screen = 'how';
  } else if (screen === 'play' && view.game) {
    view.screen = view.game.phase === 'done' ? 'over' : 'play';
  } else {
    view.screen = 'home';
  }
  render();
}

// An on-screen Back button is the browser's Back, so history and screens stay in step.
const goBack = (fallback) => {
  if (stack.depth > 0) history.back();
  else { view.screen = fallback; render(); }
};

function openHelp() {
  if (view.screen === 'how') return;
  view.howFrom = view.screen;
  stack.push('how');
  view.screen = 'how';
  render();
}

async function goHome() {
  await stack.reset();
  view.screen = 'home';
  render();
}

async function endGame() {
  saved.clear();
  view.game = null;
  view.setup = blankSetup();
  await stack.reset();
  view.screen = 'home';
  render();
}

// Same players, new dice. Settings are the table (players and seats), so there is nothing else to carry over.
async function playAgain() {
  const dealt = createGame(view.game.players, rng());
  if (!dealt.ok) return;
  view.game = dealt.state;
  view.beat = 'handoff';
  view.look = 'pass';
  view.pick = null;
  save();
  await stack.reset();
  stack.push('play');
  view.screen = 'play';
  render();
}

function mountPlayMenu() {
  const mount = document.querySelector('#app .f-playbar');
  if (!mount) return;
  mountMenu({
    mount, config: MENU, stack,
    ctx: () => ({ inProgress: view.game?.phase !== 'done', roundOver: view.screen === 'over' }),
    on: { home: goHome, newRound: playAgain, help: openHelp, end: endGame },
  });
}

function resume() {
  const data = saved.load();
  if (!data) { view.screen = 'setup'; return; }
  Object.assign(view, fresh(), data, { screen: 'play' });
  view.setup = { ...blankSetup(), ...data.setup };
  stack.push('play');
}

function onClick(event) {
  const button = event.target.closest('[data-act]');
  if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;
  const act = button.dataset.act;
  if (button.tagName === 'A') event.preventDefault();
  let focus;
  if (act === 'hide-cup') {
    cupOnly = { hidden: true, name: cupOnly.name };
    render();
    return;
  }
  if (act === 'online') {
    stack.push('online');
    online.open();
    return;
  }
  if (act === 'online-join') {
    stack.push('online');
    online.open({ join: true });
    return;
  }
  if (act === 'resume') {
    resume();
  } else if (act === 'start') {
    saved.clear();
    view = { ...fresh(), screen: 'setup' };
    stack.push('setup');
  } else if (act === 'add') {
    commitGuest();
    return;
  } else if (act === 'remove') {
    view.setup = removeGuest(view.setup, button.dataset.id);
  } else if (act === 'back') {
    goBack('home');
    return;
  } else if (act === 'setup-next') {
    const problem = problemFor(view.setup, view.setup.step);
    if (problem) {
      view.setup.error = problem;
    } else {
      if (view.setup.step === 0) view.setup.seats = seatsForTable(view.setup);
      view.setup.step += 1;
      view.setup.error = '';
      stack.push('setup');
    }
  } else if (act === 'move') {
    const index = Number(button.dataset.index);
    const delta = Number(button.dataset.delta);
    view.setup.seats = moveSeat(view.setup.seats, index, delta);
    // Follow the seat that moved, so repeated presses keep moving the same player.
    const moved = index + delta;
    const edge = moved === 0 || moved === view.setup.seats.length - 1;
    focus = `[data-act="move"][data-index="${moved}"][data-delta="${edge ? -delta : delta}"]`;
  } else if (act === 'deal') {
    const dealt = createGame(view.setup.seats, rng());
    if (!dealt.ok) {
      view.setup.error = dealt.error;
    } else {
      view.game = dealt.state;
      view.beat = 'handoff';
      view.look = 'pass';
      view.pick = null;
      save();
      // The setup entries go: Back from the table returns home (with Resume), not to a setup with no game behind it.
      stack.reset().then(() => { stack.push('play'); view.screen = 'play'; render(); });
      return;
    }
  } else if (act === 'have') {
    view.beat = 'turn';
    view.look = 'pass';
    view.pick = suggestedBid(view.game);
  } else if (act === 'show-qr') {
    view.beat = 'qr';
    view.look = 'qr';
  } else if (act === 'to-bid') {
    view.beat = 'turn';
    view.look = 'qr';
    view.pick = suggestedBid(view.game);
  } else if (act === 'qty') {
    const total = totalDice(view.game);
    const pick = view.pick || suggestedBid(view.game);
    pick.qty = Math.min(total, Math.max(1, pick.qty + Number(button.dataset.delta)));
    view.pick = pick;
  } else if (act === 'face') {
    view.pick = { ...(view.pick || suggestedBid(view.game)), face: Number(button.dataset.face) };
  } else if (act === 'raise') {
    const raised = placeBid(view.game, view.game.turn, view.pick.qty, view.pick.face);
    if (raised.ok) {
      view.game = raised.state;
      view.pick = null;
      view.beat = view.look === 'pass' ? 'cover' : 'handoff';
    }
  } else if (act === 'call' || act === 'calza') {
    const called = (act === 'calza' ? calza : challenge)(view.game, view.game.turn);
    if (called.ok) {
      view.game = called.state;
      view.beat = 'result';
      view.pick = null;
    }
  } else if (act === 'continue') {
    const next = continueRound(view.game, rng());
    if (next.ok) {
      view.game = next.state;
      view.pick = null;
      if (view.game.phase === 'done') {
        view.screen = 'over';
        view.beat = 'over';
      } else {
        view.screen = 'play';
        view.beat = 'handoff';
        view.look = 'pass';
      }
    }
  } else if (act === 'next-player') {
    view.beat = 'handoff';
    view.look = 'pass';
    view.pick = null;
  } else if (act === 'how-back') {
    goBack(view.howFrom || 'home');
    return;
  } else if (act === 'again') {
    playAgain();
    return;
  } else if (act === 'retake') {
    view.setup.step = 0;
    view.game = null;
    saved.clear();
    stack.reset().then(() => { stack.push('setup'); view.screen = 'setup'; render(); });
    return;
  } else if (act === 'copy') {
    const url = button.dataset.url || '';
    const note = document.querySelector('#copy-note');
    navigator.clipboard?.writeText(url).then(() => {
      button.textContent = 'Copied';
    }).catch(() => {
      if (note) note.textContent = 'Couldn’t copy the link. They can scan the code instead.';
    });
    return;
  } else {
    return;
  }
  save();
  render(focus);
}

function onInput(event) {
  const field = event.target.dataset.field;
  if (!field || field === 'host-plays') return;
  if (field === 'host') view.setup.hostName = event.target.value;
  if (field === 'guest') view.setup.draft = event.target.value;
  view.setup.error = '';
  const problem = problemFor(view.setup, view.setup.step);
  const why = document.querySelector('#why');
  if (why && why.textContent !== problem) why.textContent = problem;
  const next = document.querySelector('[data-act="setup-next"]');
  if (next) next.disabled = Boolean(problem);
}

document.addEventListener('click', onClick);
document.addEventListener('input', onInput);
// "I'm playing too" is a switch (the kit's .f-toggle), so it is a change, not a click.
document.addEventListener('change', (event) => {
  if (event.target.dataset?.field !== 'host-plays') return;
  view.setup.hostPlays = event.target.checked;
  view.setup.error = '';
  save();
  render('[data-field="host-plays"]');
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.dataset?.field === 'guest') {
    event.preventDefault();
    commitGuest();
  }
});
// The static top bar's Help opens How to play in place, so a game in progress isn't lost (in a room too).
if (!cupOnly) {
  document.querySelector('.f-header-help')?.addEventListener('click', (event) => {
    event.preventDefault();
    if (online.showing) online.how();
    else openHelp();
  });
}
startMascot();

if (!cupOnly) {
  online.init({
    show: () => render(),
    redraw: () => render(),
    home: goHome,
    how: () => { view.howFrom = 'online'; stack.push('how'); view.screen = 'how'; render(); },
    stack,
  });
  if (online.showing) stack.push('online');
}
render('none');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
