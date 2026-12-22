// The pages every battle shares: home, help and not found.
import { page } from '../build.mjs';
import { BATTLES } from '../battles.mjs';

page({
  file: 'index.html',
  title: 'Battles',
  description: 'Famous battles from different ages and continents, shown in the art of their place.',
  main: `<main id="main" class="home">
<div class="title"><h1>Battles</h1><p>Ten battles from different ages and continents, each drawn in the art of its place. Cannae is ready; the others are planned.</p></div>
<a class="hero" href="/cannae/"><img src="/cannae.jpg" alt="The Battle of Cannae laid out as a floor mosaic" width="1200" height="750"><span>Watch Cannae, 216 BC</span></a>
<h2>In order of date</h2>
<ol class="line">
${BATTLES.map(({ name, year, place, slug, ready }) => [name, year, place, ready && `/${slug}/`]).map(([name, year, place, href]) => `  <li${href ? ' class="is-open"' : ''}><span class="line__year">${year}</span> ${href ? `<a href="${href}">${name}</a>` : `<span class="line__name">${name}</span>`} <span class="line__place">${place}${href ? '' : ', not built yet'}</span></li>`).join('\n')}
</ol>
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
<p>Drag the picture to turn it. Pinch, or use <b>Closer</b> and <b>Farther</b>. With a keyboard, click the picture and use the arrow keys, plus, minus and the space bar. <b>Follow the action</b> hands the view back.</p>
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
