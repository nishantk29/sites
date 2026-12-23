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
  <canvas id="field" tabindex="0" role="img" aria-label="A painted cloth of the hills east of Adwa seen from above, in the manner of Ethiopian painting. Two armies move across it. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving painting. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 8</p>
  <h2 id="title">A night march</h2>
  <dl class="lesson">
    <div><dt>Menelik wants</dt><dd id="ethiopia">Fight before the food runs out.</dd></div><div><dt>Baratieri wants</dt><dd id="italy">Take the passes before dawn, and strike first.</dd></div>
  </dl>
  <p class="lesson__why" id="why">Neither army could wait. The Italians went forward at night over ground they knew only from a sketch map.</p>
  <div class="lesson__end" id="end" hidden>
    <p>The idea: beat an army one piece at a time, before the pieces can help each other.</p>
    <p class="lesson__where">The same idea as <a href="/austerlitz/">Austerlitz</a>, 1805: Napoleon took the heights between the two halves of the Allied army.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the brigades come apart again</button>
  </div>
  <details class="lesson__more"><summary>What happened</summary><p id="text">General Baratieri moves his army forward by moonlight to a line of passes east of Adwa.</p></details>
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
<p>One figure stands for about <span id="scale">100</span> soldiers, and one painted gun for a battery of about five. A figure lying on the cloth has been killed. North is at the top. Adwa and the Ethiopian camps are on the left, and the Italian army comes in from the right.</p>
<ul class="key">
  <li><i class="k k--shamma"></i> White cotton wraps, faces turned to you: Menelik’s soldiers</li>
  <li><i class="k k--khaki"></i> Khaki and white helmets, seen from the side: Italian soldiers</li>
  <li><i class="k k--tarbush"></i> White uniforms and red caps, seen from the side: askari, Eritrean soldiers in Italian service</li>
</ul>
<p>Prisoners are not shown apart: the figures still standing at the end on Baratieri’s side include the men who were captured and the men who got away.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table>
  <thead><tr><th scope="col"><span class="vh">What is counted</span></th><th scope="col">Menelik</th><th scope="col">Baratieri</th></tr></thead>
  <tbody>
    <tr><th scope="row">Fighting men</th><td>about 100,000; estimates run from 73,000 to 120,000</td><td>14,519 by the official count; some writers give 17,700</td></tr>
    <tr><th scope="row">Guns</th><td>some dozens, a few of them quick-firing; no agreed count</td><td>56</td></tr>
    <tr><th scope="row">Killed</th><td>4,000 to 7,000</td><td>about 6,000, a little over half of them Italian</td></tr>
    <tr><th scope="row">Wounded</th><td>6,000 to 10,000</td><td>about 1,500</td></tr>
    <tr><th scope="row">Taken prisoner</th><td>few</td><td>3,000 to 4,000</td></tr>
  </tbody>
</table></div>
<p>Baratieri’s army was about half Italian and half Eritrean. Menelik’s came from every part of the empire, each lord bringing his own men.</p>
</aside>
<div class="prose__main">
<h2>The strategy: catch them divided</h2>
<p>Baratieri marched in four brigades, each a few kilometres from the next, over hills where nobody could see across. The sketch map was wrong. One brigade went much further than ordered and another took the wrong valley, and the gaps between them decided the day.</p>
<p>Menelik had many more men and held some back as a reserve. He sent them against one brigade at a time, with enough on the spot to win before any help could arrive. No Italian brigade fought beside another.</p>
<h2>Who was there</h2>
<div class="table-wrap"><table>
  <thead><tr><th scope="col">Name</th><th scope="col">In Amharic</th><th scope="col">Part</th></tr></thead>
  <tbody>
    <tr><th scope="row">Menelik II</th><td>${am('ዳግማዊ ምኒልክ')}</td><td>Emperor; held the Shewan reserve</td></tr>
    <tr><th scope="row">Taytu Betul</th><td>${am('እቴጌ ጣይቱ ብጡል')}</td><td>Empress; brought her own troops</td></tr>
    <tr><th scope="row">Ras Makonnen</th><td>${am('ራስ መኮንን')}</td><td>The men of Harar</td></tr>
    <tr><th scope="row">Ras Mikael</th><td>${am('ራስ ሚካኤል')}</td><td>The men of Wollo and the Oromo horsemen</td></tr>
    <tr><th scope="row">Ras Mengesha Yohannes</th><td>${am('ራስ መንገሻ ዮሐንስ')}</td><td>The men of Tigray</td></tr>
    <tr><th scope="row">Ras Alula</th><td>${am('ራስ አሉላ')}</td><td>Guarded the north; his scouts reported the march</td></tr>
    <tr><th scope="row">King Tekle Haymanot</th><td>${am('ንጉሥ ተክለ ሃይማኖት')}</td><td>The men of Gojjam</td></tr>
    <tr><th scope="row">Ras Wale</th><td>${am('ራስ ወሌ')}</td><td>The men of Yejju</td></tr>
    <tr><th scope="row">Fitawrari Gebeyehu</th><td>${am('ፊታውራሪ ገበየሁ')}</td><td>Led the vanguard; killed in the first charges</td></tr>
    <tr><th scope="row">Oreste Baratieri</th><td></td><td>Italian commander; escaped</td></tr>
    <tr><th scope="row">Matteo Albertone</th><td></td><td>Native Brigade; captured</td></tr>
    <tr><th scope="row">Giuseppe Arimondi</th><td></td><td>1st Brigade; killed</td></tr>
    <tr><th scope="row">Vittorio Dabormida</th><td></td><td>2nd Brigade; killed</td></tr>
    <tr><th scope="row">Giuseppe Ellena</th><td></td><td>Reserve; escaped</td></tr>
  </tbody>
