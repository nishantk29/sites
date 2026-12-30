// First Panipat's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

const MEMOIR = 'https://www.gutenberg.org/ebooks/44608';

page({
  file: 'panipat/index.html',
  title: 'First Panipat, 1526 - Battles',
  description: 'Stand among the riders as Babur’s small army surrounds the Sultan of Delhi’s, in a moving painting you can play, pause and turn.',
  script: '/js/panipat/main.js',
  css: ['/css/theatre.css', '/css/panipat.css'],
  preload: '/fonts/aref-ruqaa-latin-700-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>First Panipat</h1><p>April 1526, north of Delhi, India. The strategy: surround them.</p></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/panipat-small.webp"><img class="stage__still" src="/openings/panipat.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="A painted battlefield on a flat plain, seen from among the riders. Horsemen, foot soldiers and elephants in bright coats meet at a wall of carts. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving painting. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 7</p>
  <h2 id="title">A wall of carts</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>April 1526.</strong> A flat plain at Panipat, north of Delhi, in India.</p>
    <ul class="opening__sides">
      <li><i class="k k--warm"></i><span><strong>Red, orange and yellow:</strong> Babur’s army, 12,000 to 25,000 men.</span></li>
      <li><i class="k k--cool"></i><span><strong>Blue, green and white:</strong> Sultan Ibrahim’s army, 30,000 to 50,000 men, with elephants. It arrives at first light.</span></li>
    </ul>
    <p class="opening__why">Babur wins, and it starts the Mughal Empire. Mughal rule in India lasts more than 300 years.</p>
  </div>
  <dl class="lesson">
    <div><dt>Babur wants</dt><dd id="babur">Make the enemy come to a wall.</dd></div><div><dt>Ibrahim wants</dt><dd id="ibrahim">Charge the small army in front of him.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> the wall of carts in Babur’s middle. The gaps in it are for his own horsemen.</p>
  <p class="lesson__why" id="why">Babur had fewer men. Carts tied together held his middle, with gaps for his own horsemen.</p>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Hold the front with a wall, and send fast horsemen round both ends.</p>
    <p class="lesson__where">The same shape as <a href="/cannae/">Cannae</a>, 1,700 years earlier.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the horsemen ride round again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">Babur has waited here for a week. The town of Panipat guards his right. In front, about 700 carts are tied together with rawhide ropes.</p></details>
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
<h2>Reading the picture</h2>
<p>One figure stands for about <span id="scale">100</span> soldiers. You stand among them, mostly on Babur’s side, and at noon among the Sultan’s men.</p>
<p>Press Farther a few times to rise above the plain and see the whole field, with the town named on the ground.</p>
<p>A figure that falls stays where it fell, and its colours fade.</p>
<ul class="key">
  <li><i class="k k--warm"></i><span>Red, orange and yellow coats, most with helmets: Babur’s men</span></li>
  <li><i class="k k--cool"></i><span>Blue, green and white coats, with turbans: the Sultan’s men</span></li>
  <li><i class="k k--grey"></i><span>Elephants: the Sultan’s. He rides the one with the gold canopy</span></li>
  <li><i class="k k--fallen"></i><span>Faded and lying down: the dead</span></li>
</ul>
<p>Some things are drawn far fewer than they were. The 16 elephants stand for hundreds, and the 11 carts for about 700. Babur rides under the red parasol.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare compare--panel" role="table">
  <caption class="vh">What was counted on each side</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">What is counted</span></th><th scope="col" role="columnheader">Babur</th><th scope="col" role="columnheader">Sultan Ibrahim</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Men, as Babur tells it</th><td data-label="Babur">12,000</td><td data-label="Sultan Ibrahim">100,000</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Men, modern estimates</th><td data-label="Babur">12,000 to 25,000</td><td data-label="Sultan Ibrahim">30,000 to 50,000</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Elephants</th><td data-label="Babur">None</td><td data-label="Sultan Ibrahim">About 1,000<span class="note">As Babur tells it</span></td></tr>
    <tr role="row"><th scope="row" role="rowheader">Cannon</th><td data-label="Babur">A few</td><td data-label="Sultan Ibrahim">None recorded</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Dead</th><td data-label="Babur">Not recorded</td><td data-label="Sultan Ibrahim">15,000 to 16,000<span class="note">By Babur’s count</span></td></tr>
  </tbody>
</table></div>
<p>Babur’s 12,000 were counted four months before the battle, “good and bad”. The higher modern figure adds allies who joined him on the march.</p>
<p>Some modern writers put the elephants at a few hundred. He does not say how many matchlocks he had. In Agra he later heard that 40,000 to 50,000 had died.</p>
<p>The picture shows about 13,000 men for Babur and about 43,000 for the Sultan, and nearly 20,000 of the Sultan’s men dead.</p>
</aside>
<div class="prose__main">
<h2>The strategy: surround them</h2>
<ul class="points">
  <li><strong>The armies.</strong> Babur had a smaller army, but he had guns and he had time to build.</li>
  <li><strong>The wall.</strong> His carts made a wall that horsemen and elephants could not ride through, and the gaps let his own riders out.</li>
  <li><strong>The trap.</strong> When the Sultan’s army stopped at the wall and crowded together, Babur sent his flanking parties round both ends. The Sultan’s men could not turn in time.</li>
  <li><strong>The shape.</strong> It is the same shape as <a href="/cannae/">Cannae</a>: hold the middle, bring both ends round.</li>
</ul>
<p class="takeaway">The difference is the wall of carts and guns, which held the middle without needing to give ground.</p>
<h2>After the battle</h2>
<p>Babur was in Delhi three days later and in Agra within two weeks. He did not treat the campaign as a raid and go home to Kabul. He stayed, and the kingdom he founded is the one now called the Mughal Empire.</p>
<p>It was not yet safe. In 1527 he beat a league of Rajput rulers led by Rana Sanga of Mewar at Khanua, and in 1529 the Afghans and the Sultan of Bengal on the river Ghaghara. He died in 1530.</p>
<p>His son Humayun lost the kingdom to the Afghan leader Sher Shah in 1540 and won it back in 1555. Under Babur’s grandson Akbar it became one of the great states of its age, and it lasted, at least in name, until 1857.</p>
<h2>Whose story this is</h2>
<p>Nearly everything known about the day comes from one man: Babur, who won it and wrote it down in his memoir. He is an unusually frank writer. He records a night raid that failed and admits that his own men were afraid.</p>
<p>But it is still the winner’s account. He praises his own plan, calls the young Sultan unskilled, and had every reason to make the army he beat sound large.</p>
<p>Nothing written at the time survives from the Sultan’s side. The Afghan histories that tell it were written decades later, under the rule of Babur’s descendants. So Ibrahim Lodi’s army is shown here mostly as Babur saw it, from the other side of the carts.</p>
<h2>What is uncertain</h2>
<ul class="points">
  <li><strong>The date.</strong> Babur gives Friday, the 8th of Rajab, 932, in the Islamic calendar. Books turn that into either 20 or 21 April 1526.</li>
  <li><strong>Which way they faced.</strong> Babur says only that the town was on his right, the carts in front and the ditch on his left. Here he faces south, towards Delhi. That is a guess, and so is every distance and every timing.</li>
  <li><strong>Which side the Sultan leaned to.</strong> One English translation says the Sultan’s army first leaned towards Babur’s right, and another says his left. The picture follows the first.</li>
  <li><strong>How the Sultan’s army was drawn up.</strong> Babur mentions its centre, its right and left, and its elephants. The rest of its order here is a guess. That the elephants led is the usual reading, not his words.</li>
  <li><strong>What the guns did.</strong> <p>Many retellings say the noise of the cannon made the elephants turn and trample their own side. Babur does not say so. He says his gunners “made good shots”, and that arrows from every side crowded the enemy together.</p><p>Several historians think the horse archers decided the day, and the few slow guns added to it. How much the matchlock men fired is not recorded either.</p></li>
  <li><strong>The dead.</strong> Translators differ on whether Babur’s 15,000 to 16,000 includes the five or six thousand who died around the Sultan. The picture shows a number in between. It also shows a few of Babur’s men fallen, though no count of his losses survives.</li>
</ul>
<h2>About the art</h2>
<ul class="points">
  <li><strong>What it is.</strong> The painting is our own work in the manner of the Mughal court. It is <em>not</em> a picture from 1526, and no picture of the battle survives from that time.</li>
  <li><strong>Mughal painting came later.</strong> Mughal painting did not exist yet. Babur’s son Humayun brought two master painters from Persia in 1555, and it was Babur’s grandson Akbar who built the great workshop where Persian and Indian artists worked side by side.</li>
  <li><strong>The model.</strong> In 1589 Akbar had his grandfather’s memoir translated from Turkic into Persian, and in the 1590s his painters made several illustrated copies. Their battle scenes are the model here: flat bright colour, fine dark outlines, curled clouds, pastel rocks. Those painters looked down on the field, and here you stand among the riders. The rocks on the horizon are their habit, since the real plain is flat.</li>
  <li><strong>The victor’s picture.</strong> So this is Panipat as the victor’s family pictured it about 65 years later, with the armour, guns and dress of the painters’ own day.</li>
  <li><strong>The enamel.</strong> While the guns fire, the picture changes to enamel, coloured glass laid between gold wires. That is our own design too. One drop of glass is about 100 men, and Babur’s riders are spread out so you can follow them.</li>
  <li><strong>The colours.</strong> The warm and cool coats are our choice, so the two sides are easy to tell apart.</li>
</ul>
<h2>Sources</h2>
<h3>The memoir</h3>
<ul class="sources">
  <li><a href="${MEMOIR}">Babur, the Baburnama, translated by Annette Beveridge (1922)</a><span class="note">The events of the year 932. The main source, and one side’s.</span></li>
  <li>Babur, the Baburnama, translated by Wheeler Thackston (1996)<span class="note">The modern translation, which differs in places.</span></li>
</ul>
<h3>Modern writing</h3>
<ul class="sources">
  <li><a href="https://www.britannica.com/event/First-Battle-of-Panipat-1526">Encyclopaedia Britannica, First Battle of Panipat</a></li>
  <li><a href="https://www.britannica.com/biography/Babur">Encyclopaedia Britannica, Babur</a><span class="note">For what followed.</span></li>
  <li><a href="https://panipat.gov.in/first-battle">Panipat district, First Battle of Panipat</a><span class="note">For modern estimates of the armies.</span></li>
</ul>
<h3>The art</h3>
<ul class="sources">
  <li><a href="https://www.metmuseum.org/essays/the-art-of-the-mughals-before-1600">The Metropolitan Museum of Art, The Art of the Mughals before 1600</a></li>
  <li><a href="https://www.vam.ac.uk/articles/the-arts-of-the-mughal-empire">Victoria and Albert Museum, The arts of the Mughal Empire</a><span class="note">On the translation of 1589 and the illustrated copies.</span></li>
  <li><a href="https://searcharchives.bl.uk/catalog/032-002800042">British Library, manuscript Or 3714</a><span class="note">An illustrated copy of the memoir finished about 1590 to 1593.</span></li>
  <li><a href="https://asia.si.edu/explore-art-culture/collections/collections-areas/southasian-himalayan/discovering-babur/writing-my-truth-the-mughal-emperor-babur/making-the-baburnama">Smithsonian National Museum of Asian Art, Making the Baburnama</a></li>
</ul>
</div>
</div>
</main>`,
});
