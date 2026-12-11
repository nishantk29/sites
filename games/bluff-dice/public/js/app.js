import { qrSvg } from './qr.js';
import { bidLegal, challenge, continueRound, createGame, placeBid, suggestedBid, totalDice } from './rules.js';
import { bidWords, diceHtml, dieHtml, esc, faceName } from './dice.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';
import { online } from './online.js';
import { guardLeave } from './play.js';
import { addGuest, blankSetup, cupParam, handsToShow, moveSeat, parseCup, problemFor, removeGuest, seatsForTable } from './table.js';

// Every screen is a lead pane (the hero, or the line of play) and a side pane (everything you act on).
// They stack on phones and sit side by side on wide screens; styles.css has the layout.
const STEPS = ['Players', 'Seats', 'Deal'];

function loadView() {
  try {
    const raw = localStorage.getItem('bluff-dice-v1');
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.setup) return null;
    const setup = { ...blankSetup(), ...data.setup };
    let screen = data.screen || 'home';
    // How to play is a page over another screen; a reload goes back to that screen.
    if (screen === 'how') screen = data.howFrom || 'home';
    if ((screen === 'play' || screen === 'over') && !data.game) screen = 'home';
    return {
      screen,
      setup,
      game: data.game || null,
      beat: data.beat || 'handoff',
      look: data.look || 'pass',
      pick: data.pick || null,
      menu: false,
      howFrom: data.howFrom || '',
      guestSeq: data.guestSeq || 1,
    };
  } catch {
    return null;
  }
}

let view = loadView() || {
  screen: 'home', setup: blankSetup(), game: null, beat: 'handoff', look: 'pass', pick: null, menu: false, guestSeq: 1,
};
let cupOnly = readCupPage();

function readCupPage() {
  const params = new URLSearchParams(location.search);
  if (!params.has('cup')) return null;
  const cup = parseCup(params.get('cup'));
  return cup && !cup.error ? cup : { error: true };
}

function save() {
  if (cupOnly) return;
  try {
    localStorage.setItem('bluff-dice-v1', JSON.stringify({
      screen: view.screen,
      setup: view.setup,
      game: view.game,
      beat: view.beat,
      look: view.look,
      pick: view.pick,
      guestSeq: view.guestSeq,
    }));
  } catch {
    // Private mode can refuse storage. The table still plays in this tab.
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
    players: 'For 2 to 4 players',
    mascot: MASCOT,
    primary: { label: 'New game', act: 'start', note: 'Pass one phone around. Each player peeks at their own dice.' },
    secondary: [{ label: 'Play on everyone’s phones', act: 'online', note: 'Everyone joins with a room code and keeps their dice on their own phone.' }],
  });
}

const STEP_TEXT = [
  { title: 'Who’s playing?', lede: 'Add 2 to 4 players. If you’re holding the phone but not playing, turn off <strong>I’m playing too</strong>.' },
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
      <div class="spacer"></div>
      <div class="dock"><p class="why" id="why" aria-live="polite">${esc(why)}</p>${back}${next}</div>
    </div>
  </main>`;
}

function namesStep(setup) {
  const guests = setup.guests.map((guest) => `<li class="seat pair"><span class="seat-name">${esc(guest.name)}</span><button type="button" class="f-btn f-btn--secondary mini" data-act="remove" data-id="${esc(guest.id)}" aria-label="Remove ${esc(guest.name)}">Remove</button></li>`).join('');
  const hostField = setup.hostPlays
    ? `<label class="field" for="host-name">Your name<input id="host-name" data-field="host" maxlength="20" autocomplete="off" enterkeyhint="done" value="${esc(setup.hostName)}"></label>`
    : '';
  return `<button type="button" class="f-btn f-btn--secondary host-toggle" data-act="host" aria-pressed="${setup.hostPlays ? 'true' : 'false'}"><span class="box" aria-hidden="true"></span>I’m playing too</button>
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
  const reveal = game.reveal;
  const bidder = nameOf(reveal.bid.playerId);
  const caller = nameOf(reveal.challengerId);
  const loser = nameOf(reveal.loserId);
  const left = game.dice[reveal.loserId].length - 1;
  const loss = left <= 0 ? `${loser} is out.` : `${loser} loses a die.`;
  const counted = `${reveal.actual} ${faceName(reveal.actual, reveal.bid.face)}${reveal.bid.face === 1 ? '' : ', counting ones'}`;
  return {
    say: reveal.bidTrue ? `${caller} called liar. The bid was right.` : `${caller} called liar. The bid was too high.`,
    note: `${bidder} bid ${bidWords(reveal.bid)}. The table has ${counted}. ${loss}`,
    primary: 'Next round',
    act: 'continue',
  };
}

