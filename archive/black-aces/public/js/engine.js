// Black Aces game engine: pure, no DOM. createGame(settings) / apply(state, action) -> new state.
export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 14;
export const START_CUE = 'Everyone, close your eyes.';
export const END_CUE = 'Everyone, open your eyes.';
export const DEFAULT_TIMER = 180;
const MAX_HISTORY = 80;

export const ROLE_INFO = {
  wolf: { name: 'Wolf', card: 'Black Ace / King', team: 'wolves', blurb: 'Eats one villager each night. Wins when wolves equal or outnumber everyone else.' },
  seer: { name: 'Seer', card: 'Queen of Hearts', team: 'village', blurb: 'Each night learns whether one player is a wolf.' },
  healer: { name: 'Healer', card: 'King of Hearts', team: 'village', blurb: 'Each night protects one player (not the same player two nights running).' },
  hunter: { name: 'Hunter', card: 'Jack of Diamonds', team: 'village', blurb: 'When the Hunter dies, they take one player down with them.' },
  villager: { name: 'Villager', card: 'Number card 2-10', team: 'village', blurb: 'No power. Find the wolves by talking and voting.' },
};
const ROLE_OPEN_CARD = { healer: 'King of Hearts', seer: 'Queen of Hearts', hunter: 'Jack of Diamonds' };
const ROLE_CLOSE = { wolf: 'Wolves, close your eyes.', healer: 'Healer, close your eyes.', seer: 'Seer, close your eyes.', hunter: 'Hunter, close your eyes.' };
const DEAD_NOTE = '(dead: just pause a few seconds, then read the close line)';

// ---------- setup ----------
export function wolfCount(n) {
  if (!Number.isInteger(n) || n < MIN_PLAYERS || n > MAX_PLAYERS) throw new Error(`Black Aces needs ${MIN_PLAYERS}-${MAX_PLAYERS} players`);
  return n <= 6 ? 1 : n <= 9 ? 2 : 3;
}
/** Lowest unused default "Seat N" name (avoids duplicates after removing a seat). */
export function nextSeatName(names) {
  const used = new Set(names.map((x) => String(x).trim()));
  let i = names.length + 1;
  while (used.has(`Seat ${i}`)) i++;
  return `Seat ${i}`;
}
export const hasHunter = (n) => n >= 7;
const card = (rank, suit, role) => ({ rank, suit, role, red: suit === '♥' || suit === '♦', label: rank + suit });

/** Exact cards to pull from the deck for n players. */
export function setupCards(n) {
  const w = wolfCount(n);
  const cards = [card('A', '♠', 'wolf'), card('A', '♣', 'wolf'), card('K', '♠', 'wolf')].slice(0, w);
  cards.push(card('Q', '♥', 'seer'), card('K', '♥', 'healer'));
  if (hasHunter(n)) cards.push(card('J', '♦', 'hunter'));
  const suits = ['♣', '♦', '♠', '♥'];
  for (let i = 0; cards.length < n; i++) cards.push(card(String(2 + i), suits[i % 4], 'villager'));
  return cards;
}
export function wolfOpenLine(n, first = true) {
  const w = wolfCount(n);
  const cards = setupCards(n).filter((c) => c.role === 'wolf').map((c) => c.label).join(' ');
  if (w === 1) return `Black Ace (${cards}), open your eyes.`;
  const who = w === 2 ? 'Black Aces' : 'Black cards with an A or K';
  return `${who} (${cards}), open your eyes${first ? ' and find each other' : ''}.`;
}
export function roleOpenLine(role) {
  const c = ROLE_OPEN_CARD[role];
  const n = ROLE_INFO[role].name;
  if (role === 'healer') return `${n} (${c}), open your eyes. Point to someone to protect tonight.`;
  if (role === 'seer') return `${n} (${c}), open your eyes. Point to someone to learn if they are a Black Ace.`;
  return `${n} (${c}), open your eyes so I know who you are.`;
}
export const closeLine = (role) => ROLE_CLOSE[role];
export const ACK_GESTURE = 'Give them a nod: choice recorded';
export function seerGesture(name, isWolf) {
  return isWolf ? { kind: 'yesno', text: `Nod your head / Thumbs up — ${name} IS a wolf` }
    : { kind: 'yesno', text: `Shake your head / Thumbs down — ${name} is not a wolf` };
}
export const majority = (living) => Math.floor(living / 2) + 1;

