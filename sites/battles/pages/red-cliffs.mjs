// Red Cliffs' page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

const GENERALS = 'https://openresearch-repository.anu.edu.au/server/api/core/bitstreams/d476f712-37d8-4366-ab10-3d98d017a9ff/content';
const SGZ = 'https://zh.wikisource.org/wiki/%E4%B8%89%E5%9C%8B%E5%BF%97/%E5%8D%B754';
const NOVEL = 'https://chiculture.org.hk/en/node/4284';
const NAVAL = 'https://www.usni.org/magazines/naval-history-magazine/2023/february/flaming-ships-red-cliffs';
const HAN_ART = 'https://www.britannica.com/art/Chinese-painting/Qin-221-206-bce-and-Han-206-bce-220-ce-dynasties';
const LANDSCAPE = 'https://education.asianart.org/resources/the-development-of-landscape-painting-in-china-through-the-tang-dynasty-618-906';
const WU = 'https://theme.npm.edu.tw/selection/Article.aspx?lang=2&sNo=04000971';
const ARTWAR = 'https://classics.mit.edu/Tzu/artwar.html';
const ARMADA = 'https://www.rmg.co.uk/stories/royal-history/elizabeth-i-spanish-armada';
const CLOUDS = 'https://www.metmuseum.org/art/collection/search/36449';
const BOATS = 'https://nw.guangzhoumuseum.cn/website_cn/Web/Resource/findingsDetail.aspx?id=76';
const SCRIPT = 'https://asia-archive.si.edu/learn/chinas-calligraphic-arts/clerical-script';

