// Bluff Dice in a room: everyone plays on their own phone. The room screens (make, join, lobby, room bar, Play
// again, phone settings) come from ../rooms; this file draws the table and sends moves. The server checks every
// move with the same rules (room.js), so this page only offers what the rules allow.
import { codeFromLink, roomClient } from '../rooms/client.js';
import { againRow, lobbyScreen, roomBar, roomMenu, roomsScreen, settingsPanel, waitingNote } from '../rooms/lobby.js';
import * as device from '../rooms/device.js';
import { bidLegal, suggestedBid } from './rules.js';
import { arrive, bidWords, bidderHtml, cupSvg, cupsRow, diceHtml, esc, revealHtml, revealLines, standingBid } from './dice.js';
import { mountMenu } from './play.js';

let showing = false;
let linkCode = null;
let joinOnly = false; // the Join a game button opens the join form alone
let pick = null;
let menu = false;
let shownKey = '';
let wasMyTurn = false;
let hooks = { show() {}, redraw() {}, home() {}, how() {}, stack: null };

// The phone settings that matter here: Bluff Dice has no timer, so no sound.
const SETTINGS = ['fx', 'buzz', 'awake'];

const client = roomClient({ key: 'bluff-dice', onChange: () => hooks.redraw() });

// rules.js works on full cups; a phone only knows how many dice each cup holds, which is all bidLegal needs.
function asState(g) {
  const dice = {};
  for (const p of g.players) dice[p.id] = Array(g.counts[p.id]).fill(0);
  return { players: g.players, dice, bid: g.bid, phase: g.phase, palifico: g.palifico ?? null, reveal: g.reveal ?? null };
}

const total = (g) => Object.values(g.counts).reduce((a, b) => a + b, 0);
const nameIn = (g, id) => g.players.find((p) => p.id === id)?.name || 'Player';

function node(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content;
}

function main(lead, side, play = false) {
  const m = document.createElement('main');
  m.id = 'main';
  m.className = play ? 'f-wrap f-wrap--play under-head' : 'f-wrap under-head';
  const l = document.createElement('div');
  l.className = 'f-pane f-pane--lead rm felt';
  const s = document.createElement('div');
  s.className = 'f-pane f-pane--side rm';
  l.append(...[].concat(lead).filter(Boolean));
  s.append(...[].concat(side).filter(Boolean));
  m.append(l, s);
  return m;
}

function close() {
  showing = false;
  linkCode = null;
  joinOnly = false;
  pick = null;
  menu = false;
  device.awake(false);
  hooks.home();
}

function entry() {
  const s = client.S;
  const back = () => { client.pause(); close(); };
  if (!s.view && s.net !== 'idle' && client.saved()?.playerId) {
    return main(
      node(`<section class="f-hero"><h1 class="screen-title" tabindex="-1">Rejoining room ${esc(s.code)}</h1><p class="lede">Reconnecting this phone to the game.</p></section>`),
      node('<div class="spacer"></div><div class="dock"><button type="button" class="f-btn f-btn--secondary" data-act="on-back">Back</button></div>'),
    );
  }
  const page = main(
    node(`<section class="f-hero"><h1 class="screen-title" tabindex="-1">${linkCode || joinOnly ? 'Join the table' : 'Play on everyone’s phones'}</h1>
      <p class="lede">${linkCode ? 'Type your name to take a seat. Your dice show only on your phone.' : joinOnly ? 'Type the room code from the Host’s screen, then your name. Your dice show only on your phone.' : 'Share the room code with everyone. 2 to 6 players can join, and each phone shows only its own dice.'}</p></section><div class="big-cup">${cupSvg()}</div>`),
    roomsScreen(client, { code: linkCode, mode: joinOnly ? 'join' : 'host', onBack: back, hostNote: 'You play too. Everyone needs an internet connection.' }),
  );
  page.classList.add('is-entry');
  return page;
}

