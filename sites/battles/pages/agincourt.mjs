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
  description: 'Stand among the men at the battle of Agincourt, in a moving painting you can play, pause and turn, with three estimates of the French army.',
  script: '/js/agincourt/main.js',
  css: ['/css/theatre.css', '/css/agincourt.css'],
  preload: '/fonts/grenze-gotisch-latin-700-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Agincourt</h1><p>25 October 1415, northern France. The strategy: use the ground.</p></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/agincourt-small.webp"><img class="stage__still" src="/openings/agincourt.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="A painted battlefield between two autumn woods, seen from among the men. Archers, knights and horses move through the wet field under their banners. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving picture. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 7</p>
  <h2 id="title">Two armies wait</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>25 October 1415.</strong> A muddy field between two woods, in northern France.</p>
    <ul class="opening__sides">
      <li><i class="k k--england"></i><span><strong>White with a red cross:</strong> Henry V’s army, mostly archers, 6,000 to 9,000 men.</span></li>
      <li><i class="k k--france"></i><span><strong>Blue, rose and green:</strong> the French, 12,000 to 24,000 men.</span></li>
    </ul>
    <p class="opening__why">It leads to Henry V being named heir to the French crown within five years.</p>
  </div>
  <dl class="lesson">
    <div><dt>Henry wants</dt><dd id="henry">Fight where the French cannot use their numbers.</dd></div><div><dt>The French want</dt><dd id="france">Wait for the English to come on.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> the narrow, muddy field. The French cannot spread out, and their horsemen cannot pass the stakes.</p>
  <p class="lesson__why" id="why">A narrow field between woods suited the smaller army, and it had rained all night.</p>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Pick ground where the enemy’s numbers count for nothing, and let him wear himself out reaching you.</p>
    <p class="lesson__where">Used again at <a href="/gettysburg/">Gettysburg</a>, 1863, where one side held the hills.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the French cross the mud again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">It has rained all night on newly sown fields. Henry V wants to reach Calais, and a larger French army stands across his road. For hours neither side moves.</p></details>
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
  <legend>How big were the armies? <small>Historians disagree. Pick an estimate to see it in the picture.</small></legend>
  <label><input type="radio" name="reading" value="curry"><span class="estimate"><span class="estimate__who">Anne Curry</span><span class="estimate__sides"><span><i>French</i><b>12,000</b></span><span><i>English</i><b>9,000</b></span></span></span></label>
  <label><input type="radio" name="reading" value="mortimer" checked><span class="estimate"><span class="estimate__who">Ian Mortimer</span><span class="estimate__sides"><span><i>French</i><b>15,000</b></span><span><i>English</i><b>8,000</b></span></span></span></label>
  <label><input type="radio" name="reading" value="rogers"><span class="estimate"><span class="estimate__who">Clifford Rogers</span><span class="estimate__sides"><span><i>French</i><b>24,000</b></span><span><i>English</i><b>6,000</b></span></span></span></label>
</fieldset>
<h2>Reading the picture</h2>
<p>One figure stands for about <span id="scale">40</span> soldiers. You stand among them, first with the English and then with the French.</p>
<p>Press Farther a few times to rise above the woods and see the whole field, with the villages named and north at the top.</p>
<p>A figure that falls stays where it fell, grey with mud.</p>
<ul class="key">
  <li><i class="k k--england"></i><span>White with a red cross: Henry’s army, mostly English and Welsh archers</span></li>
  <li><i class="k k--france"></i><span>Blue, rose and green over steel: the French</span></li>
  <li><i class="k k--fallen"></i><span>Grey with mud: the dead</span></li>
</ul>
</aside>
<div class="prose__main">
<h2>The strategy: use the ground</h2>
<ul class="points">
  <li><strong>The armies.</strong> The English army was smaller, tired and mostly archers. The French had far more men, and most of them were knights who needed room to charge.</li>
  <li><strong>The ground.</strong> The field was narrow, with woods on both sides, and soaked by a night of rain. Numbers meant little there.</li>
  <li><strong>The archers.</strong> The English archers stood at the sides and shot across the field. The French horsemen were turned back by arrows and stakes.</li>
  <li><strong>The men on foot.</strong> The men on foot crossed the mud in heavy armour, arrived tired, and were squeezed together until they could hardly fight.</li>
