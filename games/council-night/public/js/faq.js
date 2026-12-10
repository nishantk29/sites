// The Gilded Chamber FAQ: roles, rules disputes, house rules, play modes, host tools, joining, privacy.
// [group, [[question, answer-html], ...]]. The role sections are built from rules.js, so they cannot drift from the game;
// test/faq-drift.test.js also fails if a role, house rule or play mode is missing here (or named here but not in the game).
import { ROLES, SIDES, TEAMS, MIN_PLAYERS, MAX_PLAYERS, REFORM_TO_WIN, DECREE_TO_WIN, VETO_AT, PRETENDER_DANGER, TRACKER_MAX, DECK, POWERS, POWER_TEXT } from './rules.js';

// Numbers in the answers come from rules.js, so a rule change can't leave the FAQ behind (test/faq-numbers.test.js).
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const sizes = Object.keys(TEAMS).map(Number);
const teamsHtml = `<ul>${sizes.map((n) => `<li><b>${n} players</b>: ${TEAMS[n][0]} Loyalists, ${TEAMS[n][1]} Syndicate ${TEAMS[n][1] === 1 ? 'member' : 'members'} and the Boss</li>`).join('')}</ul>`;
const powerRows = (() => { const rows = []; for (const n of sizes) { const key = POWERS[n].map((p) => p || '-').join(); const last = rows[rows.length - 1]; if (last && last.key === key) last.hi = n; else rows.push({ key, lo: n, hi: n, list: POWERS[n] }); } return rows; })();
const powersHtml = `<ul>${powerRows.map((r) => `<li><b>${r.lo === r.hi ? r.lo : `${r.lo} or ${r.hi}`} players</b>: ${r.list.map((p, i) => (p ? `Decree ${i + 1}: ${POWER_TEXT[p][0]}` : null)).filter(Boolean).join(', ')}</li>`).join('')}</ul><p>Decree ${DECREE_TO_WIN} wins for the Syndicate. A Decree enacted by Unrest gives no power.</p>`;

const roleSection = (side, title) => [title, Object.values(ROLES).filter((r) => r.side === side).map((r) => [r.name, r.blurb])];
export const FAQ_GAME = {
  roles: Object.values(ROLES).map((r) => r.name),
  houseRules: ['Rebalanced tables', 'Exile instead of execution', 'Anonymous votes', 'No-claims mode', 'Host sits out', 'Phase timer', 'Vote reveal delay', 'First Speaker'],
  modes: ['Phones mode', 'Hybrid', 'Host-only mode'],
};
export const FAQ_COVERS = { roles: [], houseRules: [], modes: [] }; // filled below from the answers themselves