page({
  file: 'red-cliffs/index.html',
  title: 'Red Cliffs, 208 - Battles',
  description: 'Watch fire ships cross the Yangzi and burn Cao Cao’s fleet, on the river at night. Play it, pause it and turn it.',
  script: '/js/red-cliffs/main.js',
  css: ['/css/theatre.css', '/css/red-cliffs.css'],
  preload: '/fonts/zcool-xiaowei-latin.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Red Cliffs <span class="han" lang="zh-Hans">赤壁</span></h1><p>Winter of 208, on the Yangzi in central China. The strategy: attack with fire.</p><div class="watch">
  <svg id="chart" viewBox="-84 -72 168 104" role="img" aria-label="A small chart of the river from above, with Cao Cao’s bank at the top. Blue dots are his men, orange dots the allies, red dots the fire ships, and a ring shows where you are.">
    <rect class="land" x="-84" y="-72" width="168" height="104"/><circle id="here" r="6"/><text x="-80" y="-56">Wulin</text><text x="-80" y="29">Red Cliffs</text>
  </svg>
  <p id="where">On Cao Cao’s ship, going down the Yangzi</p>
</div></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/red-cliffs-small.webp"><img class="stage__still" src="/openings/red-cliffs.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="A river at night, painted like black lacquer with lines of gold. It follows the battle from the decks of the ships, the banks and a small boat, until dawn on the road through the marsh. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving picture. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 7</p>
  <h2 id="title">Two fleets on the Yangzi</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>Winter of 208.</strong> The Yangzi river, in central China.</p>
    <ul class="opening__sides">
      <li><i class="k k--indigo"></i><span><strong>Indigo:</strong> Cao Cao’s army and river fleet, many times larger. Estimates run from 150,000 to 800,000.</span></li>
      <li><i class="k k--ochre"></i><span><strong>Orange and red:</strong> Zhou Yu’s fleet for Sun Quan, and Liu Bei’s men. About 50,000 in all.</span></li>
    </ul>
    <p class="opening__why">Cao Cao is close to uniting China. After his defeat it stays divided, and becomes the Three Kingdoms.</p>
  </div>
  <p class="lesson__note" id="note" hidden>What if. A teaching aid, not history.</p>
  <dl class="lesson">
    <div><dt id="cao-h">Cao Cao wants</dt><dd id="cao">Cross the river and end the war.</dd></div>
    <div><dt id="zhou-h">The allies want</dt><dd id="allies">Stop him on the water, where his northern troops are weak.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> Cao Cao’s ships, moored bow to stern. The allies mean to send fire ships into them.</p>
  <p class="lesson__why" id="why">His men are tired, sick and not used to boats.</p>
  <div class="lesson__try" id="try" hidden>
    <button type="button" class="nk-btn nk-btn--secondary" data-whatif="wind" aria-pressed="false">What if the wind turned?</button>
    <button type="button" class="nk-btn nk-btn--secondary" data-whatif="spread" aria-pressed="false">What if the ships lay apart?</button>
  </div>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Strike an enemy who cannot move, with the wind at your back.</p>
    <p class="lesson__where">Fire ships were used the same way in 1588, when the English sent them into the Spanish fleet anchored off Calais.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the fire again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">Cao Cao has taken Jing province and its river fleet, and comes down the Yangzi from Jiangling. Zhou Yu and Cheng Pu bring about 30,000 of Sun Quan’s men upstream to join Liu Bei.</p></details>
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
<p>You see the battle from the decks, the banks, a small boat and the road through the marsh. The line by the title says where you are standing. Ships, horses and people are at their true size next to each other.</p>
<p>On a large screen a small chart by the title shows the river from above, with Cao Cao’s bank at the top. The south-east wind blows up the chart, towards him. The ring marks where you are.</p>
<p>On the chart each dot stands for roughly <span id="scale">1000</span> men, going by Zhou Yu’s own estimate of his enemy. It goes out when they are lost. The ten red dots are the fire ships, one for one.</p>
<p>Nobody recorded how many ships there were. In the carved picture of the fire, each ship stands for 16,000 to 22,000 men.</p>
<ul class="key">
  <li><i class="k k--indigo"></i><span>Indigo sails, banners and coats: Cao Cao</span></li>
  <li><i class="k k--ochre"></i><span>Orange coats and painted sides: Sun Quan’s fleet under Zhou Yu, and Liu Bei’s men</span></li>
  <li><i class="k k--cinnabar"></i><span>Red sails: Huang Gai’s fire ships, once they are loaded</span></li>
</ul>
<p>The battle is named for the cliffs on the south bank, <span class="han" lang="zh-Hans">赤壁</span>.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare">
  <thead><tr><th scope="col">Who</th><th scope="col">How many</th></tr></thead>
  <tbody>
    <tr><th scope="row">Cao Cao, by his own claim</th><td>800,000</td></tr>
    <tr><th scope="row">Cao Cao, by Zhou Yu’s estimate</th><td>220,000 to 240,000</td></tr>
    <tr><th scope="row">Zhou Yu and Cheng Pu</th><td>30,000</td></tr>
    <tr><th scope="row">Liu Bei and Liu Qi</th><td>up to 20,000</td></tr>
    <tr><th scope="row">Fire ships</th><td>ten, or “several tens”</td></tr>
    <tr><th scope="row">Dead</th><td class="none">Not counted<span class="note">“More than half” of Cao Cao’s men, says the other side</span></td></tr>
  </tbody>
</table></div>
</aside>
<div class="prose__main">
<h2>After the battle</h2>
<p>Cao Cao went back north and left his cousin Cao Ren to hold Jiangling. Zhou Yu besieged it for about a year and took it. Liu Bei used the time to take the south of Jing province for himself. Cao Cao and his heirs never again had a fleet on the Yangzi to match the one lost here.</p>
<p>The river became a border. By the early 220s there were three states: Wei in the north under Cao Cao’s son, Shu in the west under Liu Bei, and Wu in the south-east under Sun Quan. China was not one country again until 280.</p>
<h2>The strategy: attack with fire</h2>
<p class="takeaway">A fire attack turns the enemy’s own strength against them.</p>
<ul class="points">
  <li><strong>The fuel.</strong> A great fleet, packed close, is a great stack of fuel.</li>
  <li><strong>What it needed.</strong> It needed three things at once here: ships that could not get out of the way, a way to get close, and the wind behind the attacker.</li>
  <li><strong>An old idea.</strong> The idea was already old. <cite>The Art of War</cite>, attributed to Sunzi and written centuries earlier, has a whole chapter on attack by fire. One line of it: “When you start a fire, be to windward of it.”</li>
  <li><strong>Used again.</strong> It was used again far from China. In 1588 the English sent eight burning ships at night into the Spanish Armada, anchored close together off Calais. The Spanish cut their anchor cables and scattered, and the English attacked them the next day.</li>
</ul>
<h2>History and the novel</h2>
<p>Most people know this battle from <cite>Romance of the Three Kingdoms</cite>, a novel written more than 1,100 years later. The history is much shorter: a few lines in the <cite>Records of the Three Kingdoms</cite>, finished about 80 years after the battle, and the notes added to it in 429. The picture shows only what those say.</p>
<ul class="points">
  <li><strong>In the histories.</strong> Sickness in Cao Cao’s army, a first clash that went against him, his ships moored bow to stern, Huang Gai’s false surrender, the fire ships and a strong wind, the fire spreading to the camps, and the retreat through the mud to Huarong.</li>
  <li><strong>Only in the novel.</strong> Zhuge Liang calling up the east wind from an altar. Zhuge Liang collecting arrows with boats of straw. Pang Tong tricking Cao Cao into chaining his ships together. Huang Gai taking a beating to make his surrender look real. Guan Yu catching Cao Cao at Huarong and letting him go.</li>
  <li><strong>Zhuge Liang’s real part.</strong> It was earlier. He went to Sun Quan as Liu Bei’s envoy and helped make the alliance. The plan to burn the fleet was Huang Gai’s, and the army was Zhou Yu’s.</li>
</ul>
<h2>What historians disagree about</h2>
<ul class="points">
  <li><strong>The numbers.</strong> <p>Cao Cao’s 800,000 comes from a letter meant to frighten Sun Quan into giving up. Zhou Yu told Sun Quan the real figure was 150,000 to 160,000 tired northerners and 70,000 to 80,000 men from Jing province who had just changed masters and could not be trusted. The picture follows Zhou Yu.</p><p>The allied numbers are no firmer. The 30,000 is what Sun Quan is said to have promised Zhou Yu, in an account written on his own side. Sun Quan’s biography in the <cite>Records</cite> says only that Zhou Yu and Cheng Pu led 10,000 men each.</p></li>
  <li><strong>Where it happened.</strong> <p>The first clash was by the cliffs on the south bank. The fire was across the river at Wulin, and some writers in China call this the battle of Wulin for that reason. Several places on the Yangzi claim the name.</p><p>Most historians look south-west of Wuhan, near today’s Chibi City or Jiayu, with Wulin on the opposite bank. The cliff that the poet Su Shi made famous, at Huangzhou, is a different place. The river has also shifted since, so the banks drawn here are a sketch.</p></li>
  <li><strong>What decided it.</strong> <p>Cao Cao wrote afterwards that sickness forced him back and that he burned his own ships. His official biography says he fought Liu Bei, did badly, and then lost many men to an epidemic. Sun Quan’s side gave the credit to Zhou Yu and the fire.</p><p>Both the fire and the sickness were real. How much each counted is still argued. Rafe de Crespigny, whose study is the first source below, thinks Cao Cao was probably telling the truth: sickness did more than the fire, and the fighting itself may have been smaller than its fame.</p></li>
  <li><strong>The wind and the distance.</strong> The main history says only that the wind was fierce. The south-east direction, and the detail that the ships were lit about two <i lang="zh-Latn">li</i> from the north bank (under a kilometre), come from a later account written on Sun Quan’s side. In winter the wind on this stretch of the river usually blows from the north-west, which would have suited Cao Cao. A south-east wind was the exception, and Huang Gai’s plan needed it.</li>
  <li><strong>How many fire ships.</strong> The <cite>Records</cite> says “several tens”. The account from Sun Quan’s side that is quoted in its notes says ten, and Sima Guang’s chronicle of 1084 follows it. The picture shows ten.</li>
  <li><strong>Liu Bei.</strong> His own side’s records say he fought Cao Cao at the Red Cliffs. A source from Sun Quan’s side says he hung back with 2,000 men. Where he stood is not recorded, so his place in the picture is a guess. The histories agree that he and Zhou Yu chased Cao Cao by land and water afterwards.</li>
  <li><strong>The dead.</strong> No count survives. “More than half” is the victors’ phrase. It covers the fire, the drowning, the sickness and the retreat together, and it cannot be checked.</li>
  <li><strong>Timing.</strong> The histories give the order of events and no clock. The stand-off between the first clash and the fire may have lasted days.</li>
</ul>
<h2>About the art</h2>
<ul class="points">
  <li><strong>The picture.</strong> The picture is our own moving scene. It is <em>not</em> how anyone in 208 would have painted this battle, and nobody then drew a battle like this, from among the men.</li>
  <li><strong>The colours.</strong> Its colours are borrowed from the time: lacquer ware of the Han dynasty, which was just ending, was black with red painting and touches of gold. Black is the night and the river here, vermilion the fire and the red sails, and gold the line round everything. The curling clouds follow the “cloud energy” that Han painters put on lacquer.</li>
  <li><strong>The carved picture.</strong> When the fire takes hold, the picture changes to black lacquer, cut and filled with gold. A few ships stand for the whole fleet there. The order in which they catch fire is ours.</li>
  <li><strong>The ships.</strong> The histories of the time name three kinds of warship: tall tower ships, covered ships for attack and open ships for fighting. None has been found. The ones here are built from those words, from later descriptions and from clay models of river boats buried in Han tombs, so they are a best guess.</li>
  <li><strong>What is arranged.</strong> Nobody wrote down where anyone stood, so the crews are placed by us. The sick men, the reeds and oil hidden under cloths, the soldiers pointing at the sails, the drums and the grass laid in the mud are all in the histories. The hooks thrown across in the first clash, and Cao Cao looking back, are not. The moon and the dawn are for the mood: the histories do not say when in the day the fire ships crossed.</li>
  <li><strong>The painters of the time.</strong> Painters of that time worked on tomb walls, lacquer, silk banners and moulded bricks. Landscape painting in its own right came centuries later, and the Red Cliffs became a subject for painters only after the poet Su Shi wrote about a boat trip there in 1082.</li>
  <li><strong>The lettering.</strong> The headings use a typeface drawn from Chinese printed books, much later than the battle. The Chinese characters are in today’s simplified forms; the everyday script of 208 was the squarer clerical script.</li>
</ul>
<h2>Sources</h2>
<h3>The old histories</h3>
<ul class="sources">
  <li><a href="${SGZ}">Chen Shou, Records of the Three Kingdoms, chapter 54, with Pei Songzhi’s notes</a><span class="note">In Chinese. The life of Zhou Yu, the main account of the battle.</span></li>
</ul>
<h3>Modern studies</h3>
<ul class="sources">
  <li><a href="${GENERALS}">Rafe de Crespigny, Generals of the South, chapter 4</a><span class="note">The fullest study in English, with the old texts weighed against each other.</span></li>
  <li><a href="${NAVAL}">US Naval Institute, The flaming ships of Red Cliffs</a><span class="note">A short account of the fighting on the river. It says the ships were lashed together, which is the novel’s version. The histories say only that they lay bow to stern.</span></li>
  <li><a href="${NOVEL}">Academy of Chinese Studies, Romance of the Three Kingdoms, true or not</a><span class="note">On what the novel added.</span></li>
</ul>
<h3>Fire as a strategy</h3>
<ul class="sources">
  <li><a href="${ARTWAR}">The Art of War, chapter 12, The attack by fire</a><span class="note">In Lionel Giles’s translation.</span></li>
  <li><a href="${ARMADA}">Royal Museums Greenwich, the Spanish Armada</a><span class="note">On the fire ships off Calais.</span></li>
</ul>
<h3>The art</h3>
<ul class="sources">
  <li><a href="${HAN_ART}">Encyclopaedia Britannica, Chinese painting in the Han dynasty</a><span class="note">On lacquer painting and its colours.</span></li>
  <li><a href="${CLOUDS}">Metropolitan Museum of Art, a Han lacquer bowl</a><span class="note">On the “cloud energy” design.</span></li>
  <li><a href="${BOATS}">Guangzhou Museum, model boats from Han tombs</a><span class="note">In Chinese.</span></li>
  <li><a href="${LANDSCAPE}">Asian Art Museum, the development of landscape painting in China</a></li>
  <li><a href="${WU}">National Palace Museum, Taipei: Wu Yuanzhi, The Red Cliff</a><span class="note">A painting of Su Shi’s boat trip.</span></li>
  <li><a href="${SCRIPT}">Smithsonian National Museum of Asian Art, clerical script</a></li>
</ul>
</div>
</div>
</main>`,
});