export function checkWin(players) {
  const wolves = players.filter((p) => p.alive && p.role === 'wolf').length;
  const others = players.filter((p) => p.alive && p.role !== 'wolf').length;
  if (wolves === 0) return { winner: 'village', reason: 'All the wolves are dead.' };
  if (wolves >= others) return { winner: 'wolves', reason: `${wolves} living wolf${wolves === 1 ? '' : 'ves'} against ${others} living villager${others === 1 ? '' : 's'}: the wolves have taken over.` };
  return null;
}

export function createGame(settings = {}) {
  const raw = settings.names || [];
  const n = raw.length;
  wolfCount(n);
  const names = raw.map((x, i) => String(x ?? '').trim() || `Seat ${i + 1}`);
  const timer = Number.isFinite(settings.timer) ? Math.max(0, Math.min(3600, Math.round(settings.timer))) : DEFAULT_TIMER;
  return {
    v: 1, settings: { names, timer },
    players: names.map((name, id) => ({ id, name, role: 'villager', alive: true, cause: null })),
    night: 1, acts: {}, lastProtect: null, pendingHunter: null, dawn: null, winner: null, winReason: null,
    step: { k: 'night', i: 0, choice: [] },
    log: [{ t: 'start', n: 0, text: `Game starts with ${n} players and ${wolfCount(n)} wolf${wolfCount(n) > 1 ? 'ves' : ''}.` }],
    prev: null, depth: 0,
  };
}

// ---------- queries ----------
const P = (s, id) => s.players[id];
const living = (s) => s.players.filter((p) => p.alive);
const withRole = (s, r) => s.players.find((p) => p.role === r);
export function nightPlan(s) {
  if (s.night === 1) {
    const plan = ['closeAll', 'wolves-who', 'wolves-pick', 'healer-who', 'healer-pick', 'seer-who', 'seer-pick'];
    if (hasHunter(s.players.length)) plan.push('hunter-who');
    return [...plan, 'openAll'];
  }
  const h = withRole(s, 'healer'), se = withRole(s, 'seer');
  return ['closeAll', 'wolves-pick', h?.alive ? 'healer-pick' : 'healer-dead', se?.alive ? 'seer-pick' : 'seer-dead', 'openAll'];
}
function curId(s) {
  const k = s.step.k;
  if (k === 'night') return nightPlan(s)[s.step.i];
  if (k === 'day') return 'day-' + s.step.sub;
  return k;
}
function opt(p, extra) { return { id: p.id, name: p.name, disabled: false, ...extra }; }
function inputFor(s, id) {
  const unassigned = s.players.filter((p) => p.role === 'villager' && p.alive);
  switch (id) {
    case 'wolves-who': { const c = wolfCount(s.players.length); return { mode: 'multi', count: c, label: `Tap the ${c === 1 ? 'player' : c + ' players'} who opened their eyes`, options: unassigned.map((p) => opt(p)) }; }
    case 'healer-who': case 'seer-who': case 'hunter-who':
      return { mode: 'single', count: 1, label: `Tap who opened their eyes (the ${ROLE_INFO[id.split('-')[0]].name})`, options: unassigned.map((p) => opt(p)) };
    case 'wolves-pick': return { mode: 'single', count: 1, label: "Tap the wolves' victim", options: living(s).filter((p) => p.role !== 'wolf').map((p) => opt(p)) };
    case 'healer-pick': return { mode: 'single', count: 1, label: 'Tap who the Healer protects', options: living(s).map((p) => opt(p, p.id === s.lastProtect ? { disabled: true, reason: 'protected last night' } : {})) };
    case 'seer-pick': return { mode: 'single', count: 1, label: 'Tap who the Seer is checking', options: living(s).filter((p) => p.role !== 'seer').map((p) => opt(p)) };
    case 'hunter': return { mode: 'single', count: 1, label: 'Tap who the Hunter takes down', options: living(s).map((p) => opt(p)) };
    case 'day-nominate': return { mode: 'single', count: 1, label: 'Tap the accused', options: living(s).map((p) => opt(p, s.step.noms?.includes(p.id) ? { note: 'already spared' } : {})) };
    default: return null;
  }
}

