import { run, testTap } from './code.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// The trip: five stops, each a place along the drawing.
const cable = $('cable');
const down = $('down');
const STOPS = [
  { title: 'Tap Like on the phone', text: 'Or press Next to go one step at a time.', at: [cable, 0] },
  { title: 'The app notices', text: 'A few lines of code wait for a tap. They are called an event listener.', at: [cable, 0] },
  { title: 'A request sets off', text: 'The phone sends a short message, a request: “I like photo 42.” It goes by radio, then by cable.', at: [cable, 0.55] },
  { title: 'A server reads it', text: 'A server is a computer that waits for requests. It checks who you are and whether you may do this.', at: [cable, 1] },
  { title: 'The database keeps it', text: 'A database is an organised store of records. Your like is saved, so it is still there tomorrow.', at: [down, 1] },
  { title: 'The answer comes back', text: 'The server replies that it worked. Your screen shows a filled heart and 129 likes.', at: [cable, 0] },
];
let stop = 0;
let frame = 0;

function place(point) {
  $('packet').setAttribute('cx', point.x);
  $('packet').setAttribute('cy', point.y);
}

// The route between two stops, as [path, from, to] legs.
function legs(from, to) {
  const [a, fa] = STOPS[from].at;
  const [b, fb] = STOPS[to].at;
  if (a === b) return [[a, fa, fb]];
  return a === down ? [[down, fa, 0], [cable, 1, fb]] : [[cable, fa, 1], [down, 0, fb]];
}

function travel(from, to, done) {
  cancelAnimationFrame(frame);
  const route = legs(from, to).map(([path, a, b]) => ({ path, a, b, size: Math.abs(b - a) * path.getTotalLength() }));
  const total = route.reduce((sum, leg) => sum + leg.size, 0);
  const time = still.matches ? 0 : Math.min(1100, total * 3);
  const started = performance.now();
  const step = (now) => {
    const t = time ? Math.min(1, (now - started) / time) : 1;
    let gone = total * t;
    for (const leg of route) {
      if (gone <= leg.size || leg === route.at(-1)) {
        const part = leg.size ? Math.min(1, gone / leg.size) : 1;
        place(leg.path.getPointAtLength((leg.a + (leg.b - leg.a) * part) * leg.path.getTotalLength()));
        break;
      }
      gone -= leg.size;
    }
    if (t < 1) frame = requestAnimationFrame(step);
    else done?.();
  };
  frame = requestAnimationFrame(step);
}

function show(to, done) {
  const from = stop;
  stop = to;
  $('stop-title').textContent = STOPS[to].title;
  $('stop-text').textContent = STOPS[to].text;
  $('count').textContent = to ? `Step ${to} of 5` : '5 steps';
  $('back').disabled = to === 0;
  $('next').textContent = to === 5 ? 'Start again' : 'Next';
  $('like').setAttribute('aria-pressed', to === 5);
  $('likes').textContent = to === 5 ? 129 : 128;
  $('packet').toggleAttribute('hidden', to === 0);
  travel(from, to, done);
}

let auto = 0;
const halt = () => clearTimeout(auto);
$('next').onclick = () => { halt(); show(stop === 5 ? 0 : stop + 1); };
$('back').onclick = () => { halt(); show(stop - 1); };
$('like').onclick = () => {
  halt();
  if (stop === 5) return show(0);
  const go = (to) => show(to, () => { if (to < 5) auto = setTimeout(go, 1500, to + 1); });
  go(1);
};

// Change the code.
const original = $('source').value;
const COLOURS = ['red', 'blue', 'green', 'gold', 'purple', 'pink', 'orange', 'black', 'white'];
function paint({ likes, heart, message }) {
  $('r-likes').textContent = likes;
  $('r-message').textContent = message;
  const gunner = String(heart).toLowerCase() === 'arsenal';
  $('r-heart').dataset.colour = gunner ? 'red' : COLOURS.includes(heart) ? heart : 'white';
  if (gunner) $('r-message').textContent = 'North London is red.';
}
$('run').onclick = () => {
  const out = run($('source').value, { likes: 128, heart: 'white', message: '' });
  $('r-error').textContent = out.error || '';
  paint(out.state);
  $('verdict').textContent = '';
};
$('reset').onclick = () => {
  $('source').value = original;
  $('r-error').textContent = '';
  $('verdict').textContent = '';
  paint({ likes: 128, heart: 'white', message: '' });
};
$('test').onclick = () => {
  const { pass, why } = testTap($('source').value);
  $('verdict').textContent = `${pass ? 'Passed.' : 'Failed.'} ${why}`;
  $('verdict').className = pass ? 'good' : 'bad';
};