</ul>
<p class="takeaway">A bigger army lost to the ground it had to cross.</p>
<h2>Why the numbers differ</h2>
<p>The English priest who watched from the baggage counted more than 60,000 French against 6,000 English. No modern historian accepts the first figure. The argument now is about which records to trust.</p>
<div class="table-wrap"><table class="compare compare--cards" role="table">
  <caption class="vh">Three modern estimates of the two armies</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Historian</th><th scope="col" role="columnheader">French</th><th scope="col" role="columnheader">English</th><th scope="col" role="columnheader">How they get there</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Anne Curry</th><td role="cell" class="num" data-label="French">About 12,000</td><td role="cell" class="num" data-label="English">About 9,000</td><td role="cell" class="wide" data-label="How she gets there">Works from pay and tax records. They show a plan to raise 9,000 men, and she allows for others who joined. She also finds more English than the chronicles do.</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Ian Mortimer</th><td role="cell" class="num" data-label="French">14,000 to 15,000</td><td role="cell" class="num" data-label="English">8,000 or 9,000</td><td role="cell" class="wide" data-label="How he gets there">Starts from the Duke of Berry’s herald, who lists 10,000 men-at-arms, and adds 4,000 to 5,000 archers and crossbowmen. He calls 15,000 against 8,000 or 9,000 the widest gap that is credible.</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Clifford Rogers</th><td role="cell" class="num" data-label="French">About 24,000</td><td role="cell" class="num" data-label="English">About 6,000</td><td role="cell" class="wide" data-label="How he gets there">Accepts the same 10,000 men-at-arms, then counts the armed servant who came with each of them. He puts the English at about 6,000.</td></tr>
  </tbody>
</table></div>
<p class="note">French pay records for the battle do not survive in full, so nobody can settle it. The picture opens on the middle estimate. How each total splits between the parts of the army is our own estimate.</p>
<h2>The dead</h2>
<div class="table-wrap"><table class="compare compare--stack" role="table">
  <caption class="vh">The dead on each side, by who counted</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Who counted</th><th scope="col" role="columnheader">French dead</th><th scope="col" role="columnheader">English dead</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">The English priest</th>
      <td role="cell" data-label="French dead"><ul><li>Three dukes</li><li>Five counts</li><li>More than 90 other lords</li><li>Over 1,500 knights</li><li>4,000 to 5,000 other nobles</li></ul></td>
      <td role="cell" data-label="English dead"><ul><li>The Duke of York</li><li>The Earl of Suffolk</li><li>Two new knights</li><li>Nine or ten others</li></ul></td></tr>
    <tr role="row"><th scope="row" role="rowheader">Monstrelet</th>
      <td role="cell" class="none" data-label="French dead">No total in the chapters used here</td>
      <td role="cell" class="num" data-label="English dead">About 1,600</td></tr>
    <tr role="row"><th scope="row" role="rowheader">English records</th>
      <td role="cell" class="none" data-label="French dead">No count</td>
      <td role="cell" class="num" data-label="English dead">At least 112</td></tr>
  </tbody>
</table></div>
<h2>After the battle</h2>
<p>Henry marched on to Calais and sailed home. He came back, took Normandy, and in 1420 the Treaty of Troyes made him heir to the French throne and husband of Charles VI’s daughter Catherine. The king’s own son was cut out.</p>
<p>Henry never wore that crown. He died in August 1422, seven weeks before Charles. The war went on for another thirty years, and by 1453 the English had lost everything in France except Calais.</p>
<h2>What is uncertain</h2>
<ul class="points">
  <li><strong>Where it happened.</strong> The picture uses the traditional site between Azincourt and Tramecourt. Archaeologists have searched there and found no trace of the battle, and some historians now look elsewhere nearby.</li>
  <li><strong>Where the archers stood.</strong> The English priest says there were archers between the three groups of men-at-arms as well as on the wings. Not every historian agrees. The picture follows the priest.</li>
  <li><strong>The stakes.</strong> The accounts say each archer had one. That they were pulled up and planted again after the advance is a sensible guess, not something a witness wrote down.</li>
  <li><strong>Why the prisoners were killed.</strong> The priest says a shout went up that the French horsemen were forming again. Monstrelet adds that Henry gave the order after hearing that his baggage had been attacked. The priest puts that raid at the start of the battle.</li>
  <li><strong>Distances and timing.</strong> No one measured them. Every position here is an estimate.</li>