/** View model for the current step: lines to read, input to collect, lines revealed after input. */
export function describeStep(s) {
  const id = curId(s), n = s.players.length, k = s.step.k;
  const say = (text) => ({ type: 'say', text }), gest = (text) => ({ type: 'gesture', text }), note = (text) => ({ type: 'note', text });
  const v = { id, kind: k, tone: 'night', title: '', kicker: '', lines: [], after: [], input: null, ready: true, nextLabel: 'Next' };
  if (k === 'over') return { ...v, tone: s.winner, title: 'Game over', ready: false };
  if (k === 'night') {
    const plan = nightPlan(s);
    v.kicker = `Night ${s.night} · step ${s.step.i + 1} of ${plan.length}`;
    const first = s.night === 1;
    const role = id.split('-')[0];
    const tones = { closeAll: 'night', openAll: 'night', wolves: 'wolf', healer: 'healer', seer: 'seer', hunter: 'hunter' };
    v.tone = tones[role] || 'night';
    v.role = ['wolves', 'healer', 'seer', 'hunter'].includes(role) ? (role === 'wolves' ? 'wolf' : role) : null;
    v.title = { closeAll: 'Night falls', openAll: 'Dawn breaks', wolves: 'Wolves', healer: 'Healer', seer: 'Seer', hunter: 'Hunter' }[role];
    switch (id) {
      case 'closeAll': v.lines = [say(START_CUE)]; break;
      case 'openAll': v.lines = [say(END_CUE)]; v.nextLabel = 'Dawn'; break;
      case 'wolves-who': v.lines = [say(wolfOpenLine(n, true))]; break;
      case 'wolves-pick':
        v.lines = first ? [say('Wolves, silently point at who you want to eat tonight.')] : [say(wolfOpenLine(n, false)), say('Silently point at who you want to eat tonight.')];
        v.after = [gest(ACK_GESTURE), say(closeLine('wolf'))]; break;
      case 'healer-who': case 'seer-who': case 'hunter-who':
        v.lines = [say(roleOpenLine(role))];
        if (role === 'hunter') v.after = [gest('Give them a nod: you know who they are'), say(closeLine('hunter'))];
        break;
      case 'healer-pick': case 'seer-pick': {
        v.lines = first ? [note(`Tap who the ${ROLE_INFO[role].name} pointed at.`)] : [say(roleOpenLine(role))];
        if (role === 'healer') v.after = [gest(ACK_GESTURE), say(closeLine('healer'))];
        else {
          const t = s.step.choice.length ? P(s, s.step.choice[0]) : null;
          v.after = t ? [gest(seerGesture(t.name, t.role === 'wolf').text), say(closeLine('seer'))] : [];
        }
        break;
      }
      case 'healer-dead': case 'seer-dead': v.lines = [say(roleOpenLine(role)), note(DEAD_NOTE), say(closeLine(role))]; break;
    }
    v.input = inputFor(s, id);
  } else if (k === 'dawn') {
    v.tone = 'dawn'; v.title = 'Dawn'; v.kicker = `Night ${s.dawn?.night ?? s.night} result`;
    const d = s.dawn;
    if (d?.died != null) {
      const p = P(s, d.died);
      v.lines = [say(`The village wakes. ${p.name} died tonight.`), note(`${p.name} flips their card face up. Dead players stay silent.`)];
    } else {
      v.lines = [say('The village wakes. Nobody died tonight.')];
      if (d?.saved) v.lines.push(note("(Host only: the Healer's protection saved the victim. Don't say so.)"));
    }
    if (s.pendingHunter) v.nextLabel = 'Hunter shoots';
    else v.nextLabel = 'Start the day';
  } else if (k === 'hunter') {
    v.tone = 'hunter'; v.role = 'hunter'; v.title = 'Hunter'; v.kicker = 'Last shot';
    v.lines = [say('Hunter, point at someone to take down with you.')];
    v.input = inputFor(s, 'hunter');
    const t = s.step.choice.length ? P(s, s.step.choice[0]) : null;
    v.after = t ? [note(`${t.name} dies and flips their card face up.`)] : [];
  } else if (k === 'day') {
    v.tone = 'day'; v.kicker = `Day ${s.night}`;
    if (s.step.sub === 'discuss') { v.title = 'Discussion'; v.lines = [say('The village may now talk. Who are the wolves?')]; v.nextLabel = 'Skip to vote'; }
    else if (s.step.sub === 'nominate') {
      v.title = 'Nominate'; v.input = inputFor(s, 'day-nominate'); v.nextLabel = 'Call the vote';
      v.lines = [say(s.step.noms.length ? 'Does anyone else want to accuse someone?' : 'Who do you accuse? Point at someone.')];
    } else {
      const acc = P(s, s.step.accused), l = living(s).length;
      v.title = 'Vote'; v.accused = acc.name; v.living = l; v.majority = majority(l);
      v.lines = [say(`Vote on ${acc.name}. Raise your hand to eliminate them.`)];
      v.ready = false;
    }
  }
  if (v.input) v.ready = s.step.choice.length === v.input.count;
  return v;
}

