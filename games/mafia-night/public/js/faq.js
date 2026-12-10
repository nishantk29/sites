// How it works and FAQ (#/faq). Static copy in native <details> accordions: opening one never re-renders.
import { ROLES, INVESTIGATOR_NAME } from './roles.js';
import { PLAY_MODES, OFFLINE_DEALS } from './modes.js';
import { esc } from './state.js';
import { siteFooter } from './footer.js';
import { topBar } from './flair.js';

const SITE = 'mafianight.hatethespurs.com';

const L = (items) => `<ul>${items.map(([b, d]) => `<li><b>${b}</b>${d ? ` <span>${d}</span>` : ''}</li>`).join('')}</ul>`;
const H = (t) => `<h3 class="faq-sub">${t}</h3>`;

// Generated from the game's data, never hand-copied: every play mode (modes.js) and every role (roles.js).
const waysToDeal = () => L(PLAY_MODES.map((m) => [m.name, m.how]).map(([b, d], i) => [`<span data-mode="${PLAY_MODES[i].id}">${b}.</span>`, d]));
const whichMode = () => L(PLAY_MODES.map((m) => [`${m.name}.`, m.pick])) + `<p>Switch between phones and a card key in the lobby before you deal.</p>`;
const TEAM_ORDER = [['town', 'Town'], ['mafia', 'Mafia'], ['third', 'Third party']];
export const roleSections = () => TEAM_ORDER.map(([al, name]) => {
  const rs = ROLES.filter((r) => r.alignment === al);
  return [`${name} roles (${rs.length})`, `<ul class="faq-roles">${rs.map((r) => `<li data-role="${r.id}"><b>${esc(r.name)}</b><span>${esc(r.blurb)}</span></li>`).join('')}</ul>`];
});