function lobby() {
  const screen = lobbyScreen(client, {
    startLabel: 'Deal the dice',
    blurb: 'Turns go in the order people joined, starting with a random player. Each phone shows only its own dice.',
    onLeave: close,
  });
  return main(screen.querySelector('.rm-lead'), [screen.querySelector('.rm-side'), settingsPanel({ only: SETTINGS })]);
}

function counts(g) {
  return cupsRow(g.players.map((p) => ({ name: p.name, count: g.counts[p.id], now: g.phase === 'bid' && p.id === g.turn })));
}

function bidder(g) {
  if (!pick) pick = suggestedBid(asState(g)) || { qty: 1, face: 2 };
  return bidderHtml({
    pick,
    max: total(g),
    open: !g.bid,
    locked: g.palifico && g.bid ? g.bid.face : 0, // a palifico round keeps the first face
    palifico: g.palifico,
    mine: g.mine,
    act: { qty: 'on-qty', face: 'on-face' },
  });
}

// The line at the top of the table: what is happening and whose move it is, from this phone's seat.
function sayLine(v, g) {
  const me = v.me?.id;
  if (g.phase === 'reveal') return revealLines(asState(g), (id) => nameIn(g, id), me);
  if (v.me?.waiting) return { say: `${nameIn(g, g.turn)} is bidding.`, note: '' };
  if (g.turn === me) return { say: g.bid ? 'Your turn. Bid higher or call.' : 'Your turn. Make the first bid.', note: '' };
  if (g.mine && !g.mine.length) return { say: `${nameIn(g, g.turn)} is bidding.`, note: 'You’re out. You can watch the rest.' };
  return { say: `${nameIn(g, g.turn)} is bidding.`, note: '' };
}

// The Host menu (js/play.js). Bluff Dice has no game settings, so there is no Settings item; "Room and players" opens
// the room's player list and this phone's own sound and vibration.
const MENU = {
  room: true,
  items: ['home', 'newRound', 'help', 'end'],
  labels: { newRound: 'Play again' },
  hints: { home: 'Leave the room screen. Your seat is kept', newRound: 'Same room, same players, new dice' },
  confirm: {
    home: { title: 'Leave the room screen?', body: 'Your seat is kept. Open the game again to come back to it.', ok: 'Leave', cancel: 'Keep playing' },
    end: { title: 'End this game?', body: 'Everyone goes back to the lobby and the dice are lost.', ok: 'End game', cancel: 'Keep playing' },
  },
  extra: [{ id: 'room', label: 'Room and players', hint: 'Who is here, sound and vibration', all: true }],
};

// The play bar: which round it is, and the Host menu.
function playBar(label) {
  const bar = document.createElement('div');
  bar.className = 'round-row f-playbar';
  const p = document.createElement('p');
  p.className = 'progress';
  p.textContent = label;
  bar.append(p);
  mountMenu({
    mount: bar, config: MENU, stack: hooks.stack,
    ctx: () => {
      const cur = client.S.view;
      return { host: !!cur?.me?.host, inProgress: !cur?.over, roundOver: !!cur?.over };
    },
    on: {
      home: () => { client.pause(); close(); },
      newRound: () => client.send({ type: 'start' }),
      help: () => hooks.how(),
      end: () => client.send({ type: 'lobby' }),
      room: () => { menu = true; hooks.redraw(); },
    },
  });
  return bar;
}

function menuSheet() {
  const sheet = node(`<section class="f-box sheet" aria-label="Room and players">
      <h2>Room and players</h2>
      <ul class="rules">
        <li>Bid more dice, or the same number of a higher face. Ones are wild, unless the bid is ones or it is a palifico round.</li>
        <li>Call liar to show every cup, or call exact if you think the bid is exactly right.</li>
      </ul>
      <button type="button" class="f-btn f-btn--primary" data-act="on-menu">Back to the game</button>
    </section>`);
  const s = sheet.querySelector('.sheet');
  s.append(roomMenu(client, { onLeave: close }), settingsPanel({ only: SETTINGS }));
  return sheet;
}