function playScreen() {
  const game = view.game;
  const line = script();
  const turn = view.beat === 'turn';
  const canRaise = turn && Boolean(suggestedBid(game));
  const bidder = canRaise ? bidControls(game) : '';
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
    ? `<button type="button" class="f-btn ${line.act === 'raise' && suggestedBid(game) ? 'f-btn--secondary' : 'f-btn--primary'}" data-act="call">Call liar</button>`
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
  const menu = view.menu ? `<section class="f-box sheet" aria-label="Menu">
      <button type="button" class="f-btn f-btn--secondary" data-act="how">How to play</button>
      <button type="button" class="f-btn f-btn--danger" data-act="end">End game</button>
    </section>` : '';
  const dock = view.menu ? '' : `<div class="dock">${why}${primary}${call}${secondary}</div>`;
  const menuButton = `<button type="button" class="f-btn f-btn--secondary mini menu-toggle" data-act="menu" aria-expanded="${view.menu ? 'true' : 'false'}">${view.menu ? 'Close' : 'Menu'}</button>`;
  return `<main id="main" class="f-wrap f-wrap--play under-head">
    <div class="f-pane f-pane--lead">
      <div class="round-row"><p class="progress">Round ${game.round}</p>${menuButton}</div>
      <section class="f-hero"><h1 class="say" tabindex="-1">${esc(line.say)}</h1>${bidLine}</section>
      ${dice}
      ${qr}
    </div>
    <div class="f-pane f-pane--side">
      ${menu}
      ${countsHtml(game)}
      <p class="note">${esc(line.note)}</p>
      ${bidder}
      <div class="spacer"></div>
      ${dock}
    </div>
  </main>`;
}

function bidControls(game) {
  const pick = view.pick || suggestedBid(game) || { qty: 1, face: 2 };
  view.pick = pick;
  const total = totalDice(game);
  const opening = game.bid ? '' : '<p class="bid-now">No bid yet. Start with any number and face.</p>';
  const faces = [1, 2, 3, 4, 5, 6].map((face) => `<button type="button" class="f-btn f-btn--secondary face${pick.face === face ? ' on' : ''}" data-act="face" data-face="${face}" aria-pressed="${pick.face === face ? 'true' : 'false'}">${dieHtml(face, { small: true, hidden: true })}${esc(faceName(2, face))}</button>`).join('');
  return `<div class="bidder">
    ${opening}
    <div class="stepper">
      <button type="button" class="f-btn f-btn--secondary mini" data-act="qty" data-delta="-1" ${pick.qty <= 1 ? 'disabled' : ''} aria-label="Fewer dice">Fewer</button>
      <b>${pick.qty}</b>
      <button type="button" class="f-btn f-btn--secondary mini" data-act="qty" data-delta="1" ${pick.qty >= total ? 'disabled' : ''} aria-label="More dice">More</button>
    </div>
    <div class="faces" role="group" aria-label="Face">${faces}</div>
  </div>`;
}

