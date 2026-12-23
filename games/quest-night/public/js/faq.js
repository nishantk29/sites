// Quest Night FAQ: short answers that match the rules exactly as this app runs them.
import { ROLES, OPTIONAL, HOUSE_DEFAULTS, EVIL_COUNT, MIN_PLAYERS, MAX_PLAYERS, MAX_REJECTS, QUESTS_TO_WIN, failsNeeded, proposalPasses } from './rules.js';

// Numbers in the answers come from rules.js, so they can't drift from the game (test/faq-numbers.test.js).
const SIZES = Object.keys(EVIL_COUNT).map(Number);
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];
const groupBy = (f) => { const out = []; for (const n of SIZES) { const v = f(n); const last = out[out.length - 1]; if (last && last.v === v) last.ns.push(n); else out.push({ v, ns: [n] }); } return out; };
const sizesText = (ns) => (ns.length === 1 ? `${ns[0]}` : ns.length === 2 ? `${ns[0]} or ${ns[1]}` : `${ns[0]} to ${ns[ns.length - 1]}`);
const majority = (n) => { let a = 0; while (!proposalPasses(a, n)) a++; return a; };
const MAJORITY_TEXT = groupBy(majority).map(({ v, ns }) => `${v} of ${sizesText(ns)}`).join(', ');
const EVIL_TEXT = groupBy((n) => EVIL_COUNT[n]).map(({ v, ns }) => `${v} at ${sizesText(ns)}`).join(', ');
const TWO_FAIL_FROM = SIZES.find((n) => failsNeeded(n, 3) === 2);
import { COMMON_HOUSE, MODE_PRESETS } from './table.js';

// What each role sees or does. Keyed by the role ids in rules.js (the game's own role data): a test fails if a role is
// added to, or removed from, the game without this list changing with it, and the Roles section below is built from ROLES.
const ROLE_FAQ = {
  merlin: 'Sees every Evil player <b>except the Shade</b>. The Stray is still seen. Guide the table quietly. If the Hunter names you at the end, Evil wins.',
  percival: 'Sees the Watcher and the Mimic without knowing which is which. With no Mimic in the game, sees the Watcher alone.',
  servant: 'Sees nothing. Watch the votes and the quests.',
  assassin: 'Evil. If three quests succeed, they get one strike at the end. Naming the Watcher wins it for the Turncoats. Sees the other Evil players (not the Stray).',
  morgana: 'Evil. Appears as the Watcher to the Guard. Sees the other Evil players (not the Stray).',
  mordred: 'Evil. The Watcher cannot see the Shade. Sees the other Evil players (not the Stray).',
  oberon: 'Evil, but alone: sees no one, and no other Evil player sees the Stray. The Watcher does see the Stray.',
  minion: 'Evil. Sees the other Evil players (not the Stray). Sabotage when it counts.',
};
const ORDER = ['merlin', 'percival', 'servant', 'assassin', 'morgana', 'mordred', 'oberon', 'minion'];
const roleItem = (id) => [ROLES[id].name, `<p>${ROLE_FAQ[id]}</p>`];
const rolesOf = (side) => ORDER.filter((id) => ROLES[id]?.side === side).map(roleItem);

// Every game setting the FAQ explains, for the drift test. House rules and modes come from the game's own tables.
export const FAQ_COVERS = {
  roles: ORDER,
  settings: ['merlin', 'percival', 'morgana', 'mordred', 'oberon'],
  house: ['lantern', 'anonVotes', 'noClaims', 'sitOut', 'turnTimer', 'revealDelay', 'firstLeader'],
  modes: ['phone', 'hybrid', 'physical'],
};
export const FAQ_GAME = { roles: Object.keys(ROLES), settings: OPTIONAL, house: Object.keys({ ...COMMON_HOUSE, ...HOUSE_DEFAULTS }), modes: ['phone', 'hybrid', ...Object.keys(MODE_PRESETS).filter((k) => k !== 'phone')] };

