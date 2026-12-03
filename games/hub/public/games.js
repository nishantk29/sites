// Game list for the hub. To unlock a game, flip its `visible` to true.
// art = [layer 1, layer 2, layer 3, badge] SVG markup.
window.GAMES = [
  {
    id: "mafia", cls: "mafia", visible: true, bg: "#0b0a0c",
    name: "Mafia Night",
    href: "https://mafia.hatethespurs.com",
    players: "5 or more players",
    tag: "Secret roles. One long night.",
    about: "Each player gets a secret role, dealt to phones or to a regular deck of playing cards. The Host runs the night from a console: who acts, who dies, and what the town learns at dawn.",
    count: "5+",
    fx: `<i class="knife"><svg viewBox="0 0 400 240" preserveAspectRatio="xMaxYMid meet"><g transform="translate(352 55) rotate(-128)"><path fill="#FFF4E6" d="M-5-86l9 11v70h-14v-70z" opacity=".96"/><path fill="#C9B9A4" d="M0-86l4 11v70h-5z"/><rect x="-14" y="-6" width="28" height="7" rx="3.5" fill="#F2C14E"/><rect x="-6" y="1" width="12" height="40" rx="6" fill="#3A0509"/></g></svg></i><i class="slash"></i>`,
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="310" cy="60" r="150" fill="#FFC85A" opacity=".13"/><path d="M-20 40L120-20H190L-20 120Z M-20 150L260-20H330L-20 230Z M120 260L420 60V150L240 260Z" fill="#000" opacity=".2"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMaxYMax meet"><g transform="translate(-30 -20)"><path fill="#000" opacity=".3" d="M214 112c0-14 30-22 98-16s98 2 98 16c0 62-40 104-80 100-20 0-26-34-34-34s-14 34-34 34c-40 4-48-38-48-100z"/><ellipse cx="274" cy="128" rx="20" ry="9" fill="#A3101D" transform="rotate(14 274 128)"/><ellipse cx="354" cy="128" rx="20" ry="9" fill="#A3101D" transform="rotate(-14 354 128)"/></g></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g fill="#F2C14E" transform="translate(0 -6)"><path d="M338 26l12 16-12 16-12-16z"/><path d="M372 62l8 11-8 11-8-11z" opacity=".8"/><path d="M296 18l6 8-6 8-6-8z" opacity=".7"/></g></svg>`,
      `<svg viewBox="0 0 64 64"><path fill="#7A0A14" d="M6 20c0-5 8-7 26-5 18-2 26 0 26 5 0 15-9 26-18 24-4-1-6-6-8-6s-4 5-8 6C15 46 6 35 6 20z"/><ellipse cx="21" cy="26" rx="7" ry="4" fill="#F2C14E" transform="rotate(14 21 26)"/><ellipse cx="43" cy="26" rx="7" ry="4" fill="#F2C14E" transform="rotate(-14 43 26)"/><g transform="rotate(38 32 34)"><path fill="#FFF4E6" d="M32 12l5 6v26h-10V18z"/><path fill="#B3121E" d="M27 30h10v14H27z"/><path fill="#B3121E" d="M29 44h3v7a1.5 1.5 0 01-3 0zM34.5 44h2.4v4.5a1.2 1.2 0 01-2.4 0z"/><rect x="26" y="44" width="12" height="4" rx="2" fill="#7A0A14"/><rect x="29" y="48" width="6" height="12" rx="3" fill="#3A0509"/></g></svg>`
    ]
  },
  {
    id: "quest", cls: "quest", visible: true, bg: "#17317E",
    name: "Quest Night",
    href: "https://avalon.hatethespurs.com",
    players: "5 to 10 players",
    tag: "Unmask the traitors.",
    about: "Each round a leader picks a party and the whole table votes on it. Traitors who make the party can secretly sabotage the quest. Three clean quests win it for Good, unless the Assassin then names Merlin.",
    count: "5–10",
    fx: `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><rect x="98" y="95" width="2.8" height="48" rx="1.4" fill="#FFD25A"/><circle cx="99.4" cy="94" r="2.6" fill="#FFD25A"/></svg><i class="flag"><svg viewBox="0 0 40 28"><path fill="#FFD25A" d="M0 0H40L29 14L40 28H0Z"/></svg></i>`,
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="300" cy="40" r="170" fill="#4D6CE0" opacity=".28"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><path fill="#0E1F5C" d="M0 240V190h24v-16h20v16h20v-30h24v-18h20v18h24v30h20v-14h20v14h16V240zM250 240v-60h22v-14h18v14h14v-34h26v-18h22v18h24v34h14v-14h16v14h14V240z"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g fill="#FFD25A" transform="translate(0 -4)"><path d="M344 22l5 13 13 5-13 5-5 13-5-13-13-5 13-5z"/><path d="M380 74l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" opacity=".8"/><path d="M300 12l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" opacity=".7"/></g></svg>`,
      `<svg viewBox="0 0 64 64"><g transform="rotate(42 32 32)" fill="#E9EEFF"><path d="M32 0l5 6v34H27V6z"/><rect x="20" y="40" width="24" height="5" rx="2.5" fill="#17317E"/><rect x="29" y="45" width="6" height="12" rx="3" fill="#17317E"/></g><path fill="#17317E" d="M8 46L5 20l15 12 12-18 12 18 15-12-3 26z"/><rect x="8" y="49" width="48" height="8" rx="3" fill="#17317E"/><circle cx="32" cy="38" r="3.5" fill="#FFD25A"/></svg>`
    ]
  },
  {
    id: "gilded", cls: "gilded", visible: true, bg: "#F07A22",
    name: "The Gilded Chamber",
    href: "https://gilded.hatethespurs.com",
    players: "5 to 10 players",
    tag: "Unmask the Boss.",
    about: "The Loyalists and the Syndicate fight over the Chamber. Elect a government, pass Reforms and Decrees, and use the powers each Decree unlocks. The Syndicate hides its Boss until the end.",
    count: "5–10",
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g fill="#FF9A45" opacity=".75"><path d="M200 300L-60 40 20-20z M200 300L60-40 160-60z M200 300L220-70 320-50z M200 300L360-20 460 60z M200 300L460 150V250z M200 300L-60 150V250z"/></g></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><path fill="#4A6A94" d="M352 0h48v84c-14-6-24-22-24-50-0 0 0 0-24 50z"/><path fill="#8E1B14" d="M0 240v-22h400v22z"/><path fill="#8E1B14" d="M0 218v-8h400v8z" opacity=".6"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><path fill="#8E1B14" d="M335 12l10 14-10 14-10-14z"/><path fill="#FFE2B8" d="M372 52l7 10-7 10-7-10z"/></svg>`,
      `<svg viewBox="0 0 64 64"><g stroke="#FFE2B8" stroke-width="5" stroke-linecap="round"><path d="M32 40V8M32 40L12 14M32 40L52 14M32 40L5 28M32 40L59 28"/></g><path fill="#FFE2B8" d="M16 40a16 16 0 0132 0z"/><path fill="#FFE2B8" d="M6 44h52v5H6zM10 51h44v5H10z"/><path fill="#4A6A94" d="M24 40a8 8 0 0116 0z"/></svg>`
    ]
  },
  {
    id: "brass", cls: "brass", visible: true, bg: "#1C1A17",
    name: "Brass Wallet",
    href: "https://brass.hatethespurs.com",
    players: "2 to 4 players",
    tag: "The bank for Brass: Birmingham.",
    about: "A wallet for a game of Brass: Birmingham on your own table. Each player keeps money, loans, income and VP on a phone, or the host keeps them all on one. At the end of each round it sets the next turn order and pays income.",
    count: "2–4",
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="300" cy="70" r="160" fill="#C8873A" opacity=".16"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><path fill="#0F0E0C" opacity=".55" d="M0 240V196h30v-40h16v40h24v-22l40-18v18l40-18v18l40-18v40h18V120h20v76h26v-58h14v58h30v-30h22v30h20v-50h18v50h22V240z"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g transform="translate(250 40)"><circle cx="60" cy="60" r="44" fill="#8A5A22"/><circle cx="60" cy="56" r="44" fill="#D9A441"/><circle cx="60" cy="56" r="34" fill="none" stroke="#8A5A22" stroke-width="3" stroke-dasharray="2 4"/><circle cx="22" cy="104" r="30" fill="#7A4A1A"/><circle cx="22" cy="100" r="30" fill="#C8873A"/><circle cx="22" cy="100" r="22" fill="none" stroke="#7A4A1A" stroke-width="2.5" stroke-dasharray="2 4"/></g></svg>`,
      `<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="24" fill="#8A5A22"/><circle cx="32" cy="31" r="24" fill="#D9A441"/><circle cx="32" cy="31" r="18" fill="none" stroke="#8A5A22" stroke-width="2.5" stroke-dasharray="2 3"/><path fill="#1C1A17" d="M38 22c-2-2-5-3-8-2-3 1-4 4-4 7v3h-3v4h3v5h-4v4h17v-4h-9v-5h6v-4h-6v-3c0-2 1-3 2-3 2-.5 3 0 4 1z"/></svg>`
    ]
  },
  {
    id: "aces", cls: "aces", visible: false,
    name: "Black Aces",
    href: "https://blackaces.hatethespurs.com",
    players: "5 to 14 players + a Host",
    tag: "Wolves hide in the deck.",
    about: "Werewolf for a regular deck of cards. The app tells you which cards to deal: the black Aces are the wolves, the Queen of Hearts is the Seer, the King of Hearts is the Healer. You read the night aloud from the app, it tracks who is alive and the votes, and calls the win.",
    count: "5–14",
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="318" cy="58" r="120" fill="#3D5BC2" opacity=".35"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g opacity=".5" transform="translate(70 10)"><path fill="#0C0C10" d="M300 104c-34 40-82 62-82 104 0 26 20 40 40 40 14 0 28-8 34-18-2 18-10 30-22 42h60c-12-12-20-24-22-42 6 10 20 18 34 18 20 0 40-14 40-40 0-42-48-64-82-104z"/><path fill="#0C0C10" d="M270 150l8-30 14 22zM330 150l-8-30-14 22z"/><circle cx="288" cy="170" r="5" fill="#D6283A"/><circle cx="312" cy="170" r="5" fill="#D6283A"/></g></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g fill="#E8ECF7" opacity=".6" transform="translate(150 70)"><path d="M180 30l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M226 90l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" opacity=".7"/></g></svg>`,
      `<svg viewBox="0 0 64 64"><rect x="12" y="6" width="40" height="52" rx="6" fill="#13235B"/><text x="18" y="22" font-family="Rubik,sans-serif" font-weight="900" font-size="13" fill="#E8ECF7">A</text><path fill="#E8ECF7" d="M32 22c-6 8-13 11-13 18 0 4 3 7 7 7 2 0 4-1 5-3-.5 3-2 6-4 8h10c-2-2-3.5-5-4-8 1 2 3 3 5 3 4 0 7-3 7-7 0-7-7-10-13-18z"/><circle cx="29" cy="38" r="1.6" fill="#D6283A"/><circle cx="35" cy="38" r="1.6" fill="#D6283A"/></svg>`
    ]
  },
  {
    id: "odd", cls: "odd", visible: true,
    name: "The Odd Card",
    href: "https://oddcard.hatethespurs.com",
    players: "4 to 12 players",
    tag: "Everyone knows the word but one.",
    about: "A word game for the same room. Everyone gets the secret word except the Odd Card, who only sees the category and has to bluff through a round of one-word clues. Then the table votes. Play on one phone passed around, or on everyone's own phone with a room code. The app keeps score.",
    count: "4–12",
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="300" cy="120" r="170" fill="#1FB6B0" opacity=".22"/><path d="M-20 200L120 60H170L10 240Z" fill="#000" opacity=".15"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g opacity=".38" transform="translate(70 70)"><g stroke="#E5383B" stroke-width="3"><rect x="230" y="70" width="64" height="92" rx="8" fill="#FFF7E6" transform="rotate(-24 262 200)"/><rect x="262" y="58" width="64" height="92" rx="8" fill="#FFF7E6" transform="rotate(-8 294 200)"/><rect x="330" y="62" width="64" height="92" rx="8" fill="#FFF7E6" transform="rotate(20 362 200)"/></g><rect x="296" y="40" width="64" height="92" rx="8" fill="#111114" stroke="#F5C542" stroke-width="3" transform="rotate(6 328 200)"/><path fill="#E5383B" d="M246 120l8 10-8 10-8-10z" transform="rotate(-24 262 200)"/><path fill="#F5C542" d="M318 92c-4 6-10 8-10 13 0 3 2 5 5 5 1.5 0 3-1 4-2-.4 2-1.5 4-3 6h8c-1.5-2-2.6-4-3-6 1 1 2.5 2 4 2 3 0 5-2 5-5 0-5-6-7-10-13z" transform="rotate(6 328 200)"/><ellipse cx="332" cy="38" rx="30" ry="6" fill="#111114"/><path d="M314 38c0-14 6-20 18-20s18 6 18 20z" fill="#111114"/></g></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g fill="#F5C542" opacity=".6" transform="translate(170 150)"><path d="M200 34l8 11-8 11-8-11z"/><path d="M226 92l5 7-5 7-5-7z" opacity=".75"/></g></svg>`,
      `<svg viewBox="0 0 64 64"><rect x="8" y="12" width="28" height="40" rx="5" fill="#FFF7E6" stroke="#E5383B" stroke-width="2.5" transform="rotate(-12 22 32)"/><path fill="#E5383B" d="M20 28l5 6-5 6-5-6z" transform="rotate(-12 22 32)"/><rect x="28" y="10" width="28" height="40" rx="5" fill="#111114" transform="rotate(10 42 30)"/><path fill="#F5C542" d="M42 22c-3 4-7 6-7 9 0 2 1.5 3.5 3.5 3.5 1 0 2-.5 2.7-1.3-.3 1.5-1 3-2.2 4.3h6c-1.2-1.3-1.9-2.8-2.2-4.3.7.8 1.7 1.3 2.7 1.3 2 0 3.5-1.5 3.5-3.5 0-3-4-5-7-9z" transform="rotate(10 42 30)"/></svg>`
    ]
  },
  {
    id: "lastletter", cls: "lastletter", visible: false, bg: "#F5F1EA",
    name: "Last Letter",
    href: "https://lastletter.hatethespurs.com",
    players: "2 to 8 players",
    tag: "A word chain for the car, said out loud.",
    about: "Players take turns saying a word out loud, each one starting with the letter the last word ended on. One passenger's phone is the referee: it shows the letter and the timer, and it judges each word. Every player has three lives, and the last player with lives wins.",
    count: "2–8",
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="300" cy="70" r="160" fill="#5BD6C0" opacity=".16"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><path fill="#5BD6C0" d="M236 26h36v150h70v34h-106z"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><path fill="#000" opacity=".28" d="M200 240L286 150H314L400 240Z"/><path fill="#F5F1EA" opacity=".8" d="M298 158h4l.5 10h-5zM296.5 180h7l1.5 16h-10zM293 206h14l3 20h-20z"/></svg>`,
      `<svg viewBox="0 0 64 64"><path fill="#0D3B36" d="M18 12h9v28h17v9H18z"/><path fill="#0D3B36" opacity=".5" d="M12 52h40v3H12z"/></svg>`
    ]
  },
  {
    id: "truths", cls: "truths", visible: false, bg: "#F5F1EA",
    name: "Two Truths",
    href: "https://truths.hatethespurs.com",
    players: "3 to 10 players",
    tag: "Two truths and a lie, run by one phone.",
    about: "The phone shows a prompt card, and the storyteller says three statements out loud, one of them a lie. The table asks questions, then guesses which one is the lie. Each right guesser scores a point, and the storyteller scores a point for each wrong guess.",
    count: "3–10",
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="300" cy="90" r="160" fill="#9BD67A" opacity=".18"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g opacity=".35" fill="#F0FBE8"><rect x="196" y="34" width="124" height="82" rx="22"/><path d="M212 114l-6 26 34-26z"/></g><g opacity=".7" fill="#F0FBE8"><rect x="246" y="74" width="124" height="82" rx="22"/><path d="M262 154l-6 26 34-26z"/></g><g transform="rotate(-10 345 158)"><rect x="284" y="118" width="110" height="76" rx="22" fill="#9BD67A"/><path d="M300 194l-6 26 34-26z" fill="#9BD67A"/><rect x="302" y="140" width="72" height="8" rx="4" fill="#13290B" opacity=".55"/><rect x="302" y="158" width="48" height="8" rx="4" fill="#13290B" opacity=".55"/></g></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g fill="#9BD67A" opacity=".75"><path d="M356 18l5 11 11 5-11 5-5 11-5-11-11-5 11-5z"/><path d="M382 60l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" opacity=".8"/></g></svg>`,
      `<svg viewBox="0 0 64 64"><rect x="8" y="12" width="34" height="26" rx="8" fill="#13290B"/><path d="M16 36l-4 9 12-9z" fill="#13290B"/><rect x="24" y="24" width="32" height="26" rx="8" fill="#F0FBE8"/><path d="M34 48l-3 7 10-7z" fill="#F0FBE8"/><rect x="32" y="33" width="16" height="4" rx="2" fill="#13290B"/></svg>`
    ]
  },
  {
    id: "table", cls: "table", visible: false, bg: "#F5F1EA",
    name: "Table Questions",
    href: "https://table.hatethespurs.com",
    players: "2 to 12 players",
    tag: "Conversation cards for dinner.",
    about: "One phone sits in the middle of the table and shows one question at a time. Pick Family or Friends, then a level, or Mix them all. Nobody scores or wins, and Keep saves a question you like to this phone.",
    count: "2–12",
    art: [
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="300" cy="90" r="150" fill="#F59E6C" opacity=".16"/></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><rect x="230" y="60" width="92" height="132" rx="14" fill="#F59E6C" opacity=".45" transform="rotate(-14 276 126)"/><rect x="250" y="50" width="92" height="132" rx="14" fill="#FFE9DA" opacity=".7" transform="rotate(-4 296 116)"/><g transform="rotate(8 316 116)"><rect x="270" y="50" width="92" height="132" rx="14" fill="#FFF4EC"/><path d="M302 100a14 14 0 1 1 22 11c-5 3-8 7-8 13v4" fill="none" stroke="#3B2A4A" stroke-width="8" stroke-linecap="round"/><circle cx="316" cy="144" r="4.5" fill="#3B2A4A"/></g></svg>`,
      `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g fill="#F59E6C" opacity=".8"><path d="M338 24l6 12 12 6-12 6-6 12-6-12-12-6 12-6z"/></g></svg>`,
      `<svg viewBox="0 0 64 64"><rect x="10" y="14" width="30" height="38" rx="5" fill="#3B2A4A" transform="rotate(-10 25 33)"/><rect x="20" y="12" width="30" height="38" rx="5" fill="#FFF4EC" transform="rotate(8 35 31)"/><path d="M29 22a5.5 5.5 0 1 1 7.5 5.1c-1.5.6-2.5 2-2.5 3.6V33" fill="none" stroke="#3B2A4A" stroke-width="3" stroke-linecap="round" transform="rotate(8 35 31)"/><circle cx="35" cy="40" r="2" fill="#3B2A4A" transform="rotate(8 35 31)"/></svg>`
    ]
  }
];
