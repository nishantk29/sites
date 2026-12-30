// The browser on every computer: pages drawn the way sites looked that year, with our own words and no logos.
// Each links to the real archived page, which opens outside: a tab here is never blank and never waits for anyone.
const YEAR_DAY = { 2004: '20040717', 2009: '20091120', 2014: '20141211', 2019: '20191231' };
const archive = (year, domain) => el('p', { className: 'archive' },
  el('a', { href: `https://web.archive.org/web/${YEAR_DAY[year]}/http://${domain}/`, target: '_blank', rel: 'noopener' }, `See the real ${domain} of ${year} on the Wayback Machine`));

// A vote, like or upvote that counts.
const vote = (label, n) => {
  let on = false;
  const b = el('button', { type: 'button', className: 'vote', 'aria-pressed': 'false', onclick: () => { on = !on; b.setAttribute('aria-pressed', String(on)); b.textContent = `${label} ${(n + (on ? 1 : 0)).toLocaleString('en-US')}`; click(); } }, `${label} ${n.toLocaleString('en-US')}`);
  return b;
};
const post = (who, text, ...tail) => el('li', {}, el('b', {}, who), el('p', {}, text), ...tail);
const posts = (...items) => el('ul', { className: 'feed' }, ...items);

// A search page: type, press, and it answers from what people were looking for then.
function search(name, buttons, answers) {
  const out = el('div', { className: 'results', 'aria-live': 'polite' });
  const q = el('input', { type: 'search', 'aria-label': `Search ${name}`, maxLength: 60 });
  const show = (list) => out.replaceChildren(...list.map(([title, line]) => el('div', {}, el('b', {}, title), el('p', {}, line))));
  const form = el('form', { onsubmit: (e) => { e.preventDefault(); show(q.value.trim() ? [[`Results 1 - ${answers.length} for “${q.value.trim()}”`, 'Took 0.19 seconds.'], ...answers] : answers); } },
    q, el('span', {}, el('button', { type: 'submit', className: 'btn' }, buttons[0]), el('button', { type: 'button', className: 'btn', onclick: () => show([answers[Math.floor(Math.random() * answers.length)]]) }, buttons[1])));
  return [el('p', { className: 'bigname' }, name), form, out];
}

