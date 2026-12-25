// How dice and bids look and read, shared by the pass-the-phone table (app.js) and rooms (online.js).
import { START_DICE, faceWord, nextStarter } from './rules.js';

export const esc = (value) => String(value ?? '').replace(/[&<>"]/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[char]));

// A die is a drawing with a name: a pale face, a darker lower edge so it sits on the table, and ink pips. Inside a
// button that already says the face, pass hidden so it is not read twice. dim is a die that does not count for the bid.
const SPOTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export function dieHtml(face, { small = false, hidden = false, dim = false } = {}) {
  const pips = (SPOTS[face] || []).map((at) => `<circle class="die-pip" cx="${12 + (at % 3) * 12}" cy="${12 + Math.floor(at / 3) * 12}" r="4.2"/>`).join('');
  const label = hidden ? 'aria-hidden="true"' : `role="img" aria-label="${esc(faceWord(1, face))}"`;
  return `<span class="die${small ? ' small' : ''}${dim ? ' dim' : ''}" ${label}><svg viewBox="0 0 48 52" focusable="false"><rect class="die-edge" x="1" y="5" width="46" height="46" rx="9"/><rect class="die-face" x="1" y="1" width="46" height="46" rx="9"/>${pips}</svg></span>`;
}

// counts(face) says which dice stand out (the ones a call counted); without it every die does.
export function diceHtml(faces, matches = null) {
  return `<span class="dice">${faces.map((face) => dieHtml(face, { dim: Boolean(matches) && !matches(face) })).join('')}</span>`;
}

// A leather dice cup, upside down on the table. empty tips it over: that player is out.
export function cupSvg(empty = false) {
  const stitches = [18, 25, 32, 39, 46, 53].map((x) => `<path class="cup-stitch" d="M${x} 47h4"/>`).join('');
  return `<svg class="cup${empty ? ' is-empty' : ''}" viewBox="0 0 72 72" aria-hidden="true" focusable="false"><g><path class="cup-body" d="M14 13q1-8 9-8h26q8 0 9 8l5 48H9z"/><path class="cup-shade" d="M44 5h5q8 0 9 8l5 48H49z"/>${stitches}<rect class="cup-lip" x="6" y="56" width="60" height="11" rx="5.5"/></g></svg>`;
}

// Everyone at the table as a row of cups, with how many dice each one hides. now is the player to move.
export function cupsRow(players, label = 'Dice left') {
  const items = players.map((p) => `<li class="${p.now ? 'now' : ''}${p.count ? '' : ' gone'}">${cupSvg(!p.count)}<span class="seat-label">${esc(p.name)}</span> <b>${p.count}</b></li>`).join('');
  return `<ul class="counts" aria-label="${label}">${items}</ul>`;
}

// The bid on the table: the number and the die, big enough to read across a table, then the words.
export function standingBid(bid, name) {
  if (!bid) return '';
  return `<p class="lede standing"><span class="figure" aria-hidden="true"><b>${bid.qty}</b>${dieHtml(bid.face, { hidden: true })}</span><span>${esc(name)} bid ${bidWords(bid)}.</span></p>`;
}

// Every cup lifted after a call: what was bid against what is there, and each player's dice with the counted ones bright.
export function revealHtml(state, cups) {
  const r = state.reveal;
  const matches = (face) => face === r.bid.face || (face === 1 && !state.palifico); // ones are wild
  const wild = r.bid.face !== 1 && !state.palifico;
  const figure = (n, word) => `<span class="figure"><small>${word}</small><b>${n}</b>${dieHtml(r.bid.face, { hidden: true })}</span>`;
  return `<div class="tally" aria-hidden="true">${figure(r.bid.qty, 'Bid')}${figure(r.actual, wild ? 'On the table, counting ones' : 'On the table')}</div>
    <p class="f-sr-only">${esc(revealLines(state, (id) => state.players.find((p) => p.id === id)?.name || 'Player').count)}</p>
    <ul class="cups" aria-label="Every cup">${state.players.filter((p) => cups[p.id]?.length).map((p) => `<li><span class="seat-label">${esc(p.name)}</span>${diceHtml(cups[p.id], matches)}</li>`).join('')}</ul>`;
}

const ICON = { less: 'M5 12h14', more: 'M12 5v14M5 12h14', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', remove: 'M6 6l12 12M18 6L6 18' };
export const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${ICON[name]}"/></svg>`;

// The bid being lined up: fewer and more around the number and its die, then the six faces as dice to tap.
// act names the buttons (the pass-the-phone table and a room each have their own); mine is this player's dice, or null.
export function bidderHtml({ pick, max, locked, open, palifico, mine, act }) {
  const opening = open
    ? (palifico ? 'You open this palifico round, so you pick the face. Ones aren’t wild.' : 'No bid yet. Open with any face except ones.')
    : locked ? `Palifico: keep the face, bid more ${faceName(2, locked)}.` : '';
  const faces = [1, 2, 3, 4, 5, 6].map((face) => {
    const off = (locked && face !== locked) || (open && face === 1 && !palifico);
    return `<button type="button" class="face" data-act="${act.face}" data-face="${face}" aria-pressed="${pick.face === face}" ${off ? 'disabled' : ''}>${dieHtml(face, { hidden: true })}<span class="face-name">${esc(faceName(2, face))}</span></button>`;
  }).join('');
  return `<div class="bidder">
    <div class="stepper">
      <button type="button" class="f-btn f-btn--secondary step" data-act="${act.qty}" data-delta="-1" ${pick.qty <= 1 ? 'disabled' : ''} aria-label="Fewer dice">${icon('less')}</button>
      <span class="figure"><b>${pick.qty}</b>${dieHtml(pick.face, { hidden: true })}</span>
      <button type="button" class="f-btn f-btn--secondary step" data-act="${act.qty}" data-delta="1" ${pick.qty >= max ? 'disabled' : ''} aria-label="More dice">${icon('more')}</button>
    </div>
    <div class="faces" role="group" aria-label="Face">${faces}</div>
    ${mine?.length ? `<p class="holding" aria-live="polite">${holding(mine, pick.face, palifico, max)}</p>` : ''}
    ${opening ? `<p class="bid-now">${esc(opening)}</p>` : ''}
  </div>`;
}

// What moves when a screen arrives: dice drop out of the cup one after another, the big cup gives a shake, the counts
// land last. Transform and opacity only, once, and nothing at all when the device or this phone asks for no animation.
const EASE = 'cubic-bezier(.2,.8,.2,1)';
export function arrive(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'off') return;
  const drop = (els, gap, from) => els.forEach((el, i) => el.animate(
    [{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, delay: i * gap, easing: EASE, fill: 'backwards' },
  ));
  drop(root.querySelectorAll('.own .die'), 45, 'translateY(-28px) rotate(-20deg)');
  drop(root.querySelectorAll('.cups .dice'), 60, 'translateY(-14px)');
  drop(root.querySelectorAll('.tally .figure'), 160, 'scale(.7)');
  drop(root.querySelectorAll('.standing .figure'), 0, 'scale(.8)');
  root.querySelector('.big-cup .cup')?.animate(
    [0, -7, 6, -4, 3, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })), { duration: 400, easing: 'ease-in-out' },
  );
}

// rules.js spells the plural of six as sixs; the screen says sixes.
export function faceName(qty, face) {
  return qty !== 1 && face === 6 ? 'sixes' : faceWord(qty, face);
}

export function bidWords(bid) {
  return `${bid.qty} ${faceName(bid.qty, bid.face)}`;
}


// What a call shows, as one line to say and one line of detail. `state` is the table as it stands when the call is
// made (rules.js shape: players, dice, palifico, reveal; a phone in a room fills dice with just the right lengths).
// nameOf(id) gives a name; `me` is this phone's player in a room (so it can say "You lose a die"), or null on one phone.
export function revealLines(state, nameOf, me = null) {
  const r = state.reveal;
  const lost = r.loserId;
  const youLose = lost && lost === me;
  const callerName = nameOf(r.challengerId);
  const you = r.challengerId === me;
  const wild = r.bid.face !== 1 && !state.palifico;
  const counted = `${r.actual} ${faceName(r.actual, r.bid.face)}${wild ? ', counting ones' : ''}`;
  let say;
  let result;
  if (r.kind === 'calza') {
    if (r.exact) {
      say = `${callerName} called exact. The bid was exactly right.`;
      const have = state.dice[r.challengerId].length;
      result = have < START_DICE
        ? `${you ? 'You win' : `${callerName} wins`} a die back.`
        : `${you ? 'You already have' : `${callerName} already has`} ${START_DICE} dice, so nothing changes.`;
    } else {
      say = `${callerName} called exact. The bid was ${r.actual > r.bid.qty ? 'too low' : 'too high'}.`;
    }
  } else {
    say = r.bidTrue ? `${callerName} called liar. The bid was right.` : `${callerName} called liar. The bid was too high.`;
  }
  if (lost) {
    const out = state.dice[lost].length - 1 <= 0;
    if (youLose) result = out ? 'You lose your last die and are out.' : 'You lose a die.';
    else result = out ? `${nameOf(lost)} loses their last die and is out.` : `${nameOf(lost)} loses a die.`;
  }
  const alive = state.players.filter((p) => state.dice[p.id].length - (p.id === lost ? 1 : 0) > 0).length;
  const starter = alive > 1 ? nextStarter(state) : null;
  const opens = starter ? ` ${starter === me ? 'You bid' : `${nameOf(starter)} bids`} first next round.` : '';
  // count says in words what the two big figures show; note is what it means for the players
  return { say, count: `${nameOf(r.bid.playerId)} bid ${bidWords(r.bid)}. The table has ${counted}.`, note: `${result}${opens}` };
}

// What you hold toward the bid you are lining up, so nobody has to count their own cup again for each face.
export function holding(mine, face, palifico, total) {
  const wild = face !== 1 && !palifico;
  const n = mine.filter((d) => d === face || (wild && d === 1)).length;
  return `You hold ${n} of ${total} dice`;
}
