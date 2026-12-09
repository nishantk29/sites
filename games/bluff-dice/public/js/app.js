import { qrSvg } from './qr.js';
import { bidLegal, challenge, continueRound, createGame, faceWord, placeBid, suggestedBid, totalDice } from './rules.js';
import { addGuest, blankSetup, cupParam, handsToShow, moveSeat, parseCup, problemFor, removeGuest, seatsForTable } from './table.js';

const HUB = 'https://gamenight.hatethespurs.com/';
const GAMES = [
  ['Mafia Night', 'https://mafia.hatethespurs.com/', 'Play Mafia Night: secret roles for one long night.'],
  ['Quest Night', 'https://avalon.hatethespurs.com/', 'Play Quest Night: knights and traitors around one table.'],
  ['The Gilded Chamber', 'https://gilded.hatethespurs.com/', 'Play The Gilded Chamber: pass laws and find the traitor.'],
  ['Brass Wallet', 'https://brass.hatethespurs.com/', 'Play Brass Wallet: a hidden betting table.'],
  ['The Odd Card', 'https://oddcard.hatethespurs.com/', 'Play The Odd Card: find who holds the odd card.'],
];

const STEPS = ['Names', 'Set the table', 'Deal'];

const esc = (value) => String(value ?? '').replace(/[&<>"]/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[char]));

function dieHtml(face) {
  const dots = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[face] || [];
  const pips = Array.from({ length: 9 }, (_, index) => `<i class="${dots.includes(index) ? 'on' : ''}"></i>`).join('');
  return `<span class="die" role="img" aria-label="${esc(faceWord(1, face))}"><span class="pips">${pips}</span></span>`;
}

function diceHtml(faces) {
  return `<span class="dice">${faces.map((face) => dieHtml(face)).join('')}</span>`;
}

function loadView() {
  try {
    const raw = localStorage.getItem('bluff-dice-v1');
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.setup) return null;
    const setup = { ...blankSetup(), ...data.setup };
    let screen = data.screen || 'home';
    if ((screen === 'play' || screen === 'over') && !data.game) screen = 'home';
    return {
      screen,
      setup,
      game: data.game || null,
      beat: data.beat || 'handoff',
      look: data.look || 'pass',
      pick: data.pick || null,
      menu: false,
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

function footer() {
  const links = GAMES.map(([name, href, title]) => `<li><a href="${href}" title="${esc(title)}">${esc(name)}</a></li>`).join('');
  return `<footer class="f-footer"><nav aria-label="Game Night"><ul><li><a href="${HUB}" title="Game Night home, every game on the shelf.">Game Night home</a></li>${links}</ul></nav></footer>`;
}

function homeScreen() {
  return `<main class="wrap">
    <section class="hero">
      <p class="kicker">Game Night</p>
      <h1 class="wordmark">Bluff Dice</h1>
      <p class="lede">Liar’s dice for one table. Two to four players. Pass one phone, or let the current player scan a code that shows only their dice.</p>
    </section>
    <ul class="rules">
      <li>Each cup starts with five dice. Ones are wild.</li>
      <li>Raise the bid, or call liar.</li>
      <li>A short bid costs the bidder a die. A true bid costs the caller a die.</li>
      <li>Last cup still standing wins.</li>
    </ul>
    <div class="dock"><button type="button" class="f-btn f-btn--primary" data-act="start">Set the table</button></div>
  </main>`;
}

function setupScreen() {
  const setup = view.setup;
  const step = setup.step;
  const problem = problemFor(setup, step);
  const why = setup.error || problem;
  const back = step > 0 ? '<button type="button" class="f-btn f-btn--secondary" data-act="back">Back</button>' : '';
  const nextLabel = step === 0 ? 'Next: Set the table' : 'Next: Deal';
  const dock = step < 2
    ? `<div class="dock">${why ? `<p class="why" id="why" role="note">${esc(why)}</p>` : '<p class="why" id="why" role="note"></p>'}${back}<button type="button" class="f-btn f-btn--primary" data-act="setup-next" ${problem ? 'disabled' : ''}>${nextLabel}</button></div>`
    : `<div class="dock">${why ? `<p class="why" id="why" role="note">${esc(why)}</p>` : ''}${back}<button type="button" class="f-btn f-btn--primary" data-act="deal" ${problem ? 'disabled' : ''}>Deal the dice</button></div>`;
  return `<main class="wrap">
    <header class="f-header"><p class="f-header-title">Bluff Dice</p></header>
    <p class="progress">Step ${step + 1} of 3: ${STEPS[step]}</p>
    ${step === 0 ? namesStep(setup) : step === 1 ? orderStep(setup) : reviewStep(setup)}
    ${dock}
  </main>`;
}

function namesStep(setup) {
  const guests = setup.guests.map((guest) => `<li class="seat pair"><span class="seat-name">${esc(guest.name)}</span><button type="button" class="f-btn f-btn--secondary mini" data-act="remove" data-id="${esc(guest.id)}" aria-label="Remove ${esc(guest.name)}">Remove</button></li>`).join('');
  const hostField = setup.hostPlays
    ? `<label class="field" for="host-name">Your name<input id="host-name" data-field="host" maxlength="20" autocomplete="off" enterkeyhint="done" value="${esc(setup.hostName)}"></label>`
    : '';
  return `<section>
    <h1 class="screen-title">Who’s playing?</h1>
    <p class="lede">The host can take a seat. Everyone else you add plays at this table too.</p>
    <button type="button" class="f-btn f-btn--secondary host-toggle" data-act="host" aria-pressed="${setup.hostPlays ? 'true' : 'false'}">${setup.hostPlays ? 'Host plays' : 'Host sits out'}</button>
    ${hostField}
    <ul class="seats">${guests}</ul>
    <div class="add-row">
      <label class="field grow" for="guest-name">Add a player<input id="guest-name" data-field="guest" maxlength="20" autocomplete="off" enterkeyhint="done" value="${esc(setup.draft || '')}"></label>
      <button type="button" class="f-btn f-btn--secondary" data-act="add">Add</button>
    </div>
  </section>`;
}

function orderStep(setup) {
  const last = setup.seats.length - 1;
  const rows = setup.seats.map((seat, index) => `<li class="seat">
      <span class="seat-name"><b>Seat ${index + 1}.</b> ${esc(seat.name)}${seat.host ? ' <small>Host</small>' : ''}</span>
      <button type="button" class="f-btn f-btn--secondary mini" data-act="move" data-index="${index}" data-delta="-1" ${index === 0 ? 'disabled' : ''} aria-label="Move ${esc(seat.name)} up">Up</button>
      <button type="button" class="f-btn f-btn--secondary mini" data-act="move" data-index="${index}" data-delta="1" ${index === last ? 'disabled' : ''} aria-label="Move ${esc(seat.name)} down">Down</button>
    </li>`).join('');
  return `<section>
    <h1 class="screen-title">Set the table</h1>
    <p class="lede">Match the seats around the real table. This order is the turn order. The first bidder is drawn at random, then play follows the seats.</p>
    <ol class="seats">${rows}</ol>
  </section>`;
}

function reviewStep(setup) {
  const names = setup.seats.map((seat, index) => `<li>Seat ${index + 1}: ${esc(seat.name)}${seat.host ? ' (host)' : ''}</li>`).join('');
  return `<section>
    <h1 class="screen-title">Ready to deal?</h1>
    <p class="lede">Pass this phone, with a tap before any dice show. Or, on a player’s turn, show a QR code that holds only their cup.</p>
    <ol class="review">${names}</ol>
  </section>`;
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
    return { say: `Pass the phone to ${who}.`, note: 'Their dice stay hidden until they tap.', primary: 'They have it', act: 'have', secondary: 'Show a QR', secondaryAct: 'show-qr' };
  }
  if (view.beat === 'qr') {
    return { say: `Let ${who} scan. This code is only their dice.`, note: 'Point it at their phone, then cover it.', primary: 'Enter their bid', act: 'to-bid' };
  }
  if (view.beat === 'turn') {
    const blind = view.look === 'qr';
    return {
      say: blind ? `Enter the bid ${who} calls.` : `${who}, raise the bid or call liar.`,
      note: blind ? 'This phone does not show their dice.' : 'Only this cup is on screen.',
      primary: 'Raise',
      act: 'raise',
    };
  }
  if (view.beat === 'cover') {
    return { say: 'Hide the dice, then pass the phone on.', note: 'The next player has not looked yet.', primary: 'Next player', act: 'next-player' };
  }
  const reveal = game.reveal;
  const bidder = nameOf(reveal.bid.playerId);
  const caller = nameOf(reveal.challengerId);
  const loser = nameOf(reveal.loserId);
  const left = game.dice[reveal.loserId].length - 1;
  const loss = left <= 0 ? `${loser} is out.` : `${loser} loses a die.`;
  return {
    say: reveal.bidTrue ? `${caller} called liar, and the bid stands.` : `${caller} called liar, and the bid was short.`,
    note: `${bidder} bid ${reveal.bid.qty} ${faceWord(reveal.bid.qty, reveal.bid.face)}. The table shows ${reveal.actual}. ${loss}`,
    primary: 'Continue',
    act: 'continue',
  };
}

function playScreen() {
  const game = view.game;
  const line = script();
  const show = handsToShow(view.beat, view.look);
  let dice = '';
  if (show === 'own') dice = `<div class="cup-only">${diceHtml(game.dice[game.turn])}</div>`;
  if (show === 'all' && view.beat === 'result') {
    dice = `<ul class="cups">${game.players.map((player) => `<li><span>${esc(player.name)}</span>${game.reveal.cups[player.id].length ? diceHtml(game.reveal.cups[player.id]) : '<span class="out">Out</span>'}</li>`).join('')}</ul>`;
  }
  let extra = '';
  if (view.beat === 'qr') {
    const who = nameOf(game.turn);
    const url = `${location.origin}/?cup=${cupParam(who, game.dice[game.turn], game.round)}`;
    extra = `<div class="qr-wrap">${qrSvg(url, 'QR code for this cup')}<button type="button" class="f-btn f-btn--secondary" data-act="copy" data-url="${esc(url)}">Copy link</button></div>`;
  }
  if (view.beat === 'turn') extra = bidControls(game);
  const call = view.beat === 'turn' && game.bid
    ? `<button type="button" class="f-btn ${line.act === 'raise' && suggestedBid(game) ? 'f-btn--secondary' : 'f-btn--primary'}" data-act="call">Call liar</button>`
    : '';
  const raiseDisabled = view.beat === 'turn' && !bidLegal(game, view.pick?.qty, view.pick?.face);
  const primary = view.beat === 'turn' && !suggestedBid(game)
    ? ''
    : `<button type="button" class="f-btn f-btn--primary" data-act="${line.act}" ${raiseDisabled ? 'disabled' : ''}>${esc(line.primary)}</button>`;
  const secondary = line.secondary
    ? `<button type="button" class="f-btn f-btn--secondary" data-act="${line.secondaryAct}">${esc(line.secondary)}</button>`
    : '';
  const menu = view.menu ? `<section class="sheet" aria-label="Menu">
      <h2>How a round goes</h2>
      <ul class="rules">
        <li>Raise the quantity, or the face if the quantity stays the same.</li>
        <li>Ones are wild, unless the bid is ones.</li>
        <li>Call liar to count the table. The loser drops a die.</li>
      </ul>
      <a class="f-btn f-btn--secondary" href="${HUB}">All games</a>
      <button type="button" class="f-btn f-btn--danger" data-act="end">End game</button>
    </section>` : '';
  const dock = view.menu ? '' : `<div class="dock">${primary}${call}${secondary}</div>`;
  return `<main class="wrap">
    <header class="f-header">
      <p class="f-header-title">Bluff Dice</p>
      <span class="round">Round ${game.round}</span>
      <button type="button" class="f-btn f-btn--secondary mini menu-btn" data-act="menu" aria-expanded="${view.menu ? 'true' : 'false'}">${view.menu ? 'Close' : 'Menu'}</button>
    </header>
    ${countsHtml(game)}
    <section class="hero"><p class="say">${esc(line.say)}</p></section>
    <p class="note">Just for you: ${esc(line.note)}</p>
    ${dice}
    ${extra}
    ${menu}
    ${dock}
  </main>`;
}

function bidControls(game) {
  const pick = view.pick || suggestedBid(game) || { qty: 1, face: 2 };
  view.pick = pick;
  const total = totalDice(game);
  const bid = game.bid
    ? `The bid is ${game.bid.qty} ${faceWord(game.bid.qty, game.bid.face)}, from ${nameOf(game.bid.playerId)}.`
    : 'No bid yet. Open with any face.';
  const faces = [1, 2, 3, 4, 5, 6].map((face) => `<button type="button" class="f-btn f-btn--secondary face${pick.face === face ? ' on' : ''}" data-act="face" data-face="${face}" aria-pressed="${pick.face === face ? 'true' : 'false'}">${esc(faceWord(2, face))}</button>`).join('');
  return `<div class="bidder">
    <p class="bid-now">${esc(bid)}</p>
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
  const cups = `<ul class="cups">${game.players.map((player) => `<li><span>${esc(player.name)}</span>${game.dice[player.id].length ? diceHtml(game.dice[player.id]) : '<span class="out">Out</span>'}</li>`).join('')}</ul>`;
  return `<main class="wrap">
    <section class="hero">
      <p class="kicker">The table</p>
      <h1 class="wordmark">${esc(winner)} wins</h1>
      <p class="lede">Last cup still standing.</p>
    </section>
    ${cups}
    <div class="dock">
      <button type="button" class="f-btn f-btn--primary" data-act="again">Play again</button>
      <button type="button" class="f-btn f-btn--secondary" data-act="retake">Change the table</button>
    </div>
  </main>`;
}

function cupScreen(cup) {
  if (cup.error) {
    return `<main class="wrap"><section class="hero"><h1 class="wordmark">Bluff Dice</h1><p class="lede">This code is not a cup.</p></section><div class="dock"><a class="f-btn f-btn--primary" href="/">Back to Bluff Dice</a></div></main>${footer()}`;
  }
  if (cup.hidden) {
    return `<main class="wrap"><section class="hero"><h1 class="wordmark">Hidden</h1><p class="lede">Hand the phone back. Your dice are covered.</p></section><div class="dock"><a class="f-btn f-btn--primary" href="/">Back to Bluff Dice</a></div></main>${footer()}`;
  }
  return `<main class="wrap">
    <section class="hero">
      <p class="kicker">Your cup only</p>
      <h1 class="wordmark">${esc(cup.name)}</h1>
      <p class="lede">Round ${cup.round}. Don’t show the table.</p>
    </section>
    ${diceHtml(cup.dice)}
    <div class="dock"><button type="button" class="f-btn f-btn--primary" data-act="hide-cup">Hide</button></div>
  </main>${footer()}`;
}

function render() {
  const root = document.querySelector('#app');
  root.innerHTML = cupOnly ? cupScreen(cupOnly) : `${screenHtml()}${footer()}`;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = matchMedia('(prefers-color-scheme: dark)').matches ? '#171613' : '#F4EFE6';
}

function screenHtml() {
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
  render();
}

function onClick(event) {
  const button = event.target.closest('[data-act]');
  if (!button || button.disabled) return;
  const act = button.dataset.act;
  if (act === 'hide-cup') {
    cupOnly = { hidden: true, name: cupOnly.name };
    render();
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
    view.setup.seats = moveSeat(view.setup.seats, Number(button.dataset.index), Number(button.dataset.delta));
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
    navigator.clipboard?.writeText(url).then(() => {
      button.textContent = 'Copied';
    }).catch(() => {
      button.textContent = 'Copy the code from the QR';
    });
    return;
  } else {
    return;
  }
  save();
  render();
}

function onInput(event) {
  const field = event.target.dataset.field;
  if (!field) return;
  if (field === 'host') view.setup.hostName = event.target.value;
  if (field === 'guest') view.setup.draft = event.target.value;
  view.setup.error = '';
  const problem = problemFor(view.setup, view.setup.step);
  const why = document.querySelector('#why');
  if (why) why.textContent = problem;
  const next = document.querySelector('[data-act="setup-next"]');
  if (next) next.disabled = Boolean(problem);
}

document.addEventListener('click', onClick);
document.addEventListener('input', onInput);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.dataset?.field === 'guest') {
    event.preventDefault();
    commitGuest();
  }
});

render();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