// ---------- reducer ----------
function kill(s, id, cause) {
  const p = P(s, id);
  p.alive = false; p.cause = cause;
  if (p.role === 'hunter') s.pendingHunter = s.step.k === 'day' || s.step.k === 'hunter' ? 'day' : 'dawn';
}
function finish(s, win) {
  s.winner = win.winner; s.winReason = win.reason; s.step = { k: 'over' };
  s.log.push({ t: 'win', n: s.night, text: `${win.winner === 'village' ? 'Village' : 'Wolves'} win. ${win.reason}` });
}
function startNight(s) { s.night += 1; s.acts = {}; s.step = { k: 'night', i: 0, choice: [] }; }
function startDay(s) { s.step = { k: 'day', sub: 'discuss', accused: null, noms: [], choice: [] }; }
const roleLabel = (r) => ROLE_INFO[r].name;

function resolveDawn(s) {
  const { victim, protect, seen } = s.acts;
  let died = null, saved = false;
  if (victim != null) { if (victim === protect) saved = true; else died = victim; }
  const bits = [];
  if (victim != null) bits.push(`wolves chose ${P(s, victim).name}`);
  if (protect != null) bits.push(`Healer protected ${P(s, protect).name}`);
  if (seen != null) bits.push(`Seer checked ${P(s, seen).name} (${P(s, seen).role === 'wolf' ? 'wolf' : 'not a wolf'})`);
  s.log.push({ t: 'night', n: s.night, text: `Night ${s.night}: ${bits.join('; ')}.` });
  s.lastProtect = protect ?? null;
  s.dawn = { night: s.night, died, saved };
  s.step = { k: 'dawn' };
  if (died != null) {
    kill(s, died, 'eaten by wolves');
    s.log.push({ t: 'death', n: s.night, text: `${P(s, died).name} (${roleLabel(P(s, died).role)}) was eaten by the wolves.` });
  } else s.log.push({ t: 'dawn', n: s.night, text: saved ? 'The victim was protected. Nobody died.' : 'Nobody died.' });
  if (!s.pendingHunter) { const w = checkWin(s.players); if (w) finish(s, w); }
}

