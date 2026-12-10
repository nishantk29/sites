// Game list for the hub: the single source of truth. To unlock a game, flip its `visible` to true, then run
// `node scripts/prerender-games.mjs` (see README). Hidden games never reach the page.
// kind: "game" (on the games shelf, filters and Pick) or "helper" (on the helper shelf only, never filtered or picked).
// kicker: an optional short line shown on a helper box. min/max: players the game runs with (max null = no upper limit). situations and styles feed the filters
// (ids from public/shelf.js). color/ink: the box fill and its text. mark: flat SVG paths drawn on a 48x48 grid.
window.GAMES = [
  {
    id: "mafia", visible: true, kind: "game",
    name: "Mafia Night",
    href: "https://mafianight.hatethespurs.com",
    players: "5 or more players", min: 5, max: null,
    situations: ["big-group", "living-room"], styles: ["secret-roles"],
    tag: "A secret-role game: find the Mafia hiding among you.",
    about: "Every player gets a secret role, on their phone or from a regular deck of playing cards. The Host runs the night from a console: who wakes up, who dies and what the town learns at dawn.",
    alt: ["Mafia", "Werewolf", "Black Aces", "Simple", "Black Aces simple mode"],
    color: "#A3101D", ink: "#FFF4E6",
    mark: '<path d="M24 3L29 27H19Z"/><rect x="14" y="27" width="20" height="4" rx="2"/><rect x="21" y="31" width="6" height="14" rx="3"/>'
  },
  {
    id: "quest", visible: true, kind: "game",
    name: "Quest Night",
    href: "https://questnight.hatethespurs.com",
    players: "5 to 10 players", min: 5, max: 10,
    situations: ["big-group", "living-room"], styles: ["secret-roles"],
    tag: "Find the traitors who sabotage your quests.",
    about: "Each round, a leader picks a party and everyone votes on it. Any traitor in the party can secretly sabotage the quest. Three clean quests win it for Good, unless the Assassin then names Merlin. Everyone plays on their own phone.",
    alt: ["Avalon", "The Resistance"],
    color: "#17317E", ink: "#FFFFFF",
    mark: '<rect x="9" y="5" width="4" height="38" rx="2"/><path d="M13 7H38L31 16L38 25H13Z"/>'
  },
  {
    id: "gilded", visible: true, kind: "game",
    name: "The Gilded Chamber",
    href: "https://gildedchamber.hatethespurs.com",
    players: "5 to 10 players", min: 5, max: 10,
    situations: ["big-group", "living-room"], styles: ["secret-roles"],
    tag: "Pass policies and find the hidden Boss.",
    about: "Most players are Loyalists. The Syndicate hide among them, and one of them is the Boss. Vote in governments, pass Reforms or Decrees, and use the powers some Decrees give. The Loyalists win with five Reforms or by executing the Boss.",
    alt: ["Secret Hitler", "Gilded"],
    color: "#F07A22", ink: "#2A0606",
    mark: '<path d="M24 4L44 16H4Z"/><rect x="8" y="19" width="6" height="19"/><rect x="21" y="19" width="6" height="19"/><rect x="34" y="19" width="6" height="19"/><rect x="4" y="40" width="40" height="4"/>'
  },
  {
    id: "brass", visible: true, kind: "helper",
    name: "Brass Wallet",
    href: "https://brasswallet.hatethespurs.com",
    players: "2 to 4 players", min: 2, max: 4,
    situations: ["living-room"], styles: ["one-phone", "own-phones"],
    tag: "Replaces the paper money and score tracking.",
    kicker: "Helper tool for Brass: Birmingham",
    about: "A wallet for a game of Brass: Birmingham on your own table. Each player keeps their money, loans, income and victory points on their phone, or the host keeps everyone's on one phone. At the end of each round it sets the next turn order and pays income.",
    color: "#2A2620", ink: "#F3E9D8",
    mark: '<circle cx="18" cy="30" r="12"/><circle cx="32" cy="17" r="12" style="fill:#D9A441"/>'
  },
  {
    id: "aces", visible: false, kind: "game",
    name: "Black Aces",
    href: "https://blackaces.hatethespurs.com",
    players: "5 to 14 players + a Host", min: 5, max: 14,
    situations: ["big-group", "living-room"], styles: ["secret-roles"],
    tag: "Werewolf with a regular deck of playing cards.",
    about: "Werewolf for a regular deck of cards. The app tells you which cards to deal: the black Aces are the wolves, the Queen of Hearts is the Seer, the King of Hearts is the Healer. You read the night aloud from the app, it tracks who is alive and the votes, and calls the win.",
    color: "#13235B", ink: "#FFFFFF",
    mark: '<rect x="12" y="6" width="40" height="52" rx="6"/>'
  },
  {
    id: "odd", visible: true, kind: "game",
    name: "The Odd Card",
    href: "https://oddcard.hatethespurs.com",
    players: "4 to 12 players", min: 4, max: 12,
    situations: ["big-group", "dinner"], styles: ["one-phone", "own-phones"],
    tag: "Give one-word clues and spot who's bluffing.",
    about: "Everyone sees the same secret word except the Odd Card, who only sees the category and has to bluff. Take turns giving one-word clues, then vote on who the Odd Card is. Play on one phone passed around, or on everyone's own phone with a room code. The app keeps score.",
    color: "#0E7A4B", ink: "#FFF7E6",
    mark: '<rect x="6" y="11" width="22" height="30" rx="3" opacity=".55"/><rect x="18" y="6" width="22" height="32" rx="3"/><circle cx="29" cy="15" r="2.6" style="fill:var(--c)"/>'
  },
  {
    id: "clue", visible: true, kind: "game",
    name: "Clue Board",
    href: "https://clueboard.hatethespurs.com",
    players: "2 to 10 players + a Host", min: 2, max: 10,
    situations: ["big-group", "living-room"], styles: ["one-phone", "own-phones"],
    tag: "Buzz in from your phone to answer trivia clues.",
    about: "A trivia game with a board of six categories and five clues each. Pick a clue, buzz in on your phone, and the Host judges your answer. There are wager clues, a second round worth double and a final clue with secret wagers. Play alone or in teams, with a room code or on one phone, and put the board on a TV if you like.",
    alt: ["Trivia", "Quiz", "Quiz show", "Trivia board", "Buzzer"],
    color: "#6B3FA0", ink: "#FFFFFF",
    mark: '<rect x="4" y="6" width="12" height="10" rx="2"/><rect x="18" y="6" width="12" height="10" rx="2"/><rect x="32" y="6" width="12" height="10" rx="2"/><rect x="4" y="19" width="12" height="10" rx="2" opacity=".55"/><rect x="18" y="19" width="12" height="10" rx="2"/><rect x="32" y="19" width="12" height="10" rx="2" opacity=".55"/><rect x="4" y="32" width="12" height="10" rx="2"/><rect x="18" y="32" width="12" height="10" rx="2" opacity=".55"/><rect x="32" y="32" width="12" height="10" rx="2"/>'
  },
  {
    id: "breaker", visible: true, kind: "game",
    name: "Code Breaker",
    href: "https://codebreaker.hatethespurs.com",
    players: "1 player", min: 1, max: 1,
    situations: ["living-room", "road-trip"], styles: ["one-phone", "no-setup"],
    tag: "Work out the secret code before your guesses run out.",
    about: "A puzzle for one player. Guess the secret row of pegs. After each guess you see how many pegs are in the right place, and how many are right but in the wrong place. Pick a rank from Rookie to Mastermind, and ask for up to 3 hints if you get stuck. There's no account and no timer, and it works offline.",
    alt: ["Mastermind", "Puzzle", "Solo", "Code", "Logic"],
    color: "#E0AE52", ink: "#1B1A17",
    mark: '<circle cx="12" cy="13" r="7"/><rect x="26" y="6" width="14" height="14" rx="3" opacity=".55"/><path d="M12 28L21 43H3Z"/><circle cx="33" cy="35" r="8" opacity=".55"/><circle cx="33" cy="35" r="3" style="fill:var(--c)"/>'
  },
  {
    id: "bluff", visible: true, kind: "game",
    name: "Bluff Dice",
    href: "https://bluffdice.hatethespurs.com",
    players: "2 to 4 players", min: 2, max: 4,
    situations: ["dinner", "road-trip"], styles: ["one-phone", "own-phones"],
    tag: "Bid on everyone's hidden dice and call out bluffs.",
    about: "Liar's dice for 2 to 4 players at one table. Everyone rolls 5 hidden dice, and you take turns raising a bid on how many of one face are on the table. Ones are wild. If you think a bid is too high, call it: whoever was wrong loses a die. The last player with dice wins. Pass one phone, or let the current player scan a code that shows only their dice.",
    color: "#E0AE52", ink: "#1B1410",
    mark: '<rect x="7" y="7" width="34" height="34" rx="7"/><g style="fill:var(--c)"><circle cx="17" cy="17" r="3"/><circle cx="24" cy="24" r="3"/><circle cx="31" cy="31" r="3"/></g>'
  },
  {
    id: "lastletter", visible: true, kind: "game",
    name: "Last Letter",
    href: "https://lastletter.hatethespurs.com",
    players: "2 to 8 players", min: 2, max: 8,
    situations: ["road-trip"], styles: ["one-phone", "no-setup"],
    tag: "Each word starts with the last letter of the one before.",
    about: "A word game for the car. Take turns saying a word out loud that fits the category and starts with the last letter of the word before. One passenger holds the phone and is the referee: the phone shows the letter and the timer, and the referee judges each word. Everyone starts with three lives, and the last player with a life left wins.",
    color: "#5BD6C0", ink: "#0B2A26",
    mark: '<path d="M6 8H42V32H22L12 41V32H6Z"/>'
  },
  {
    id: "truths", visible: true, kind: "game",
    name: "Two Truths",
    href: "https://twotruths.hatethespurs.com",
    players: "3 to 10 players", min: 3, max: 10,
    situations: ["dinner", "big-group"], styles: ["one-phone", "no-setup"],
    tag: "Say two truths and a lie. Everyone guesses the lie.",
    about: "One phone shows a prompt card, and the storyteller says three things out loud. One of them is a lie. Everyone asks questions, then guesses which one is the lie. Each right guess scores a point, and the storyteller scores a point for each wrong guess.",
    color: "#9BD67A", ink: "#13290B",
    mark: '<rect x="4" y="6" width="26" height="18" rx="5"/><rect x="18" y="24" width="26" height="18" rx="5" opacity=".55"/>'
  },
  {
    id: "table", visible: true, kind: "game",
    name: "Table Questions",
    href: "https://tablequestions.hatethespurs.com",
    players: "2 to 12 players", min: 2, max: 12,
    situations: ["dinner", "big-group"], styles: ["one-phone", "no-setup"],
    tag: "Take turns answering questions around the table.",
    about: "One phone sits in the middle of the table and shows one question at a time. Pick Family or Friends, then a level, or Mix to use every level. Nobody scores or wins. Tap the Keep button to save a question you like on that phone.",
    color: "#F59E6C", ink: "#2A1606",
    mark: '<rect x="11" y="6" width="24" height="34" rx="4" opacity=".55"/><rect x="19" y="10" width="24" height="34" rx="4"/><circle cx="31" cy="26" r="2.6" style="fill:var(--c)"/>'
  },
  {
    id: "oddout", visible: true, kind: "game",
    name: "Odd One Out",
    href: "https://oddoneout.hatethespurs.com",
    players: "2 to 12 players", min: 2, max: 12,
    situations: ["big-group", "dinner"], styles: ["one-phone", "own-phones"],
    tag: "Four items. One doesn't belong. Argue why.",
    about: "A fast quiz for the same room. Each round shows four items and one doesn't belong. Race to tap the odd one, then the table argues why. You score for speed and for the reason the table likes best. Play ten rounds on one phone passed around, or on everyone's own phone with a room code.",
    alt: ["Quiz", "Odd one out", "Which one doesn't belong", "Trivia", "Logic"],
    color: "#0A6E9C", ink: "#FFFFFF",
    mark: '<rect x="5" y="5" width="16" height="16" rx="3" opacity=".55"/><rect x="27" y="5" width="16" height="16" rx="3" opacity=".55"/><rect x="5" y="27" width="16" height="16" rx="3" opacity=".55"/><rect x="27" y="27" width="16" height="16" rx="3" transform="rotate(14 35 35)"/>'
    },
    {
    id: "imposter", visible: true, kind: "game",
    name: "Imposter Night",
    href: "https://imposternight.hatethespurs.com",
    players: "4 to 10 players", min: 4, max: 10,
    situations: ["big-group", "living-room"], styles: ["secret-roles", "one-phone", "own-phones"],
    tag: "Draw together and catch the player who's faking it.",
    about: "Everyone gets the same secret word except one imposter, who only sees the category. Take turns adding one line or sticker to a shared drawing, then vote on who was faking it. A caught imposter can still win by guessing the word. Pass one phone around, or use your own phones with a room code.",
    alt: ["Drawing", "Draw", "Sketch", "Fake Artist", "Imposter"],
    color: "#F0488C", ink: "#2A0615",
    mark: '<rect x="6" y="8" width="36" height="32" rx="3" opacity=".55"/><path d="M11 32C16 16 22 36 28 22S35 15 38 13" style="fill:none;stroke:var(--c);stroke-width:4;stroke-linecap:round"/><circle cx="34" cy="33" r="5"/>'
  }
];
