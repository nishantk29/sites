// Writes index.html from the facts below, so every line on the page sits beside its source.
import { readFileSync, writeFileSync } from 'node:fs';

const years = [
  [2000, 'The PlayStation 2 reaches the US and Europe. It plays DVDs too, so it was many homes’ first DVD player.', 'PlayStation', 'https://www.playstation.com/en-us/playstation-history/2000-ps2-psp'],
  [2001, 'Wikipedia starts in January. In October Apple shows the first iPod.', 'Poynter', 'https://www.poynter.org/archive/2004/new-media-timeline-2001'],
  [2002, 'Twelve European countries switch to euro notes and coins.', 'BBC News', 'http://news.bbc.co.uk/2/hi/business/1736691.stm'],
  [2003, 'Skype launches, and calling another country over the internet starts to feel normal.', 'Pew Research', 'https://www.pewresearch.org/internet/2014/03/11/world-wide-web-timeline'],
  [2004, 'Facebook starts, flip phones get thin, Arsenal go unbeaten.', 'Meta', 'https://about.meta.com/company-info'],
  [2005, 'The first YouTube video goes up: 19 seconds at a zoo.', 'PCWorld', 'https://www.pcworld.com/article/496205/20_events_that_changed_the_internet-2.html'],
  [2006, 'The first tweet is sent: “just setting up my twttr”.', 'PCWorld', 'https://www.pcworld.com/article/496205/20_events_that_changed_the_internet-2.html'],
  [2007, 'Apple shows the first iPhone, a phone that is mostly screen.', 'Pew Research', 'https://www.pewresearch.org/internet/2014/03/11/world-wide-web-timeline'],
  [2008, 'The App Store opens, and phones gain new tricks weekly.', 'Computer Hope', 'http://www.computerhope.com/history/2008.htm'],
  [2009, 'The first block of Bitcoin is made.', 'Blockchain.com', 'https://www.blockchain.com/en/explorer/blocks/btc/0'],
  [2010, 'Instagram launches, with 25,000 sign-ups on the first day.', 'Instagram', 'https://about.instagram.com/blog/announcements/instagram-launches'],
  [2011, 'Snapchat arrives: photos that disappear after you see them.', 'PCMag', 'https://au.pcmag.com/gallery/64554/the-most-iconic-tech-innovations-of-the-2010s?p=1'],
  [2012, '“Gangnam Style” becomes the first video watched a billion times.', 'Guinness World Records', 'https://www.guinnessworldrecords.com/world-records/107048-first-video-to-receive-one-billion-views'],
  [2013, 'Vine launches, and people learn to tell a joke in six seconds.', 'Colorado State University', 'https://social.colostate.edu/trends/how-social-media-has-changed-in-the-last-10-years'],
  [2014, 'The Ice Bucket Challenge raises more than $115 million for ALS research.', 'AARP', 'https://www.aarp.org/politics-society/history/info-2019/news-culture-moments-of-decade.html'],
  [2015, 'A photo of a dress splits the internet: blue and black, or white and gold?', 'AARP', 'https://www.aarp.org/politics-society/history/info-2019/news-culture-moments-of-decade.html'],
  [2016, 'Pokémon Go sends people walking around their towns with their phones up.', 'PCMag', 'https://au.pcmag.com/gallery/64554/the-most-iconic-tech-innovations-of-the-2010s?p=1'],
  [2017, 'Fortnite arrives and soon fills school playgrounds with its dances.', 'PCMag', 'https://au.pcmag.com/gallery/64554/the-most-iconic-tech-innovations-of-the-2010s?p=1'],
  [2018, 'Europe’s new data protection law applies, and inboxes fill with privacy emails.', 'EUR-Lex', 'https://eur-lex.europa.eu/content/news/general-data-protection-regulation-GDPR-applies-from-25-May-2018.html'],
  [2019, 'Astronomers release the first picture of a black hole.', 'ESO', 'https://www.eso.org/public/news/eso1907/'],
];

const eras = [
  ['Dial-up years', 2000, 2003, 'The internet lived on one computer, in one room. You went to it, waited for it to connect, and logged off so someone could use the phone.'],
  ['Gloss years', 2004, 2009, 'Phones got cameras, colour screens and ringtones. People started putting their own lives online, first in blogs and then on profiles.'],
  ['Flat years', 2010, 2019, 'The phone became the computer. Apps replaced websites for many people, and screens traded shine for plain blocks of colour.'],
];

