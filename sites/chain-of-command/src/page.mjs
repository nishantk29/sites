import { footer, header, THEME_HEAD } from '../../../packages/nk-design-system/chrome/chrome.mjs';
import { CHECKED, GROUPS, MINISTRIES, PER_DOT, SOURCES } from './france.mjs';
import { arrange, dotsFor, WIDTH } from './muster.mjs';

// Citations are numbered in the order a reader meets them, so the numbers are filled in last.
const cite = (...keys) => {
  for (const k of keys) if (!SOURCES[k]) throw new Error(`no source ${k}`);
  return `{{cite ${keys.join(' ')}}}`;
};

function numbered(html) {
  const order = [];
  const n = (k) => {
    if (!order.includes(k)) order.push(k);
    return order.indexOf(k) + 1;
  };
  const marked = html.replace(
    /\{\{cite ([^}]+)\}\}/g,
    (_, keys) =>
      keys
        .split(' ')
        .map((k) => `<a class="cite" href="#source-${n(k)}" aria-label="Source ${n(k)}">${n(k)}</a>`)
        .join('&nbsp;'),
  );
  const unused = Object.keys(SOURCES).filter((k) => !order.includes(k));
  if (unused.length) throw new Error(`never cited: ${unused}`);
  const list = order.map((k, i) => `<li id="source-${i + 1}"><a href="${SOURCES[k][1]}" rel="noopener">${SOURCES[k][0]}</a></li>`);
  return marked.replace('{{sources}}', list.join(''));
}

const groups = GROUPS.map((g) => ({ ...g, dots: dotsFor(g.people, PER_DOT) }));
const muster = arrange(groups, MINISTRIES, 'On active duty, about 295,000', 'Firefighters, about 13,000');

const VIEWS = [
  ['service', 'By service'],
  ['ministry', 'By minister'],
  ['fire', 'Firefighters'],
  ['all', 'All together'],
];

function figure() {
  const { at, labels } = muster.views.service;
  const dots = muster.dots
    .map((d, i) => `<circle class="d ${d.group}${d.fire ? ' fire' : ''}" r="5.4" cx="${at[i][0]}" cy="${at[i][1]}"/>`)
    .join('');
  const text = labels.map((l) => `<text x="0" y="${l.y}">${l.text}</text>`).join('');
  const data = JSON.stringify(muster.views);
  return `<figure class="muster">
  <svg id="muster" data-view="service" viewBox="0 0 ${WIDTH} ${Math.ceil(muster.height)}" role="img" aria-label="Each dot is about ${PER_DOT} people on active duty. Army 111,600, Navy 34,600, Air and Space Force 38,500, shared services 13,700, Gendarmerie 96,400.">
    <g class="names">${text}</g><g class="dots">${dots}</g>
  </svg>
  <figcaption>Each dot is about ${PER_DOT} people on active duty.${cite('keys', 'gend25')} The two sources count at different dates and in different ways, so read the total as approximate.</figcaption>
  <script type="application/json" id="muster-views">${data}</script>
</figure>`;
}

const SECTIONS = [
  ['orders', 'Who gives the orders'],
  ['services', 'The services'],
  ['gendarmerie', 'The gendarmerie'],
  ['paramilitary', 'Paramilitaries'],
  ['outside', 'Armed groups outside the state'],
  ['money', 'Money, size and law'],
  ['history', 'How it got here'],
  ['record', 'The record'],
  ['sources', 'Sources'],
];

const LATER = ['India', 'United States', 'Iran', 'Colombia', 'Northern Ireland'];

// The one top bar and footer every site uses, in this site's own colour and lettering (site.css).
const top = header({ name: 'Chain of Command', help: { href: '/help/', label: 'How to read this site' } });
const foot = footer({ credits: 'chain-of-command', note: 'Not linked to any government or force.' });

const contents = `<nav class="contents" aria-label="On this page">
  <ul>${SECTIONS.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ul>
</nav>`;

const link = (rank, who, what, sources) =>
  `<li class="${rank}"><strong>${who}</strong><span>${what}${cite(...sources)}</span></li>`;

