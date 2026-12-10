// The standard top bar (docs/design-standard.md): All games on the left, the name in the middle, Help on the right.
// Help opens How to play in place, so a game in progress isn't lost; /help is the same text as its own page.
const BAR = `<header class="f-header f-header--std">
  <a class="f-header-home" href="https://gamenight.hatethespurs.com/">All games</a>
  <span class="f-header-title">Two Truths</span>
  <a class="f-header-help" href="/help">Help</a>
</header>`;

export function topBar(onHelp) {
  const t = document.createElement('template');
  t.innerHTML = BAR;
  const bar = t.content.firstElementChild;
  bar.querySelector('.f-header-help').addEventListener('click', (e) => { e.preventDefault(); onHelp(); });
  return bar;
}