// month (0 = the whole year), date label, kind, title, what happened and why it mattered, source
const m = 'https://';
const events = [
  [2, '4 February', 'online', 'Facebook goes live', 'Mark Zuckerberg and friends launch Thefacebook for Harvard students. Putting your real name and photo online went from odd to expected.', 'Meta', m + 'about.meta.com/company-info'],
  [4, '1 April', 'online', 'Gmail is announced', 'Google offers about 1 GB of free email, so much that some people took it for an April Fool. You could stop deleting old mail.', 'Google', 'http://googlepress.blogspot.com/2004/04/google-gets-message-launches-gmail.html'],
  [4, '20 April to 10 May', 'news', 'India votes on machines', 'For the first time every seat in a national election is voted electronically, on about 1.075 million machines.', 'Election Commission of India', m + 'old.eci.gov.in/voter/history-of-evm'],
  [5, '1 May', 'news', 'The EU gains ten countries', 'Poland, Hungary, the Czech Republic, Malta, Cyprus and five others join, the largest single expansion.', 'UEFA’s 2004 summary', m + 'www.uefa.com/uefaeuro/history/news/0253-0d7ce4fdd385-8c4722246a9f-1000--2004-at-a-glance'],
  [5, '6 May', 'screen', 'Friends ends', 'About 52.5 million people in the US watch the last episode. Later that month 8.6 million in Britain watched it on Channel 4, a record for the show.', 'New York Times', m + 'www.nytimes.com/2004/05/08/arts/friends-finale-s-audience-is-the-fourth-biggest-ever.html', 'BBC News', 'http://news.bbc.co.uk/2/hi/entertainment/3757901.stm'],
  [5, 'May', 'style', 'Yellow wristbands', 'Livestrong’s rubber band starts a craze for charity wristbands. Children stacked several up one arm.', 'London Museum', m + 'www.londonmuseum.org.uk/collections/london-stories/why-were-charity-wristbands-popular-noughties'],
  [5, '15 May', 'sport', 'Arsenal finish unbeaten', 'Played 38, won 26, drawn 12, lost\u00a00. No English side had gone a league season unbeaten since Preston in 1889.', 'Premier League', m + 'www.premierleague.com/en/news/59016'],
  [5, '19 May', 'screen', 'Shrek 2', 'It becomes the year’s biggest film, taking about $929 million worldwide, ahead of Harry Potter and Spider-Man 2.', 'Box Office Mojo', m + 'www.boxofficemojo.com/year/world/2004'],
  [5, 'May', 'music', 'Ringtones get their own chart', 'Buying a few seconds of a song for your phone became big enough in Britain to be counted like record sales.', 'BBC News', 'http://news.bbc.co.uk/2/hi/entertainment/3763261.stm'],
  [7, '4 July', 'sport', 'Greece win Euro 2004', 'Outsiders at 80 to 1, they beat the hosts Portugal 1–0 in the Lisbon final.', 'UEFA', m + 'www.uefa.com/uefaeuro/history/news/025a-0ebef0f75f67-835dd959282d-1000--euro-2004-all-you-need-to-know'],
  [7, '27 July', 'phone', 'Motorola shows the RAZR', 'A metal flip phone 13.9 mm thick. Phones became something you chose for how they looked.', 'Android Authority', m + 'www.androidauthority.com/motorolarazr-v3-888664'],
  [8, '17 August', 'sport', 'The UAE’s first Olympic medal', 'At the Athens Games, Sheikh Ahmed Al Maktoum wins gold in double trap shooting.', 'The National', m + 'www.thenationalnews.com/uae/heritage/significant-dates-in-uae-history-1.357047'],
  [9, '21 September', 'news', 'Dubai starts its tallest tower', 'Work begins on what opens in 2010 as Burj Khalifa. Sources differ on the start date; this is the one Guinness gives.', 'Guinness World Records', m + 'www.guinnessworldrecords.com/records/hall-of-fame/burj-khalifa-tallest-building-in-the-world'],
  [10, '26 October', 'games', 'GTA: San Andreas', 'A whole state to drive around on a PlayStation 2, set in an invented version of 1990s California and Nevada.', 'Computer Hope', m + 'www.computerhope.com/history/2004.htm'],
  [11, '2 November', 'news', 'Sheikh Zayed dies', 'The founding President of the UAE had led the country since the seven emirates united.', 'UAE Founder’s Office', m + 'www.thefoundersoffice.gov.ae/en/about-the-founder'],
  [11, '9 November', 'online', 'Firefox 1.0', 'A free browser with tabs and pop-up blocking gives people a real choice besides Internet Explorer.', 'Mozilla', 'http://www.mozilla.org/press/mozilla-2004-11-09.html'],
  [11, '12 November', 'screen', 'Veer-Zaara opens', 'Yash Chopra’s love story across the India and Pakistan border is the year’s top Hindi film worldwide by Box Office India’s count.', 'Box Office India', m + 'boxofficeindia.com/years.php?year=2004&pageId=16'],
  [11, '21 November', 'games', 'Nintendo DS', 'A handheld with two screens, one you could touch with a pen, three years before the iPhone.', 'GamesIndustry.biz', m + 'www.gamesindustry.biz/nintendo-ds-launches-on-nov-21-in-north-america-at-14999'],
  [11, '23 November', 'games', 'World of Warcraft', 'Millions would come to pay monthly to live part of their lives with strangers in an online world.', 'Blizzard', m + 'web.archive.org/web/20041110022959/http://www.blizzard.com/press/040411-street-date.shtml'],
  [12, 'December', 'music', 'Band Aid 20', 'A new recording of “Do They Know It’s Christmas?” sells over a million and tops Britain’s year, ahead of hits by Eamon, DJ Casper, Eric Prydz and Usher.', 'ChartsPlus year-end list', m + 'www.ukchartsplus.co.uk/ChartsPlusYE2004.pdf'],
  [12, 'December', 'online', '“Blog” is the word of the year', 'It was the word people looked up most in Merriam-Webster’s online dictionary.', 'BBC News', 'http://news.bbc.co.uk/1/hi/technology/4059291.stm'],
  [12, '26 December', 'news', 'The Indian Ocean tsunami', 'A magnitude 9.1 earthquake off Sumatra sends waves across the ocean. About 228,000 people die.', 'Britannica', m + 'www.britannica.com/event/Indian-Ocean-tsunami-of-2004'],
  [12, 'All year', 'phone', '26 billion texts', 'That is how many Britain sent in 2004, about 78 million a day by December. Short spellings saved keypresses and characters.', 'BBC News', 'http://news.bbc.co.uk/1/hi/technology/4194191.stm'],
];
const kinds = [['all', 'Everything'], ['online', 'Internet'], ['phone', 'Phones'], ['games', 'Games'], ['screen', 'Film and TV'], ['music', 'Music'], ['sport', 'Sport'], ['style', 'Style'], ['news', 'News']];
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Small drawings, ours, beside a few moments.
const art = {
  'Yellow wristbands': '<ellipse cx="46" cy="46" rx="36" ry="24" fill="none" stroke="#f5c400" stroke-width="15" transform="rotate(-18 46 46)"/>',
  'Arsenal finish unbeaten': '<circle cx="46" cy="46" r="38" fill="#fff" stroke="#131a2b" stroke-width="4"/><path d="M46 30l15 11-6 18H37l-6-18z" fill="#c3102f"/><path d="M46 30V9M61 41l20-7M55 59l13 18M37 59L24 77M31 41l-20-7" stroke="#131a2b" stroke-width="4"/>',
  'Band Aid 20': '<circle cx="46" cy="46" r="40" fill="#aeb9d4"/><path d="M46 46L14 22A40 40 0 0 1 40 6z" fill="#b7f34b"/><path d="M46 46l32 24a40 40 0 0 1-26 16z" fill="#ff6a55"/><circle cx="46" cy="46" r="13" fill="#f4f6fb"/><circle cx="46" cy="46" r="6" fill="#131a2b"/>',
  'Gmail is announced': '<rect x="8" y="22" width="76" height="50" rx="6" fill="#1c46b8"/><path d="M12 27l34 27 34-27" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>',
};
const link = (name, url) => `<a href="${url}" rel="noopener" target="_blank">${name}</a>`;
const yearList = eras.map(([name, from, to, why], i) => `
    <section class="era" data-era="${i}">
      <div class="era-head"><h3>${name}</h3><p class="span">${from} to ${to}</p><p>${why}</p></div>
      <ol>${years.filter(([y]) => y >= from && y <= to).map(([y, text, s, u]) => `
        <li id="y${y}" data-year="${y}"><b>${y}</b><p>${text} <span class="src">${link(s, u)}</span>${y === 2004 ? ' <a class="open" href="#2004">Open 2004</a>' : ''}</p></li>`).join('')}
      </ol>
    </section>`).join('');