// From one laptop to everyone's phone. Everything shown is invented.
const SHIP = [
  ['Set up', 'Your own copy', 'An environment is everything the code needs to run: tools, settings, and packages, which are pieces of code other people wrote. Passwords and keys, called secrets, stay in a file that is never shared.', '$ git clone https://github.com/example/photo-app\n$ npm install        # fetch the packages\n$ npm run dev        # run it on this laptop\nReady at http://localhost:3000'],
  ['Save', 'Branch and commit', 'Git keeps the history of a project. A branch is a side copy of the line of work, so nothing half-done affects anyone. A commit is a saved snapshot with a note.', '$ git switch -c like-button\n$ git add like.js\n$ git commit -m "Add a Like button"'],
  ['Share', 'Open a pull request', 'GitHub is a website that holds Git projects, called repositories. A pull request says: here is my branch, please look, then add it to the main copy.', '$ git push -u origin like-button\n\nPull request: Add a Like button\n  like-button  →  main\n  1 file changed'],
  ['Check', 'Machines check first', 'GitHub can run the tests by itself on every pull request. A red cross stops the change until it is fixed. This is often called continuous integration.', 'Checks\n  ✓ tests          42 passed\n  ✓ style          no problems\n  ✓ build          done'],
  ['Review', 'A person reads it', 'Another programmer reads the lines that changed. Lines starting with a minus are removed, lines starting with a plus are added.', '- likes = likes + 1\n+ if (!alreadyLiked) likes = likes + 1\n\nReviewer: a second tap counted twice.\nFixed now. Approved.'],
  ['Rehearse', 'Staging', 'The same app usually runs in separate places. Development is your laptop. Staging is a private copy that behaves like the real one, with pretend people.', 'development   your laptop        only you\nstaging       a private server   the team\nproduction    the live server    everyone'],
  ['Release', 'Live, then watched', 'Releasing is called deploying. Servers mostly run Linux, a free operating system. The team watches error records, called logs, and can go back to the old version.', '$ ssh deploy@server     # sign in to the server\n$ tail -n 3 app.log     # read the last lines\n12:00:01 POST /like 200\n12:00:04 POST /like 200\n12:00:09 POST /like 200   # 200 means it worked'],
];
let at = 0;
const dots = SHIP.map(([short], i) => {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = short;
  button.onclick = () => ship(i);
  li.append(button);
  $('track').append(li);
  return button;
});
function ship(i) {
  at = i;
  const [, title, text, sample] = SHIP[i];
  $('s-title').textContent = title;
  $('s-text').textContent = text;
  $('s-show').textContent = sample;
  dots.forEach((dot, n) => dot.toggleAttribute('aria-current', n === i));
  $('s-back').disabled = i === 0;
  $('s-next').disabled = i === SHIP.length - 1;
}
$('s-back').onclick = () => ship(at - 1);
$('s-next').onclick = () => ship(at + 1);
ship(0);

const MAP = {
  'On your computer': [
    ['Command line', 'Telling a computer what to do by typing.'],
    ['Editors', 'Where code is written, with help spotting mistakes.'],
    ['Languages', 'Why there are many, and what each suits.'],
    ['Environments and packages', 'Why it works on one machine and not another.'],
    ['Linux and operating systems', 'The program that runs all the other programs.'],
    ['Files and folders', 'How a project is laid out.'],
  ],
  'Between computers': [
    ['How the web works', 'Addresses, requests and answers.'],
    ['APIs', 'The agreed way one program asks another for something.'],
    ['Security', 'Keeping secrets, passwords and people safe.'],
  ],
  'On the server': [
    ['Servers', 'Computers that answer, day and night.'],
    ['Databases', 'Keeping information and finding it again.'],
    ['Cloud and containers', 'Renting computers, and packing an app to move it.'],
  ],
  'Among people': [
    ['Git', 'Undo and history for a whole project.'],
    ['GitHub', 'Repositories, branches, pull requests and automatic checks.'],
    ['Testing', 'Catching faults before people do.'],
    ['Releases', 'Development, staging and live copies.'],
    ['Open source', 'Code anyone may read, use and improve.'],
    ['Programmers', 'Roles, a normal day, and working with AI.'],
  ],
};
for (const [place, topics] of Object.entries(MAP)) {
  const group = document.createElement('div');
  group.innerHTML = `<h3>${place}</h3><dl>${topics.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl>`;
  $('map').append(group);
}
