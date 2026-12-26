// The pages every battle shares: home, help and not found.
import { existsSync } from 'node:fs';
import { page } from '../build.mjs';
import { BATTLES, CRAFT, ERAS, REGIONS, WHERE, PIECES, PLANS, PLAN } from '../battles.mjs';
import { MAP, LAND } from '../map-data.mjs';

// The map: land from map-data.mjs, one dot and one name per battle. Longitudes west of the cut wrap to the right.
const K = MAP.width / 360;
const mx = (lon) => ((lon < MAP.cut ? lon + 360 : lon) - MAP.cut) * K, my = (lat) => (MAP.north - lat) * K;
const boxOf = ([w, n, e, s_]) => [mx(w), my(n), (e - w) * K, (n - s_) * K].map((v) => +v.toFixed(1)).join(' ');
const dots = BATTLES.map(({ slug, name, year, ready }) => {
  const { lon, lat, label = 'right' } = WHERE[slug];
  return `<g class="dot${ready ? ' is-open' : ''}" data-slug="${slug}" data-label="${label}" transform="translate(${mx(lon).toFixed(1)} ${my(lat).toFixed(1)})"><circle r="5"/><text>${name}, ${year}</text></g>`;
}).join('\n    ');
// A ready battle shows a still of its picture beside its name, once test/e2e/stills.mjs has taken one. The name beside it
// says what it is, so the picture carries no words of its own, and the row's one link covers the picture too.
const pictured = (slug) => existsSync(new URL(`../public/stills/${slug}.webp`, import.meta.url));
const row = ({ slug, name, year, place, art, ready }) => {
  const { era, region } = WHERE[slug], still = ready && pictured(slug);
  return `  <li class="${[ready && 'is-open', still && 'has-still'].filter(Boolean).join(' ')}" data-slug="${slug}" data-era="${era}" data-region="${region}" data-plan="${PLAN[slug][0]}">${still ? `<img class="line__still" src="/stills/${slug}.webp" alt="" width="640" height="400" loading="lazy" decoding="async">` : ''}<span class="line__year">${year}</span> ${ready ? `<a href="/${slug}/">${name}</a>` : `<span class="line__name">${name}</span>`} <span class="line__place">${place}${art ? `. <span class="line__art">${art}</span>` : ''}${ready ? '' : '. Not ready yet'}</span></li>`;
};
const chips = (group, label, all, items) => `<div class="filter"><p class="filter__name" id="by-${group}">${label}</p>
  <div class="chips" role="group" aria-labelledby="by-${group}" data-filter="${group}">
    <button type="button" class="nk-btn nk-btn--secondary" aria-pressed="true" data-value="">${all}</button>
    ${items.map(([value, text, box]) => `<button type="button" class="nk-btn nk-btn--secondary" aria-pressed="false" data-value="${value}"${box ? ` data-box="${boxOf(box)}"` : ''}>${text}</button>`).join('\n    ')}
  </div></div>`;
const open = BATTLES.filter((b) => b.ready), first = open[0];
const sayOpen = open.length === BATTLES.length ? 'All ten are ready.'
  : `${open.map((b) => b.name).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${open.length === 1 ? 'is' : 'are'} ready; the others are being built.`;

const planName = Object.fromEntries(PLANS);
// A battle's picture. The still is there from the start; js/plates.js lays the moving one over it.
const plate = (slug) => `<div class="scene__plate" data-plate="${slug}" aria-hidden="true">
    <picture><source media="(min-width: 900px) and (min-height: 560px)" srcset="/plates/${slug}-wide.webp" width="1600" height="600"><img src="/plates/${slug}.webp" alt="" width="860" height="860" loading="lazy" decoding="async"></picture>
    <canvas></canvas>
  </div>`;
// One full screen to a battle: its picture, with its name, strategy and way in on a band of its own underneath.
// The name is set in the battle's own typeface.
const panel = ({ slug, name, year, place }) => `<section class="scene scene--${slug}" id="${slug}" data-plan="${PLAN[slug][0]}">
  ${plate(slug)}
  <div class="scene__words">
    <p class="scene__when">${year}, ${place}</p>
    <h2>${name}</h2>
    <p class="scene__plan">Strategy: ${planName[PLAN[slug][0]].toLowerCase()}</p>
    <p>${PLAN[slug][1]}</p>
    <p><a class="scene__go" href="/${slug}/">Watch ${name}</a></p>
    <p class="scene__made">Picture: ${CRAFT[slug]}</p>
  </div>
</section>`;

