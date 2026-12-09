// The Game Night family links: "All games" goes back to the hub. The footer holds Credits only; the hub lists the games.
export const HUB = 'https://gamenight.hatethespurs.com';

export const allGamesLink = (icon = '') => `<a class="allgames" href="${HUB}">${icon}<span>All games</span></a>`;

// The same link as a menu row: an anchor that looks like the other .mbtn rows, same tab.
export const allGamesMenuItem = () => `<a class="mbtn" href="${HUB}">All games</a>`;

// Credits open in place (a disclosure), so the footer needs no page of its own. The font licence is a plain file.
export const creditsFooter = () => `<footer class="credits"><details><summary>Credits</summary><p>The font is Geist, under the SIL Open Font License 1.1 (<a href="/fonts/LICENSE-geist.txt">licence</a>). The card art is drawn for this game.</p></details></footer>`;