export const FAQ = [
  ['Votes and quests', [
    ['What happens on a tied vote?', `<p>A tie is a rejection. A party goes only on a <b>strict majority</b> of everyone at the table (${MAJORITY_TEXT}).</p>`],
    [`What happens after ${WORD[MAX_REJECTS]} rejected parties?`, `<p>${WORD[MAX_REJECTS][0].toUpperCase() + WORD[MAX_REJECTS].slice(1)} rejected parties <b>in a row on the same quest</b> and the Turncoats win at once. The count resets after every quest that goes out, whatever its result. On the fifth party, the screen and the Host script both warn you.</p>`],
    ['Can the leader put themselves on the party?', '<p>Yes. The leader picks any players, including themselves.</p>'],
    ['When does quest 4 need two sabotage cards?', `<p>At ${TWO_FAIL_FROM} or more players. Everywhere else one sabotage card fails the quest. The board shows a small “2” on that quest.</p>`],
    ['Can a Loyal player play Sabotage?', '<p>No. With roles in the app, Companions can only play Success. Their Sabotage button looks like everyone else’s, and pressing it quietly plays Success, so nobody watching can tell. With real cards the app can’t know your side. It’s on your honour, as with the boxed game.</p>'],
    ['Who goes first and which way does the crown move?', '<p>The first leader is random (or the Host, as a house rule). The crown then moves to the next seat after every rejected party and every quest. The Host sets the seat order to match the real table.</p>'],
    ['When does the Hunter strike?', `<p>Only if the Watcher is in play and ${WORD[QUESTS_TO_WIN]} quests succeed. Each Evil player’s phone shows the teammates their card already knew, and the Stray stays hidden. Evil can talk it over out loud, then the Hunter names one player. If it’s the Watcher, the Turncoats win. If not, the Company win.</p>`],
  ]],
  ['Setup', [
    ['Which house rules are there?', '<ul><li><b>The Lantern</b>: the official optional loyalty check.</li><li><b>Anonymous votes</b>: only the count is shown.</li><li><b>No claims</b>: no claims in the chat, only out loud.</li><li><b>Host sits out</b>: the Host gets no card and sees the whole deal.</li><li><b>Phase timer</b>: a countdown for each phase. Nothing happens at zero. The Host can nudge or skip.</li><li><b>Vote reveal delay</b>: a 3 or 5 second pause before the votes show.</li><li><b>First leader</b>: random or the Host.</li></ul><p>All are off to start with, so you play the classic game.</p>'],
    ['Can we use a custom role mix?', `<p>Yes, for ${MIN_PLAYERS} to ${MAX_PLAYERS} players. The Host turns the special roles on and off. The app checks there are enough Evil seats (${EVIL_TEXT}) and gives tips on balance. The Guard needs the Watcher.</p>`],
  ]],
  ['Loyal roles', [
    ...rolesOf('good'),
  ]],
  ['Evil roles', [
    ...rolesOf('evil'),
    ['What does Evil know?', '<ul><li>All Evil players see each other, <b>except the Stray</b>.</li><li>Evil gets no secret chat. Everything is said at the table.</li></ul>'],
  ]],
  ['The Lantern', [
    ['How does the Lantern work?', '<ol><li>It is an optional house rule, the classic loyalty token.</li><li>The player to the right of the first leader starts with it.</li><li>After quests 2, 3 and 4, if the game is still on, the holder picks someone who has never held it. The holder learns that player’s side, Loyal or Evil, but not their role.</li><li>The Lantern then passes to that player.</li></ol><p class="muted">The holder may say anything about what they saw, true or not.</p>'],
  ]],
  ['Ways to play', [
    ['What are the three ways to play?', '<ul><li><b>Own phones</b>: everyone plays on their own phone. Your card and who you see stay blurred until you hold the card. Works over a video call too.</li><li><b>Mixed</b>: you pick which parts use real cards and which use the app. The app always runs the board, the log, the timers and the Host script.</li><li><b>One phone</b>: real cards on the table, and only the Host’s phone as the board. Add players without phones as seats.</li></ul>'],
    ['Can I play with a normal deck of cards?', '<p>Yes. Red cards are Loyal and black cards are Evil. K♥ is the Watcher and Q♥ is the Guard. Other red faces are Companions. K♠ is the Hunter, Q♠ is the Mimic, J♠ is the Shade, and K♣ is the Stray. Other black faces are Turncoats. For votes, hearts approve and spades reject. For quests, diamonds are Success and clubs are Sabotage. The lobby lists the exact cards for your table, and <a href="/print.html" target="_blank" rel="noopener">the printable card guide</a> has every table size and the eyes-closed script.</p>'],
    ['Does the Host see secrets with real cards?', '<p>No. The Host only enters what the whole table sees anyway: who approved, how many Sabotage cards turned up and who the Hunter named. The table screen never shows anything secret. Only a Host who sits out, with roles in the app, sees the deal.</p>'],
    ['Can I print the cards?', '<p>Yes. The <a href="/print.html" target="_blank" rel="noopener">printable card guide</a> has a guide and a sheet of Quest Night cards to print and cut out.</p>'],
  ]],
  ['Playing offline', [
    ['Can I play without internet?', '<ol><li>Open Quest Night once while you’re online, or install it: on iPhone tap Share, then Add to Home Screen; on Android tap Install app.</li><li>After that it opens without internet, so you can read the rules and this FAQ.</li><li>Playing a game needs internet, because every phone connects to the room.</li></ol><p>On iPhone, the Home Screen app and Safari keep separate copies, so open the one you’ll use while you’re online.<span hidden> wifi Wi-Fi</span></p>'],
  ]],
  ['Host tools', [
    ['What can the Host do?', '<h4>Game flow</h4><ul><li>Pause and resume</li><li>Undo and Redo, back as far as the deal. Every phone is told. From the end screen it asks first, then hides the roles again.</li><li>Skip a player who is away. A skipped vote counts as Reject, a skipped quest card as Success, and a skipped leader passes the crown. A skipped the Hunter strikes a random player. With real role cards there is no strike, and the Loyal side wins.</li><li>Skip the Lantern</li></ul><h4>Players</h4><ul><li>Nudge a phone</li><li>Pass the crown</li><li>Open a seat, so someone else can take over that player</li><li>Make someone else the Host</li></ul><h4>Chat and table</h4><ul><li>Mute players or remove chat messages</li><li>Read the Host script for each phase</li><li>Open the table screen</li></ul><h4>Closing</h4><ul><li><b>End game</b> goes back to the lobby.</li><li><b>Close room</b> ends the table for everyone, deletes it and frees the code.</li></ul>'],
    ['What are the table tools?', '<p>Everyone can flip a coin, roll dice or pick a random player. You can roll 1 to 6 dice, d6 or d20. The server draws each result and writes it to the log, so nobody can fudge it. Private rolls stay on your phone. The Host also gets shared timers, talk turns, a show-of-hands tally with a random tiebreak, and score or round counters. Your screen stays awake while a timer runs.</p>'],
    ['What is the table screen?', '<p>Put it on a TV or laptop everyone can see. It shows the board, the round table, the log and the chat, and never a secret. Open it from the Host tab.</p>'],
  ]],
  ['Joining and privacy', [
    ['Can the Host restart the game?', '<p>Yes. On the end screen the Host taps <b>Play again</b>, or during a game opens the Host tab and taps <b>Restart game</b>. Everyone stays seated and gets a fresh deal with the same setup, straight into the secret cards. The chat, log and quest results start over. <b>Change setup first</b> goes back to the lobby instead.</p>'],
    ['Where can I see which roles are in the game?', '<p>Tap the roles button at the top of any screen (it reads, for example, “7 roles”). <b>Roles in this game</b> lists every role in play and how many of each. It never says who holds which.</p>'],
    ['How do I join or rejoin?', '<p>Enter the 6-letter code or open the invite link. Your phone remembers your seat, so if it locks or drops off, open the link again and you’re back with the same card. If you lost your phone, the Host can open your seat and you join again with any name.</p>'],
    ['Is there secret team chat?', '<p>No. In the classic game Evil never talks in secret during play, so the whole table sees the chat. Claims go in the claims log so the table can check them later.</p>'],
    ['What happens when the Host closes the room?', '<ul><li>Every player sees “The host ended the game” and a link home.</li><li>The room and its code are deleted.</li><li>Saved “Back to table” links disappear. You can also remove one yourself with its close button.</li><li>Rooms nobody uses for 12 hours are deleted on their own.</li></ul>'],
    ['Do I need an account? What is stored?', '<p>There is no account and no email. The server holds the room, with your name, the game and the chat. It is deleted 12 hours after the last move, or at once when the Host closes the room. Your phone keeps only your seat key and name.</p>'],
  ]],
];