export const FAQ = [
  roleSection('reform', `Roles: ${SIDES.reform.short}`),
  roleSection('cabal', `Roles: ${SIDES.cabal.short}`),
  ['Rules disputes and edge cases', [
    ['Does a tied vote elect the government?', 'No. A government needs more Ayes than Nays. A tie fails and moves Unrest one step.'],
    ['How many of each side are there?', `${MIN_PLAYERS} to ${MAX_PLAYERS} players. There is always exactly one Boss.${teamsHtml}`],
    ['Which powers does each Decree give?', `The Speaker who enacted the Decree uses its power at once.${powersHtml}`],
    ['Who is term-limited, exactly?', `The last <b>elected</b> Chancellor can’t be nominated. Neither can the last elected Speaker, unless ${WORD[5]} or fewer players are left in the game. Players exiled under the Exile house rule don’t count toward that, because they can’t hold office. Failed votes don’t count. Term limits only stop someone being nominated as Chancellor, never from taking their turn as Speaker.`],
    [`What happens on the ${ORD[TRACKER_MAX]} failed government?`, 'The top policy is turned over and enacted at once. It gives no power, term limits are cleared (anyone can be nominated next), and Unrest goes back to zero. The next player becomes Speaker as usual.'],
    ['Does Unrest reset when a policy passes?', 'Yes. Unrest goes back to zero whenever any policy is enacted, by a government or by the Unrest itself.'],
    ['When are the discards shuffled back?', 'Right after a policy is enacted, if fewer than three policies are left in the draw pile, every discard is shuffled back in. The app does it for you. When policies are handled at the table, a reminder shows on the board.'],
    ['How does the veto work?', `Only once ${WORD[VETO_AT]} Decrees are on the board. After the Speaker passes two policies, the Chancellor may propose a veto. If the Speaker agrees, both are discarded, nothing is enacted, and Unrest moves one step. If the Speaker refuses, the Chancellor must enact one. If the Speaker refuses, the Chancellor can’t ask again that session. When policies are handled at the table, the host taps <b>Veto</b> once the Speaker agrees.`],
    ['After a snap election, who is next?', 'The chosen player is Speaker for one round. Then the Speaker role goes back to the player after the Speaker who called the snap election, as if it never happened. You can choose a term-limited player.'],
    ['Can I Inquire into the same player twice?', 'No. Nobody can be looked into twice in one game. An Inquiry shows the party, not the role: the Boss’s party is Syndicate.'],
    ['What does the Boss know?', `At ${MIN_PLAYERS} or 6 players, who the Syndicate are. At 7 or more, nothing: the Syndicate know the Boss, but the Boss doesn’t know them.`],
    ['When does electing the Boss win?', `Once ${WORD[PRETENDER_DANGER]} or more Decrees are on the board, if the Boss is <b>elected</b> Chancellor the Syndicate win at once, before any policy is drawn. Being nominated isn’t enough; the vote has to pass. Any other Chancellor elected from then on is confirmed as not the Boss. With roles handled at the table, the host asks the Chancellor and enters the answer; it can’t be skipped.`],
    ['Can executed players talk or vote?', 'In the classic rules, no: they can’t vote, speak about the game, or hold office, and they don’t reveal their role, except that executing the Boss ends the game at once. With the Exile house rule they stay and vote, but can’t be Speaker or Chancellor.'],
    ['Can I lie?', 'Yes, about anything, including what you discarded, what you saw with a power, and what you claim in the chat. The only thing you can’t lie about is whether you are the Boss when the game asks.'],
  ]],
  ['House rules', [
    ['Which house rules are there?', 'All are off until the host turns them on, under <b>Advanced</b> on the last setup step. <b>Rebalanced tables</b> is a community variant for 6, 7 and 9 players. The others are <b>Exile instead of execution</b>, <b>Anonymous votes</b>, <b>No-claims mode</b>, <b>Host sits out</b>, the <b>Phase timer</b> and the <b>Vote reveal delay</b>. The host also picks the <b>First Speaker</b>: random, or the host.'],
    ['What does Rebalanced tables change?', 'At 6 players the game starts with one Decree on the board (it gives no power). At 7 players one Decree is left out of the policy pile; at 9 players two are. Other sizes are unchanged.'],
    ['Does the phase timer do anything at zero?', 'No. It beeps, vibrates and turns red. The host decides what to do: nudge, skip, or let them finish.'],
    ['Are votes anonymous?', 'Only the count of Ayes and Nays is shown, never who voted which way, during the game or after.'],
  ]],
  ['Play modes', [
    ['What are the three play modes?', 'You pick one on the Seating step. <b>Own phones</b> is <b>Phones mode</b>: roles, votes and policies all happen in the app, and online play works too. <b>Mixed</b> is <b>Hybrid</b>: for roles, votes and policy tiles, you choose whether the table or the app handles each one. <b>One phone</b> is <b>Host-only mode</b>: the table handles everything with real cards, and the host’s phone keeps the board and Unrest.'],
    ['How do I look at my role without others seeing?', 'Press and hold your card to look, then let go to hide it again. A quick tap shows it for 5 seconds. Your role, your policies and any Inquiry result stay blurred until you reveal them, and every role looks the same while hidden.'],
    ['Does the Host see secrets in Hybrid or Host-only mode?', 'No. The host only enters what the whole table already sees, plus the answer to “are you the Boss?”. Seats without phones are allowed only when every piece is handled at the table. The one exception is <b>Host Sits Out</b> with roles dealt in the app: then the host sees the whole deal, as that house rule says.'],
  ]],
  ['Playing offline', [
    ['Can I play without internet?', '<p>Open The Gilded Chamber once while you’re online, and install it if you can. On iPhone, tap Share, then Add to Home Screen. On Android, tap Install app. After that it opens without internet.</p><p>Playing a game still needs internet, because every mode connects through the room. Offline, you can read the rules and the FAQ.</p><p>On iPhone, the Home Screen app and Safari keep separate copies, so open the one you’ll use while you’re online.</p><span hidden>offline wifi wi-fi install</span>'],
  ]],
  ['Host tools and table tools', [
    ['What can the host do?', '<h4>Game flow</h4><ul><li>Pause and resume</li><li>Undo and Redo, back as far as the last secret look <span class="muted">(a hand being dealt, the docket or an Inquiry; every phone is told, and from the end screen it asks first and hides the roles again)</span></li><li>Skip an idle player</li><li>Run timers and talk turns</li></ul><h4>Players</h4><ul><li>Nudge someone</li><li>Replace a player who left <span class="muted">(the newcomer takes the same seat and role)</span></li><li>Hand off the host role</li></ul><h4>Chat and table</h4><ul><li>Mute or remove chat messages</li><li>Read the host script aloud</li><li>Open the table screen</li><li>Close the room <span class="muted">(ends the game for everyone)</span></li></ul><p class="muted">Everything is in the Host tab, or the right-hand panel on a laptop.</p>'],
    ['How do I close the room?', 'In the Host tab, tap <b>Close room</b>, then tap <b>Close room</b> again to confirm. Everyone sees “The host ended the game”, the room is deleted and its code stops working. Rooms also close by themselves after 12 hours.'],
    ['What happens when the host skips?', '<ul><li>A skipped vote counts as Nay.</li><li>A skipped nomination passes the gavel on.</li><li>With policies in the app, a skipped Speaker discards at random and a skipped Chancellor enacts at random (the server draws it, and nobody sees the discard). A skipped veto answer is a refusal.</li><li>A skipped power stays lost: it isn’t chosen for the Speaker or postponed.</li><li>Facts the table decided are never skipped: the policy turned up (by a Chancellor or by Unrest) and the answer to the Boss question. A greyed button names what is missing, and the host enters it. For a vote at the table, “No one voted Aye” is one tap.</li></ul><p>Every skip is in the log.</p>'],
    ['What’s in Tools?', 'A coin flip, dice (d6 or d20, up to six at once), countdown timers with presets, a talk-turn timer that passes round the table, a random player picker, a vote tally with a random tiebreak, and score or round counters. Shared results are drawn by the server and written in the log; private rolls stay on your phone. While a timer runs the screen stays awake.'],
    ['Can the Host restart the game?', '<p>Yes. On the end screen, the host taps <b>Play again</b>. During a game, the host opens the Host tab and taps <b>Restart game</b>. Everyone stays seated and gets a fresh deal and a fresh policy pile with the same setup, straight into the secret cards. The chat, log, board and powers start over, and anyone who was executed is back in. <b>Change setup first</b> goes back to the lobby instead.</p>'],
    ['Where can I see which roles are in this game?', 'Tap <b>Roles in this game</b> in the lobby, in Tools, or on the table screen. It lists the Loyalists, the Syndicate and the Boss for this table size, what each side knows, and what an Inquiry shows. It never says who holds what.'],
    ['What is the table screen?', 'Open it on a TV or laptop from the Host tab. It shows the board, the table, the chat and the log, and never anything secret.'],
  ]],
  ['Joining and reconnecting', [
    ['How do people join?', 'Share the 6-letter code or the invite link. Anyone who joins after the deal watches, unless the host opens a seat for them.'],
    ['What if my phone locks or the page closes?', 'Open the same link again on the same phone and you’re back in your seat with your role. Rooms last 12 hours.'],
    ['What if someone has to leave mid-game?', 'The host taps <b>Replace</b> next to their name. The next person who joins takes over the same seat and secret role.'],
  ]],
  ['Chat and privacy', [
    ['Is there a team chat for the Syndicate?', 'No. The only chat is the public table chat, so everyone plays on the same footing. Post a <b>claim</b> (“I got two Decrees”) to put it in the claims log.'],
    ['What does the server keep?', 'Only the room: names, seats, the game state and the log, for 12 hours, then it is deleted. No accounts, no tracking, no ads.'],
    ['Who can see my role?', 'Only you, on your own phone, until the game ends. The Host (if they sit out with roles in the app) sees the deal on their phone. The table screen and the other players never do.'],
  ]],
];

// What the FAQ names, read back from its own text (used by the drift test).
const faqText = FAQ.flatMap(([, qs]) => qs.map(([q, a]) => `${q} ${a}`)).join(' ').replace(/<[^>]+>/g, ' ');
for (const k of Object.keys(FAQ_GAME)) FAQ_COVERS[k] = FAQ_GAME[k].filter((n) => faqText.includes(n));
