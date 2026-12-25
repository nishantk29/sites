import { src, band, defs } from './kit.mjs';
import { moneyPicture } from './money.mjs';

const CMS_NHE = ['CMS national health spending', 'https://cms.gov/data-research/statistics-trends-and-reports/national-health-expenditure-data/nhe-fact-sheet'];
const MACPAC = ['MACPAC spending by service and payer, Dec 2026', 'https://www.macpac.gov/wp-content/uploads/2026/12/EXHIBIT-3.-National-Health-Expenditures-by-Type-and-Payer-2024.pdf'];
const HL = ['CMS 2025 spending highlights', 'https://www.cms.gov/files/document/highlights.pdf'];

const dots = (...c) => `<span class="p-route">${c.map((k) => `<i></i>`).join('')}</span>`;
const cols = (cls, ...v) => `<span class="${cls}">${v.map((n) => `<i style="--h:${n}"></i>`).join('')}</span>`;
// Each picture is a small piece of the chart on the page it opens.
const MAP = [
  ['/visit/', 'coral', 'One broken wrist', 'Follow Maya from the emergency room to the bill', dots(1, 2, 3)],
  ['/paying/', 'sky', 'Who pays', 'Coverage, a year of care, claims and appeals', cols('p-split', 53.5, 20.1, 17.1, 10.5, 7.9)],
  ['/care/', 'mint', 'Where care happens', 'Clinics, hospitals, mental health, long-term care', cols('p-steps', 30, 44, 58, 72, 86, 100)],
  ['/drugs/', 'amber', 'How a drug arrives', 'Trials, approval, and who handles the money', cols('p-steps', 100, 76, 52, 30)],
  ['/training/', 'lilac', 'Becoming a clinician', 'Doctor, dentist and nurse, side by side', cols('p-bars', 100, 62, 30, 46)],
  ['/fields/', 'sky', 'Areas of study', 'Specialties and the other health professions', cols('p-bars', 43, 57, 71, 100)],
  ['/rules/', 'coral', 'Rules and cost', 'Agencies, laws, malpractice, why it costs so much', cols('p-bars', 100, 53)],
  ['/words/', 'mint', 'The words', 'Deductible, DRG, attending and the rest', `<span class="p-word">Aa</span>`],
];

export default {
  file: 'index.html', path: '/', script: '/js/app.js',
  title: 'How the US health care system works',
  description: 'Who pays, who provides care, how a bill gets paid, who makes the rules, and what is changing: the whole US medical system on one path.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<div class="hc-lead hc-lead-home"><div class="hc-words"><h1>How American <span class="hc-keep">health care</span> works</h1>
<p class="hc-lede">Americans spent $5.7 trillion on health care in 2025. That is $16,667 a person, and 18.5% of the economy. The picture shows who paid and where the money went in 2024, the latest year with both sides published.</p><p><a href="/visit/">Follow one broken wrist and its bills</a></p></div>
<div class="hc-xray" data-xray aria-hidden="true"><picture><source media="(min-width: 600px)" srcset="/art/hand-tall.webp"><img src="/art/hand.webp" alt="" width="860" height="420" decoding="async"></picture></div>
${moneyPicture()}</div>
${src(CMS_NHE, HL, MACPAC)}
</div></section>

<nav class="hc-where" aria-label="Where to go next"><div class="hc-map">
${MAP.map(([href, c, title, text, pic]) => `<a class="m-${c}" href="${href}"><span class="hc-pic" aria-hidden="true">${pic}</span><b>${title}</b><span>${text}</span></a>`).join('')}
</div></nav>

${band('plain', 'changing', 'What changes in 2027', `<p class="hc-intro">As of December 24, 2026. Court cases and state choices can still change these.</p>
${defs([
  ['Signing up', 'You have longer this winter: HealthCare.gov takes sign-ups for 2027 until January 31, instead of the usual January 15. States that run their own marketplace set their own dates.'],
  ['Medicaid work requirement', 'From January 1, 2027 many adults aged 19 to 64 on Medicaid must show 80 hours a month of work, study or service, unless exempt. States may hold off removing people for missing it until June 30, 2027; 31 (counting DC) had chosen to by December 11. Someone who loses Medicaid this way can still buy a Marketplace plan, but without the savings.'],
  ['Medicare costs', 'The standard Part B premium is $209.40 a month with a $292 deductible. The Part A hospital deductible is $1,776.'],
  ['Marketplace', 'The most a plan can make you pay rises to $12,000 for one person, from $10,600.'],
  ['Physician payment', 'Medicare\'s conversion factor falls about 2% (2.31% for most clinicians) as a temporary increase ends.'],
  ['Student loans', 'New federal limits on borrowing for medical, dental and nursing school are already in force. See <a href="/training/#cost">training costs</a>.'],
])}
${src(['HealthCare.gov dates', 'https://www.healthcare.gov/quick-guide/dates-and-deadlines/'], ['HealthCare.gov on Medicaid', 'https://www.healthcare.gov/medicaid-chip/getting-medicaid-chip/'], ['CMS on the hold harmless period', 'https://www.cms.gov/newsroom/press-releases/cms-announces-hold-harmless-period-strengthen-medicaid-work-requirement-systems-improve-beneficiary'], ['KFF state count, Dec 2026', 'https://www.kff.org/quick-insights/31-states-have-elected-to-delay-enforcing-medicaid-work-requirements-until-june-30-2027'], ['Federal Register, 2027 Part B', 'https://public-inspection.federalregister.gov/2026-23601.pdf'], ['Federal Register, 2027 Part A', 'https://public-inspection.federalregister.gov/2026-23603.pdf'], ['HealthCare.gov limit', 'https://www.healthcare.gov/glossary/out-of-pocket-maximum-limit/'], ['CMS 2027 fee schedule', 'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule'])}`)}
</main>`,
};