const GROUPS = () => [
  ['The basics', [
    ['What is Mafia Night?', `
      <p>An app for playing Mafia (also called Werewolf) around a real table. One person is the Host. The Host doesn’t play. They run the game from their screen, and everyone else gets a secret role.</p>
      ${H('Each round')}
      <p>At night everyone closes their eyes, and the Host wakes each role in turn and taps who they pick. In the morning the app tells the Host who died and what each role learned. Then the table talks and votes someone out.</p>
      ${H('Who wins')}
      <p>Town wins once every Mafia member and every other killer is gone. Mafia wins once they match or outnumber everyone else.</p>`],
    ['What are the ways to deal?', waysToDeal()],
    ['How do players join?', `
      <p>Players open <b>${SITE}</b> on their own phone and type the 6-letter room code and a name. No account or app is needed.</p>
      <p>The Host can tap the room code at the top of their screen to show it full screen.</p>`],
  ]],
  ['Privacy and connection', [
    ['Is my game private?', `
      ${H('On this device')}
      <p>Nothing is sent to a server. The game is stored only in that browser.</p>
      ${H('In a room')}
      <p>Each phone only ever receives its own role. Mafia and Cult members also see their teammates, and so do Masons. The Host sees everyone.</p>
      <p>Once someone dies, the table sees their role only if the Host turned on “Show a player’s card when they die.” A Janitor can hide it.</p>`],
    ['Someone’s phone died or they closed the tab. What now?', `
      <p>On the same phone, open the same link and they’re back in their seat with their role. On a different phone, or after closing a private tab, the Host removes their seat in the lobby and they join again.</p>
      <p>After the deal, the game carries on. The Host still sees their role and can run it for them.</p>`],
    ['How do I end a game?', `
      <p>The Host taps the gear, then End game, then confirms. That closes the room for everyone, and players see “The host ended the game” with a link home. The code is free straight away.</p>
      <p>Home screen chips for old rooms have an x to forget them. A chip for a room that has closed disappears by itself.</p>`],
    ['How long does a room last?', `
      <p>A room closes by itself after 12 hours with no activity. Players see that it expired and can head home. Ending the game closes it at once.</p>`],
  ]],
  ['Running the night', [
    ['In what order do roles wake, and why?', `
      <ol>
        <li>Blockers and jailers go first.</li>
        <li>Veterans and other alert roles come next.</li>
        <li>Converters, such as the Cult, then framers.</li>
        <li>The Mafia kill, then the Janitor.</li>
        <li>Other killers, such as the Serial Killer and the Vigilante.</li>
        <li>Protectors, such as the Doctor, after the killers have picked.</li>
        <li>Detectives, and the ${INVESTIGATOR_NAME} if you use one.</li>
        <li>Trackers and lookouts last.</li>
      </ol>
      <p>A plain game goes Mafia, then Doctor, then Detective. The night screen lists the order for you.</p>
      <p>Roles whose player has died are still called, so nobody can tell who is gone.</p>
      <p>Games started before this order came in keep their old order until a new game, or until the “Use the new night script” switch is turned on.</p>`],
    ['A blocker picked me. Do I still wake up and choose?', `
      <p>Yes. A blocked or jailed player wakes and points like any other night, so the table can’t tell. The block cancels what they did. A blocked Doctor saves nobody, and a blocked Detective gets a NO RESULT card.</p>
      <p>A role with limited uses still spends the use.</p>`],
    ['Two players have the same role. Who wakes?', `
      <p>Each one gets a number, such as Detective 1 and Detective 2. Their phone shows it, for example “You are Detective 2.” The Host taps that player on the shoulder, so only they wake.</p>
      <p>Each pick and each result belongs to that player alone.</p>`],
    ['Some players don’t know what they really are. How does that work?', `
      <p>Some roles are told something other than the truth, such as the Insane Detective or the Miller.</p>
      <p>Their phone and the card key show what they think they are. The table may know a fake Detective is in play, but never which player. The Host is told privately, and the app gives that player the results that match what they were told.</p>`],
    ['What is the Confused Detective?', `
      <p>A hidden role. The player thinks they are a Detective. Their phone says Detective, and the Host calls them as one, such as Detective 1.</p>
      ${H('Each check')}
      <p>The app flips a coin when the Host enters the pick. Heads gives the true result, and tails gives the opposite. Only the Host sees how it landed, in a private note. The player gets the usual card.</p>
      <p>A regular Detective must be in the game too. Without one, the app blocks the deal and asks you to add a Detective.</p>`],
    ['What does the Detective do? Where did the Cop go?', `
      <p>Each night the Detective points at one player and learns MAFIA or NOT MAFIA. The Godfather shows as NOT MAFIA. When there are two Detectives, they are called one at a time, Detective 1 first.</p>
      <p>The Cop is now called the Detective. The Insane Cop is the Insane Detective, and the Parity Cop is the Comparer.</p>
      <p>The old exact-role Detective is now the ${INVESTIGATOR_NAME}, an optional role. It learns a player’s exact role, and the Godfather shows as a Villager.</p>
      <p>A game already under way keeps its old roles and names. New games use the new ones.</p>`],
    ['Can the Doctor protect the same player two nights in a row?', `
      <p>No, unless the Host turns off “Doctor can’t protect the same player twice in a row” under Advanced before the deal. It’s on by default.</p>
      <p>If the Doctor points at last night’s player anyway, that pick saves nobody. The Host’s screen warns them, so they can ask for someone else. After a night with no pick, anyone is fair game again.</p>`],
    ['What happens if the day vote is a tie?', `
      <p>A tie condemns nobody. The Host taps No one, or the table votes again.</p>`],
    ['The Hooker blocked one Mafia member. Does the kill still happen?', `
      <p>Yes, if any Mafia member is free to carry it out. It only stops when every Mafia member is blocked.</p>
      <p>Trackers and lookouts see one visitor, never the blocked one.</p>`],
  ]],
  ['Setting up', [
    ['How many Mafia should I use?', `
      <p>About one Mafia for every 3 to 4 players. For example, 2 in a game of 8, or 3 in a game of 11.</p>
      <p>Suggest roles builds a balanced set for your player count, and the lobby warns you about risky setups before you deal.</p>`],
    ['Which play mode should I pick?', whichMode()],
    ['Why are some roles grouped together in the role list?', `
      <p>Near-twin roles share one entry. The entry shows the others under “Also,” such as “Also: Muscle, Mercenary.” Tap it to open it.</p>
      <p>Each role still has its own team label, night action and info button. Add several at once, each with its own count. Search for the group name to find every role in it.</p>
      ${H('Good to know')}
      <p>Grandma and Granny are one entry. Granny also shoots anyone who visits her.</p>
      <p>Villager and the old Civilian are one role. Older saved rooms still load.</p>
      <p>Traitor and Fifth Columnist, and Telepath and Whisperer, are grouped but stay separate, because their team or what the player is told differs.</p>`],
    ['Can I add my own roles?', `
      <p>Tap New role in the lobby and give it a name and a team. If it acts at night, pick one of the night actions the app knows.</p>
      <p>It is saved on your device and sent to the room with the game.</p>`],
    ['How do I change where people sit?', `
      <p>Drag a seat on the table to where that person sits. Or tap a seat to open the seat panel, then use Move left or Move right.</p>
      <p>The seat order is what the table, the lists and the players’ phones show.</p>`],
  ]],
  ['Table tools and Host tools', [
    ['What are Table Tools?', `
      <p>The Tools button at the top of the game screen opens helpers that stay on your device. Nothing is sent to the room. The Host can run timers, count votes and pick a random living player. Players can use the coin and dice too.</p>
      ${L([['Timer.', 'Counts down 1, 2, 3 or 5 minutes and keeps running with the panel closed. A tone sounds at zero.'], ['Turns.', 'Gives each living player 30, 60 or 90 seconds in seat order. Tap Next speaker to pass early.'], ['Dice.', 'One to six dice, six-sided or twenty-sided, with the total shown.'], ['Screen stays on', 'while a timer runs, where the browser allows it.']])}`],
    ['What can the Host do that players can’t?', `
      ${H('Game flow')}
      <p>The Host sees every role, with hints on the night steps that need care. The app lists who to wake, in order, and works out the result. The Host can end the game for everyone from the gear menu.</p>
      ${H('Setup')}
      <p>Set the house rules in the lobby, then choose the roles or let the app suggest a set. Seats can be rearranged too.</p>
      ${H('Players and tools')}
      <p>For a lost phone, the Host can remove that seat in the lobby, or run the player’s role after the deal. The Host also has the full Table Tools, including the timers and the vote counter.</p>`],
    ['What does the app know about me?', `
      <p>There is no account. A room game needs a name for your seat and a room code. The room is kept on the server so every phone can reach it.</p>
      <p>Your browser keeps the games on this device, along with your notes and custom roles. Table Tools never leave your device.</p>`],
  ]],
  ['Playing offline', [
    ['How do I deal roles offline?', `
      <p>Choose Play offline on the home page. After you pick players and roles, choose how to deal.</p>
      ${L(OFFLINE_DEALS.map((o) => [`<span data-offline="${o.id}">${o.name}.</span>`, o.how]))}`],
    ['Can I play without internet?', `
      <ol>
        <li>Open Mafia Night once while you’re online. Then install it. On iPhone, tap Share and then Add to Home Screen. On Android, tap Install app.</li>
        <li>After that it opens without internet.</li>
        <li>To play with no internet, choose This Device (Host-only mode). The Host’s phone deals and runs the night. Phones mode needs internet for now.</li>
      </ol>
      <p>On iPhone, the Home Screen app and Safari keep separate copies, so open the one you’ll use while you’re online.</p>
      <span hidden>offline internet wifi wi-fi install no signal</span>`],
  ]],
  ['The app', [
    ['How do I install it?', `
      <p>On iPhone and iPad, open the site in Safari, tap Share, then Add to Home Screen. On Android, open the site in Chrome, tap the menu, then Install app. On a computer, click the install icon in the address bar of Chrome or Edge.</p>
      <p>It opens full screen like any other app and keeps itself up to date.</p>`],
  ]],
];

