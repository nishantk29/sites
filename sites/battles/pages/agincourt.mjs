// Agincourt's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

const GESTA = 'https://generic.wordpress.soton.ac.uk/agincourt600/wp-content/uploads/sites/169/2015/10/New-translation-of-the-Latin-text-in-the-Gesta-Henrici-Quinti.pdf';
const MONSTRELET = 'https://deremilitari.org/2013/02/battle-of-agincourt-1415/';
const MORTIMER = 'https://erenow.org/postclassical/1415-henry-v-year-of-glory/24.php';
const ROGERS = 'https://www.heraldtribune.com/story/news/2009/10/25/historians-reassess-battle-agincourt/28898877007';
const CURRY = 'http://theredherring.org/index-342.html';
const WAVRIN = 'https://erenow.org/ww/thebookofwar/10.php';
const ARCHAEOLOGY = 'https://tls509.wixsite.com/archaeologyagincourt';
const CROWD = 'https://www.sciencedirect.com/science/article/abs/pii/S0378475403001551';
const HERITAGE = 'https://britishheritage.org/battle-of-agincourt';

page({
  file: 'agincourt/index.html',
  title: 'Agincourt, 1415 - Battles',
  description: 'Watch the battle of Agincourt on a painted book page you can play, pause and turn, with three estimates of the French army.',
  script: '/js/agincourt/main.js',
  css: ['/css/theatre.css', '/css/agincourt.css'],
  preload: '/fonts/grenze-gotisch-latin-700-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Agincourt</h1><p>25 October 1415, northern France. The strategy: use the ground.</p></div>
<div class="stage" id="stage">
  <canvas id="field" tabindex="0" role="img" aria-label="A page of an illuminated manuscript. Two armies stand up from the painted field and move across it between two woods. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving page. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 7</p>
  <h2 id="title">Two armies wait</h2>
  <dl class="lesson">
    <div><dt>Henry wants</dt><dd id="henry">Fight where the French cannot use their numbers.</dd></div><div><dt>The French want</dt><dd id="france">Wait for the English to come on.</dd></div>
  </dl>
  <p class="lesson__why" id="why">A narrow field between woods suited the smaller army, and it had rained all night.</p>
  <div class="lesson__end" id="end" hidden>
    <p>The idea: pick ground where the enemy’s numbers count for nothing, and let him wear himself out reaching you.</p>
    <p class="lesson__where">Used again at <a href="/gettysburg/">Gettysburg</a>, 1863, where one side held the hills.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the French cross the mud again</button>
  </div>
  <details class="lesson__more"><summary>What happened</summary><p id="text">It has rained all night on newly sown fields. Henry V wants to reach Calais, and a larger French army stands across his road. For hours neither side moves.</p></details>
</section>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn nk-btn--secondary" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="100" step="0.1" value="0"></label>
  <div class="controls__row controls__row--small">
    <label class="pick"><span class="pick__word">Speed</span> <select id="speed"><option value="read" selected>Read along</option><option value="0.5">Half</option><option value="1">Normal</option><option value="2">Twice</option></select></label>
    <label class="pick"><input type="checkbox" id="names" checked> Names</label>
    <button type="button" class="nk-btn nk-btn--secondary" id="follow" aria-pressed="true">Follow the action</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="closer">Closer</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="farther">Farther</button>
  </div>
</div>
</div>
<div class="prose">
<aside class="prose__side">
<fieldset class="readings">
  <legend>How big were the armies? Historians disagree. Pick an estimate to see it on the page.</legend>
  <label><input type="radio" name="reading" value="curry"><span><b>12,000 French</b><span>against 9,000 English. Anne Curry</span></span></label>
  <label><input type="radio" name="reading" value="mortimer" checked><span><b>15,000 French</b><span>against 8,000 English. Ian Mortimer</span></span></label>
  <label><input type="radio" name="reading" value="rogers"><span><b>24,000 French</b><span>against 6,000 English. Clifford Rogers</span></span></label>
</fieldset>
<h2>Reading the picture</h2>
<p>One figure stands for about <span id="scale">40</span> soldiers. North is at the top, so the French start above and the English below. A figure that falls loses its paint and stays on the page as a pen drawing.</p>
<ul class="key">
  <li><i class="k k--england"></i> White with a red cross: Henry’s army, mostly English and Welsh archers</li>
  <li><i class="k k--france"></i> Blue, rose and green over steel: the French</li>
  <li><i class="k k--fallen"></i> Bare vellum: the dead</li>
</ul>
</aside>
<div class="prose__main">
<h2>The strategy: use the ground</h2>
<p>The English army was smaller, tired and mostly archers. The French had far more men, and most of them were knights who needed room to charge. The field was narrow, with woods on both sides, and soaked by a night of rain. Numbers meant little there.</p>
<p>The English archers stood at the sides and shot across the field. The French horsemen were turned back by arrows and stakes. The men on foot crossed the mud in heavy armour, arrived tired, and were squeezed together until they could hardly fight. A bigger army lost to the ground it had to cross.</p>
<h2>What happened next</h2>
<p>Henry marched on to Calais and sailed home. He came back, took Normandy, and in 1420 the Treaty of Troyes made him heir to the French throne and husband of Charles VI’s daughter Catherine. The king’s own son was cut out.</p>
<p>Henry never wore that crown. He died in August 1422, seven weeks before Charles. The war went on for another thirty years, and by 1453 the English had lost everything in France except Calais.</p>
<h2>Why the numbers differ</h2>
<p>The English priest who watched from the baggage counted more than 60,000 French against 6,000 English. No modern historian accepts the first figure. The argument now is about which records to trust.</p>
<ul>
  <li><strong>About 12,000.</strong> Anne Curry works from pay and tax records. They show a plan to raise 9,000 men, and she allows for others who joined. She also finds more English than the chronicles do, about 9,000.</li>
  <li><strong>14,000 to 15,000.</strong> Ian Mortimer starts from the Duke of Berry’s herald, who lists 10,000 men-at-arms, and adds 4,000 to 5,000 archers and crossbowmen. He calls 15,000 against 8,000 or 9,000 the widest gap that is credible.</li>
  <li><strong>About 24,000.</strong> Clifford Rogers accepts the same 10,000 men-at-arms, then counts the armed servant who came with each of them. He puts the English at about 6,000.</li>
</ul>
<p>French pay records for the battle do not survive in full, so nobody can settle it. The picture opens on the middle estimate. How each total splits between the parts of the army is our own estimate.</p>
<h2>The dead</h2>
<div class="table-wrap"><table>
  <thead><tr><th scope="col">Source</th><th scope="col">French</th><th scope="col">English</th></tr></thead>
  <tbody>
    <tr><th scope="row">The English priest</th><td>three dukes, five counts, more than 90 other lords, over 1,500 knights and 4,000 to 5,000 other nobles</td><td>the Duke of York, the Earl of Suffolk, two new knights and nine or ten others</td></tr>
    <tr><th scope="row">Monstrelet</th><td>no total in the chapters used here</td><td>about 1,600</td></tr>
    <tr><th scope="row">English records</th><td>no count</td><td>at least 112</td></tr>
  </tbody>
</table></div>
<h2>What is uncertain</h2>
<ul>
  <li><strong>Where it happened.</strong> The picture uses the traditional site between Azincourt and Tramecourt. Archaeologists have searched there and found no trace of the battle, and some historians now look elsewhere nearby.</li>
  <li><strong>Where the archers stood.</strong> The English priest says there were archers between the three groups of men-at-arms as well as on the wings. Not every historian agrees. The picture follows the priest.</li>
  <li><strong>The stakes.</strong> The accounts say each archer had one. That they were pulled up and planted again after the advance is a sensible guess, not something a witness wrote down.</li>
  <li><strong>Why the prisoners were killed.</strong> The priest says a shout went up that the French horsemen were forming again. Monstrelet adds that Henry gave the order after hearing that his baggage had been attacked. The priest puts that raid at the start of the battle.</li>
  <li><strong>Distances and timing.</strong> No one measured them. Every position here is an estimate.</li>
</ul>
<h2>About the art</h2>
<p>The page is our own work in the manner of books painted in Paris around 1410, when workshops there set blue-hilled landscapes under deep blue skies and filled the margins with gold ivy leaves. The style belongs to the exact years of the battle. The painter known today as the <a href="https://www.oxfordreference.com/display/10.1093/oi/authority.20110803095520471">Boucicaut Master</a> is named after a prayer book made for Marshal Boucicaut, who helped lead the French vanguard, was captured here and died a prisoner in England.</p>
<p>So this is the losing side’s art. It is not a copy of any one picture, and it is not evidence of what the field looked like. The banners follow the arms of the commanders, simplified. Clothing colours are chosen so the sides are easy to tell apart.</p>
<h2>Sources</h2>
<ul>
  <li><a href="${GESTA}">The Deeds of Henry the Fifth</a>, by a priest who sat with the English baggage during the battle. New translation, University of Southampton (PDF).</li>
  <li><a href="${MONSTRELET}">Enguerrand de Monstrelet, Chronicles</a>. A French writer of the next generation.</li>
  <li><a href="${WAVRIN}">Jehan de Wavrin</a>, who says he was with the French army, aged fifteen. He wrote at least thirty years later and leaned on Monstrelet.</li>
  <li><a href="${CURRY}">Anne Curry on the records of both armies</a>.</li>
  <li><a href="${MORTIMER}">Ian Mortimer, 1415: Henry V’s Year of Glory, on the numbers</a>.</li>
  <li><a href="${ROGERS}">Clifford Rogers’s estimate, in a 2009 report on the debate</a>.</li>
  <li><a href="${HERITAGE}">British Heritage, Battle of Agincourt</a>, on the French order of battle and the English dead.</li>
  <li><a href="${ARCHAEOLOGY}">The Agincourt Battlefield Archaeology Project</a>, and two papers that question the traditional site: <a href="https://www.tandfonline.com/doi/abs/10.1163/157407705774928935">an alternative location</a> (2005) and <a href="https://www.cambridge.org/core/books/abs/journal-of-medieval-military-history-xxi/battle-is-its-ground-conflict-analysis-and-a-case-study-of-agincourt-1415/441B4B7113BEA8923B97A6D097899E5F">A Battle is Its Ground</a> (2023).</li>
  <li><a href="https://www.britannica.com/event/Hundred-Years-War/From-the-Treaty-of-Bretigny-to-the-accession-of-Henry-V-1360-1413">Britannica, Hundred Years’ War</a>, on the treaty and what followed.</li>
  <li><a href="${CROWD}">A mathematical model of the crowd at Agincourt</a>, on why the front broke into heaps.</li>
  <li><a href="http://employees.oneonta.edu/farberas/arth/marginal_matters/boucicaut_hours.html">Notes on the Boucicaut Hours</a>, for the borders and the marshal’s later life.</li>
</ul>
</div>
</div>
</main>`,
});
