// The standard top bar, the same on every screen: All games on the left, the game's name, then Help.
// Help opens the How to play screen in place, so a game in progress is never lost; without JavaScript the
// link still goes to /help.
const BAR = `<header class="f-header f-header--std">
  <a class="f-header-home" href="https://gamenight.hatethespurs.com/">All games</a>
  <span class="f-header-title">Table Questions</span>
  <a class="f-header-help" href="/help">Help</a>
</header>`;

export function topBar(onHelp) {
  const t = document.createElement('template');
  t.innerHTML = BAR;
  const bar = t.content.firstElementChild;
  bar.querySelector('.f-header-help').addEventListener('click', (e) => { e.preventDefault(); onHelp(); });
  return bar;
}