</ul>
<h2>About the art</h2>
<ul class="points">
  <li><strong>The style.</strong> The picture is our own work in the manner of books painted in Paris around 1410. Workshops there set blue hills under deep blue skies and drew the sun in gold, with its rays. The style belongs to the exact years of the battle. Those painters looked on from outside, and here you stand among the men.</li>
  <li><strong>The painter.</strong> The painter known today as the <a href="https://www.oxfordreference.com/display/10.1093/oi/authority.20110803095520471">Boucicaut Master</a> is named after a prayer book made for Marshal Boucicaut, who helped lead the French vanguard, was captured here and died a prisoner in England.</li>
  <li><strong>The embroidery.</strong> Partway through the crush the picture changes to wool sewn on linen. That is our own design too. It shows only the men in the middle of the field. How deep the mud lies on each man is invented.</li>
  <li><strong>How to read it.</strong> So this is the losing side’s art. It is not a copy of any one picture, and it is not evidence of what the field looked like.</li>
  <li><strong>Banners and colours.</strong> The banners follow the arms of the commanders, simplified. Clothing colours are chosen so the sides are easy to tell apart.</li>
</ul>
<h2>Sources</h2>
<h3>Chroniclers</h3>
<ul class="sources">
  <li><a href="${GESTA}">The Deeds of Henry the Fifth</a><span class="note">By a priest who sat with the English baggage during the battle. New translation, University of Southampton (PDF).</span></li>
  <li><a href="${MONSTRELET}">Enguerrand de Monstrelet, Chronicles</a><span class="note">A French writer of the next generation.</span></li>
  <li><a href="${WAVRIN}">Jehan de Wavrin</a><span class="note">He says he was with the French army, aged fifteen. He wrote at least thirty years later and leaned on Monstrelet.</span></li>
</ul>
<h3>Modern historians and writers</h3>
<ul class="sources">
  <li><a href="${CURRY}">Anne Curry</a><span class="note">On the records of both armies.</span></li>
  <li><a href="${MORTIMER}">Ian Mortimer, 1415: Henry V’s Year of Glory</a><span class="note">On the numbers.</span></li>
  <li><a href="${ROGERS}">Clifford Rogers</a><span class="note">His estimate, in a 2009 report on the debate.</span></li>
  <li><a href="${HERITAGE}">British Heritage, Battle of Agincourt</a><span class="note">On the French order of battle and the English dead.</span></li>
</ul>
<h3>The battlefield</h3>
<ul class="sources">
  <li><a href="${ARCHAEOLOGY}">The Agincourt Battlefield Archaeology Project</a></li>
  <li><a href="https://www.tandfonline.com/doi/abs/10.1163/157407705774928935">An alternative location</a> (2005)<span class="note">A paper that questions the traditional site.</span></li>
  <li><a href="https://www.cambridge.org/core/books/abs/journal-of-medieval-military-history-xxi/battle-is-its-ground-conflict-analysis-and-a-case-study-of-agincourt-1415/441B4B7113BEA8923B97A6D097899E5F">A Battle is Its Ground</a> (2023)<span class="note">A paper that questions the traditional site.</span></li>
</ul>
<h3>Background</h3>
<ul class="sources">
  <li><a href="https://www.britannica.com/event/Hundred-Years-War/From-the-Treaty-of-Bretigny-to-the-accession-of-Henry-V-1360-1413">Britannica, Hundred Years’ War</a><span class="note">On the treaty and what followed.</span></li>
  <li><a href="${CROWD}">A mathematical model of the crowd at Agincourt</a><span class="note">On why the front broke into heaps.</span></li>
  <li><a href="http://employees.oneonta.edu/farberas/arth/marginal_matters/boucicaut_hours.html">Notes on the Boucicaut Hours</a><span class="note">For the style and the marshal’s later life.</span></li>
</ul>
</div>
</div>
</main>`,
});
