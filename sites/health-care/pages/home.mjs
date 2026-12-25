import { src, art } from './kit.mjs';
import { DEDUCTIBLE, totals } from './visit.mjs';

const bill = totals('new');
const usd = (n) => `$${n.toLocaleString('en-US')}`;

// Maya's story, one part of the system at a time: [thing seen through, heading, what happens, links].
const STORY = [
  ['wallet', 'Maya has insurance from her job', `<p>About 54 in 100 Americans are insured this way. Maya and her employer pay for the plan every month, whether or not she sees a doctor. That payment is called the premium.</p>
<p>The government covers many others: Medicare from age 65, and Medicaid for people with low incomes. About 8 in 100 people had no insurance at any point in 2025.</p>`, [['/paying/', 'Who pays for health care']]],
  ['ambulance', 'She breaks her wrist and goes to the emergency room', `<p>Hospitals that take Medicare must examine anyone who comes to the emergency room, and treat an emergency, before asking how they will pay.</p>
<p>For something smaller she could see a family doctor or go to an urgent care clinic.</p>`, [['/care/', 'Where people get care']]],
  ['stethoscope', 'A doctor and a nurse treat her', `<p>The doctor trained for at least 11 years after high school: college, medical school, then paid work under supervision, called residency. A registered nurse trains for 2 to 4 years. Both need a license from the state they work in.</p>`, [['/training/', 'How doctors, dentists and nurses train'], ['/fields/', 'The specialties they choose from']]],
  ['pills', 'She may leave with a prescription', `<p>Before a drug is sold, the maker tests it on people and the Food and Drug Administration (FDA) reviews the results. Maya's plan then has its own list of the drugs it will help pay for.</p>`, [['/drugs/', 'How a drug reaches a patient']]],
  ['bill', 'Then the bills arrive', `<p>The full price of her care is ${usd(bill.billed)}. Her plan has agreed lower prices, which come to ${usd(bill.you + bill.plan)}.</p>
<p>Maya pays the first ${usd(DEDUCTIBLE)}. That is her deductible, the amount she covers each year before the plan starts to pay. She also pays a fifth of what is left. In all she pays <strong>${usd(bill.you)}</strong> and the plan pays <strong>${usd(bill.plan)}</strong>.</p>
<p class="hc-aside">Maya and her prices are invented. The deductible is the 2026 average for one person.</p>`, [['/visit/', 'Every line of her bill']]],
  ['piggybank', 'All of it costs about twice what similar countries pay', `<p>Americans spent $5.7 trillion on health care in 2025, or $16,667 for each person. In 2024, eleven other wealthy countries spent about half as much a person. The main reason is price: the same visits, operations and drugs cost more here than in other wealthy countries.</p>`, [['/cost/', 'What it costs, and why']]],
  ['padlock', 'No one is in charge of all of it', `<p>The federal government runs Medicare and approves drugs. Each state licenses its own doctors and nurses. Private companies run most of the insurance.</p>`, [['/rules/', 'Who makes the rules']]],
];

export default {
  file: 'index.html', path: '/', script: '/js/app.js',
  title: 'How health care works in the United States',
  description: 'How health care works in the United States: who pays, who treats you, and how people train to do it.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in hc-lead">
<div class="hc-words"><h1>How <span class="hc-keep">health care</span> works in the United States</h1>
<p class="hc-only">This site covers the United States only.</p>
<p class="hc-lede">Most people have insurance, from a job or from the government. It pays part of each medical bill and they pay the rest. Maya's broken wrist shows how it fits together.</p></div>
<div class="hc-xray" data-xray aria-hidden="true"><picture><source media="(min-width: 600px)" srcset="/art/hand-tall.webp"><img src="/art/hand.webp" alt="" width="860" height="420" decoding="async"></picture></div>
</div></section>

<div class="hc-story">
${STORY.map(([thing, title, text, links]) => `<section class="hc-scene hc-scene-${thing}"><div class="hc-scene-words"><h2>${title}</h2>
${text}
<p class="hc-on">${links.map(([href, name]) => `<a href="${href}">${name}</a>`).join('')}</p></div>
${art(thing)}</section>`).join('\n')}
</div>

<section class="hc-part" aria-labelledby="more-h"><div class="hc-in"><h2 id="more-h">Also here</h2>
<p><a href="/words/">What the words mean</a>, from "allowed amount" to "triage".</p>
<p><a href="/paying/#changing">What changes in January 2027</a>, including the last day to sign up for a plan.</p>
${src(['Census Bureau coverage report, Sep 2026', 'https://www.census.gov/library/publications/2026/demo/p60-291.html'], ['CMS on emergency care', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['BLS on physicians', 'https://www.bls.gov/ooh/healthcare/physicians-and-surgeons.htm'], ['BLS on registered nurses', 'https://www.bls.gov/ooh/healthcare/registered-nurses.htm'], ['KFF employer survey 2026', 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/'], ['CMS 2025 spending highlights', 'https://www.cms.gov/files/document/highlights.pdf'], ['Health System Tracker comparison', 'https://www.healthsystemtracker.org/chart-collection/health-spending-u-s-compare-countries/'])}
</div></section>
</main>`,
};