page({
  file: 'index.html',
  title: 'Battles',
  description: 'Famous battles from different ages and continents, shown in the art of their place.',
  css: '/css/home.css',
  preload: '/fonts/grenze-latin-800-normal.woff2',
  script: '/js/home.js',
  main: `<main id="main" class="home">
<section class="scene scene--open">
  <nav class="strips" aria-label="The ten battles">
    ${open.map(({ slug, name }) => `<a href="#${slug}" aria-label="${name}"><img src="/plates/${slug}-strip.webp" alt="" width="360" height="640" decoding="async"></a>`).join('\n    ')}
  </nav>
  <div class="scene__words">
    <h1>Battles</h1>
    <p class="scene__plan">Ten famous fights, and the move that won each one.</p>
    <p><a class="nk-btn nk-btn--primary" href="/red-cliffs/">Watch Red Cliffs</a></p>
    <nav aria-label="Battles by strategy"><ul class="plans">
      ${PLANS.map(([id, text]) => `<li><a href="#find" data-pick="${id}">${text}</a></li>`).join('\n      ')}
    </ul></nav>
  </div>
</section>
${BATTLES.filter((x) => x.ready).map(panel).join('\n')}
<div class="find" id="find">
<section class="atlas" aria-labelledby="atlas-h">
  <h2 id="atlas-h">Find a battle</h2>
  <div class="atlas__filters" id="filters" hidden>
  ${chips('plan', 'Strategy', 'All strategies', PLANS)}
  ${chips('era', 'Age', 'All ages', ERAS)}
  ${chips('region', 'Place', 'All places', REGIONS)}
  </div>
  <div class="atlas__panes">
  <div class="atlas__map"><svg id="map" viewBox="0 0 ${MAP.width} ${MAP.height}" data-world="0 0 ${MAP.width} ${MAP.height}" aria-hidden="true" focusable="false">
    <path class="land" d="${LAND}"/>
    ${dots}
  </svg></div>
  <div class="atlas__list">
  <ol class="line" id="battles">
${BATTLES.map(row).join('\n')}
  </ol>
  <p class="atlas__none" id="none" hidden>No battle matches all three. Change one of them.</p>
  <p class="atlas__night" id="night" hidden><b>Anfield, 26 May 1989.</b> No armies, but Arsenal had to win by two goals to take the league. Smith scored the first. Thomas scored the second in the last minute.</p>
  </div>
  </div>
</section>
${PIECES.some((p) => p.ready) ? `<section class="works" aria-labelledby="works-h">
  <h2 id="works-h">How it worked</h2>
  <p>Short pieces on the weapons and methods behind the battles.</p>
  <ul class="line">
${PIECES.filter((p) => p.ready).map(({ slug, name }) => `  <li class="is-open"><a href="/${slug}/">${name}</a></li>`).join('\n')}
  </ul>
</section>` : ''}
</div>
</main>`,
});

page({
  file: 'help/index.html', current: '/help/',
  title: 'Help and FAQ - Battles',
  description: 'How to play and turn a battle, and where the facts come from.',
  css: '/css/home.css',
  main: `<main id="main" class="nk-textpage">
<h1>Help and FAQ</h1>
<section class="nk-textpage__section"><h2>How do I watch a battle?</h2>
<p>Press <b>Play the battle</b>. <b>Back</b> and <b>Next</b> jump between the stages, and the slider takes you to any moment.</p></section>
<section class="nk-textpage__section"><h2>How do I look around?</h2>
<p>Drag the picture to turn and tip it. On a phone, swipe across it; a swipe up or down scrolls the page as usual. To zoom, pinch or use <b>Closer</b> and <b>Farther</b>. With a keyboard, click the picture and use the arrow keys, plus, minus and the space bar. <b>Follow the action</b> hands the view back.</p></section>
<section class="nk-textpage__section"><h2>Is this exactly what happened?</h2>
<p>No. The order of events comes from ancient and modern historians, but positions and timing are estimates. Each battle page says what is disputed and lists its sources.</p></section>
<section class="nk-textpage__section"><h2>Is the art from the time?</h2>
<p>It is new work in the manner of the place and period. Where the manner is later than the battle, the page says so.</p></section>
</main>`,
});

page({
  file: '404.html', title: 'Page not found - Battles', description: 'There is no page at this address.',
  css: '/css/home.css',
  main: '<!-- nk-notfound {"name":"Battles"} --><!-- /nk-notfound -->',
});
