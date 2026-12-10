// The standard top bar: All games, the title and Help. `help` adds attributes to the Help link: the pass-the-phone
// game opens How to play in the page, and without JavaScript the link goes to /help.
export function headerHtml(help = '') {
  return `<header class="f-header f-header--std">
    <a class="f-header-home" href="https://gamenight.hatethespurs.com/">All games</a>
    <span class="f-header-title">Bluff Dice</span>
    <a class="f-header-help" href="/help"${help}>Help</a>
  </header>`;
}