const timeline = months.map((name, i) => {
  const list = events.filter(([month]) => month === i + 1);
  if (!list.length) return '';
  return `
    <section class="month">
      <h3>${name}</h3>
      <div>${list.map(([, date, kind, title, text, s, u, s2, u2]) => `
        <article data-kind="${kind}">
          <p class="date">${date}<span>${kinds.find(([k]) => k === kind)[1]}</span></p>
          ${art[title] ? `<svg class="art" viewBox="0 0 92 92" aria-hidden="true">${art[title]}</svg>` : ''}
          <h4>${title}</h4>
          <p>${text}</p>
          <p class="src">${link(s, u)}${s2 ? ', ' + link(s2, u2) : ''}</p>
        </article>`).join('')}
      </div>
    </section>`;
}).join('');

const keys = [['1', '.,?'], ['2', 'abc'], ['3', 'def'], ['4', 'ghi'], ['5', 'jkl'], ['6', 'mno'], ['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz'], ['*', ''], ['0', 'space'], ['#', 'ABC']];

const phone = `    <div class="phone js" data-open="false">
      <div class="lid">
        <div class="lcd" id="lcd" aria-live="polite"></div>
        <p class="cover" aria-hidden="true">12:00<span>Sat 1 May</span></p>
      </div>
      <button type="button" class="primary" id="flip">Open the phone</button>
      <div class="pad">
        <div class="soft"><button type="button" id="soft-left">Menu</button><button type="button" id="soft-right">Clear</button></div>
        <div class="keys">${keys.map(([k, l]) => `<button type="button" data-key="${k}"><b>${k}</b><span>${l}</span></button>`).join('')}</div>
      </div>
    </div>`;
