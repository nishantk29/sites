import { esc } from './art.js';
import { MIN_PLAYERS, MAX_PLAYERS, MIN_TARGET, MAX_TARGET, DEFAULT_TARGET, MAX_UNDO, spyCount } from './engine.js';

// Player counts per spy count, read from the engine so the FAQ can't drift from the deal.
const counts = (k) => { const ns = []; for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) if (spyCount(n) === k) ns.push(n); return ns; };
const ONE = counts(1), TWO = counts(2);
const span = (ns) => `${ns[0]} to ${ns[ns.length - 1]}`;

// FAQ content for the searchable FAQ sheet. Fields: q, a (text), steps (numbered list), list (bullet list), k (extra search words).
export const FAQ = [
  { q: 'What is The Odd Card?', a: `A word game for ${MIN_PLAYERS} to ${MAX_PLAYERS} players. Everyone looks at a secret card on one phone, and the phone goes around the table. Most players are Word Holders and know the secret word. One player, or two with 8 or more, is the Odd Card and has to bluff.` },
  { q: 'How does a round work?', steps: ['Pass the phone. Each player secretly looks at their card.', 'Give clues. One lap or two, one word each. The Host picks in Advanced, and two is the default.', 'Vote. Everyone points on three. The Host taps the most-pointed-at player, or Tie.', 'The accused Odd Card gets one guess at the word.', 'Scores update and the next round starts.'] },
  { q: 'Who is the Host?', a: 'The Host holds the phone and moves the game along by tapping Next. The Host plays too. You don’t need a deck of cards.' },
  { q: 'What are clue laps?', a: 'A lap is one trip around the table, with one clue from every player. Two laps is the default. One lap makes a faster round, and the Quick Lap preset uses it. Choose Clue laps in Advanced. In Phones mode the Host chooses, and the choice shows on every phone.', k: 'lap laps one two quick short round clues' },
  { q: 'What is Deal only?', list: ['Deal only is a choice under How you play in Advanced, next to Full game. It works in Classic and Grid, on one phone or on many.', 'The app deals the word, the Odd Card and the grid (in Grid mode), and each player looks at their card.', 'Then the table screen says Play it out at the table. There are no clue turns, no vote and no score. You do those yourselves.', 'The Host taps Reveal the cards to show the Odd Card and the word to everyone. The next tap starts the next round.', 'Nothing is tracked. There are no scores, no target and no winner. Clue laps and the target are not used.'], k: 'deal only table physical no score cards just deal play it out' },
  { q: 'How do we set up a game?', steps: ['Tap New game. Setup has four steps, and you can go back to any of them.', 'On the Players step, add names. The room code and QR code are there too, so friends can join on their own phones.', 'On the Round step, pick a preset. Opening Hand is picked for you. Change preset opens the Presets page.', 'On the Seating step, pick how people play.', `On the Start step, check the summary. Advanced lets you change how you play, the mode, the clue laps (one or two, default two) and the target, from ${MIN_TARGET} to ${MAX_TARGET} points (default ${DEFAULT_TARGET}). Tap Start round.`], k: 'new game setup carousel steps' },
  { q: 'What are presets?', list: ['Opening Hand is Classic, first to 6. It is the standard game.', 'Quick Hand is Classic, first to 4.',
    'Quick Lap is Classic, first to 4, with one lap of clues.', 'The Grid is Grid mode, first to 6.', 'Long Game is Classic, first to 10.', 'Crowded Table is Classic, first to 8, for 8 to 12 players.', 'Full Grid is Grid mode, first to 10.', 'You can save your own settings from Advanced, including the clue laps and Deal only. Saved presets stay on this phone, and you can rename or delete them from the Presets page.'], k: 'preset presets saved rename delete' },
  { q: 'What is Seating?', list: ['Own phones means everyone joins on their own phone.', 'One phone means you pass this phone around the table.', 'Mixed means some play on their own phones and the rest share the Host’s phone. The Host passes the phone to each of them for their card.'], k: 'seating one phone own phones mixed pass the phone' },
  { q: 'How many Odd Cards are there?', list: [`${span(ONE)} players have 1 Odd Card.`, `${span(TWO)} players have 2 Odd Cards.`], k: 'spy spies' },
  { q: 'What are Classic and Grid modes?', list: ['Classic uses one secret word. Word Holders see the word and its category, and the Odd Card sees only the category.', 'Grid shows a 4×4 grid of 16 words from one category to everyone before the clues. The secret word is one of them. The Odd Card guesses by tapping a word on the grid.'] },
  { q: 'How does passing the phone work?', steps: ['The screen shows “Pass to” and a name. Hand the phone to that player.', 'They press and hold the card to see it. Let go and it hides again.', 'They tap Done, Pass On. The button works after one reveal.', 'The next player gets the phone. After the last player, clues begin.'], k: 'reveal hold card secret' },
  { q: 'What do the two cards look like?', a: 'Both cards look and feel the same, so nobody can tell them apart by watching.', list: ['The word card has the category and the secret word.', 'The Odd Card has the category and the words “You are the Odd Card.”'] },
  { q: 'How does Phones mode work?', a: 'Everyone plays on their own phone. The phones need an internet connection.', steps: ['Tap New game. The room code and QR code show on the Players step.', 'Everyone else taps Join a game and types the room code. Scanning the QR code also works.', 'Add anyone who shares your phone with Add a name. Seating then reads Mixed.', 'Pick a round and tap Start round once 4 or more players are in.', 'Press and hold your card to see it. Let go to hide it again. Tap Got it, and the Host taps Start clues.', 'Give clues in person. The phone shows whose turn it is, and the player taps Done when they finish.', 'Vote on your own phone. You can’t vote for yourself. The player with the most votes is accused, and a tie accuses no one.', 'The accused Odd Card guesses on their own phone. Scores and the next round show on every phone.'], k: 'room code qr join link scan phones online everyone own phone multiplayer' },
  { q: 'What if someone loses connection in Phones mode?', list: ['Reopen the join link on the same phone and you keep your place in the game.', 'If someone has gone, the Host can skip their clue with Next player, or count the votes so far with Close vote.', 'The Host can remove a player in the lobby, before the game starts.', 'The room closes after 12 hours, or when the Host taps End game in the menu.'], k: 'reconnect refresh rejoin disconnect kick end game' },
  { q: 'How do clues work?', a: 'The app picks a random starting player and a direction. The clue round has one lap or two, as set in Advanced (two by default). On each lap every player says exactly one word that hints at the secret word, then the Host taps Next player. Don’t say the secret word itself.' },
  { q: 'How does the vote work?', steps: ['After the last lap, everyone counts down “One, two, three”.', 'On three, everyone points at who they think is the Odd Card.', 'The Host taps the player with the most fingers.', 'If no one clearly has the most, the Host taps Tie.'] },
  { q: 'What happens on a tie vote?', a: 'Nobody is accused, and each Odd Card scores 2 points.' },
  { q: 'What happens when the accused player is revealed?', a: 'The app shows whether they were the Odd Card. If a Word Holder was accused, the Odd Cards win the round. An Odd Card gets one guess at the secret word.' },
  { q: 'How is a round scored?', list: ['An Odd Card who is not accused scores 2 points.', 'An accused Odd Card who guesses the word scores 1 point.', 'An accused Odd Card who guesses wrong gives every Word Holder 1 point.', 'Each Odd Card scores 2 points when a Word Holder is accused.', 'Each Odd Card scores 2 points on a tie vote.'] },
  { q: 'How do I win?', a: `Scores carry across rounds. The first player to reach the target score wins. The default is ${DEFAULT_TARGET}, and you can choose anything from ${MIN_TARGET} to ${MAX_TARGET}. If the top score is shared, play one more round until one player is alone on top.` },
  { q: 'What if the guess is close?', a: 'In Classic mode the Host decides. A fair rule is to count the exact word, and any clear variation of it, as right. In Grid mode the app checks the tapped word for you.' },
  { q: 'Can I play without internet?', a: 'Yes. The Odd Card installs like an app. After the first load it works with no signal. Phones mode still needs an internet connection.', steps: ['Open The Odd Card once while you’re online.', 'On iPhone, tap Share and then Add to Home Screen.', 'On Android, tap Install app, or find Install in the browser menu.', 'Open it from your home screen. It now loads with no signal.'], k: 'offline wifi internet install pwa home screen' },
  { q: 'Can I undo a mistake?', a: `Yes. Open the menu and tap Undo last step. You can step back up to ${MAX_UNDO} steps, even across rounds.` },
  { q: 'What if I refresh the page?', a: 'Your game saves on this device after every step, so a refresh picks up where you left off. Nothing is sent over the network.' },
  { q: 'The screen turns off during a game.', a: 'The app asks your phone to keep the screen on during a game. If it still locks, turn on Keep screen on in Settings and turn off low power mode.', k: 'wake lock sleep dim' },
  { q: 'Where are the settings?', a: 'Tap Settings on the home screen or in the menu. From there you can turn animations and vibration on or off, and keep the screen on.', k: 'animations vibration haptics motion' },
];

