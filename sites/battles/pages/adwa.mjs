// Adwa's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

const TRECCANI = 'https://www.treccani.it/enciclopedia/adua_(Enciclopedia-Italiana)/';
const WYLDE = 'https://www.habeshahistory.com/travellers/augustus-wylde/read?ch=8';
const ERLICH = 'https://habeshahistory.com/encyclopedia/adwa-battle-of-p0137-a-y3311';
const PATRIOTS = 'https://ethiopiapatriots.org/menelik-3.html';
const MILKIAS = 'https://sahistory.org.za/sites/default/files/archive-files/paulos_milkias_getachew_metaferia_the_battle_ofbook4you.pdf';
const SOHIER = 'https://colonialgeneva.ch/data/files/memoires/11_bataille_adoua.pdf';
const am = (text) => `<span class="am" lang="am">${text}</span>`;

page({
  file: 'adwa/index.html',
  title: 'Adwa, 1896 - Battles',
  description: 'Watch Menelik’s army defeat an Italian invasion at Adwa, as a moving Ethiopian painting you can play, pause and turn.',
  script: '/js/adwa/main.js',
  css: ['/css/theatre.css', '/css/adwa.css'],
  preload: '/fonts/abyssinica-sil-latin-400-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Adwa <span lang="am">ዓድዋ</span></h1><p>1 March 1896, northern Ethiopia. The strategy: catch them divided.</p></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/adwa-small.webp"><img class="stage__still" src="/openings/adwa.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="The hills east of Adwa in the manner of Ethiopian painting, seen from among the soldiers. Two armies march and fight across them. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving painting. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 8</p>
  <h2 id="title">A night march</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>1 March 1896.</strong> The mountains around the town of Adwa, in northern Ethiopia.</p>
    <ul class="opening__sides">
      <li><i class="k k--shamma"></i><span><strong>White:</strong> Emperor Menelik’s army, perhaps 100,000 men, camped out of sight.</span></li>
      <li><i class="k k--khaki"></i><span><strong>Khaki:</strong> General Baratieri’s Italians.</span></li>
      <li><i class="k k--tarbush"></i><span><strong>Red caps:</strong> Eritrean askari with them. About 15,000 men in all.</span></li>
    </ul>
    <p class="opening__why">An Ethiopian army beats a European one, and Italy has to accept that Ethiopia is independent.</p>
  </div>
  <dl class="lesson">
    <div><dt>Menelik wants</dt><dd id="ethiopia">Fight before the food runs out.</dd></div><div><dt>Baratieri wants</dt><dd id="italy">Take the passes before dawn, and strike first.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> the Italian columns marching in the dark. A wrong map pulls one brigade far ahead of the rest.</p>
  <p class="lesson__why" id="why">Neither army could wait. The Italians went forward at night over ground they knew only from a sketch map.</p>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Beat an army one piece at a time, before the pieces can help each other.</p>
    <p class="lesson__where">The same idea as <a href="/austerlitz/">Austerlitz</a>, 1805: Napoleon took the heights between the two halves of the Allied army.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the brigades come apart again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">General Baratieri moves his army forward by moonlight to a line of passes east of Adwa.</p></details>
</section>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn nk-btn--secondary" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="112" step="0.1" value="0"></label>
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
<p>One figure stands for about <span id="scale">100</span> soldiers, and one painted gun for a battery of about five. A figure lying on the ground has been killed.</p>
<p>You stand among the soldiers and look west, so north is on the right. Adwa and the Ethiopian camps are ahead of you, and the Italian army comes from behind.</p>
<ul class="key">
  <li><i class="k k--shamma"></i><span>White cotton wraps, faces turned to you: Menelik’s soldiers</span></li>
  <li><i class="k k--khaki"></i><span>Khaki and white helmets, seen from the side: Italian soldiers</span></li>
  <li><i class="k k--tarbush"></i><span>White uniforms and red caps, seen from the side: askari, Eritrean soldiers in Italian service</span></li>
</ul>
<p>The prisoners led to the camps in the evening and the women carrying water are extra figures, not counted. The figures still standing at the end on Baratieri’s side include the men who were captured and the men who got away.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare compare--panel" role="table">
  <caption class="vh">What was counted on each side</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">What is counted</span></th><th scope="col" role="columnheader">Menelik</th><th scope="col" role="columnheader">Baratieri</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Fighting men</th><td data-label="Menelik">About 100,000<span class="note">Estimates run from 73,000 to 120,000</span></td><td data-label="Baratieri">14,519<span class="note">By the official count; some writers give 17,700</span></td></tr>
    <tr role="row"><th scope="row" role="rowheader">Guns</th><td data-label="Menelik">Some dozens<span class="note">A few of them quick-firing; no agreed count</span></td><td data-label="Baratieri">56</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Killed</th><td data-label="Menelik">4,000 to 7,000</td><td data-label="Baratieri">About 6,000<span class="note">A little over half of them Italian</span></td></tr>
    <tr role="row"><th scope="row" role="rowheader">Wounded</th><td data-label="Menelik">6,000 to 10,000</td><td data-label="Baratieri">About 1,500</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Taken prisoner</th><td data-label="Menelik">Few</td><td data-label="Baratieri">3,000 to 4,000</td></tr>
  </tbody>
</table></div>
<p>Baratieri’s army was about half Italian and half Eritrean. Menelik’s came from every part of the empire, each lord bringing his own men.</p>
</aside>
<div class="prose__main">
<h2>The strategy: catch them divided</h2>
<ul class="points">
  <li><strong>The march.</strong> Baratieri marched in four brigades, each a few kilometres from the next, over hills where nobody could see across.</li>
  <li><strong>The map.</strong> The sketch map was wrong. One brigade went much further than ordered and another took the wrong valley, and the gaps between them decided the day.</li>
  <li><strong>The reserve.</strong> Menelik had many more men and held some back as a reserve.</li>
  <li><strong>One at a time.</strong> He sent them against one brigade at a time, with enough on the spot to win before any help could arrive.</li>
</ul>
<p class="takeaway">No Italian brigade fought beside another.</p>
<h2>Who was there</h2>
<div class="table-wrap"><table class="compare compare--stack" role="table">
  <caption class="vh">Who was there, and what each did</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Name</th><th scope="col" role="columnheader">In Amharic</th><th scope="col" role="columnheader">Part</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Menelik II</th><td data-label="In Amharic">${am('ዳግማዊ ምኒልክ')}</td><td class="wide" data-label="Part">Emperor; held the Shewan reserve</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Taytu Betul</th><td data-label="In Amharic">${am('እቴጌ ጣይቱ ብጡል')}</td><td class="wide" data-label="Part">Empress; brought her own troops</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Ras Makonnen</th><td data-label="In Amharic">${am('ራስ መኮንን')}</td><td class="wide" data-label="Part">The men of Harar</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Ras Mikael</th><td data-label="In Amharic">${am('ራስ ሚካኤል')}</td><td class="wide" data-label="Part">The men of Wollo and the Oromo horsemen</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Ras Mengesha Yohannes</th><td data-label="In Amharic">${am('ራስ መንገሻ ዮሐንስ')}</td><td class="wide" data-label="Part">The men of Tigray</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Ras Alula</th><td data-label="In Amharic">${am('ራስ አሉላ')}</td><td class="wide" data-label="Part">Guarded the north; his scouts reported the march</td></tr>
    <tr role="row"><th scope="row" role="rowheader">King Tekle Haymanot</th><td data-label="In Amharic">${am('ንጉሥ ተክለ ሃይማኖት')}</td><td class="wide" data-label="Part">The men of Gojjam</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Ras Wale</th><td data-label="In Amharic">${am('ራስ ወሌ')}</td><td class="wide" data-label="Part">The men of Yejju</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Fitawrari Gebeyehu</th><td data-label="In Amharic">${am('ፊታውራሪ ገበየሁ')}</td><td class="wide" data-label="Part">Led the vanguard; killed in the first charges</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Oreste Baratieri</th><td></td><td class="wide" data-label="Part">Italian commander; escaped</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Matteo Albertone</th><td></td><td class="wide" data-label="Part">Native Brigade; captured</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Giuseppe Arimondi</th><td></td><td class="wide" data-label="Part">1st Brigade; killed</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Vittorio Dabormida</th><td></td><td class="wide" data-label="Part">2nd Brigade; killed</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Giuseppe Ellena</th><td></td><td class="wide" data-label="Part">Reserve; escaped</td></tr>
  </tbody>
</table></div>
<h2>What is uncertain</h2>
<ul class="points">
  <li><strong>The size of Menelik’s army, and each lord’s share.</strong> Nobody counted it. The Italian staff expected far fewer; the Enciclopedia Italiana later said over 100,000, and the British traveller Augustus Wylde 120,000. The lists of contingents disagree with each other, so the sizes of the groups in the picture are rough.</li>
  <li><strong>Who fought where.</strong> The Italian accounts agree on their own brigades. For the Ethiopian side they often say only “a mass” or “the Shewans”. One account puts Ras Makonnen against Dabormida; Wylde names Alula, Mikael and Mengesha there. The picture uses both: Makonnen first in front of Albertone, then through the gap and onto Dabormida’s rear.</li>
  <li><strong>The hours.</strong> The Italian account has Albertone’s brigade breaking at about eleven. Others put it as early as half past eight.</li>
  <li><strong>Menelik’s hesitation.</strong> Some writers say he thought of withdrawing and was persuaded by Taytu and Ras Mengesha to commit the reserve. The emperor’s own chronicler says little about him that morning.</li>
  <li><strong>Where the emperor was at dawn.</strong> At mass with Abuna Matewos, by Ethiopian tradition. Wylde has him and Taytu watching from the church of Enda Abba Garima.</li>
  <li><strong>Why Albertone went on.</strong> A wrong sketch map, his guides, or his own choice: the Italian inquiry never settled it.</li>
  <li><strong>How Dabormida died.</strong> His body was not identified with certainty.</li>
  <li><strong>The ground.</strong> Positions are estimates set on a simplified map, and the mountains are drawn much lower than they are so the armies stay in view. The far mountains on the horizon are decoration, not the real skyline.</li>
</ul>
<h2>After the battle</h2>
<p>The Italian prisoners were marched south and were released after the peace treaty. About 800 captured askari from Tigray were treated as traitors and had a hand and a foot cut off. Wylde, who visited months later, also wrote of prisoners killed and of the dead being mutilated.</p>
<p>In October 1896 Italy signed the Treaty of Addis Ababa and gave up its claim to a protectorate. Ethiopia stayed independent, and the day is still a national holiday.</p>
<h2>About the art</h2>
<ul class="points">
  <li><strong>The painters.</strong> Ethiopian painters began to paint this battle within a few years of it, first on church walls and soon on cloth. Aleqa Elyas Haylu is said to have shown one to Menelik himself.</li>
  <li><strong>The manner.</strong> They used the manner of church painting: flat colour, a firm black line, and a small set of colours. Most of the canvases now in museums are later, from the 1920s to the 1970s.</li>
  <li><strong>This picture.</strong> The picture here is our own work in that manner, <em>not</em> a copy of any of them, and unlike them it moves about among the soldiers.</li>
  <li><strong>The basket.</strong> In the fifth step the picture changes to coiled basketwork. That is our own design too. Each army colours the ground it has walked over, which is not the same as ground it held. We chose which colours belong to which lord.</li>
  <li><strong>Two rules.</strong> Two rules of the tradition are kept. The righteous look straight at you with both eyes, and the enemy is shown from the side with one. That is the painters’ judgement, and it is why the Italians and the askari are in profile; this page does not share it about the men themselves.</li>
  <li><strong>Saint George.</strong> Saint George rides in an arch on the western sky, because the battle fell on his feast day and the clergy carried his altar tablet onto the field.</li>
  <li><strong>The pennants.</strong> The Ethiopians carry three pennants, red, yellow and green, on one staff. Many paintings show a single striped flag, but that was first made in 1897.</li>
</ul>
<h2>Sources</h2>
<h3>Ethiopian sources</h3>
<ul class="sources">
  <li><a href="${PATRIOTS}">Ethiopian Patriots Association, “Dagmawi Atse Menelik”, part 3</a><span class="note">In Amharic: an Ethiopian list of who stood where, with numbers.</span></li>
  <li><a href="${MILKIAS}">Paulos Milkias and Getachew Metaferia, editors, The Battle of Adwa (2005)</a><span class="note">Essays by Ethiopian historians, with the range of Ethiopian losses.</span></li>
  <li><a href="${ERLICH}">Haggai Erlich, “Adwa, battle of”, Encyclopaedia Aethiopica</a></li>
</ul>
<h3>Italian and British accounts</h3>
<ul class="sources">
  <li><a href="${TRECCANI}">Enciclopedia Italiana (1929), “Adua”</a><span class="note">In Italian: the official strengths and the hours of each fight.</span></li>
  <li><a href="${WYLDE}">Augustus Wylde, Modern Abyssinia (1901), chapter 9</a><span class="note">An English traveller who walked the field that year and spoke to both sides.</span></li>
</ul>
<h3>Modern accounts</h3>
<ul class="sources">
  <li><a href="https://sahistory.org.za/sites/default/files/archive-files/sean_mclachlan_armies_of_the_adowa_campaign_1896book4you.pdf">Sean McLachlan, Armies of the Adowa Campaign 1896 (2011)</a><span class="note">The camps, the dress of both armies, and what happened to the prisoners.</span></li>
  <li><a href="https://www.britannica.com/event/Battle-of-Adwa">Encyclopaedia Britannica, Battle of Adwa</a></li>
</ul>
<h3>The paintings</h3>
<ul class="sources">
  <li><a href="${SOHIER}">Estelle Sohier, “The Battle of Adwa (1896)”</a><span class="note">On the paintings and their rules.</span></li>
  <li><a href="https://smarthistory.org/battle-of-adwa">Smarthistory, Battle of Adwa</a><span class="note">On the paintings and their rules.</span></li>
  <li><a href="https://www.habeshahistory.com/encyclopedia/elyas-haylu-p0303-a-y3834-v2">Encyclopaedia Aethiopica, “Elyas Haylu”</a><span class="note">On the first painters of the battle.</span></li>
</ul>
</div>
</div>
</main>`,
});