</table></div>
<h2>What is uncertain</h2>
<ul>
  <li><strong>The size of Menelik’s army, and each lord’s share.</strong> Nobody counted it. The Italian staff expected far fewer; the Enciclopedia Italiana later said over 100,000, and the British traveller Augustus Wylde 120,000. The lists of contingents disagree with each other, so the sizes of the groups in the picture are rough.</li>
  <li><strong>Who fought where.</strong> The Italian accounts agree on their own brigades. For the Ethiopian side they often say only “a mass” or “the Shewans”. One account puts Ras Makonnen against Dabormida; Wylde names Alula, Mikael and Mengesha there. The picture uses both: Makonnen first in front of Albertone, then through the gap and onto Dabormida’s rear.</li>
  <li><strong>The hours.</strong> The Italian account has Albertone’s brigade breaking at about eleven. Others put it as early as half past eight.</li>
  <li><strong>Menelik’s hesitation.</strong> Some writers say he thought of withdrawing and was persuaded by Taytu and Ras Mengesha to commit the reserve. The emperor’s own chronicler says little about him that morning.</li>
  <li><strong>Where the emperor was at dawn.</strong> At mass with Abuna Matewos, by Ethiopian tradition. Wylde has him and Taytu watching from the church of Enda Abba Garima.</li>
  <li><strong>Why Albertone went on.</strong> A wrong sketch map, his guides, or his own choice: the Italian inquiry never settled it.</li>
  <li><strong>How Dabormida died.</strong> His body was not identified with certainty.</li>
  <li><strong>The ground.</strong> Positions are estimates set on a simplified map, and the mountains are drawn much lower than they are so the armies stay in view.</li>
</ul>
<h2>After the battle</h2>
<p>The Italian prisoners were marched south and were released after the peace treaty. About 800 captured askari from Tigray were treated as traitors and had a hand and a foot cut off. Wylde, who visited months later, also wrote of prisoners killed and of the dead being mutilated. In October 1896 Italy signed the Treaty of Addis Ababa and gave up its claim to a protectorate. Ethiopia stayed independent, and the day is still a national holiday.</p>
<h2>About the art</h2>
<p>Ethiopian painters began to paint this battle within a few years of it, first on church walls and soon on cloth. Aleqa Elyas Haylu is said to have shown one to Menelik himself. They used the manner of church painting: flat colour, a firm black line, and a small set of colours. Most of the canvases now in museums are later, from the 1920s to the 1970s. The picture here is our own work in that manner, <em>not</em> a copy of any of them, and unlike them it is laid out as a map.</p>
<p>Two rules of the tradition are kept. The righteous look straight at you with both eyes, and the enemy is shown from the side with one. That is the painters’ judgement, and it is why the Italians and the askari are in profile; this page does not share it about the men themselves. And Saint George rides at the top, because the battle fell on his feast day and the clergy carried his altar tablet onto the field.</p>
<p>The Ethiopians carry three pennants, red, yellow and green, on one staff. Many paintings show a single striped flag, but that was first made in 1897.</p>
<h2>Sources</h2>
<ul>
  <li><a href="${PATRIOTS}">Ethiopian Patriots Association, “Dagmawi Atse Menelik”, part 3</a>, in Amharic: an Ethiopian list of who stood where, with numbers.</li>
  <li><a href="${MILKIAS}">Paulos Milkias and Getachew Metaferia, editors, The Battle of Adwa (2005)</a>: essays by Ethiopian historians, with the range of Ethiopian losses.</li>
  <li><a href="${ERLICH}">Haggai Erlich, “Adwa, battle of”, Encyclopaedia Aethiopica</a>.</li>
  <li><a href="${TRECCANI}">Enciclopedia Italiana (1929), “Adua”</a>, in Italian: the official strengths and the hours of each fight.</li>
  <li><a href="${WYLDE}">Augustus Wylde, Modern Abyssinia (1901), chapter 9</a>: an English traveller who walked the field that year and spoke to both sides.</li>
  <li><a href="https://sahistory.org.za/sites/default/files/archive-files/sean_mclachlan_armies_of_the_adowa_campaign_1896book4you.pdf">Sean McLachlan, Armies of the Adowa Campaign 1896 (2011)</a>: the camps, the dress of both armies, and what happened to the prisoners.</li>
  <li><a href="https://www.britannica.com/event/Battle-of-Adwa">Encyclopaedia Britannica, Battle of Adwa</a>.</li>
  <li><a href="${SOHIER}">Estelle Sohier, “The Battle of Adwa (1896)”</a>, and <a href="https://smarthistory.org/battle-of-adwa">Smarthistory, Battle of Adwa</a>, on the paintings and their rules.</li>
  <li><a href="https://www.habeshahistory.com/encyclopedia/elyas-haylu-p0303-a-y3834-v2">Encyclopaedia Aethiopica, “Elyas Haylu”</a>, on the first painters of the battle.</li>
</ul>
</div>
</div>
</main>`,
});
