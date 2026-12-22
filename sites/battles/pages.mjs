import { page } from './build.mjs';

const POLY = 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/3*.html';
const LIVY = 'https://www.johndclare.net/AncientHistory/Hannibal_Sources6.html';

page({
  file: 'cannae/index.html',
  title: 'Cannae, 216 BC - Battles',
  description: 'Watch Hannibal surround a Roman army, as a moving floor mosaic you can play, pause and turn.',
  script: '/js/cannae/main.js',
  main: `<main id="main" class="battle">
<header-block></header-block>
<div class="stage" id="stage">
  <canvas id="field" tabindex="0" role="img" aria-label="A floor mosaic of the battlefield seen from above. Two armies move across it. The same events are told in words under the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving mosaic. The battle is still told below, step by step.</p>
</div>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="100" step="0.1" value="0"></label>
  <div class="controls__row controls__row--small">
    <label class="pick">Speed <select id="speed"><option value="0.5">Half</option><option value="1" selected>Normal</option><option value="2">Twice</option></select></label>
    <label class="pick"><input type="checkbox" id="names" checked> Names</label>
    <button type="button" class="nk-btn" id="follow" aria-pressed="true">Follow the action</button>
    <button type="button" class="nk-btn" id="closer">Closer</button>
    <button type="button" class="nk-btn" id="farther">Farther</button>
  </div>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 6</p>
  <h2 id="title">Two armies</h2>
  <p id="text">Rome packs its infantry into a deep block. Hannibal pushes the middle of his line forward in a curve.</p>
</section>
<div class="prose">
<h2>Reading the picture</h2>
<p>One figure stands for about <span id="scale">200</span> soldiers. A figure that breaks into loose grey stones has fallen. North is at the top, so Rome starts above, facing south, and Hannibal starts below.</p>
<ul class="key">
  <li><i class="k k--red"></i> Red shields: Rome and its allies</li>
  <li><i class="k k--purple"></i> Purple and ochre: Spaniards and Gauls</li>
  <li><i class="k k--teal"></i> Teal shields: Africans and Carthaginian horsemen</li>
</ul>
<h2>The numbers</h2>
<div class="table-wrap"><table>
  <thead><tr><th scope="col"></th><th scope="col">Rome</th><th scope="col">Hannibal</th></tr></thead>
  <tbody>
    <tr><th scope="row">Infantry</th><td>about 80,000</td><td>about 40,000</td></tr>
    <tr><th scope="row">Cavalry</th><td>about 6,000</td><td>about 10,000</td></tr>
    <tr><th scope="row">Dead, by Polybius</th><td>about 70,000</td><td>about 5,700</td></tr>
    <tr><th scope="row">Dead, by Livy</th><td>about 48,000</td><td>about 8,000</td></tr>
  </tbody>
</table></div>
<p>About 10,000 of the Roman infantry were left to guard the camp and are not shown.</p>
<h2>What is uncertain</h2>
<ul>
  <li><strong>Where it happened.</strong> The river Aufidus, now the Ofanto, has moved since. Scholars disagree about which bank the armies fought on. This picture follows the reading in which Rome’s right flank rests on the river.</li>
  <li><strong>Distances and timing.</strong> The ancient writers give the order of the lines and of events, not measurements or a clock. Every position here is an estimate.</li>
  <li><strong>The dead.</strong> Ancient totals cannot be checked, and some historians think even Livy’s is too high. The picture follows the heavier account.</li>
  <li><strong>Who commanded what.</strong> Polybius puts Hanno on Hannibal’s right wing; Livy names Maharbal. Appian gives the Roman commanders different places.</li>
</ul>
<h2>About the art</h2>
<p>The mosaic is our own design in the Roman manner. It is <em>not</em> a picture that survives from the battle. Laid-stone floors were only beginning to appear in Italy around that time, and the best-known Roman battle mosaic, the <a href="https://smarthistory.org/alexander-mosaic-from-the-house-of-the-faun-pompeii">Alexander Mosaic from Pompeii</a>, was made about 100 years later. So Hannibal is shown here in the art of the people who eventually beat Carthage.</p>
<p>The clothing follows Polybius where he describes it: Spaniards in linen with purple borders, Gauls bare to the waist, Africans carrying captured Roman arms. The other colours are chosen so the sides are easy to tell apart.</p>
<h2>Sources</h2>
<ul>
  <li><a href="${POLY}">Polybius, Histories, book 3, chapters 107 to 118</a>. A Greek writing about seventy years later, and the fullest account.</li>
  <li><a href="${LIVY}">Livy, book 22</a>. A Roman writing about two hundred years later.</li>
  <li><a href="https://www.britannica.com/event/Battle-of-Cannae">Encyclopaedia Britannica, Battle of Cannae</a>.</li>
  <li><a href="https://warhistory.org/article/cannae-216-bc">WarHistory.org, Cannae 216 BC</a>, on where the battlefield was.</li>
  <li><a href="https://www.getty.edu/publications/romanmosaics/catalogue/italy/">J. Paul Getty Museum, Roman Mosaics: Italy</a>, on when mosaics reached Italy.</li>
</ul>
</div>
</main>`.replace('<header-block></header-block>', `<div class="title"><h1>Cannae</h1><p>2 August 216 BC, southern Italy. Hannibal of Carthage against the army of Rome.</p></div>`),
});

const BATTLES = [
  ['Cannae', '216 BC', 'Italy', '/cannae/'],
  ['Red Cliffs', '208', 'China'],
  ['Agincourt', '1415', 'France'],
  ['First Panipat', '1526', 'India'],
  ['Siege of Malta', '1565', 'Malta'],
  ['Austerlitz', '1805', 'Moravia'],
  ['Ayacucho', '1824', 'Peru'],
  ['Gettysburg', '1863', 'United States'],
  ['Adwa', '1896', 'Ethiopia'],
  ['Midway', '1942', 'Pacific Ocean'],
];
page({
  file: 'index.html',
  title: 'Battles',
  description: 'Famous battles from different ages and continents, shown in the art of their place.',
  main: `<main id="main" class="home">
<div class="title"><h1>Battles</h1><p>Ten battles from different ages and continents, each drawn in the art of its place. Cannae is ready; the others are planned.</p></div>
<a class="hero" href="/cannae/"><img src="/cannae.jpg" alt="The Battle of Cannae laid out as a floor mosaic" width="1200" height="750"><span>Watch Cannae, 216 BC</span></a>
<h2>In order of date</h2>
<ol class="line">
${BATTLES.map(([name, year, place, href]) => `  <li${href ? ' class="is-open"' : ''}><span class="line__year">${year}</span> ${href ? `<a href="${href}">${name}</a>` : `<span class="line__name">${name}</span>`} <span class="line__place">${place}${href ? '' : ', not built yet'}</span></li>`).join('\n')}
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
