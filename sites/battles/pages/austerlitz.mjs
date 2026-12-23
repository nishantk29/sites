// Austerlitz's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

page({
  file: 'austerlitz/index.html',
  title: 'Austerlitz, 1805 - Battles',
  description: 'Watch Napoleon split two empires’ armies in the mist, as a surveyor’s watercolour you can play, pause and turn.',
  script: '/js/austerlitz/main.js',
  css: ['/css/theatre.css', '/css/austerlitz.css'],
  preload: '/fonts/prata-latin-400-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Austerlitz</h1><p>2 December 1805, Moravia. The strategy: set a trap.</p><p class="hour" id="hour">7:00 am</p></div>
<div class="stage" id="stage">
  <canvas id="field" tabindex="0" role="img" aria-label="A watercolour of the battlefield seen from the air, looking north. Mist lies in the valleys and three armies move across the hills. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving watercolour. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 8</p>
  <h2 id="title">Seven in the morning: down from the heights</h2>
  <dl class="lesson">
    <div><dt>Napoleon wants</dt><dd id="napoleon">Look weak, and wait.</dd></div><div><dt>The Allies want</dt><dd id="allies">Go round his right and cut the road to Vienna.</dd></div>
  </dl>
  <p class="lesson__why" id="why">Napoleon left the heights to them on purpose. His right looked thin, and they went for it.</p>
  <div class="lesson__end" id="end" hidden>
    <p>The idea: look weak in one place, and strike where the enemy has left himself thin.</p>
    <p class="lesson__where">The same idea as <a href="/midway/">Midway</a>, 1942: the Americans lay in wait where the enemy did not expect them.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the trap close again</button>
  </div>
  <details class="lesson__more"><summary>What happened</summary><p id="text">Mist fills the valleys. The Russians and Austrians march down from the Pratzen heights to turn Napoleon’s right.</p></details>
</section>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn nk-btn--secondary" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="160" step="0.1" value="0"></label>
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
<p>One painted group stands for about <span id="scale">50</span> soldiers. Those lying down have been killed or wounded. Those standing apart without weapons were taken prisoner. The view starts facing north, with the French on the left. Later it turns: up the heights from the French side, and south over the ponds. Figures, houses and trees are drawn many times larger than life so you can make them out.</p>
<ul class="key">
  <li><i class="k k--french"></i> Blue coats: the French</li>
  <li><i class="k k--russian"></i> Green coats: the Russians</li>
  <li><i class="k k--austrian"></i> White coats: the Austrians</li>
</ul>
<p>The hills are real, built from satellite height measurements, but drawn about five times taller than they are so they can be read from the air. The Pratzen heights rise only about 100 m above the streams.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table>
  <thead><tr><th scope="col"><span class="vh">What is counted</span></th><th scope="col">France</th><th scope="col">Allies</th></tr></thead>
  <tbody>
    <tr><th scope="row">Soldiers</th><td>73,000</td><td>73,000 to 85,000</td></tr>
    <tr><th scope="row">Killed</th><td>1,300</td><td rowspan="2">16,000 together</td></tr>
    <tr><th scope="row">Wounded</th><td>6,900</td></tr>
    <tr><th scope="row">Taken prisoner</th><td>570</td><td>11,500</td></tr>
  </tbody>
</table></div>
<p>All numbers are rounded. The Allies are Russia and Austria. Their losses are usually put at about 27,000. Some counts go up to 36,000. The picture shows about 70,000 French and 66,000 Allies, without gun crews.</p>
</aside>
<div class="prose__main">
<h2>The strategy: set a trap</h2>
<p>Napoleon left the Pratzen heights to the Allies and kept his right thin, so that he looked weak. The Allies marched most of their army down off the heights to cut him off from Vienna.</p>
<p>Then Soult climbed out of the mist into the gap, and Napoleon turned south behind the columns left in the valley. A trap works because the enemy sees what he wants to see. The Allies were sure Napoleon was weak, so they did not look at the heights they were leaving.</p>
<h2>How it came to this</h2>
<p>In October 1805 Napoleon beat an Austrian army at Ulm, in southern Germany. In November he took Vienna. But the war was not over. A Russian army under Kutuzov had got away north into Moravia, more Russians and Austrians had joined it, and Napoleon was a long way from home as winter began.</p>
<p>He needed a battle soon, before Prussia could join his enemies. So he acted as if he were afraid of one. He pulled his troops back and left the Pratzen heights, the best ground for miles, to the Allies. Kutuzov was cautious. But two emperors were with the army, Alexander of Russia and Francis of Austria, and the men around them who wanted to attack at once won the argument.</p>
<p>The plan was the work of an Austrian staff officer, Weyrother, who explained it to the generals after midnight, a few hours before it began. Three columns would go down off the heights, break the French right and cut Napoleon off from Vienna. A fourth would follow. That left the middle of the Allied line thin, and the middle was where Napoleon meant to strike.</p>
<p>That same night Napoleon walked among his men. Thousands of them made torches from the straw they slept on. The next day was one year since he had been crowned emperor.</p>
<h2>Why the heights mattered</h2>
<p>The Pratzen is a broad, open swell of farmland that looks over the whole field. An army on top of it can strike down either side. The fourth column was meant to be on its way down, but it was late: Allied cavalry had camped in the wrong place and cut across its path. It was still there, with Kutuzov and both emperors beside it, when the French came up out of the mist.</p>
<p>The column had about 12,000 men. Many were raw recruits, and others were worn out by months of marching. They fought for about two hours. Once they were driven off to the east, the three columns in the valley had French troops in front of them and behind them.</p>
<h2>The flight over the ponds</h2>
<p>By the middle of the afternoon the Allied left had to get away to the south. The Russian guns sank so far into the wet clay that their horses could not pull them out. Some men took to the ice of the Satschan pond, and French cannon fire and the weight of men and guns broke it. The water was freezing but shallow. A rear guard held the French off while the rest escaped along the dyke.</p>
<h2>What happened next</h2>
<p>On 4 December Francis met Napoleon and agreed to stop fighting. The armistice was signed on 6 December, and the Russian army went home. By the Treaty of Pressburg, on 26 December, Austria gave up Venice, the Tyrol and other lands. In August 1806 Francis of Austria laid down the crown of the Holy Roman Empire, which had lasted about a thousand years.</p>
<h2>What historians disagree about</h2>
<ul>
  <li><strong>The frozen ponds.</strong> Napoleon’s bulletin claimed 20,000 Russians drowned. The ponds were drained within days and only two or three bodies were found, with about 150 horses and some 30 guns. A modern historian of the battle, Ian Castle, puts the drowned at about 200. An Austrian general who was there wrote that many died on the ice. The picture shows a few dozen groups crossing and most getting over.</li>
  <li><strong>The hours.</strong> Reports differ by half an hour or more. Soult’s climb is said to have begun at 8, at 8:30 or at 9. The picture uses about 8:45.</li>
  <li><strong>The trap.</strong> Napoleon left the heights to tempt the Allies down, but he settled the final attack only the day before, and the Allies left the plateau more slowly than he expected. Later accounts make the plan look neater than it was.</li>
  <li><strong>Why the Allies lost.</strong> Weyrother was given the blame at the time. Stutterheim, who fought on the Allied side, blamed poor information about where the French were, and a plan made for an enemy who was not standing where they thought. The late fourth column mattered too.</li>
  <li><strong>The sun of Austerlitz.</strong> The sun rising over the mist became part of Napoleon’s legend. He called on it again in 1812, on the morning of Borodino. How suddenly the mist cleared, and at what minute, is our guess.</li>
  <li><strong>Where each unit stood.</strong> The order of events is well recorded. The places between two reported moments, the lanes and the old pond shores are estimates.</li>
</ul>
<h2>About the art</h2>
<p>Napoleon’s army had its own artists. Surveyors of the war ministry’s map office walked the battlefields and painted them from above in watercolour, each view fixed to an hour of the day. This picture is our own work in that manner. It does <em>not</em> copy any one painting. The best-known <a href="https://collections.louvre.fr/en/ark:/53355/cl020212309">watercolours of Austerlitz, by Siméon Fort</a>, were made about 30 years after the battle. It is also the winner’s way of seeing the day.</p>
<h2>Sources</h2>
<ul>
  <li><a href="https://www.gutenberg.org/ebooks/66641">Karl von Stutterheim, A Detailed Account of the Battle of Austerlitz</a>. An Austrian general who fought there, writing in 1807.</li>
  <li><a href="https://zenodo.org/records/2107068/files/article.pdf">J. Holland Rose, The Ice Incident at the Battle of Austerlitz</a>, on what was found in the ponds.</li>
  <li><a href="https://www.napoleon-series.org/military-info/virtual/austerlitz/c_oob.html">The Napoleon Series, order of battle</a>, for the strength of each unit.</li>
  <li><a href="https://www.napoleon-series.org/reviews/military/c_goetz.html">The Napoleon Series, review of Robert Goetz’s 1805: Austerlitz</a>, on the losses and the ponds.</li>
  <li><a href="https://warhistory.org/article/battle-of-austerlitz-2-december-1805-part-ii">WarHistory.org, Battle of Austerlitz</a>, for the hours.</li>
  <li><a href="https://www.austerlitz.org/en/history-trail-of-the-austerlitz-battlefield-list-of-locations/">Austerlitz.org, places on the battlefield today</a>.</li>
  <li><a href="https://collections.louvre.fr/en/ark:/53355/cl020009499">Louvre, a battle view by Giuseppe Bagetti</a>, painted for Napoleon.</li>
  <li><a href="https://www.britannica.com/event/Treaty-of-Pressburg-1805">Encyclopaedia Britannica, Treaty of Pressburg</a>, and <a href="https://napoleon.org/en/history-of-the-two-empires/timelines/creation-of-the-confederation-of-the-rhine-12-july-1806">Fondation Napoléon, the end of the Holy Roman Empire</a>, on what followed.</li>
  <li><a href="https://www.britannica.com/event/Battle-of-Austerlitz">Encyclopaedia Britannica, Battle of Austerlitz</a>, on Prussia, the plans, the night before and the late fourth column.</li>
  <li><a href="https://www.gutenberg.org/ebooks/14290">J. Holland Rose, The Life of Napoleon I, volume 2</a>, on the retreat that was a trick and the meeting after midnight.</li>
  <li><a href="https://www.napoleon.org/en/history-of-the-two-empires/biographies/weyrother-franz-von">Fondation Napoléon, Franz von Weyrother</a>, on who was blamed.</li>
  <li><a href="https://www.gutenberg.org/ebooks/7973">Achilles Rose, Napoleon’s Campaign in Russia</a>, on the sun at Borodino.</li>
  <li>Ground heights: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>, from Copernicus EU-DEM and NASA and USGS SRTM data.</li>
</ul>
</div>
</div>
</main>`,
});