function table(v) {
  const g = v.game;
  const me = v.me?.id;
  const myTurn = g.phase === 'bid' && g.turn === me;
  const line = sayLine(v, g);
  const state = asState(g);
  const canRaise = myTurn && Boolean(suggestedBid(state));
  if (canRaise && !pick) pick = suggestedBid(state);
  const legal = canRaise && pick && bidLegal(state, pick.qty, pick.face);
  const reveal = g.phase === 'reveal';
  const bidLine = g.bid && !reveal ? standingBid(g.bid, nameIn(g, g.bid.playerId)) : '';
  let dice = '';
  if (reveal) dice = revealHtml(state, g.reveal.cups);
  else if (g.mine?.length) dice = `<div class="own"><p class="progress">Your dice. Only you can see them.</p>${diceHtml(g.mine)}</div>`;
  let dock = '';
  if (myTurn) {
    const raise = canRaise ? `<button type="button" class="f-btn f-btn--primary" data-act="on-bid" ${legal ? '' : 'aria-disabled="true"'}>Bid ${esc(bidWords(pick))}</button>` : '';
    const call = g.bid ? `<div class="calls"><button type="button" class="f-btn ${canRaise ? 'f-btn--secondary' : 'f-btn--primary'}" data-act="on-call">Call liar</button>
      <button type="button" class="f-btn f-btn--secondary" data-act="on-calza">Call exact</button></div>` : '';
    const why = `<p class="why" aria-live="polite">${!canRaise ? 'There is no higher bid. Call liar.' : legal ? '' : 'Go higher than the current bid.'}</p>`;
    dock = `<div class="dock">${why}${raise}${call}</div>`;
  } else if (g.phase === 'reveal' && !v.me?.waiting) {
    dock = `<div class="dock"><p class="note">${esc(line.note)}</p><button type="button" class="f-btn f-btn--primary" data-act="on-continue">Next round</button></div>`;
  } else if (reveal) {
    dock = `<div class="dock"><p class="note">${esc(line.note)}</p></div>`;
  }
  const palifico = g.palifico ? `<p class="lede palifico">Palifico round: ${esc(nameIn(g, g.palifico))} is down to one die. Ones aren’t wild, and every bid keeps the first face.</p>` : '';
  const note = `<p class="note">${esc(line.note)}</p>`;
  const frag = document.createDocumentFragment();
  const side = [roomBar(client), waitingNote(client)];
  if (menu) side.push(menuSheet());
  else side.push(node(`${line.note && !reveal ? note : ''}${myTurn && canRaise ? bidder(g) : ''}<div class="spacer"></div>${dock}`));
  const table = main([playBar(`Round ${g.round}`), node(`${reveal ? '' : counts(g)}<section class="f-hero"><h1 class="say" tabindex="-1">${esc(line.say)}</h1>${bidLine}${palifico}</section>${dice}`)], side, true);
  if (!menu) table.classList.add(myTurn ? 'is-bidding' : reveal ? 'is-result' : 'is-waiting');
  frag.append(table);
  return frag;
}

function over(v) {
  const g = v.game;
  const winner = g.winnerId === v.me?.id ? 'You win' : `${nameIn(g, g.winnerId)} wins`;
  const row = cupsRow(g.players.map((p) => ({ name: p.name, count: g.cups[p.id]?.length || 0 })), 'Final cups');
  const left = g.cups[g.winnerId]?.length ? `<div class="big-cup">${cupSvg()}</div><div class="own">${diceHtml(g.cups[g.winnerId])}</div>` : '';
  const scores = v.lobby.players.map((p) => `<li>${esc(p.name)} <b>${p.score}</b></li>`).join('');
  const end = main(
    [playBar('Game over'), node(`${row}<section class="f-hero"><h1 class="wordmark" tabindex="-1">${esc(winner)}</h1><p class="lede">Last cup still standing.</p></section>${left}`)],
    [roomBar(client), node(`<p class="progress">Games won in this room</p><ul class="won" aria-label="Games won">${scores}</ul><div class="spacer"></div>`),
      againRow(client, { againLabel: 'Play again' }), roomMenu(client, { onLeave: close })],
  );
  end.classList.add('f-wrap--play', 'is-over');
  return end;
}