const body = `
<main>
  <section class="hero" aria-labelledby="title">
    <div class="hero__words">
      <h1 id="title">France</h1>
      <p class="lede">Who serves, who gives the orders, and why one of France’s police forces is also part of the armed forces.</p>
      <div class="views" role="group" aria-label="Arrange the dots" hidden>
        ${VIEWS.map(([id, t]) => `<button type="button" data-view="${id}" aria-pressed="${id === 'service'}">${t}</button>`).join('')}
      </div>
      <p class="says" id="says" aria-live="polite">Three armed services, the shared services that support them, and the gendarmerie.</p>
    </div>
    ${figure()}
  </section>

  ${contents}

  <section id="orders">
    <h2>Who gives the orders</h2>
    <p>France’s constitution splits the top of the chain in two. The President is head of the armed forces. The Government runs them day to day and answers to Parliament.${cite('const')}</p>
    <ol class="chain">
      ${link('head', 'President of the Republic', 'Head of the armed forces and chair of the top defence councils. Nuclear weapons have special rules of their own.', ['const', 'cema'])}
      ${link('gov', 'Prime Minister', 'The Government has the armed forces at its disposal. The Prime Minister is responsible for national defence.', ['const'])}
      ${link('min', 'Minister of the Armed Forces', 'Runs the ministry that employs the army, navy, air force and shared services.', ['cema'])}
      ${link('chief', 'Chief of the Defence Staff', 'The most senior officer. Commands military operations and advises the Government. The heads of the army, navy and air force answer to this officer.', ['cema'])}
      ${link('arms', 'Heads of the army, navy, and air and space force', 'Recruit, train and ready their own people.', ['cemas'])}
    </ol>
    <p>The gendarmerie follows a second line: for police work it answers to the Interior Minister, and for military missions to the Armed Forces Minister.${cite('gendlaw', 'gendhist')}</p>
    <p>Declaring war needs Parliament’s approval. The Government can send forces abroad without it, but must tell Parliament within three days, and needs a vote to keep them there longer than four months.${cite('const')}</p>
  </section>

  <section id="services">
    <h2>The services</h2>
    <dl class="services">
      <div class="army"><dt>Army</dt><dd>The largest service. It includes the Foreign Legion, founded in 1831, where foreigners serve under French officers: about 9,600 people from 144 countries.${cite('legionhist', 'legion')} It also supplies the Paris Fire Brigade.${cite('bspp')}</dd></div>
      <div class="navy"><dt>Navy</dt><dd>Surface ships, submarines, naval aircraft, and marine riflemen and commandos. It also supplies the fire service of Marseille.${cite('bmpm')}</dd></div>
      <div class="air"><dt>Air and Space Force</dt><dd>Became a service of its own in 1934.${cite('air')} It guards French airspace, flies transport and combat aircraft, and is now also responsible for military space.</dd></div>
      <div class="joint"><dt>Shared services</dt><dd>Medics, fuel, supply, and the agency that buys weapons. They serve all the others.${cite('keys')}</dd></div>
    </dl>
    <p>The Ministry of the Armed Forces also employs about 63,700 civilians. They are not in the dots above.${cite('keys')}</p>
  </section>

  <section id="gendarmerie">
    <h2>The gendarmerie: police who are soldiers</h2>
    <p>The law calls the National Gendarmerie “an armed force established to see that the laws are carried out”. Its members have military status, but most of their work is ordinary policing, mainly in the countryside, outer suburbs and on main roads.${cite('gendlaw', 'gend26')}</p>
    <ul class="shares">
      <li><b>95%</b> of French municipalities are its area${cite('gend26')}</li>
      <li><b>51%</b> of people live in that area${cite('gend26')}</li>
      <li><b>about 3,100</b> local units, from village brigades up${cite('gend25')}</li>
    </ul>
    <p>The towns and cities are mostly policed by the National Police, which is civilian. The gendarmerie moved from the defence ministry to the interior ministry in 2009, so that one minister answers for both forces.${cite('gendhist')}</p>
    <p>It also has a mobile arm for crowd control, the Republican Guard that protects state buildings, and units for the navy, the air force and nuclear weapons.${cite('gend25')}</p>
    <h3>Military firefighters</h3>
    <p>Two of France’s biggest cities are protected by the armed forces. The Paris Fire Brigade, about 8,700 strong, is part of the army and works under the Paris police prefect.${cite('bspp', 'bspp2')} Marseille’s Naval Fire Battalion, about 2,600, is part of the navy and works for the mayor.${cite('bmpm')} A further 1,700 or so army rescuers are lent to the Interior Ministry for forest fires and disasters.${cite('formisc')} They are soldiers and sailors, not police.</p>
  </section>

  <section id="paramilitary">
    <h2>What “paramilitary”&nbsp;means</h2>
    <p>The word has no single meaning. It is used for very different things, so this site always says which one it means. One widely used research definition, from the Stockholm International Peace Research Institute, is heavily armed police or internal security forces that also have a military role, such as a gendarmerie.${cite('sipridef')}</p>
    <table class="kinds">
      <caption>Five things people call paramilitary, and where France&nbsp;stands</caption>
      <thead><tr><th scope="col">Kind</th><th scope="col">In France</th></tr></thead>
      <tbody>
        <tr class="state"><th scope="row">Gendarmerie (police with military status)</th><td>Yes. By the definition above it counts. French law calls it an armed force, not a paramilitary one.${cite('gendlaw', 'sipridef')}</td></tr>
        <tr class="state"><th scope="row">National guard</th><td>The name covers the reservists of both ministries. It is not a separate force.${cite('guard')}</td></tr>
        <tr class="state"><th scope="row">Border and interior forces</th><td>Riot and border police belong to the National Police and are civilians. The gendarmerie does the military-status share.</td></tr>
        <tr class="state"><th scope="row">State militia</th><td>None.</td></tr>
        <tr class="outside"><th scope="row">Armed groups outside the state</th><td>Banned. See below.${cite('l212')}</td></tr>
      </tbody>
    </table>
  </section>

  <section id="outside" class="apart">
    <div>
      <h2>Armed groups outside the state</h2>
      <p>Everything above is a force of the state. This is not.</p>
      <p>French law lets the government dissolve any group organised like a combat unit or private militia.${cite('l212')} The Penal Code defines a combat group as people with access to arms, a chain of command and the potential to disturb public order, and makes taking part a crime outside cases the law allows.${cite('p431')}</p>
      <p>The best-known case is in Corsica. The National Liberation Front of Corsica, a clandestine separatist group, appeared in 1976. French authorities blame it for thousands of bombings and about 70 killings, a count Le Monde suggests may be inflated. The government dissolved it in 1983.${cite('flnc', 'flncban')} It announced in 2014 that it was leaving armed struggle, though it did not hand in its weapons, and splinter groups have been active since.${cite('flnc')}</p>
    </div>
  </section>

  <section id="money">
    <h2>Money, size and law</h2>
    <ul class="shares">
      <li><b>$68.0 billion</b> spent on the military in 2025, the ninth highest in the world${cite('sipri')}</li>
      <li><b>2.0%</b> of the economy (gross domestic product) in 2025${cite('sipri')}</li>
      <li><b>€436 billion</b> planned for defence from 2024 to 2030, not counting pensions${cite('lpm')}</li>
    </ul>
    <p>Parliament sets the plan in a multi-year military programming law. An August 2026 update added €36 billion for 2026 to 2030.${cite('lpm')} SIPRI counts spending its own way, so its figure and the French budget do not match exactly.</p>
    <p>Reserves: the National Guard reported about 107,000 reservists in the first half of 2026, split almost evenly between the two ministries.${cite('guard')}</p>
    <p>Nobody is conscripted. The last conscripts left in 2001, though the 1997 law only suspended the call-up and did not abolish it.${cite('consc')} In 2026 it started a voluntary ten-month national service, mostly for 18 and 19 year olds, serving only on French territory.${cite('snu')}</p>
  </section>

  <section id="history">
    <h2>How it got here</h2>
    <ol class="when">
      <li><b>1445</b> <span>Charles VII sets up paid companies kept on in peace as well as war, the start of a standing army.${cite('army1445')}</span></li>
      <li><b>1791</b> <span>The royal mounted police, the maréchaussée, becomes the National Gendarmerie.${cite('gendhist')}</span></li>
      <li><b>1831</b> <span>The Foreign Legion is founded.${cite('legionhist')}</span></li>
      <li><b>1934</b> <span>The Air Force becomes a separate service.${cite('air')}</span></li>
      <li><b>1966</b> <span>President de Gaulle takes France out of NATO’s joint military command, while staying in the alliance. France returns in 2009.${cite('nato')}</span></li>
      <li><b>2001</b> <span>The last conscripts leave and the forces become fully professional.${cite('consc')}</span></li>
      <li><b>2009</b> <span>The gendarmerie moves to the Interior Ministry and keeps its military status.${cite('gendlaw')}</span></li>
    </ol>
    <p class="egg">The French navy built its ships in <button type="button" class="egg__word" aria-expanded="false" aria-controls="egg">arsenals</button>.</p>
    <p class="egg__note" id="egg" hidden>London’s Arsenal football club began in 1886 among workers at the Royal Arsenal in Woolwich. Its longest serving manager, Arsène Wenger, is French.</p>
  </section>

  <section id="record">
    <h2>The record</h2>
    <p>These are findings the French state, courts or international bodies have stated, with what is still open.</p>
    <h3>Algeria, 1954 to 1962</h3>
    <p>In 2018 the President acknowledged that the mathematician Maurice Audin was tortured and killed, or tortured to death, by soldiers, and that a legal system of arrest and detention had allowed torture.${cite('audin')}</p>
    <h3>Rwanda, 1990 to 1994</h3>
    <p>A commission of historians reported in 2021 that France bore heavy and overwhelming responsibilities through its support for the government in power before and during the genocide of the Tutsi. It found no evidence of complicity in the genocide.${cite('duclert')}</p>
    <h3>Use of force in policing</h3>
    <p>In 2025 experts of the UN Committee against Torture raised concerns about excessive force by French police.${cite('cat')} One gendarmerie case is still contested. Adama Traoré, 24, died in 2016 after gendarmes arrested him. In February 2026 France’s highest court confirmed that there was no case against the three gendarmes. The European Court of Human Rights is now examining the family’s complaint and has not ruled.${cite('traore2', 'traore')}</p>
  </section>

  <section id="sources">
    <h2>Sources</h2>
    <p>Checked ${CHECKED}. Numbers change, so each source carries its own date. Most are in French. This page leaves out where forces are now, what they are doing, and how they fight.</p>
    <ol>{{sources}}</ol>
  </section>
</main>
${foot}`;

