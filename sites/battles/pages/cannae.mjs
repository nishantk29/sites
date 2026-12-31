// Cannae's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';
import { CHAPTERS } from '../public/js/cannae/battle.js';

const POLY = 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/3*.html';
const PLUTARCH = 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Plutarch/Lives/Fabius_Maximus*.html';
const LIVY = 'https://www.johndclare.net/AncientHistory/Hannibal_Sources6.html';

// The battle in six steps, for Dig deeper.
const STEPS = CHAPTERS.map(({ title, text }) => [title, text]);

// A small plan for each choice, laid in stones like the floor in the picture: Rome in red above, your men below, the best of them
// in teal. x, y, columns, rows, colour.
const stones = (blocks) => `<svg class="plan" viewBox="0 0 72 56" aria-hidden="true" focusable="false">${blocks.map(([x, y, cols, rows, side]) => `<path class="plan__${side}" d="${Array.from({ length: cols * rows }, (_, i) => `M${x + (i % cols) * 5} ${y + Math.floor(i / cols) * 5}h4v4h-4z`).join('')}"/>`).join('')}</svg>`;
const ROME = [14, 5, 9, 4, 'rome'];
const PLANS = {
  middle: stones([ROME, [24, 34, 5, 3, 'best'], [9, 34, 3, 2, 'rest'], [49, 34, 3, 2, 'rest']]),
  ends: stones([ROME, [19, 34, 7, 1, 'rest'], [9, 34, 2, 3, 'best'], [54, 34, 2, 3, 'best']]),
  back: stones([ROME, [9, 44, 11, 1, 'rest'], [24, 49, 5, 1, 'best']]),
};
// Each side's word wears its colour on the floor, the first times it is met, so the picture from above needs no key.
const side = (name) => (words) => `<b class="side side--${name}">${words}</b>`, best = side('best'), rest = side('rest'), rome = side('rome');
const choice = (id, words) => `<button type="button" class="choice" data-choice="${id}">${PLANS[id]}<span>${words}</span></button>`;