const scenes = readFileSync(new URL('scenes.html', import.meta.url), 'utf8').replace('    PHONE', () => phone);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Be Right Back: 2000 to 2019</title>
<meta name="claude:search" content="A time capsule of the years 2000 to 2019. Drag through the years and the page changes with them, then open 2004 to type a text on a flip phone, play ringtones and read the year month by month.">
<meta name="description" content="The years 2000 to 2019: what arrived, what people did with it and why it mattered.">
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="scenes.css">
</head>
<body data-view="home" data-era="0">
<header class="bar">
  <a class="name" href="#home">Be Right Back</a>
  <button type="button" id="menu-button" aria-label="Menu" aria-haspopup="dialog"><span></span><span></span><span></span></button>
</header>
<dialog id="menu" aria-label="Menu">
  <nav>
    <a href="#home">All the years</a>
    <a href="#2004">2004</a>
  </nav>
  <fieldset><legend>Light or dark</legend>
    <label><input type="radio" name="theme" value="" checked> Match my phone</label>
    <label><input type="radio" name="theme" value="light"> Light</label>
    <label><input type="radio" name="theme" value="dark"> Dark</label>
  </fieldset>
  <button type="button" id="menu-close" class="secondary">Close</button>
</dialog>

<main id="home">
  <div class="stage">
    <div class="intro">
      <h1>2000 to 2019, one year at a time</h1>
      <p>Mostly the US, Britain, India and the UAE.</p>
    </div>
    <div class="device" aria-live="polite">
      <div class="shell">
        <div class="screen"><p class="big" id="dial-year">2000</p><p id="dial-text">${years[0][1]}</p></div>
      </div>
      <div class="base" aria-hidden="true"><i></i></div>
    </div>
    <div class="dial js">
      <label for="dial">Drag to change the year</label>
      <div class="row">
        <button type="button" class="secondary step" data-step="-1" aria-label="Year before">‹</button>
        <input type="range" id="dial" min="2000" max="2019" step="1" value="2000">
        <button type="button" class="secondary step" data-step="1" aria-label="Year after">›</button>
      </div>
      <div class="ends" aria-hidden="true"><span>2000</span><span>2019</span></div>
      <a class="primary" href="#2004">Open 2004</a>
      <p class="note">2004 is the first year finished. The others have one line each so far.</p>
    </div>
  </div>
  <div class="years">
    <h2>All twenty years</h2>${yearList}
  </div>
</main>

<main id="year">
  <div class="stage">
    <div class="intro">
      <h1><span class="big">2004</span> It’s Saturday, and the house is yours until seven</h1>
      <p>Five things to do with your hands, then the year month by month.</p>
      <p class="go js"><a class="primary" id="start" href="#s-ears">Start the afternoon</a><button type="button" class="secondary" id="sound" aria-pressed="true">Sound on</button></p>
    </div>
  </div>
${scenes}
  <div class="months">
    <h2>2004, month by month</h2>
    <div class="filters js" role="group" aria-label="Show">${kinds.map(([k, l], i) => `<button type="button" data-filter="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>${timeline}
    <p class="next"><a href="#home" class="secondary">Back to all the years</a></p>
  </div>
</main>

<footer><p>Every entry links to where it came from.</p><p class="sign">Made by hatethespurs</p></footer>
<script src="app.js"></script>
<script src="scenes.js"></script>
</body>
</html>
`;
writeFileSync(new URL('index.html', import.meta.url), html);