function highlight(text, q) {
  if (!q) return esc(text);
  const lt = text.toLowerCase(), lq = q.toLowerCase();
  let out = '', i = 0, j;
  while ((j = lt.indexOf(lq, i)) >= 0) { out += esc(text.slice(i, j)) + `<mark>${esc(text.slice(j, j + q.length))}</mark>`; i = j + q.length; }
  return out + esc(text.slice(i));
}
const bodyText = f => [f.a, ...(f.steps || []), ...(f.list || [])].filter(Boolean);
export function faqResults(q) {
  const t = q.trim().toLowerCase();
  const hits = FAQ.filter(f => !t || f.q.toLowerCase().includes(t) || bodyText(f).some(x => x.toLowerCase().includes(t)) || (f.k || '').includes(t));
  if (!hits.length) return '<p class="nomatch">No matches</p>';
  const li = arr => arr.map(x => `<li>${highlight(x, t)}</li>`).join('');
  return hits.map(f => `<details class="qa"${t ? ' open' : ''}><summary>${highlight(f.q, t)}</summary><div class="ans">${f.a ? `<p>${highlight(f.a, t)}</p>` : ''}${f.steps ? `<ol>${li(f.steps)}</ol>` : ''}${f.list ? `<ul>${li(f.list)}</ul>` : ''}</div></details>`).join('');
}