export function faqScreen() {
  const allGroups = GROUPS(); allGroups.splice(4, 0, ['Every role', roleSections()]);
  const groups = allGroups.map(([title, qs]) => `<section class="faq-group"><h2 class="f-h3">${title}</h2>
    <div class="f-faq">${qs.map(([q, a]) => `<details class="faq-q"><summary>${q}</summary><div class="faq-a">${a}</div></details>`).join('')}</div></section>`).join('');
  return `${topBar('How to play')}
  <main id="main" class="f-page f-page--narrow faq">
    <h1 class="f-h2">How to play</h1>
    <p class="f-lede">Short answers for the Host and players.</p>
    <label class="f-field"><span class="f-label">Search</span><input class="f-input" type="search" data-faq="search" placeholder="Try “tie”, “night”, “timer”" autocomplete="off"></label>
    <p class="f-muted" data-faq="none" hidden>Nothing matches. Try a different word.</p>
    ${groups}
    <p><a class="f-btn f-btn--secondary" href="#/">Back to Mafia Night</a></p>
  </main>
  ${siteFooter()}`;
}

// Live filter for the FAQ screen: case-insensitive, opens matches, hides empty groups. Typing never re-renders.
export function wireFaqSearch(root) {
  root.addEventListener('input', (e) => {
    if (e.target.dataset.faq !== 'search') return;
    const q = e.target.value.trim().toLowerCase(); let any = false;
    for (const d of root.querySelectorAll('.faq-q')) { const hit = !q || d.textContent.toLowerCase().includes(q); d.hidden = !hit; if (hit) any = true; if (q && hit) d.open = true; }
    for (const g of root.querySelectorAll('.faq-group')) g.hidden = ![...g.querySelectorAll('.faq-q')].some((d) => !d.hidden);
    const none = root.querySelector('[data-faq="none"]'); if (none) none.hidden = any;
  });
}