page({
  file: 'cannae/index.html',
  title: 'Cannae, 216 BC - Battles',
  description: 'The Romans have far more men than you, and they’re coming straight at your middle. What do you do?',
  script: '/js/cannae/main.js',
  css: ['/css/theatre.css', '/css/story.css', '/css/cannae.css'],
  preload: '/fonts/cinzel-latin-700-normal.woff2',
  main: `<main id="main" class="battle">
<h1 class="vh">Cannae</h1>
<div class="told">
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/cannae-small.webp"><img class="stage__still" src="/openings/cannae.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="A moving picture of the battle, laid in small stones like a Roman floor. Drag or use the arrow keys to look around."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving picture, but the story is all here.</p>
</div>
<section class="tell" aria-label="The story">
  <div class="tell__line" aria-live="polite">
    <p data-beat="more">The Romans have far more men than you.</p>
    <p data-beat="block" hidden>They’re packing them into one deep block and coming straight at your middle.</p>
    <div data-beat="ask" hidden>
      <p>What do you do?</p>
      <div class="choices">
        ${choice('middle', `Put your ${best('best men')} in the middle`)}
        ${choice('ends', `Put your ${best('best men')} on the two ends`)}
        ${choice('back', 'Pull back and wait')}
      </div>
    </div>
    <div data-beat="reply" hidden>
      <p data-when="middle" hidden>That’s a pushing match, against nearly twice your number. Hannibal of Carthage, in your place, sent his ${best('best men')} to the two ends and left his ${rest('middle')} thin.</p>
      <p data-when="ends">So did Hannibal of Carthage, the general in your place. It left his ${rest('middle')} thin, right where the ${rome('Romans')} were heading.</p>
      <p data-when="back" hidden>You’d be safe, but your 50,000 men need feeding. Hannibal of Carthage, in your place, stayed, with his ${best('best men')} on the two ends and his ${rest('middle')} thin.</p>
    </div>
    <p data-beat="gisco" hidden>Beside Hannibal, an officer called Gisco was amazed at the number of Romans.</p>
    <p data-beat="joke" hidden>“Here’s something more amazing,” said Hannibal. “In all that crowd, not one man is called Gisco.” Everyone laughed.</p>
    <p data-beat="river" hidden>First his horsemen, in teal, charged by the river.</p>
    <p data-beat="gone" hidden>They won, and rode on out of sight.</p>
    <p data-beat="stands" hidden>The thin middle stood out in front, Hannibal with it, and let the Romans push.</p>
    <p data-beat="bends" hidden>It bent, and the Romans crowded in.</p>
    <p data-beat="ends" hidden>His best men, on the two ends, turned inwards.</p>
    <p data-beat="behind" hidden>Then his horsemen came back, behind the Romans.</p>
    <p data-beat="inside" hidden>The bigger army was now inside the smaller one.</p>
    <p data-beat="packed" hidden>Packed that tight, only the Romans on the outside could fight.</p>
    <p data-beat="evening" hidden>By evening most of them were dead.</p>
    <p data-beat="cannae" hidden>This was Cannae, in southern Italy, in 216 BC.</p>
    <p data-beat="scipio" hidden>Scipio, a young Roman, got away. Fourteen years later he beat Hannibal, with horsemen riding in from behind.</p>
  </div>
  <div class="tell__row">
    <button type="button" class="nk-btn nk-btn--secondary" id="back" hidden>Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="on">Next</button>
    <span class="tell__end" id="end" hidden>
      <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch again</button>
      <button type="button" class="nk-btn nk-btn--primary" id="dig">Dig deeper</button>
    </span>
  </div>
</section>
</div>
<details class="deeper" id="deeper">
<summary>Dig deeper</summary>
<div class="prose">
<aside class="prose__side">
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare compare--panel" role="table">
  <caption class="vh">What was counted on each side</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">What is counted</span></th><th scope="col" role="columnheader">Rome</th><th scope="col" role="columnheader">Hannibal</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Infantry</th><td data-label="Rome">about 80,000</td><td data-label="Hannibal">about 40,000</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Cavalry</th><td data-label="Rome">about 6,000</td><td data-label="Hannibal">about 10,000</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Dead, as Polybius counted</th><td data-label="Rome">about 70,000</td><td data-label="Hannibal">about 5,700</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Dead, as Livy counted</th><td data-label="Rome">about 48,000</td><td data-label="Hannibal">about 8,000</td></tr>
  </tbody>
</table></div>
<p>About 10,000 of the Roman infantry were left to guard the camp and are not shown, so about 70,000 came at Hannibal. Polybius says the men in the camp were taken prisoner afterwards.</p>
<h2>Who is who</h2>
<p>Hannibal led the army of Carthage, a trading city on the coast of what is now Tunisia, and Rome’s great rival. By <a href="${POLY}">Polybius’s</a> count he had marched it from Spain in five months, fifteen days of that over the Alps. The Romans were led by two consuls, Paullus and Varro, elected for the year.</p>
<ul class="key">
  <li><i class="k k--red"></i><span>Red: Rome and its allies</span></li>
  <li><i class="k k--purple"></i><span>Purple: Hannibal’s Spaniards and Gauls, in the middle</span></li>
  <li><i class="k k--teal"></i><span>Teal: his Africans, on the two ends, and his horsemen</span></li>
</ul>
<p>By the river, the Roman riders are the ones with round red shields. Hannibal’s Africans wore Roman armour they had captured, so look for their teal shields. From above, each man you see stands for about 200.</p>
</aside>
<div class="prose__main">
<h2>The battle, step by step</h2>
<ol class="points">
  ${STEPS.map(([title, text]) => `<li><strong>${title}.</strong> ${text}</li>`).join('\n  ')}
</ol>
<h2>Your three choices</h2>
<ul class="points">
  <li><strong>Best men in the middle.</strong> Meeting a push with your strongest men is the obvious answer. Hannibal would have been pushing against nearly twice as many men on foot, though. That reasoning is ours: the ancient writers tell only the plan he chose.</li>
  <li><strong>Best men on the two ends.</strong> <a href="${POLY}">Polybius</a> says the Spaniards and Gauls stood in the middle, pushed forward in a curve that thinned out towards the sides, with the Africans held back at both ends. Hannibal and his brother Mago stood in the middle with them.</li>
  <li><strong>Pulling back.</strong> <a href="https://en.wikisource.org/wiki/From_the_Founding_of_the_City/Book_22">Livy</a> says that a few weeks earlier only about ten days of grain were left, the Spaniards were ready to desert, and Hannibal thought of making a run for Gaul with his horsemen. Then, Polybius says, he took a Roman grain store at Cannae. That bought him some time, but he still had an army to feed in enemy country.</li>
</ul>
<h2>Why it worked</h2>
<ul class="points">
  <li><strong>Pushing was no use.</strong> Hannibal had fewer infantry and better horsemen. He could not win by pushing, so he made Rome push.</li>
  <li><strong>Crowding.</strong> Each step back by Hannibal’s middle drew the legions deeper in, and each step they took after it packed them tighter. In a crowd that tight, only the men on the outside can reach an enemy.</li>
  <li><strong>Its name.</strong> Holding the enemy in the middle and bringing both ends round is called double envelopment.</li>
  <li><strong>Copied since.</strong> <a href="https://en.wikipedia.org/wiki/Battle_of_Cannae">The German chief of staff Alfred von Schlieffen</a> wrote a book on Cannae. In 1526 Babur won much the same way in India, with riders sent round both ends of a bigger army, at <a href="/panipat/">First Panipat</a>.</li>
</ul>
<h2>From the ancient writers</h2>
<ul class="points">
  <li><strong>The joke.</strong> Before the battle an officer named Gisco said the size of the Roman army amazed him. Hannibal answered that something else was more amazing: among all those men, not one was called Gisco. <a href="${PLUTARCH}">Plutarch</a> says the officers rode back down the hill laughing.</li>
  <li><strong>The fight on foot.</strong> By the river there was no wheeling round to charge again. Polybius says the riders got down and fought man to man, and Livy that they dragged each other off their horses.</li>
  <li><strong>The consul.</strong> Livy and Plutarch tell how a young officer, Lentulus, found Paullus sitting by a stone, covered in blood, and offered him his horse. Paullus sent him away. Polybius says only that Paullus died of his wounds in the thick of the fight.</li>
  <li><strong>What we filled in.</strong> Nobody wrote down where each man stood or what he looked like. We chose the places, the faces and the light.</li>
</ul>
<h2>After the battle</h2>
<p>By Livy’s count Rome lost a consul, 29 military tribunes and about 80 senators or men in line for the senate in one afternoon. Capua and other cities in the south of Italy went over to Hannibal.</p>
<p>Rome still refused to talk about peace. It raised new legions and stopped meeting Hannibal in open battle in Italy. Fourteen years later it beat him at Zama, in Africa.</p>
<p>The Roman general at Zama was Scipio. By Livy’s account he had been a young officer at Cannae, and took charge of the men who reached the town of Canusium. At Zama, <a href="https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/15*.html">Polybius</a> says, his horsemen came back from chasing Hannibal’s and fell on the rear of his army.</p>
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
  <li><strong>The view from above.</strong> When the story looks down on the field, you see it as a floor that lays itself. As the ring closes, its stones slide from straight rows into a circle. The white line shows the ring closing. It is not a thing that stood on the field. The light troops, who had fallen back behind the lines, are left out of it, and so are the horsemen until they come back.</li>
  <li><strong>The clothing.</strong> The clothing follows Polybius where he describes it: Spaniards in linen with purple borders, Gauls bare to the waist, Africans carrying captured Roman arms. Rome’s light troops wear wolf skins over their helmets. The other colours are chosen so the sides are easy to tell apart, and from above the Spaniards and Gauls are all purple for the same reason.</li>
  <li><strong>The standards.</strong> The Roman ones carry a wolf, one of the five animals that <a href="https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A1999.02.0137%3Abook%3D10%3Achapter%3D5">Pliny the Elder</a> lists on the early standards, along with the eagle. The crescent and disc were Carthaginian signs, but nobody recorded what Hannibal’s standards looked like.</li>
</ul>
<h2>Sources</h2>
<h3>Ancient writers</h3>
<ul class="sources">
  <li><a href="${POLY}">Polybius, Histories, book 3, chapters 107 to 118</a><span class="note">A Greek writing about seventy years later, and the fullest account. Chapter 56 has the march from Spain.</span></li>
  <li><a href="${LIVY}">Livy, book 22, chapters 44 to 52</a><span class="note">Set beside Polybius. A Roman writing about two hundred years later.</span></li>
  <li><a href="https://en.wikisource.org/wiki/From_the_Founding_of_the_City/Book_22">Livy, book 22, the whole book</a><span class="note">Chapters 40 and 43 on Hannibal’s grain, chapter 53 on Scipio.</span></li>
  <li><a href="https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/15*.html">Polybius, Histories, book 15, chapter 14</a><span class="note">On the horsemen at Zama.</span></li>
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
<p><a href="#main">Back to the story</a></p>
</div>
</div>
</details>
</main>`,
});
