// How dice and bids look and read, shared by the pass-the-phone table (app.js) and rooms (online.js).
import { START_DICE, faceWord, nextStarter } from './rules.js';

export const esc = (value) => String(value ?? '').replace(/[&<>"]/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[char]));

// A die is a picture with a name. Inside a button that already says the face, pass hidden so it is not read twice.
export function dieHtml(face, { small = false, hidden = false } = {}) {
  const dots = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[face] || [];
  const pips = Array.from({ length: 9 }, (_, index) => `<i class="${dots.includes(index) ? 'on' : ''}"></i>`).join('');
  const label = hidden ? 'aria-hidden="true"' : `role="img" aria-label="${esc(faceWord(1, face))}"`;
  return `<span class="die${small ? ' small' : ''}" ${label}><span class="pips">${pips}</span></span>`;
}

export function diceHtml(faces) {
  return `<span class="dice">${faces.map((face) => dieHtml(face)).join('')}</span>`;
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
  return { say, note: `${nameOf(r.bid.playerId)} bid ${bidWords(r.bid)}. The table has ${counted}. ${result}${opens}` };
}

// What you hold toward the bid you are lining up, so nobody has to count their own cup again for each face.
export function holding(mine, face, palifico, total) {
  const wild = face !== 1 && !palifico;
  const n = mine.filter((d) => d === face || (wild && d === 1)).length;
  return `You hold ${n} of these${wild ? ', counting ones' : ''}. ${total} dice are on the table.`;
}
