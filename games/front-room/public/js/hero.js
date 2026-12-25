// The picture on the front page: a TV in the middle of a game, with three phones in front of it. The drawing on the TV
// is a real one, painted by the same code the game uses, and it draws itself once when the page opens.
import { sheet } from './ink.js';
import { calm } from './ui.js';

// A lighthouse, as someone might draw it in a hurry: the tower first, then the light, then the sea.
const LIGHTHOUSE = [
  { c: 0, w: 1, p: [400, 800, 412, 700, 424, 600, 436, 500, 446, 400] },
  { c: 0, w: 1, p: [600, 800, 588, 700, 576, 600, 564, 500, 554, 400] },
  { c: 0, w: 1, p: [420, 400, 580, 400] },
  { c: 0, w: 1, p: [455, 400, 455, 310, 545, 310, 545, 400] },
  { c: 0, w: 1, p: [440, 312, 500, 240, 560, 312] },
  { c: 1, w: 1, p: [432, 540, 480, 548, 520, 548, 568, 540] },
  { c: 1, w: 1, p: [418, 680, 470, 690, 530, 690, 582, 680] },
  { c: 0, w: 0, p: [480, 800, 480, 740, 520, 740, 520, 800] },
  { c: 4, w: 1, p: [560, 340, 660, 310, 760, 276, 860, 240] },
  { c: 4, w: 1, p: [560, 366, 660, 380, 760, 400, 860, 424] },
  { c: 4, w: 1, p: [440, 340, 340, 310, 240, 276, 140, 240] },
  { c: 4, w: 1, p: [440, 366, 340, 380, 240, 400, 140, 424] },
  { c: 0, w: 1, p: [250, 800, 400, 800, 600, 800, 750, 800] },
  { c: 2, w: 1, p: [120, 870, 170, 850, 220, 870, 270, 850, 320, 870, 370, 850, 420, 870, 470, 850, 520, 870, 570, 850, 620, 870, 670, 850, 720, 870, 770, 850, 820, 870, 870, 850] },
];

const SVG = `<svg viewBox="0 0 600 500" aria-hidden="true" focusable="false">
<rect class="fr-hero__tv" x="70" y="24" width="460" height="282" rx="18"/>
<rect class="fr-hero__screen" x="84" y="38" width="432" height="254" rx="8"/>
<rect class="fr-hero__field" x="84" y="38" width="216" height="254" rx="8"/>
<rect class="fr-hero__paper" x="108" y="81" width="168" height="168" rx="10"/>
<rect class="fr-hero__word" x="326" y="84" width="150" height="16" rx="5"/>
<rect class="fr-hero__word" x="326" y="110" width="104" height="16" rx="5"/>
<text class="fr-hero__num" x="324" y="206">740</text>
<rect class="fr-hero__chip is-on" x="326" y="232" width="50" height="22" rx="6"/><rect class="fr-hero__chip" x="384" y="232" width="50" height="22" rx="6"/><rect class="fr-hero__chip" x="442" y="232" width="50" height="22" rx="6"/>
<path class="fr-hero__stand" d="M270 306h60l10 34h-80z"/><rect class="fr-hero__stand" x="214" y="338" width="172" height="10" rx="5"/>
<g class="fr-hero__phone" transform="translate(96 372) rotate(-8)"><rect width="92" height="150" rx="14"/><rect class="fr-hero__glass" x="7" y="7" width="78" height="136" rx="9"/><rect class="fr-hero__pick" x="14" y="52" width="64" height="18" rx="5"/><rect class="fr-hero__pick" x="14" y="76" width="64" height="18" rx="5"/><rect class="fr-hero__pick is-on" x="14" y="100" width="64" height="18" rx="5"/></g>
<g class="fr-hero__phone" transform="translate(254 384)"><rect width="92" height="150" rx="14"/><rect class="fr-hero__glass" x="7" y="7" width="78" height="136" rx="9"/><rect class="fr-hero__pick is-on" x="14" y="52" width="64" height="18" rx="5"/><rect class="fr-hero__pick" x="14" y="76" width="64" height="18" rx="5"/><rect class="fr-hero__pick" x="14" y="100" width="64" height="18" rx="5"/></g>
<g class="fr-hero__phone" transform="translate(412 372) rotate(8)"><rect width="92" height="150" rx="14"/><rect class="fr-hero__glass" x="7" y="7" width="78" height="136" rx="9"/><rect class="fr-hero__pick" x="14" y="52" width="64" height="18" rx="5"/><rect class="fr-hero__pick is-on" x="14" y="76" width="64" height="18" rx="5"/><rect class="fr-hero__pick" x="14" y="100" width="64" height="18" rx="5"/></g>
</svg>`;

export function hero() {
  const el = document.createElement('div');
  el.className = 'fr-hero';
  el.innerHTML = SVG; // fixed markup written above; nothing a player typed
  const sh = sheet('');
  sh.el.removeAttribute('role'); sh.el.removeAttribute('aria-label'); sh.el.setAttribute('aria-hidden', 'true');
  sh.el.classList.add('fr-hero__sheet');
  el.append(sh.el);
  const still = calm() || document.documentElement.dataset.fx === 'off';
  const began = performance.now() + 500;
  const step = () => {
    if (!el.isConnected) return;
    const f = still ? 1 : Math.max(0, Math.min(1, (performance.now() - began) / 3200));
    sh.draw(LIGHTHOUSE, f);
    if (f < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  new ResizeObserver(() => sh.draw(LIGHTHOUSE, performance.now() > began + 3200 || still ? 1 : 0)).observe(el);
  return el;
}
