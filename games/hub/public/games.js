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
    players: "5+ players", min: 5, max: null,
    situations: ["big-group", "living-room"], styles: ["secret-roles", "own-phones"],
    tag: "Find the Mafia before they take over the town.",
    about: "Every player gets a secret role, on their phone or from a regular deck of playing cards. The Host runs the night from a console: who wakes up, who dies and what the town learns at dawn.",
    alt: ["Mafia", "Werewolf", "Black Aces", "Simple", "Black Aces simple mode"],
    color: "#A3101D", ink: "#FFF4E6",
    mark: '<path d="M24 3L29 27H19Z"/><rect x="14" y="27" width="20" height="4" rx="2"/><rect x="21" y="31" width="6" height="14" rx="3"/>'
  },
  {
    id: "quest", visible: true, kind: "game",
    name: "Quest Night",
    href: "https://questnight.hatethespurs.com",
    players: "5-10 players", min: 5, max: 10,
    situations: ["big-group", "living-room"], styles: ["secret-roles", "own-phones"],
    tag: "Pick quest parties and catch the traitors.",
    about: "Each round, a leader picks a party and everyone votes on it. Any traitor in the party can secretly sabotage the quest. Three clean quests win it for Good, unless the Assassin then names Merlin. Everyone plays on their own phone.",
    alt: ["Avalon", "The Resistance"],
    color: "#17317E", ink: "#FFFFFF",
    mark: '<rect x="9" y="5" width="4" height="38" rx="2"/><path d="M13 7H38L31 16L38 25H13Z"/>'
  },
  {
    id: "gilded", visible: true, kind: "game",
    name: "The Gilded Chamber",
    href: "https://gildedchamber.hatethespurs.com",
    players: "5-10 players", min: 5, max: 10,
    situations: ["big-group", "living-room"], styles: ["secret-roles", "own-phones"],
    tag: "Pass Reforms and unmask the hidden Boss.",
    about: "Most players are Loyalists. The Syndicate hide among them, and one of them is the Boss. Vote in governments, pass Reforms or Decrees, and use the powers some Decrees give. The Loyalists win with five Reforms or by executing the Boss.",
    alt: ["Secret Hitler", "Gilded"],
    color: "#F07A22", ink: "#2A0606",
    mark: '<path d="M24 4L44 16H4Z"/><rect x="8" y="19" width="6" height="19"/><rect x="21" y="19" width="6" height="19"/><rect x="34" y="19" width="6" height="19"/><rect x="4" y="40" width="40" height="4"/>'
  },
  {
    id: "brass", visible: true, kind: "helper",
    name: "Brass Wallet",
    href: "https://brasswallet.hatethespurs.com",
    players: "2-4 players", min: 2, max: 4,
    situations: ["living-room"], styles: ["one-phone", "own-phones"],
    tag: "Keep every player's money, income and loans on a phone.",
    kicker: "Helper tool for Brass: Birmingham",
    about: "A wallet for a game of Brass: Birmingham on your own table. Each player keeps their money, loans, income and victory points on their phone, or the Host keeps everyone's on one phone. At the end of each round it sets the next turn order and pays income.",
    color: "#2A2620", ink: "#F3E9D8",
    mark: '<circle cx="18" cy="30" r="12"/><circle cx="32" cy="17" r="12" style="fill:#D9A441"/>'
  },
  {
    id: "aces", visible: false, kind: "game",
    name: "Black Aces",
    href: "https://blackaces.hatethespurs.com",
    players: "5-14 players", min: 5, max: 14,
    situations: ["big-group", "living-room"], styles: ["secret-roles"],
    tag: "Play Werewolf with a regular deck of cards.",
    about: "Werewolf for a regular deck of cards. The app tells you which cards to deal: the black Aces are the wolves, the Queen of Hearts is the Seer, the King of Hearts is the Healer. You read the night aloud from the app, it tracks who is alive and the votes, and calls the win.",
    color: "#13235B", ink: "#FFFFFF",
    mark: '<rect x="12" y="6" width="40" height="52" rx="6"/>'
  },
  {
    id: "odd", visible: true, kind: "game",
    name: "The Odd Card",
    href: "https://oddcard.hatethespurs.com",
    players: "4-12 players", min: 4, max: 12,
    situations: ["big-group", "dinner"], styles: ["one-phone", "own-phones"],
    tag: "Give one-word clues and find the Odd Card.",
    about: "Everyone sees the same secret word except the Odd Card, who only sees the category and has to bluff. Take turns giving one-word clues, then vote on who the Odd Card is. Play on one phone passed around, or on everyone's own phone with a room code. The app keeps score.",
    color: "#0E7A4B", ink: "#FFF7E6",
    mark: '<rect x="6" y="11" width="22" height="30" rx="3" opacity=".55"/><rect x="18" y="6" width="22" height="32" rx="3"/><circle cx="29" cy="15" r="2.6" style="fill:var(--c)"/>'
  },
  {
    id: "clue", visible: true, kind: "game",
    name: "Clue Board",
    href: "https://clueboard.hatethespurs.com",
    players: "2-10 players plus a Host", min: 2, max: 10,
    situations: ["big-group", "living-room"], styles: ["one-phone", "own-phones"],
    tag: "Buzz in from your phone and answer the clues.",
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
    tag: "Crack the secret code before you run out of guesses.",
    about: "A puzzle for one player. Guess the secret row of pegs. After each guess you see how many pegs are in the right place, and how many are right but in the wrong place. Pick a rank from Rookie to Mastermind, and ask for up to 3 hints if you get stuck. There's no account and no timer, and it works offline.",
    alt: ["Mastermind", "Puzzle", "Solo", "Code", "Logic"],
    color: "#E0AE52", ink: "#1B1A17",
    mark: '<circle cx="12" cy="13" r="7"/><rect x="26" y="6" width="14" height="14" rx="3" opacity=".55"/><path d="M12 28L21 43H3Z"/><circle cx="33" cy="35" r="8" opacity=".55"/><circle cx="33" cy="35" r="3" style="fill:var(--c)"/>'
  },
  {
    id: "bluff", visible: true, kind: "game",
    name: "Bluff Dice",
    href: "https://bluffdice.hatethespurs.com",
    players: "2-6 players", min: 2, max: 6,
    situations: ["dinner", "road-trip"], styles: ["one-phone", "own-phones"],
    tag: "Bid on the dice under the cups and call bluffs.",
    about: "Liar's dice for 2 to 6 players at one table. Everyone rolls 5 hidden dice, and you take turns raising a bid on how many of one face are on the table. Ones are wild. If you think a bid is too high, call it: whoever was wrong loses a die. The last player with dice wins. Pass one phone, or let the current player scan a code that shows only their dice.",
    color: "#E0AE52", ink: "#1B1410",
    mark: '<rect x="7" y="7" width="34" height="34" rx="7"/><g style="fill:var(--c)"><circle cx="17" cy="17" r="3"/><circle cx="24" cy="24" r="3"/><circle cx="31" cy="31" r="3"/></g>'
  },
  {
    id: "lastletter", visible: true, kind: "game",
    name: "Last Letter",
    href: "https://lastletter.hatethespurs.com",
    players: "2-8 players", min: 2, max: 8,
    situations: ["road-trip"], styles: ["one-phone", "own-phones", "no-setup"],
    tag: "Say a word starting with the last word's final letter.",
    about: "A word game for the car. Take turns saying a word out loud that fits the category and starts with the last letter of the word before. One passenger holds the phone and is the referee: the phone shows the letter and the timer, and the referee judges each word. Everyone starts with three lives, and the last player with a life left wins. Or play in a room, each on your own phone: type your words and the phone keeps the clock.",
    color: "#5BD6C0", ink: "#0B2A26",
    mark: '<path d="M6 8H42V32H22L12 41V32H6Z"/>'
  },
  {
    id: "truths", visible: true, kind: "game",
    name: "Two Truths",
    href: "https://twotruths.hatethespurs.com",
    players: "3-10 players", min: 3, max: 10,
    situations: ["dinner", "big-group"], styles: ["one-phone", "own-phones", "no-setup"],
    tag: "Tell two truths and a lie, then spot the lie.",
    about: "One phone shows a prompt card, and the storyteller says three things out loud. One of them is a lie. Everyone asks questions, then guesses which one is the lie. Each right guess scores a point, and the storyteller scores a point for each wrong guess. Or play in a room on everyone's own phone and vote in secret.",
    color: "#9BD67A", ink: "#13290B",
    mark: '<rect x="4" y="6" width="26" height="18" rx="5"/><rect x="18" y="24" width="26" height="18" rx="5" opacity=".55"/>'
  },
  {
    id: "table", visible: true, kind: "game",
    name: "Table Questions",
    href: "https://tablequestions.hatethespurs.com",
    players: "2-12 players", min: 2, max: 12,
    situations: ["dinner", "big-group"], styles: ["one-phone", "own-phones", "no-setup"],
    tag: "Take turns answering conversation cards at dinner.",
    about: "One phone sits in the middle of the table and shows one question at a time. Pick Family or Friends, then a level, or Mix to use every level. Nobody scores or wins. Tap the Keep button to save a question you like on that phone. Or open a room so everyone reads the questions on their own phone.",
    color: "#F59E6C", ink: "#2A1606",
    mark: '<rect x="11" y="6" width="24" height="34" rx="4" opacity=".55"/><rect x="19" y="10" width="24" height="34" rx="4"/><circle cx="31" cy="26" r="2.6" style="fill:var(--c)"/>'
  },
  {
    id: "imposter", visible: true, kind: "game",
    name: "Imposter Night",
    href: "https://imposternight.hatethespurs.com",
    players: "4-10 players", min: 4, max: 10,
    situations: ["big-group", "living-room"], styles: ["secret-roles", "one-phone", "own-phones"],
    tag: "Draw one picture together and vote out the imposter.",
    about: "Everyone gets the same secret word except one imposter, who only sees the category. Take turns adding one line or sticker to a shared drawing, then vote on who was faking it. A caught imposter can still win by guessing the word. Pass one phone around, or use your own phones with a room code.",
    alt: ["Drawing", "Draw", "Sketch", "Fake Artist", "Imposter"],
    color: "#F0488C", ink: "#2A0615",
    mark: '<rect x="6" y="8" width="36" height="32" rx="3" opacity=".55"/><path d="M11 32C16 16 22 36 28 22S35 15 38 13" style="fill:none;stroke:var(--c);stroke-width:4;stroke-linecap:round"/><circle cx="34" cy="33" r="5"/>'
  },
  {
    id: "propertydeal", visible: false, kind: "game",
    name: "Property Deal",
    href: "https://propertydeal.hatethespurs.com",
    players: "2 to 5", min: 2, max: 5,
    situations: ["group", "solo"], styles: ["one-phone", "no-setup"],
    tag: "Collect three full sets of colour before anyone else.",
    about: "A card game of plots, rent and takeovers. Pass one phone, or play the computer. Original rules and cards.",
    color: "#F2C14E", ink: "#111113",
    mark: '<rect x="6" y="6" width="36" height="36" rx="3" opacity=".55"/><rect x="12" y="12" width="10" height="14" rx="2" style="fill:var(--c)"/><rect x="26" y="22" width="10" height="14" rx="2" style="fill:var(--c)"/>'
  },
  {
    id: "eightswild", visible: false, kind: "game",
    name: "Eights Wild",
    href: "https://eightswild.hatethespurs.com",
    players: "2 to 6", min: 2, max: 6,
    situations: ["group", "solo"], styles: ["one-phone", "no-setup"],
    tag: "Match the suit or the rank. Eights are wild.",
    about: "A shedding card game for two to six. Pass one phone, or play the computer. Original rules.",
    color: "#F2C14E", ink: "#111113",
    mark: '<rect x="6" y="6" width="36" height="36" rx="3" opacity=".55"/><text x="24" y="33" text-anchor="middle" font-size="22" font-weight="700" style="fill:var(--c)">8</text>'
  },
  {
    id: "whodunit", visible: false, kind: "game",
    name: "Whodunit grid",
    href: "https://whodunit.hatethespurs.com",
    players: "Solo", min: 1, max: 1,
    situations: ["solo"], styles: ["one-phone", "no-setup"],
    tag: "Place the suspects in the mansion. Every clue must hold.",
    about: "A five by five mansion plan and five suspects. Solve the logic grid from the clues. A daily puzzle and unlimited practice.",
    color: "#E8B04B", ink: "#111113",
    mark: '<rect x="6" y="6" width="36" height="36" rx="3" opacity=".55"/><path d="M14 14h8v8h-8zM26 14h8v8h-8zM14 26h8v8h-8z" style="fill:none;stroke:var(--c);stroke-width:3"/><circle cx="30" cy="30" r="4" style="fill:var(--c)"/>'
  },
  {
    id: "wordladder", visible: false, kind: "game",
    name: "Word ladder",
    href: "https://wordladder.hatethespurs.com",
    players: "Solo", min: 1, max: 1,
    situations: ["solo"], styles: ["one-phone", "no-setup"],
    tag: "Change one letter at a time, from one word to another.",
    about: "Climb from one four-letter word to another, one letter at a time. A daily ladder and unlimited practice.",
    color: "#7FD1AE", ink: "#111113",
    mark: '<rect x="6" y="6" width="36" height="36" rx="3" opacity=".55"/><path d="M12 38V30h8v-8h8v-8h8" style="fill:none;stroke:var(--c);stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/>'
  },
  {
    id: "numberpath", visible: false, kind: "game",
    name: "Number path",
    href: "https://numberpath.hatethespurs.com",
    players: "Solo", min: 1, max: 1,
    situations: ["solo"], styles: ["one-phone", "no-setup"],
    tag: "Draw one path through every number, in order.",
    about: "Draw one path from 1 to the last number, visiting every cell once. A daily puzzle and unlimited practice.",
    color: "#F2C14E", ink: "#111113",
    mark: '<rect x="6" y="6" width="36" height="36" rx="3" opacity=".55"/><path d="M12 36V12h24v24H24V24" style="fill:none;stroke:var(--c);stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/><circle cx="12" cy="36" r="3"/>'
  },
  {
    id: "rare", visible: false, kind: "game",
    name: "Rare answer",
    href: "https://rareanswer.hatethespurs.com",
    players: "2-12 players", min: 2, max: 12,
    situations: ["big-group", "dinner"], styles: ["own-phones"],
    tag: "Seven prompts. Say something few others would.",
    about: "Name a thing that few others would say. Each prompt gets one answer; answers that match another player's score nothing, and unique ones score more the rarer they are.",
    color: "#4A9FE0", ink: "#111113",
    mark: '<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="6" style="fill:var(--c)"/>'
  }
];
