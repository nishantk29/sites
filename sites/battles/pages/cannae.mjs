// Cannae's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

const POLY = 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/3*.html';
const PLUTARCH = 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Plutarch/Lives/Fabius_Maximus*.html';
const LIVY = 'https://www.johndclare.net/AncientHistory/Hannibal_Sources6.html';

page({
  file: 'cannae/index.html',
  title: 'Cannae, 216 BC - Battles',
  description: 'Stand among the men as Hannibal surrounds a Roman army, in a moving mosaic you can play, pause and turn.',
  script: '/js/cannae/main.js',
  css: ['/css/theatre.css', '/css/cannae.css'],
  preload: '/fonts/cinzel-latin-700-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Cannae</h1><p>Southern Italy, summer 216 BC. The strategy: surround them.</p><div class="watch">
  <svg id="chart" viewBox="-84 -64 168 104" role="img" aria-label="A small plan of the field from above, with north at the top and the river Aufidus on the left. Red stones are Rome, purple stones Hannibal’s Spaniards and Gauls, teal stones his Africans and horsemen, and a ring shows where you are.">
    <rect class="land" x="-84" y="-64" width="168" height="104"/><circle id="here" r="6"/><text x="-80" y="35">Aufidus</text>
  </svg>
  <p id="where">On a low rise beside Hannibal, behind his line</p>
</div></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/cannae-small.webp"><img class="stage__still" src="/openings/cannae.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="A moving picture laid in small stones like a Roman mosaic. It follows the battle from among the men and horses, from the rise where Hannibal watches to the field that evening. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving mosaic. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 6</p>
  <h2 id="title">Two armies</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>Summer 216 BC.</strong> A flat plain beside the river Aufidus, in southern Italy.</p>
    <ul class="opening__sides">
      <li><i class="k k--red"></i><span><strong>Red:</strong> Rome and its allies, about 86,000 men.</span></li>
      <li><i class="k k--purple"></i><span><strong>Purple:</strong> Hannibal’s Spaniards and Gauls, in the middle.</span></li>
      <li><i class="k k--teal"></i><span><strong>Teal:</strong> his Africans and horsemen, on the ends. He has about 50,000 in all.</span></li>
    </ul>
    <p class="opening__why">It is one of the worst defeats Rome ever suffered, and armies have studied it ever since.</p>
  </div>
  <dl class="lesson">
    <div><dt>Hannibal wants</dt><dd id="hannibal">Look weak in the middle, so Rome attacks there.</dd></div>
    <div><dt>Rome wants</dt><dd id="rome">Break the thin middle with a deep block of men.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> the middle of Hannibal’s line. It bends back on purpose, while the Africans wait on both ends.</p>
  <p class="lesson__why" id="why">Hannibal had fewer men. He needed the Romans packed tight, so they could not use their numbers.</p>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Let the enemy push into the middle of you, then close in from the sides and from behind.</p>
    <p class="lesson__where">Used again by Babur at First Panipat, 1526, and studied by German generals before 1914.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the ring close again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">Rome, facing south, packs its infantry into an unusually deep block, with horsemen on both wings. Hannibal, facing north, pushes the middle of his line forward in a curve and holds back his best infantry on the two ends.</p></details>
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
<p>You see the battle from among the men, at their true size. The line by the title says where you are standing. At the start you look north past Hannibal, so Rome comes from the far side.</p>
<p>On a large screen a small plan by the title shows the whole field from above. Each of its stones stands for about <span id="scale">200</span> soldiers and disappears when they fall. The ring marks where you are.</p>
<p>In the close-up, where the floor lays itself round the legions, one figure also stands for about 200 men.</p>
<ul class="key">
  <li><i class="k k--red"></i><span>Red shields: Rome and its allies</span></li>
  <li><i class="k k--purple"></i><span>Purple and ochre: Spaniards and Gauls</span></li>
  <li><i class="k k--teal"></i><span>Teal shields: Africans and Carthaginian horsemen</span></li>
</ul>
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare compare--panel" role="table">
  <caption class="vh">What was counted on each side</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">What is counted</span></th><th scope="col" role="columnheader">Rome</th><th scope="col" role="columnheader">Hannibal</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Infantry</th><td data-label="Rome">about 80,000</td><td data-label="Hannibal">about 40,000</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Cavalry</th><td data-label="Rome">about 6,000</td><td data-label="Hannibal">about 10,000</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Dead, by Polybius</th><td data-label="Rome">about 70,000</td><td data-label="Hannibal">about 5,700</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Dead, by Livy</th><td data-label="Rome">about 48,000</td><td data-label="Hannibal">about 8,000</td></tr>
  </tbody>
</table></div>
<p>About 10,000 of the Roman infantry were left to guard the camp and are not shown. Polybius says they were taken prisoner afterwards.</p>
</aside>
<div class="prose__main">
<h2>The strategy: surround them</h2>
<ul class="points">
  <li><strong>The armies.</strong> Hannibal had fewer infantry and better horsemen. He could not win by pushing, so he made Rome push.</li>
  <li><strong>The curve.</strong> His middle fell back in a slow curve while the Africans waited on both ends and his horsemen cleared the wings.</li>
  <li><strong>The squeeze.</strong> The Roman block followed, tighter and tighter, until it was held on three sides and then closed in from behind.</li>
  <li><strong>The idea.</strong> The idea is called double envelopment: hold the enemy in the middle, and bring both ends round.</li>
  <li><strong>Studied since.</strong> Armies have studied Cannae ever since as the model of it. <a href="https://en.wikipedia.org/wiki/Battle_of_Cannae">The German chief of staff Alfred von Schlieffen</a> wrote a book on it, and Babur’s riders went round both ends of the Indian army at <a href="/panipat/">First Panipat</a> in 1526.</li>
</ul>
<p class="takeaway">Soldiers who are packed that close cannot fight with most of their numbers.</p>
<h2>From the ancient writers</h2>
<ul class="points">
  <li><strong>The joke.</strong> Before the battle an officer named Gisco said the size of the Roman army amazed him. Hannibal answered that something else was more amazing: among all those men, not one was called Gisco. <a href="${PLUTARCH}">Plutarch</a> says the officers rode back down the hill laughing.</li>
  <li><strong>The fight on foot.</strong> By the river there was no wheeling round to charge again. Polybius says the riders got down and fought man to man, and Livy that they dragged each other off their horses.</li>
  <li><strong>The consul.</strong> Livy and Plutarch tell how a young officer, Lentulus, found Paullus sitting by a stone, covered in blood, and offered him his horse. Paullus sent him away. Polybius says only that Paullus died of his wounds in the thick of the fight.</li>
  <li><strong>What is arranged.</strong> Nobody wrote down where each man stood or what he looked like, so the places, the faces and the light are ours.</li>
</ul>
<h2>After the battle</h2>
<p>By Livy’s count Rome lost a consul, 29 military tribunes and about 80 senators or men in line for the senate in one afternoon. Capua and other cities in the south of Italy went over to Hannibal.</p>
<p>Rome still refused to talk about peace. It raised new legions and stopped meeting Hannibal in open battle in Italy. Fourteen years later it beat him at Zama, in Africa.</p>
<h2>What historians disagree about</h2>
<ul class="points">
  <li><strong>The date.</strong> A Roman writer puts the battle on 2 August. Rome’s calendar had drifted from the seasons by then, so the real day may have been about a month earlier, near the start of July.</li>
  <li><strong>Where it happened.</strong> The river Aufidus, now the Ofanto, has changed course since. Most historians now put the fight on its right bank, with Rome’s right wing against the river, as shown here. Others have argued for the left bank.</li>
  <li><strong>The dead.</strong> Polybius counts about 70,000 Roman dead and Livy about 48,000. Neither can be checked, and some modern historians think both are too high. The picture is closer to Polybius.</li>
  <li><strong>How much was planned.</strong> Polybius says Hannibal pushed his centre forward on purpose, so that it would give way and draw the legions in. How much of the rest he planned, and how much his officers decided on the day, is still argued over.</li>
  <li><strong>Who commanded what.</strong> Polybius puts Hanno on Hannibal’s right wing; Livy names Maharbal. Polybius has Atilius and Servilius in the Roman centre; Livy names only Servilius. The Hasdrubal who led the heavy cavalry was one of Hannibal’s officers, not his brother of the same name.</li>
  <li><strong>The wind.</strong> Livy says a south-east wind, the Volturnus, blew dust into the Romans’ faces. Polybius does not mention it, so the picture leaves it out.</li>
  <li><strong>Distances and timing.</strong> The ancient writers give the order of the lines and of events, not measurements or a clock. Every position here is an estimate.</li>
</ul>
<h2>About the art</h2>
<ul class="points">
  <li><strong>What it is.</strong> The mosaic is our own design in the Roman manner. It is <em>not</em> a picture that survives from the battle.</li>
  <li><strong>Why a mosaic.</strong> Laid-stone floors were only beginning to appear in Italy around that time, and the best-known Roman battle mosaic, the <a href="https://smarthistory.org/alexander-mosaic-from-the-house-of-the-faun-pompeii">Alexander Mosaic from Pompeii</a>, was made about 100 years later. So Hannibal is shown here in the art of the people who eventually beat Carthage.</li>
  <li><strong>How it is laid.</strong> Each stone has one colour, with mortar round it. A row or two of stones follows the edge of every figure, as the best mosaic makers did it, and the sky and ground run in level rows. Many of the stones look like glass, which Romans came to use on walls, as in the <a href="https://smarthistory.org/neptune-amphitrite-herculaneum">House of Neptune and Amphitrite</a> at Herculaneum.</li>
  <li><strong>The floor that moves.</strong> As the ring closes, you see the field from above, as a floor that lays itself again. Its stones slide from straight rows into a circle. The striped band shows the ring closing. It is not a thing that stood on the field.</li>
  <li><strong>The clothing.</strong> The clothing follows Polybius where he describes it: Spaniards in linen with purple borders, Gauls bare to the waist, Africans carrying captured Roman arms. Rome’s light troops wear wolf skins over their helmets. The other colours are chosen so the sides are easy to tell apart.</li>
  <li><strong>The standards.</strong> The Roman ones carry a wolf, one of the five animals that <a href="https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A1999.02.0137%3Abook%3D10%3Achapter%3D5">Pliny the Elder</a> lists on the early standards, along with the eagle. The crescent and disc were Carthaginian signs, but nobody recorded what Hannibal’s standards looked like.</li>
</ul>
<h2>Sources</h2>
<h3>Ancient writers</h3>
<ul class="sources">
  <li><a href="${POLY}">Polybius, Histories, book 3, chapters 107 to 118</a><span class="note">A Greek writing about seventy years later, and the fullest account.</span></li>
  <li><a href="${LIVY}">Livy, book 22, chapters 44 to 52</a><span class="note">Set beside Polybius. A Roman writing about two hundred years later.</span></li>
  <li><a href="${PLUTARCH}">Plutarch, Life of Fabius Maximus, chapters 15 and 16</a><span class="note">A Greek writing about three hundred years later, for the joke and the wounded consul.</span></li>
  <li><a href="https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A1999.02.0144%3Abook%3D22%3Achapter%3D46">Perseus</a><span class="note">Chapter 46 of Livy is also here.</span></li>
</ul>
<h3>Modern writing</h3>
<ul class="sources">
  <li><a href="https://qart-hadasht.org/sourcecomparisons/cannae">Qart-Hadasht, Cannae across the ancient sources</a><span class="note">On where the four ancient accounts differ.</span></li>
  <li><a href="https://assets.cambridge.org/97805215/16945/excerpt/9780521516945_excerpt.pdf">Michael Fronda, Between Rome and Carthage (Cambridge University Press, 2010)</a><span class="note">Introduction, on the date.</span></li>
  <li><a href="https://warhistory.org/article/cannae-part-iii">WarHistory.org, Cannae, part 3</a><span class="note">On where the battlefield was.</span></li>
  <li><a href="https://www.britannica.com/event/Battle-of-Cannae">Encyclopaedia Britannica, Battle of Cannae</a></li>
  <li><a href="https://en.wikipedia.org/wiki/Battle_of_Cannae">Wikipedia, Battle of Cannae</a><span class="note">On how later armies studied it, including Schlieffen.</span></li>
</ul>
<h3>The art</h3>
<ul class="sources">
  <li><a href="https://www.getty.edu/publications/romanmosaics/catalogue/italy/">J. Paul Getty Museum, Roman Mosaics: Italy</a><span class="note">On when mosaics reached Italy.</span></li>
</ul>
</div>
</div>
</main>`,
});