// [tab, domain, skin, what is on the page]
const SITES = {
  2004: [
    ['Google', 'www.google.com', 'engine', () => search('Google', ['Google Search', 'I’m Feeling Lucky'], [['ringtones free download no virus', 'Every one of them has a virus.'], ['how to get a gmail invite', 'Know someone. There is no other way yet.'], ['Greece Euro 2004 how', 'Thirteen days ago and still nobody can explain it.']])],
    ['Yahoo!', 'www.yahoo.com', 'portal', () => [el('p', { className: 'bigname' }, 'Yahoo!'), el('p', { className: 'links' }, 'Mail · Messenger · Games · Horoscopes · Cricket · Chat'),
      posts(post('In the News', 'Greece are champions of Europe'), post('At the movies', 'Spider-Man 2 swings into cinemas'), post('Your horoscope', 'Somebody will add you today. Accept.'))]],
    ['Neopets', 'www.neopets.com', 'pets', () => {
      let fed = 0; const mood = el('p', {}, 'Your pet Blobbo is starving. You have not logged in since May.');
      return [el('p', { className: 'bigname' }, 'Neopets'), el('div', { className: 'pet', 'aria-hidden': 'true' }, '◕ ᴗ ◕'), mood, el('button', { type: 'button', className: 'btn', onclick: () => { fed += 1; mood.textContent = ['Blobbo ate the omelette.', 'Blobbo is content.', 'Blobbo is now bloated. Stop.'][Math.min(fed, 3) - 1]; click(); } }, 'Feed Blobbo')];
    }],
    ['BBC News', 'news.bbc.co.uk', 'news', () => [el('p', { className: 'bigname' }, 'BBC NEWS'), posts(post('Sport', 'Arsenal start pre-season unbeaten in 40 league games'), post('Technology', 'Google offers a gigabyte of email, by invitation'), post('Entertainment', 'Spider-Man 2 opens to long queues'))]],
    ['Ask Jeeves', 'www.ask.com', 'ask', () => search('Ask Jeeves', ['Ask', 'Surprise me'], [['Jeeves, why is the internet slow?', 'Someone in the house would like to use the telephone.'], ['Jeeves, does she like me?', 'I am a butler, not a miracle worker.']])],
  ],
  2009: [
    ['Google', 'www.google.com', 'engine', () => search('Google', ['Google Search', 'I’m Feeling Lucky'], [['college essay 500 words how to start', 'Open with a quote. Delete the quote. Start again.'], ['is pluto still a planet', 'No. Some of us have not moved on.'], ['modern warfare 2 parents guide', 'Do not let them read this.']])],
    ['Twitter', 'twitter.com', 'tweets', () => [el('p', { className: 'bigname' }, 'twitter'), el('p', {}, 'What’s happening?'), posts(post('mei92', 'just had a sandwich. #lunch', vote('★ Favorite', 2)), post('omar_dxb', 'RT @mei92: just had a sandwich. #lunch', vote('★ Favorite', 0)), post('diego_rockz', 'new moon is out TODAY. team nobody', vote('★ Favorite', 31)))]],
    ['FML', 'www.fmylife.com', 'fml', () => [el('p', { className: 'bigname' }, 'FML'), posts(post('Today', 'my mum sent me a friend request. I waited a week. She asked about it at dinner. FML', vote('I agree, your life sucks', 4821), vote('You deserved it', 312)), post('Today', 'I rehearsed my university interview all night, then called the interviewer “mum”. FML', vote('I agree, your life sucks', 9120), vote('You deserved it', 77)))]],
    ['Wikipedia', 'en.wikipedia.org', 'wiki', () => [el('p', { className: 'bigname' }, 'Wikipedia'), el('h3', {}, 'Dubai Metro'), el('p', {}, 'The Dubai Metro is a driverless rail network. It opened on 9 September 2009. ', el('sup', {}, '[citation needed]')), el('p', {}, 'Teachers say you cannot use this page for homework. You are using this page for homework.')]],
    ['Omegle', 'www.omegle.com', 'omegle', () => {
      const log = el('div', { className: 'results', 'aria-live': 'polite' }, el('p', {}, 'You’re now chatting with a random stranger. Say hi!'));
      return [el('p', { className: 'bigname' }, 'Omegle'), log, el('button', { type: 'button', className: 'btn', onclick: () => { log.append(el('p', {}, el('b', {}, 'You: '), 'hi'), el('p', {}, el('b', {}, 'Stranger: '), 'asl'), el('p', {}, 'Your conversational partner has disconnected.')); log.scrollTop = log.scrollHeight; click(); } }, 'Say hi')];
    }],
  ],
  2014: [
    ['BuzzFeed', 'www.buzzfeed.com', 'buzz', () => [el('p', { className: 'bigname' }, 'BuzzFeed'), posts(post('LOL', '27 things only people with a first job will understand', vote('WIN', 812)), post('Quiz', 'Which office snack are you? You got: the last sad biscuit', vote('OMG', 240)), post('Video', 'She poured a bucket of ice on her head. Then she nominated her boss.', vote('CUTE', 96)))]],
    ['Twitter', 'twitter.com', 'tweets', () => [el('p', { className: 'bigname' }, 'Twitter'), posts(post('mei', 'cannot believe we landed on a comet and my printer still will not connect', vote('★', 1204)), post('omar', 'i have watched Interstellar twice and i still have questions about the bookshelf', vote('★', 88)), post('diego', 'germany. seven. one. i am still not ok', vote('★', 41)))]],
    ['Reddit', 'www.reddit.com', 'reddit', () => [el('p', { className: 'bigname' }, 'reddit'), posts(post('r/AskReddit', 'What screams “first week at work”?', vote('▲', 5423)), post('r/aww', 'My cat fits in the printer tray', vote('▲', 3110)), post('r/funny', 'Edit: thanks for the gold, kind stranger', vote('▲', 901)))]],
    ['9GAG', '9gag.com', 'gag', () => [el('p', { className: 'bigname' }, '9GAG'), posts(post('such monday', 'much email. very meeting. wow.', vote('▲', 14200)), post('me on payday vs me four days later', '[ two pictures of the same sad potato ]', vote('▲', 22031)))]],
  ],
  2019: [
    ['Twitter', 'twitter.com', 'tweets', () => [el('p', { className: 'bigname' }, 'Twitter'), posts(post('mei', 'ok boomer', vote('♥', 24100)), post('omar', 'we photographed a black hole this year and it looks like a blurry doughnut. proud of us', vote('♥', 5200)), post('diego', 'new year new me (same phone, 3% battery)', vote('♥', 19)))]],
    ['YouTube', 'www.youtube.com', 'tube', () => [el('p', { className: 'bigname' }, 'YouTube'), posts(post('Recommended', '10 HOURS of rain on a window', el('small', {}, '14M views')), post('Up next', 'I tried waking up at 5 AM for a week (gone wrong)', el('small', {}, '2.1M views')), post('Because you watched', 'Baby Yoda sipping soup for one hour', el('small', {}, '890K views')))]],
    ['Netflix', 'www.netflix.com', 'flix', () => [el('p', { className: 'bigname' }, 'NETFLIX'), el('h3', {}, 'Continue Watching'), el('div', { className: 'shelf' }, ...['Sacred Games', 'Stranger Things', 'The Crown', 'BoJack Horseman'].map((t) => el('div', {}, t))), el('p', {}, 'Are you still watching? We both know the answer.')]],
    ['Amazon', 'www.amazon.com', 'shop', () => { const n = el('b', {}, '1'); return [el('p', { className: 'bigname' }, 'amazon'), el('h3', {}, 'Your cart misses you'), el('p', {}, 'Air fryer, 4 litre. ★★★★½'), el('p', {}, 'In cart: ', n), el('button', { type: 'button', className: 'btn', onclick: () => { n.textContent = String(Number(n.textContent) + 1); click(); } }, 'Buy another, why not')]; }],
    ['Docs', 'docs.google.com', 'docs', () => [el('h3', {}, 'final_FINAL_v7'), el('div', { className: 'sheet-of-paper' }, el('p', {}, el('b', {}, 'My goals for 2020')), el('p', {}, '1. Travel a lot.'), el('p', {}, '2. See friends every week.'), el('p', {}, '3. Gym. Properly this time.'), el('p', {}, '4. Never work from my bedroom.')), el('p', {}, 'Last edit was 3 months ago')]],
  ],
};