function reduce(s, a, state) {
  const step = s.step;
  switch (a.type) {
    case 'setTimer': s.settings.timer = Math.max(0, Math.min(3600, Math.round(a.secs))); s.prev = state.prev; s.depth = state.depth; return true;
    case 'choose': {
      const id = curId(s), inp = inputFor(s, id);
      if (!inp || !Array.isArray(a.ids)) return false;
      const ids = [...new Set(a.ids)];
      if (ids.length > inp.count) return false;
      if (!ids.every((i) => inp.options.some((o) => o.id === i && !o.disabled))) return false;
      step.choice = ids; s.prev = state.prev; s.depth = state.depth; return true;
    }
    case 'endDay':
      if (step.k !== 'day') return false;
      s.log.push({ t: 'day', n: s.night, text: `Day ${s.night}: no elimination.` });
      startNight(s); return true;
    case 'vote': {
      if (step.k !== 'day' || step.sub !== 'vote') return false;
      const acc = P(s, step.accused), maj = majority(living(s).length);
      if (a.result === 'spare') {
        s.log.push({ t: 'vote', n: s.night, text: `Day ${s.night}: ${acc.name} spared${a.votes ? ` (${a.votes} of ${maj} needed)` : ''}.` });
        step.noms.push(acc.id); step.sub = 'nominate'; step.accused = null; step.choice = []; return true;
      }
      if (a.result !== 'eliminate') return false;
      if (a.votes > 0 && a.votes < maj) return false;
      kill(s, acc.id, 'voted out');
      s.log.push({ t: 'death', n: s.night, text: `Day ${s.night}: ${acc.name} (${roleLabel(acc.role)}) was voted out.` });
      if (s.pendingHunter) { s.step = { k: 'hunter', from: 'day', choice: [] }; return true; }
      const w = checkWin(s.players);
      if (w) finish(s, w); else startNight(s);
      return true;
    }
    case 'next': {
      const v = describeStep(s);
      if (step.k === 'over') return false;
      if (step.k === 'dawn') {
        if (s.pendingHunter) s.step = { k: 'hunter', from: 'dawn', choice: [] }; else startDay(s);
        return true;
      }
      if (step.k === 'hunter') {
        if (!v.ready) return false;
        const t = P(s, step.choice[0]); const from = step.from;
        s.pendingHunter = null; kill(s, t.id, 'shot by the Hunter');
        s.log.push({ t: 'death', n: s.night, text: `The Hunter took ${t.name} (${roleLabel(t.role)}) down with them.` });
        const w = checkWin(s.players);
        if (w) finish(s, w); else if (from === 'dawn') startDay(s); else startNight(s);
        return true;
      }
      if (step.k === 'day') {
        if (step.sub === 'discuss') { step.sub = 'nominate'; return true; }
        if (step.sub === 'nominate') { if (!v.ready) return false; step.accused = step.choice[0]; step.sub = 'vote'; step.choice = []; return true; }
        return false;
      }
      // night
      if (!v.ready) return false;
      const id = v.id, c = step.choice;
      if (id === 'wolves-who') c.forEach((i) => { P(s, i).role = 'wolf'; });
      else if (id === 'healer-who') P(s, c[0]).role = 'healer';
      else if (id === 'seer-who') P(s, c[0]).role = 'seer';
      else if (id === 'hunter-who') P(s, c[0]).role = 'hunter';
      else if (id === 'wolves-pick') s.acts.victim = c[0];
      else if (id === 'healer-pick') s.acts.protect = c[0];
      else if (id === 'seer-pick') s.acts.seen = c[0];
      else if (id === 'openAll') { resolveDawn(s); return true; }
      step.i += 1; step.choice = [];
      return true;
    }
    default: return false;
  }
}

export function apply(state, action) {
  if (action.type === 'undo') return state.prev || state;
  const { prev, ...rest } = state;
  const s = structuredClone(rest);
  s.prev = state; s.depth = (state.depth || 0) + 1;
  if (!reduce(s, action, state)) return state;
  if (s.depth > MAX_HISTORY) { let p = s, i = 0; while (p.prev && i < MAX_HISTORY) { p = p.prev; i++; } p.prev = null; s.depth = MAX_HISTORY; }
  return s;
}

export function reveal(s) {
  const wolfCards = setupCards(s.players.length).filter((c) => c.role === 'wolf');
  const fixed = { seer: 'Q♥', healer: 'K♥', hunter: 'J♦' };
  return s.players.map((p) => ({
    id: p.id, name: p.name, role: p.role, roleName: ROLE_INFO[p.role].name, alive: p.alive, cause: p.cause,
    card: p.role === 'wolf' ? (wolfCards.length === 1 ? wolfCards[0].label : 'Black A/K') : p.role === 'villager' ? '2-10' : fixed[p.role],
  }));
}
