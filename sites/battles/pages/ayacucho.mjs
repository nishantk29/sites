// Ayacucho's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

page({
  file: 'ayacucho/index.html',
  title: 'Ayacucho, 1824 - Battles',
  description: 'Watch the battle that ended Spanish rule in South America, as a carved block of Huamanga stone you can play, pause and turn.',
  script: '/js/ayacucho/main.js',
  css: ['/css/theatre.css', '/css/ayacucho.css'],
  preload: '/fonts/ibarra-real-nova-latin-700-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Ayacucho</h1><p>9 December 1824, in the Andes of Peru. The strategy: use the ground.</p></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/ayacucho-small.webp"><img class="stage__still" src="/openings/ayacucho.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="The battlefield carved from a block of white stone, seen from among the soldiers, with a mountain at the far end. Two carved armies fight across it. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving carving. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 7</p>
  <h2 id="title">Morning on the pampa</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>9 December 1824.</strong> High in the Andes of Peru, above the village of Quinua.</p>
    <ul class="opening__sides">
      <li><i class="k k--blue"></i><span><strong>Blue:</strong> Sucre’s patriots, about 5,800 men, Colombians and Peruvians.</span></li>
      <li><i class="k k--carmine"></i><span><strong>Red:</strong> the royal army, about 7,000 men, most of them born in the Andes.</span></li>
    </ul>
    <p class="opening__why">It is the last big royal army in South America. If it loses, Spanish rule on the continent is over.</p>
  </div>
  <dl class="lesson">
    <div><dt>Sucre wants</dt><dd id="patriots">Hold the plain, and let them come down to him.</dd></div><div><dt>The viceroy wants</dt><dd id="royalists">Attack the smaller army before it can slip away.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> the gully in front of the blue line. The red divisions have to cross it, and they do not cross together.</p>
  <p class="lesson__why" id="why">Sucre stood on a small plain with a slope and a gully in front of the royal army. They had to come to him.</p>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Stand on good ground, and let the enemy come at you in pieces.</p>
    <p class="lesson__where">The same idea as <a href="/gettysburg/">Gettysburg</a>, 1863: make the enemy cross hard ground to reach you.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the royal army arrive in pieces again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">Sucre’s patriots stand on a small plain above the village of Quinua. The viceroy’s army faces them from the slopes of Condorcunca.</p></details>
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
<p>Most steps look east from Sucre’s side, with north on your left. A few look back the other way. One figure stands for about <span id="scale">20</span> soldiers.</p>
<p>A figure that lies down and loses its paint has been killed or wounded. Sucre and the viceroy are each shown as one rider in a cocked hat.</p>
<ul class="key">
  <li><i class="k k--blue"></i><span>Blue coats: the patriots. Colombians carry yellow, blue and red; Peruvians carry red and white.</span></li>
  <li><i class="k k--carmine"></i><span>Red coats: the royal army, under the white flag with the red cross of Burgundy.</span></li>
  <li><i class="k k--stone"></i><span>Bare stone: the fallen of both sides.</span></li>
</ul>
<p>The coat colours are chosen so you can tell the sides apart. In 1824 both armies wore mostly blue, grey and undyed cloth, and many soldiers on both sides had no full uniform at all.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare compare--panel" role="table">
  <caption class="vh">What was counted on each side</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">What is counted</span></th><th scope="col" role="columnheader">Patriots</th><th scope="col" role="columnheader">Royal army</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Soldiers, by Sucre</th><td data-label="Patriots">5,780</td><td data-label="Royal army">9,310</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Soldiers, by the royal army’s own count</th><td></td><td data-label="Royal army">6,906</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Guns</th><td data-label="Patriots">1</td><td data-label="Royal army">11 to 16</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Dead</th><td data-label="Patriots">370</td><td data-label="Royal army">About 1,800</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Wounded</th><td data-label="Patriots">609</td><td data-label="Royal army">About 700</td></tr>
  </tbody>
</table></div>
<p>The picture follows the royal army’s own count. The losses are the ones Sucre reported the next day.</p>
</aside>
<div class="prose__main">
<h2>The strategy: use the ground</h2>
<ul class="points">
  <li><strong>The ground.</strong> Sucre stood on a small plain with a slope and a gully between him and the royal army.</li>
  <li><strong>The approach.</strong> To reach him the royal divisions had to come down the slope one after another and cross the gully, and they did not arrive together.</li>
  <li><strong>Beaten one by one.</strong> One battalion came onto the plain too early and was beaten alone. Another was caught inside the gully, out of order.</li>
</ul>
<p class="takeaway">Sucre kept a reserve back, and sent it to the one place where his line was giving way.</p>
<h2>Who fought</h2>
<p>This was not Spaniards against Americans. Sucre’s army was Colombian, Venezuelan and Peruvian, with men from Chile, the Río de la Plata and Europe.</p>
<p>In the viceroy’s army the generals were Spanish, but about 500 of the soldiers were European. The rest, more than nine in ten, were Peruvians and men from Upper Peru, most of them Quechua and Aymara speakers and mestizos.</p>
<p>Many of the dead on both sides came from the villages around the field.</p>
<h2>After the battle</h2>
<p>Under the terms signed that evening the royal army gave up Peru. Its officers and men could sail for Spain at Peru’s cost or stay and keep their rank.</p>
<p>In the south, Pedro Antonio Olañeta refused the terms and was killed at Tumusla in April 1825. Upper Peru then declared itself a new country, soon named Bolivia, and Sucre was soon its president. The fortress of Callao held out under José Ramón Rodil until January 1826.</p>
<p>Ayacucho was the last large battle of the wars of independence in South America. Spain did not recognise Peru’s independence until 1879. Huamanga was renamed Ayacucho in 1825. For the people who had filled both armies, independence changed less than it promised: the head tax on indigenous Peruvians was brought back in 1826 under a new name.</p>
<h2>What historians disagree about</h2>
<ul class="points">
  <li><strong>How many royalists.</strong> Sucre counted 9,310. A return kept by the royal army lists 5,876 infantry and 1,030 cavalry. The army had lost men to desertion on the march, and historians still use both figures.</li>
  <li><strong>The dead.</strong> Printings of Sucre’s report give 370 patriot dead; some histories give 310 or 500. For the royal army the counts run from 1,400 to 1,800.</li>
  <li><strong>Positions and timing.</strong> The people who were there describe the ground, the order of the divisions and the order of events. They give no measured positions and few times. Every place and moment here is an estimate, and heights are raised so you can see them.</li>
  <li><strong>Which royalist battalion stood where.</strong> Accounts of the left wing under Villalobos do not agree, so its battalions are not named in the picture.</li>
  <li><strong>Was it arranged?</strong> The Spanish historian Juan Carlos Losada has argued that liberal royalist generals agreed the result beforehand. He says himself that this can only be a guess, since nobody involved ever said so. Most historians reject it: accounts from both sides describe a real attack, real mistakes and heavy losses.</li>
  <li><strong>Córdova’s words.</strong> The famous order comes from men who were there, written down later, and the wording varies.</li>
</ul>
<h2>About the art</h2>
<ul class="points">
  <li><strong>The carving.</strong> The carving is our own design in the manner of <em>piedra de Huamanga</em>, a soft white alabaster quarried near the city of Huamanga, about 12 km from the battlefield.</li>
  <li><strong>The craft.</strong> Carvers there had worked it since the 1600s, at first for saints and nativity scenes, painted and touched with gold leaf. In the years after the battle they carved soldiers, figures of the new nation, and the vicuña standing over the lion of Spain, and they began to leave more of the stone bare. In 1825 Bolívar renamed the city Ayacucho after the victory.</li>
  <li><strong>The paint.</strong> The ground is painted the way the figures are: green for the pampa, ochre for the bare slopes, blue in the two ravines, and a carmine and gold border round the block. The mountain is left closer to bare stone. In the dark theme the block is lit as if by a lamp.</li>
  <li><strong>The cloth.</strong> When Monet’s battalions are caught in the gully, the picture changes to woven cloth. That is our own design too. Each band is one battalion. Some units are left out so the weave stays clear.</li>
  <li><strong>What is ours.</strong> So this style belongs to the place and to the time. What is ours is the idea of a whole battlefield cut from one block: the old carvers made single figures and small groups, not maps. No piece in a museum has been copied.</li>
  <li><strong>Today.</strong> The craft is alive in Ayacucho today, and Peru named it part of the nation’s cultural heritage in 2019.</li>
  <li><strong>The lettering.</strong> The names in the stone are in Spanish, as a carver of the time would have cut them. The lettering is Ibarra Real Nova, a revival of type made in Madrid in the 1770s, of the kind printers in Spanish America still used in the 1820s.</li>
</ul>
<h2>Sources</h2>
<h3>The battle at the time</h3>
<ul class="sources">
  <li><a href="https://revistahistorica.academiahistoria.org.pe/index.php/revista-historica/article/download/4165/1013/997">Academia Nacional de la Historia, Peru, “La batalla de Ayacucho” (1924)</a><span class="note">In Spanish. Prints Sucre’s report, the royal army’s return and the capitulation.</span></li>
  <li><a href="https://revista.agn.gob.pe/ojs/index.php/ragn/article/download/18/12">Archivo General de la Nación, Peru, “La batalla de Ayacucho” (2017)</a><span class="note">In Spanish. The embrace before the battle.</span></li>
  <li><a href="https://whc.unesco.org/en/tentativelists/6413">UNESCO, Battlefield of Ayacucho</a><span class="note">Peru’s description of the site, with O’Leary’s order of battle.</span></li>
</ul>
<h3>Histories of the campaign</h3>
<ul class="sources">
  <li><a href="http://www.elperroylarana.gob.ve/wp-content/uploads/2024/12/La-campa%C3%B1a-de-Jun%C3%ADn-y-Ayacucho-por-Felipe-de-la-Barra.pdf">Felipe de la Barra, <cite>La campaña de Junín y Ayacucho</cite></a><span class="note">In Spanish. The ground and the viceroy’s plan, drawing on the royalist general García Camba.</span></li>
  <li><a href="https://bibliotecadigital.bnv.gob.ve/wp-content/uploads/2-Campa%C3%B1a-Libertadora-del-Per%C3%BA-por-H%C3%A9ctor-Bencomo-Barrios1.pdf">Héctor Bencomo Barrios, <cite>Campaña Libertadora del Perú</cite></a><span class="note">In Spanish. Measurements of the plain.</span></li>
  <li><a href="http://penelope.uchicago.edu/Thayer/E/Gazetteer/People/Antonio_Jose_de_Sucre/SHEAJS/10*.html">Guillermo Sherwell, <cite>Antonio José de Sucre</cite>, chapter 10</a><span class="note">In English.</span></li>
  <li><a href="https://elcomercio.pe/ecdata/ayacucho-la-batalla-por-la-libertad-que-consagro-la-independencia-de-un-continente-batalla-de-ayacucho-independencia-del-peru-ejercito-peruano-noticia/">El Comercio, “Ayacucho: la batalla por la libertad” (2024)</a><span class="note">In Spanish. The historian Nelson Pereyra on who the soldiers were.</span></li>
  <li><a href="https://www.britannica.com/event/Battle-of-Ayacucho">Encyclopaedia Britannica, Battle of Ayacucho</a></li>
</ul>
<h3>The carving</h3>
<ul class="sources">
  <li><a href="https://www.gob.pe/institucion/cultura/noticias/27802-declaran-patrimonio-cultural-de-la-nacion-a-los-conocimientos-las-tecnicas-y-la-iconografia-asociados-al-tallado-en-piedra-de-huamanga">Ministerio de Cultura del Perú, on the carving of Huamanga stone (2019)</a><span class="note">In Spanish.</span></li>
  <li><a href="https://extension.uc.cl/wp-content/uploads/2025/09/Catalogo-Alabastro-andino-piedad-en-piedra-huamanga.pdf">Universidad Católica de Chile, <cite>Alabastro andino</cite>, exhibition catalogue (2025)</a><span class="note">In Spanish. Huamanga carving before and after independence.</span></li>
</ul>
</div>
</div>
</main>`,
});