// Which page is showing, so focus moves to the heading only when the page really changes.
function pageKey(v) {
  if (!v) return `entry:${linkCode || ''}`;
  if (v.phase === 'lobby' || !v.game) return 'lobby';
  const g = v.game;
  return `play:${v.round}:${g.round}:${g.phase}:${g.turn}:${menu}`;
}

function focusKey(el) {
  const d = el?.dataset;
  if (d?.act) return `[data-act="${CSS.escape(d.act)}"]${d.face ? `[data-face="${d.face}"]` : ''}${d.delta ? `[data-delta="${d.delta}"]` : ''}`;
  return el?.id ? `#${CSS.escape(el.id)}` : '';
}

function draw(root) {
  const v = client.S.view;
  const key = pageKey(v);
  const focus = focusKey(document.activeElement);
  const myTurn = !!(v?.game && v.game.phase === 'bid' && v.game.turn === v.me?.id);
  if (myTurn && !wasMyTurn) device.buzz([60, 40, 60]);
  wasMyTurn = myTurn;
  if (!myTurn) pick = null;
  let page;
  if (!v) page = [entry()];
  else if (v.phase === 'lobby' || !v.game) page = [lobby()];
  else if (v.over) page = [over(v)];
  else page = [table(v)];
  root.replaceChildren(...page);
  device.awake(!!v && device.get('awake'));
  const changed = key !== shownKey;
  shownKey = key;
  if (changed && !menu) arrive(root);
  const back = !changed && focus && root.querySelector(focus);
  if (back && !back.disabled) back.focus({ preventScroll: true });
  else if (changed) root.querySelector('h1')?.focus({ preventScroll: true });
  if (changed) scrollTo(0, 0); // a new turn or screen starts at the top, so its buttons are where they were laid out
}

function onClick(event) {
  const b = event.target.closest('[data-act^="on-"]');
  if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
  const v = client.S.view;
  const g = v?.game;
  const act = b.dataset.act;
  if (act === 'on-back') { client.pause(); close(); return; }
  if (act === 'on-menu') menu = false;
  else if (act === 'on-qty' && g) {
    pick = { ...pick, qty: Math.min(total(g), Math.max(1, pick.qty + Number(b.dataset.delta))) };
  } else if (act === 'on-face' && g) pick = { ...pick, face: Number(b.dataset.face) };
  else if (act === 'on-bid' && pick) { client.send({ type: 'bid', qty: pick.qty, face: pick.face }); return; }
  else if (act === 'on-call') { client.send({ type: 'call' }); return; }
  else if (act === 'on-calza') { client.send({ type: 'calza' }); return; }
  else if (act === 'on-continue') { client.send({ type: 'continue' }); return; }
  else return;
  hooks.redraw();
}

export const online = {
  get showing() { return showing; },
  // Back (the browser's) in a game in progress opens the Host menu, so it never drops the room; elsewhere it leaves the screen.
  get inPlay() { const v = client.S.view; return !!v?.game && v.phase !== 'lobby'; },
  back() { client.pause(); close(); },
  // Opens How to play from the top bar's Help.
  how() { hooks.how(); },
  // `show` redraws the page, `redraw` draws it again if it is on screen, `home` goes back to the home screen,
  // `how` opens How to play, `stack` is the page's backStack.
  init(rest) {
    hooks = { ...hooks, ...rest };
    device.apply();
    document.addEventListener('click', onClick);
    linkCode = codeFromLink();
    if (linkCode) {
      showing = true;
      const saved = client.saved();
      if (saved?.code === linkCode && saved.playerId) client.resume();
    } else {
      client.resume().then((back) => { if (back) { showing = true; hooks.show(); } });
    }
  },
  open({ join = false } = {}) {
    showing = true;
    menu = false;
    joinOnly = join;
    hooks.show();
  },
  draw,
};