function overScreen() {
  const game = view.game;
  const winner = nameOf(game.winnerId);
  const cups = `<ul class="cups" aria-label="Final cups">${game.players.map((player) => `<li><span>${esc(player.name)}</span>${game.dice[player.id].length ? diceHtml(game.dice[player.id]) : '<span class="out">Out</span>'}</li>`).join('')}</ul>`;
  return `<main id="main" class="f-wrap under-head">
    <div class="f-pane f-pane--lead">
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
  if (meta) meta.content = matchMedia('(prefers-color-scheme: dark)').matches ? '#171613' : '#F4EFE6';
  if (!cupOnly && online.showing) {
    online.draw(root);
    shownPage = 'online';
    return;
  }
  root.innerHTML = cupOnly ? cupScreen(cupOnly) : screenHtml();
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
  'Each bid must go higher: more dice, or the same number of a higher face.',
  'If you think the last bid is too high, tap <strong>Call liar</strong> instead. Every cup is shown.',
  'If the table has fewer than the bid, the bidder loses a die. If not, the caller loses one.',
  'Tap <strong>Next round</strong>. Everyone rolls again, and the player after the one who lost a die bids first.',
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
      <p class="note">Bids on ones work differently, because ones aren’t wild then. To switch to ones, bid at least half as many dice, rounded up. To switch back, bid more than twice as many.</p>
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

function onClick(event) {
  const button = event.target.closest('[data-act]');
  if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;
  const act = button.dataset.act;
  // The top bar's Help opens How to play in the page (without JavaScript, and in a room, it goes to /help).
  if (act === 'how' && online.showing) return;
  if (button.tagName === 'A') event.preventDefault();
  let focus;
  if (act === 'hide-cup') {
    cupOnly = { hidden: true, name: cupOnly.name };
    render();
    return;
  }
  if (act === 'online') {
    online.open();
    return;
  }
  if (act === 'start') {
    view.screen = 'setup';
    view.setup.step = 0;
    view.setup.error = '';
  } else if (act === 'host') {
    view.setup.hostPlays = !view.setup.hostPlays;
    view.setup.error = '';
  } else if (act === 'add') {
    commitGuest();
    return;
  } else if (act === 'remove') {
    view.setup = removeGuest(view.setup, button.dataset.id);
  } else if (act === 'back') {
    view.setup.step = Math.max(0, view.setup.step - 1);
    view.setup.error = '';
  } else if (act === 'setup-next') {
    const problem = problemFor(view.setup, view.setup.step);
    if (problem) {
      view.setup.error = problem;
    } else if (view.setup.step === 0) {
      view.setup.seats = seatsForTable(view.setup);
      view.setup.step = 1;
      view.setup.error = '';
    } else {
      view.setup.step = 2;
      view.setup.error = '';
    }
  } else if (act === 'move') {
    const index = Number(button.dataset.index);
    const delta = Number(button.dataset.delta);
    view.setup.seats = moveSeat(view.setup.seats, index, delta);
    // Follow the seat that moved, so repeated presses keep moving the same player.
    const moved = index + delta;
    const edge = moved === 0 || moved === view.setup.seats.length - 1;
    focus = `[data-act="move"][data-index="${moved}"][data-delta="${edge ? -delta : delta}"]`;
  } else if (act === 'deal' || act === 'again') {
    const players = act === 'again' ? view.game.players : view.setup.seats;
    const dealt = createGame(players, rng());
    if (!dealt.ok) {
      view.setup.error = dealt.error;
    } else {
      view.game = dealt.state;
      view.screen = 'play';
      view.beat = 'handoff';
      view.look = 'pass';
      view.pick = null;
      view.menu = false;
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
  } else if (act === 'call') {
    const called = challenge(view.game, view.game.turn);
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
  } else if (act === 'how') {
    if (view.screen !== 'how') view.howFrom = view.screen;
    view.screen = 'how';
    view.menu = false;
  } else if (act === 'how-back') {
    view.screen = view.howFrom || 'home';
  } else if (act === 'menu') {
    view.menu = !view.menu;
  } else if (act === 'end') {
    view.screen = 'setup';
    view.setup.step = 2;
    view.game = null;
    view.menu = false;
    view.beat = 'handoff';
  } else if (act === 'retake') {
    view.screen = 'setup';
    view.setup.step = 0;
    view.game = null;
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
  if (!field) return;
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
// The static top bar's Help opens How to play in place, so a game in progress isn't lost.
if (!cupOnly) document.querySelector('.f-header-help')?.setAttribute('data-act', 'how');
startMascot();
document.addEventListener('input', onInput);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.dataset?.field === 'guest') {
    event.preventDefault();
    commitGuest();
  }
});

// The logo goes to the home screen; it and the Game Night link ask first while a game is on (a room keeps your seat).
guardLeave({
  inProgress: () => !cupOnly && (online.showing ? online.inGame : view.screen === 'play' || (view.screen === 'how' && view.howFrom === 'play')),
  saves: false,
  goHome: () => {
    if (online.showing) { online.leave(); return; }
    view.screen = 'home'; view.game = null; view.menu = false; view.beat = 'handoff'; view.look = 'pass'; view.pick = null;
    save();
    render();
    window.scrollTo(0, 0);
  },
});
if (!cupOnly) online.init(() => render());
render('none');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
