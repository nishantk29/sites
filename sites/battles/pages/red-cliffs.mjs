// Red Cliffs' page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

const GENERALS = 'https://openresearch-repository.anu.edu.au/server/api/core/bitstreams/d476f712-37d8-4366-ab10-3d98d017a9ff/content';
const SGZ = 'https://zh.wikisource.org/wiki/%E4%B8%89%E5%9C%8B%E5%BF%97/%E5%8D%B754';
const NOVEL = 'https://chiculture.org.hk/en/node/4284';
const NAVAL = 'https://www.usni.org/magazines/naval-history-magazine/2023/february/flaming-ships-red-cliffs';
const HAN_ART = 'https://www.britannica.com/art/Chinese-painting/Qin-221-206-bce-and-Han-206-bce-220-ce-dynasties';
const LANDSCAPE = 'https://education.asianart.org/resources/the-development-of-landscape-painting-in-china-through-the-tang-dynasty-618-906';
const WU = 'https://theme.npm.edu.tw/selection/Article.aspx?lang=2&sNo=04000971';
const SCRIPT = 'https://asia-archive.si.edu/learn/chinas-calligraphic-arts/clerical-script';

page({
  file: 'red-cliffs/index.html',
  title: 'Red Cliffs, 208 - Battles',
  description: 'Watch fire ships cross the Yangzi and burn Cao Cao’s fleet, as a moving ink painting you can play, pause and turn.',
  script: '/js/red-cliffs/main.js',
  css: '/css/red-cliffs.css',
  preload: '/fonts/zcool-xiaowei-latin.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Red Cliffs <span class="han" lang="zh-Hans">赤壁</span></h1><p>Winter of 208, on the Yangzi in central China. Cao Cao, master of the north, against Sun Quan and Liu Bei.</p></div>
<div class="stage" id="stage">
  <canvas id="field" tabindex="0" role="img" aria-label="An ink painting of a wide river seen from above, with cliffs on the near bank and a camp on the far one. Fleets move across it and one of them burns. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving painting. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <h2 id="title">Two fleets on the Yangzi</h2>
  <p class="chapter__count" id="phase">1 of 7</p>
  <p id="text">Cao Cao has taken Jing province and its river fleet, and comes down the Yangzi from Jiangling. Zhou Yu and Cheng Pu bring about 30,000 of Sun Quan’s men upstream to join Liu Bei.</p>
</section>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn nk-btn--secondary" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="100" step="0.1" value="0"></label>
  <div class="controls__row controls__row--small">
    <label class="pick">Speed <select id="speed"><option value="0.5">Half</option><option value="1" selected>Normal</option><option value="2">Twice</option></select></label>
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
<p>You are looking north-west across the river. Cao Cao’s bank, Wulin, is at the top. The Red Cliffs and the allied fleet are at the bottom. The river runs from left to right, and the south-east wind blows up the picture, from the allies towards Cao Cao.</p>
<p>Each ship or knot of soldiers stands for roughly <span id="scale">1000</span> men, going by Zhou Yu’s own estimate of his enemy. Nobody recorded how many ships there were. The ten fire ships are the exception: they are drawn one for one. A ship that burns down to a few dry strokes is lost, and so is a group of soldiers that fades to grey marks on the ground.</p>
<ul class="key">
  <li><i class="k k--indigo"></i> Indigo banners: Cao Cao</li>
  <li><i class="k k--ochre"></i> Ochre sails and banners: Sun Quan’s fleet under Zhou Yu, and Liu Bei’s men</li>
  <li><i class="k k--cinnabar"></i> Red: Huang Gai’s fire ships, and the fire</li>
</ul>
<p>The writing on the painting gives the place names: <span class="han" lang="zh-Hans">赤壁</span> Red Cliffs, <span class="han" lang="zh-Hans">乌林</span> Wulin, <span class="han" lang="zh-Hans">长江</span> the Yangzi, and <span class="han" lang="zh-Hans">华容道</span> the Huarong road.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table>
  <thead><tr><th scope="col">Who</th><th scope="col">How many</th></tr></thead>
  <tbody>
    <tr><th scope="row">Cao Cao, by his own claim</th><td>800,000</td></tr>
    <tr><th scope="row">Cao Cao, by Zhou Yu’s estimate</th><td>220,000 to 240,000</td></tr>
    <tr><th scope="row">Zhou Yu and Cheng Pu</th><td>30,000</td></tr>
    <tr><th scope="row">Liu Bei and Liu Qi</th><td>up to 20,000</td></tr>
    <tr><th scope="row">Fire ships</th><td>ten, or “several tens”</td></tr>
    <tr><th scope="row">Dead</th><td>not counted. “More than half” of Cao Cao’s men, says the other side</td></tr>
  </tbody>
</table></div>
</aside>
<div class="prose__main">
<h2>What happened next</h2>
<p>Cao Cao went back north and left his cousin Cao Ren to hold Jiangling. Zhou Yu besieged it for about a year and took it. Liu Bei used the time to take the south of Jing province for himself. Cao Cao and his heirs never again had a fleet on the Yangzi to match the one lost here.</p>
<p>The river became a border. By the early 220s there were three states: Wei in the north under Cao Cao’s son, Shu in the west under Liu Bei, and Wu in the south-east under Sun Quan. China was not one country again until 280.</p>
<h2>History and the novel</h2>
<p>Most people know this battle from <cite>Romance of the Three Kingdoms</cite>, a novel written more than 1,100 years later. The history is much shorter: a few lines in the <cite>Records of the Three Kingdoms</cite>, finished about 80 years after the battle, and the notes added to it in 429. The picture shows only what those say.</p>
<ul>
  <li><strong>In the histories.</strong> Sickness in Cao Cao’s army, a first clash that went against him, his ships moored bow to stern, Huang Gai’s false surrender, the fire ships and a strong wind, the fire spreading to the camps, and the retreat through the mud to Huarong.</li>
  <li><strong>Only in the novel.</strong> Zhuge Liang calling up the east wind from an altar. Zhuge Liang collecting arrows with boats of straw. Pang Tong tricking Cao Cao into chaining his ships together. Huang Gai taking a beating to make his surrender look real. Guan Yu catching Cao Cao at Huarong and letting him go.</li>
  <li><strong>Zhuge Liang’s real part</strong> was earlier. He went to Sun Quan as Liu Bei’s envoy and helped make the alliance. The plan to burn the fleet was Huang Gai’s, and the army was Zhou Yu’s.</li>
</ul>
<h2>What historians disagree about</h2>
<ul>
  <li><strong>The numbers.</strong> Cao Cao’s 800,000 comes from a letter meant to frighten Sun Quan into giving up. Zhou Yu told Sun Quan the real figure was 150,000 to 160,000 tired northerners and 70,000 to 80,000 men from Jing province who had just changed masters and could not be trusted. The picture follows Zhou Yu. The allied numbers are no firmer. The 30,000 is what Sun Quan is said to have promised Zhou Yu, in an account written on his own side. Sun Quan’s biography in the <cite>Records</cite> says only that Zhou Yu and Cheng Pu led 10,000 men each.</li>
  <li><strong>Where it happened.</strong> The first clash was by the cliffs on the south bank. The fire was across the river at Wulin, and some writers in China call this the battle of Wulin for that reason. Several places on the Yangzi claim the name. Most historians look south-west of Wuhan, near today’s Chibi City or Jiayu, with Wulin on the opposite bank. The cliff that the poet Su Shi made famous, at Huangzhou, is a different place. The river has also shifted since, so the banks drawn here are a sketch.</li>
  <li><strong>What decided it.</strong> Cao Cao wrote afterwards that sickness forced him back and that he burned his own ships. His official biography says he fought Liu Bei, did badly, and then lost many men to an epidemic. Sun Quan’s side gave the credit to Zhou Yu and the fire. Both the fire and the sickness were real. How much each counted is still argued. Rafe de Crespigny, whose study is the first source below, thinks Cao Cao was probably telling the truth: sickness did more than the fire, and the fighting itself may have been smaller than its fame.</li>
  <li><strong>The wind and the distance.</strong> The main history says only that the wind was fierce. The south-east direction, and the detail that the ships were lit about two <i lang="zh-Latn">li</i> from the north bank (under a kilometre), come from a later account written on Sun Quan’s side. In winter the wind on this stretch of the river usually blows from the north-west, which would have suited Cao Cao. A south-east wind was the exception, and Huang Gai’s plan needed it.</li>
  <li><strong>How many fire ships.</strong> The <cite>Records</cite> says “several tens”. The account from Sun Quan’s side that is quoted in its notes says ten, and Sima Guang’s chronicle of 1084 follows it. The picture shows ten.</li>
  <li><strong>Liu Bei.</strong> His own side’s records say he fought Cao Cao at the Red Cliffs. A source from Sun Quan’s side says he hung back with 2,000 men. Where he stood is not recorded, so his place in the picture is a guess. The histories agree that he and Zhou Yu chased Cao Cao by land and water afterwards.</li>
  <li><strong>The dead.</strong> No count survives. “More than half” is the victors’ phrase. It covers the fire, the drowning, the sickness and the retreat together, and it cannot be checked.</li>
  <li><strong>Timing.</strong> The histories give the order of events and no clock. The stand-off between the first clash and the fire may have lasted days.</li>
</ul>
<h2>About the art</h2>
<p>The painting is our own work in the manner of a Chinese ink handscroll. It is <em>not</em> how anyone in 208 would have painted this battle. Painters of that time worked on tomb walls, lacquer, silk banners and moulded bricks, mostly drawing people in line and flat colour. Landscape in ink came centuries later, with painters of the Tang dynasty in the 700s, and reached its height from the 900s on.</p>
<p>The Red Cliffs became a subject for painters only after Su Shi wrote his two poems about a boat trip there in 1082. Scrolls such as Wu Yuanzhi’s <cite>Red Cliff</cite>, from about a hundred years after that, show the poet drifting under the cliff. They do not show the battle. So this picture borrows a style about 900 years younger than its subject.</p>
<p>The painting keeps to a few old habits. Hills, ships and people are drawn from the side even though the land is seen from above, as on Chinese painted maps. The colours are the ones a painter of light-colour landscapes used: black ink, a little indigo and ochre, and cinnabar red, kept here for the seal, the cloths on the fire ships and the fire. The Chinese characters are in a modern brush hand and in today’s simplified forms. The everyday script of 208 was the squarer clerical script. The headings use a typeface drawn from Chinese printed books, which are also much later than the battle.</p>
<h2>Sources</h2>
<ul>
  <li><a href="${GENERALS}">Rafe de Crespigny, Generals of the South, chapter 4</a>. The fullest study in English, with the old texts weighed against each other.</li>
  <li><a href="${SGZ}">Chen Shou, Records of the Three Kingdoms, chapter 54, with Pei Songzhi’s notes</a> (in Chinese). The life of Zhou Yu, the main account of the battle.</li>
  <li><a href="${NAVAL}">US Naval Institute, The flaming ships of Red Cliffs</a>. A short account of the fighting on the river. It says the ships were lashed together, which is the novel’s version. The histories say only that they lay bow to stern.</li>
  <li><a href="${NOVEL}">Academy of Chinese Studies, Romance of the Three Kingdoms, true or not</a>, on what the novel added.</li>
  <li><a href="${HAN_ART}">Encyclopaedia Britannica, Chinese painting in the Han dynasty</a> and <a href="${LANDSCAPE}">Asian Art Museum, the development of landscape painting in China</a>, on what painting was in 208 and when ink landscape began.</li>
  <li><a href="${WU}">National Palace Museum, Taipei: Wu Yuanzhi, The Red Cliff</a>.</li>
  <li><a href="${SCRIPT}">Smithsonian National Museum of Asian Art, clerical script</a>.</li>
</ul>
</div>
</div>
</main>`,
});