// Tabs along the top, the address under them, the page below. `home` adds a first tab drawn elsewhere.
function browsing(year, home) {
  const sites = [...(home ? [home] : []), ...SITES[year]];
  const strip = el('div', { className: 'strip', role: 'tablist', 'aria-label': year === 2004 ? 'Favourites' : 'Tabs' });
  const address = el('span', {});
  const body = el('div', { className: 'webpage', tabIndex: 0, role: 'tabpanel', 'aria-label': 'Web page' });
  const made = new Map();
  const show = (i) => {
    const [, domain, skin, build] = sites[i];
    if (!made.has(i)) made.set(i, el('div', { className: `site ${skin}` }, ...build(), ...(skin === 'sams' ? [] : [archive(year, domain)])));
    body.replaceChildren(made.get(i));
    body.scrollTop = 0;
    address.textContent = `http://${domain}/`;
    [...strip.children].forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
  };
  strip.append(...sites.map(([name], i) => el('button', { type: 'button', role: 'tab', onclick: () => show(i) }, name)));
  strip.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = ([...strip.children].indexOf(document.activeElement) + step + sites.length) % sites.length;
    show(next); strip.children[next].focus(); e.preventDefault();
  });
  show(0);
  return { strip, address: el('div', { className: 'address' }, 'Address', address), body };
}

// 2009 onwards: one window, the same for Internet, Safari and Chrome.
function browse(year, title) {
  if (open.has('web')) { front('web'); return; }
  const { strip, address, body } = browsing(year);
  appWindow('web', title, year === 2019 ? 'globe' : 'web', 'netwin', 640, strip, address, body,
    ...(year === 2019 ? [el('div', { className: 'status' }, '47 tabs. This page is using significant memory.')] : []));
}