export function page() {
  return numbered(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>France’s armed forces, explained | Chain of Command</title>
<meta name="description" content="How France’s army, navy, air force and gendarmerie are organised, who commands them, and what paramilitary means there.">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#111b30" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1c2844" media="(prefers-color-scheme: dark)">
${THEME_HEAD}
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
<script src="/site.js" defer></script>
</head>
<body>
${top}
${body}
</body>
</html>
`);
}

// The short pages beside the country pages: how to read the site, and a missing page.
function plain(title, words) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Chain of Command</title>
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#111b30" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1c2844" media="(prefers-color-scheme: dark)">
${THEME_HEAD}
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
${top}
<main>
  <section class="plain">
    <h1>${title}</h1>
${words}
  </section>
</main>
${foot}
</body>
</html>
`;
}

export const help = () =>
  plain(
    'How to read this site',
    `    <p>Each country has one page. It starts with everyone on active duty, one dot for about ${PER_DOT} people. Press a button under the title to arrange the dots by service, by minister, to pick out the firefighters, or all together.</p>
    <p>The small numbers after a sentence lead to its source. Each source has a date.</p>
    <p>France is the only country so far. ${LATER.slice(0, -1).join(', ')} and ${LATER.at(-1)} are not written yet.</p>
    <p>Forces of the state come first. Armed groups outside the state are on their own dark red band.</p>
    <p><a href="/">Go to France</a></p>`,
  );

export const missing = () => plain('Page not found', '    <p>There is nothing at this address.</p>\n    <p><a href="/">Go to France</a></p>');
