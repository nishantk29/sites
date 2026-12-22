// The pages every battle shares: home, help and not found.
import { existsSync } from 'node:fs';
import { page } from '../build.mjs';
import { BATTLES, ERAS, REGIONS, WHERE, PIECES } from '../battles.mjs';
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
  return `  <li class="${[ready && 'is-open', still && 'has-still'].filter(Boolean).join(' ')}" data-slug="${slug}" data-era="${era}" data-region="${region}">${still ? `<img class="line__still" src="/stills/${slug}.webp" alt="" width="640" height="400" loading="lazy" decoding="async">` : ''}<span class="line__year">${year}</span> ${ready ? `<a href="/${slug}/">${name}</a>` : `<span class="line__name">${name}</span>`} <span class="line__place">${place}${art ? `. ${art}` : ''}${ready ? '' : '. Not ready yet'}</span></li>`;
};
const chips = (group, label, all, items) => `<div class="chips" role="group" aria-label="${label}" data-filter="${group}">
    <button type="button" class="nk-btn nk-btn--secondary" aria-pressed="true" data-value="">${all}</button>
    ${items.map(([value, text, box]) => `<button type="button" class="nk-btn nk-btn--secondary" aria-pressed="false" data-value="${value}"${box ? ` data-box="${boxOf(box)}"` : ''}>${text}</button>`).join('\n    ')}
  </div>`;
const open = BATTLES.filter((b) => b.ready), first = open[0];
const sayOpen = open.length === BATTLES.length ? 'All ten are ready.'
  : `${open.map((b) => b.name).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${open.length === 1 ? 'is' : 'are'} ready; the others are being built.`;

page({
  file: 'index.html',
  title: 'Battles',
  description: 'Famous battles from different ages and continents, shown in the art of their place.',
  css: '/css/home.css',
  preload: '/fonts/literata-latin-600-normal.woff2',
  script: '/js/home.js',
  main: `<main id="main" class="home">
<div class="hero">
  <div class="hero__title"><h1>Battles</h1><p>Ten battles from different ages and continents, each drawn in the art of its own place. Play one, stop it, turn it round. ${sayOpen}</p></div>
  <div class="hero__picture">
    <img src="/cannae.jpg" alt="The armies of Rome and Carthage drawn up on a Roman floor mosaic, beside a blue river" width="1280" height="640">
    <canvas id="hero" aria-hidden="true"></canvas>
  </div>
  <p class="hero__go"><a class="nk-btn nk-btn--primary" href="/${first.slug}/">Watch ${first.name}, ${first.year}</a></p>
</div>
<section class="atlas" aria-labelledby="atlas-h">
  <h2 id="atlas-h">Ten battles</h2>
  <div class="atlas__filters" id="filters" hidden>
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
  <p class="atlas__none" id="none" hidden>No battle here from that age. Pick another age or place.</p>
  </div>
  </div>
</section>
<section class="works" aria-labelledby="works-h">
  <h2 id="works-h">How it worked</h2>
  <p>Short pieces on the weapons and methods behind the battles.</p>
  <ul class="line">
${PIECES.map(({ slug, name, ready }) => `  <li class="${ready ? 'is-open' : ''}">${ready ? `<a href="/${slug}/">${name}</a>` : `<span class="line__name">${name}</span> <span class="line__place">Planned</span>`}</li>`).join('\n')}
  </ul>
</section>
</main>`,
});

page({
  file: 'help/index.html', current: '/help/',
  title: 'Help and FAQ - Battles',
  description: 'How to play and turn a battle, and where the facts come from.',
  main: `<main id="main" class="nk-textpage">
<h1>Help and FAQ</h1>
<h2>How do I watch a battle?</h2>
<p>Press <b>Play the battle</b>. <b>Back</b> and <b>Next</b> jump between the stages, and the slider takes you to any moment.</p>
<h2>How do I look around?</h2>
<p>Drag the picture to turn and tip it. On a phone, swipe across it; a swipe up or down scrolls the page as usual. To zoom, pinch or use <b>Closer</b> and <b>Farther</b>. With a keyboard, click the picture and use the arrow keys, plus, minus and the space bar. <b>Follow the action</b> hands the view back.</p>
<h2>Is this exactly what happened?</h2>
<p>No. The order of events comes from ancient and modern historians, but positions and timing are estimates. Each battle page says what is disputed and lists its sources.</p>
<h2>Is the art from the time?</h2>
<p>It is new work in the manner of the place and period. Where the manner is later than the battle, the page says so.</p>
</main>`,
});

page({
  file: '404.html', title: 'Page not found - Battles', description: 'There is no page at this address.',
  main: `<main id="main" class="nk-textpage"><h1>Page not found</h1><p>There is nothing at this address. <a href="/">See the battles</a>.</p></main>`,
});
