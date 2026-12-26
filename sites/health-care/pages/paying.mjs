import { src, part, top, defs, steps, opens } from './kit.mjs';

const CENSUS = ['Census Bureau coverage report, Sep 2026', 'https://www.census.gov/library/publications/2026/demo/p60-291.html'];
const KFF_EHBS = ['KFF employer benefits survey, Oct 2026', 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey'];


// The example plan in "A year of care".
export const youPay = (care, ded = 1955, rate = 0.2, max = 6000) => Math.round(Math.min(max, Math.min(care, ded) + Math.max(0, care - ded) * rate));
const usd = (n) => `$${n.toLocaleString('en-US')}`;
// Three amounts to read; with the slider, only the middle line shows and it follows the slider.
const yearSum = `<div class="hc-year" data-year>
<p class="hc-slider" data-slider hidden><label for="care">Slide to change how much care you use in the year</label><input id="care" type="range" min="0" max="40000" step="500" value="6000"></p>
<ul>${[1000, 6000, 40000].map((c, i) => `<li${i === 1 ? ' data-live' : ''}>If your care costs <b data-care>${usd(c)}</b>, you pay <b data-you>${usd(youPay(c))}</b> and the plan pays <b data-plan>${usd(c - youPay(c))}</b>.</li>`).join('')}</ul></div>`;

export default {
  file: 'paying/index.html', path: '/paying/',
  title: 'Who pays for health care in the United States',
  description: 'Public programs, private insurance, how a claim is priced and paid, and how to appeal a denial.',
  main: `<main id="main" class="hc">
${top('wallet', 'Who pays for health care in the United States', 'Most people have an insurance plan, private or public. They pay into it, and it pays most of the doctor\'s bill.')}

${part('short', 'The short version', steps([
  ['You pay for the plan', 'A monthly price called the premium. An employer often pays most of it. Taxes pay for public plans such as Medicare and Medicaid.'],
  ['You see a doctor', 'You may pay part of the price yourself, then or later.'],
  ['The doctor asks the plan for the rest', 'This request is called a claim.'],
  ['The plan pays the doctor', 'If the plan refuses, you can appeal.'],
]))}

${part('coverage', 'Who is covered, and by what', `<p class="hc-intro">The figure beside each kind is the share of people who had it at some point in 2025. Some people had two, so they add up to more than 100%. Open one to read more.</p>
${opens([
  ['Through a job', '<p>The usual way to be insured. In 2026 a family plan cost $28,303 a year on average, and workers paid $7,471 of it. A plan for one person averaged $9,804.</p><p>71% of covered workers are in self-funded plans. The employer pays the claims itself and hires an insurer to run the paperwork.</p>', '53.5%'],
  ['Medicare', '<p>Federal insurance from age 65, and for some younger people with disabilities or kidney failure. Its four parts are below. Private Medigap policies help with the costs that Parts A and B leave to you.</p><p>Medicare does not generally cover long-term help with daily living. Part A may cover up to 100 days of skilled care in a nursing home after a hospital stay.</p>', '20.1%'],
  ['Medicaid and CHIP', '<p>For people with low incomes, and for many children. About 72.8 million people were enrolled in August 2026. Each state runs its own program, mostly through private plans, and the federal government pays 50% to 83% of most costs. CHIP covers children whose families earn too much for Medicaid.</p><p>Medicaid is the main payer for long nursing home stays.</p>', '17.1%'],
  ['Bought directly', '<p>Mostly Marketplace plans. People buy these for themselves on HealthCare.gov or a state marketplace, under the Affordable Care Act. Tax credits lower the premium for incomes from 100% to 400% of the poverty level. The larger temporary credits ended after 2025.</p>', '10.5%'],
  ['Military, veterans and tribes', '<p>TRICARE insures service members, retirees and their families (2.8% of people). The Veterans Health Administration runs its own hospitals: 170 medical centers and 1,193 outpatient sites, for more than 9.1 million enrolled veterans (1.2% of people used it as coverage). The Indian Health Service cares for American Indians and Alaska Natives.</p>', 'about 4%'],
  ['No insurance', '<p>About 26.7 million people had none for all of 2025. An emergency room must still screen and stabilize them, and can still bill them. Community health centers charge on a sliding scale.</p>', '7.9%'],
])}
<h3>The four parts of Medicare</h3>
${defs([
  ['Part A', 'Hospital stays.'],
  ['Part B', 'Doctors and outpatient care.'],
  ['Part C', 'Medicare Advantage: a private plan in place of A and B. 55% of eligible people chose one in 2026.'],
  ['Part D', 'Drugs from the pharmacy.'],
])}
${src(CENSUS, KFF_EHBS, ['Medicare: parts', 'https://www.medicare.gov/basics/get-started-with-medicare/medicare-basics/parts-of-medicare'], ['Medicare: nursing home care', 'https://www.medicare.gov/coverage/nursing-home-care'], ['KFF Medicare Advantage 2026', 'https://www.kff.org/medicare/medicare-advantage-in-2026-enrollment-update-and-key-trends/'], ['MACPAC Medicaid 101', 'https://www.macpac.gov/medicaid-101'], ['KFF Medicaid enrollment tracker', 'https://kff.org/medicaid/medicaid-enrollment-tracker'], ['KFF on Medicaid managed care', 'https://www.kff.org/medicaid/issue-brief/10-things-to-know-about-medicaid-managed-care/'], ['KFF on Marketplace tax credits', 'https://www.kff.org/facade/7eff4ca'], ['VA health system', 'https://department.va.gov/vha/about-us/'], ['Indian Health Service', 'https://www.ihs.gov/aboutihs'], ['TRICARE', 'https://tricare.mil/about'])}`)}

${part('enroll', 'When you can sign up', `<p class="hc-intro">Most plans take new people for only a few weeks a year. Miss the window and you usually wait for the next one, unless something in your life changes.</p>
${defs([
  ['Medicare plans', 'October 15 to December 7.'],
  ['Marketplace plans', 'November 1 to January 15. This winter HealthCare.gov takes sign-ups until January 31.'],
  ['Medicaid and CHIP', 'Any day of the year.'],
])}
<h3>When something changes in your life</h3>
${defs([
  ['You lose a job', 'You have 60 days to pick a Marketplace plan. Or keep the old plan through COBRA, usually for up to 18 months, at up to 102% of its full cost. COBRA generally applies to employers with 20 or more workers.'],
  ['You turn 26', 'You can stay on a parent\'s plan until then. Losing that coverage opens a 60-day window. If the parent\'s plan came from the Marketplace, you stay on it until December 31.'],
  ['You marry or have a baby', 'Each opens a 60-day window for a Marketplace plan. A baby\'s coverage can start on the day of birth.'],
  ['Your income is low', 'Apply for Medicaid or CHIP on any day of the year.'],
  ['You turn 65', 'Medicare gives you 7 months: the 3 before your birthday month, that month, and the 3 after. Sign up late for Part B without other qualifying coverage and you pay 10% more for each full year you waited, for as long as you have it.'],
  ['You start a job with a plan', 'Your employer sets the dates. Ask when you are hired, because the next chance may be a year away.'],
])}
${src(['HealthCare.gov dates', 'https://www.healthcare.gov/quick-guide/dates-and-deadlines/'], ['HealthCare.gov on life changes', 'https://www.healthcare.gov/coverage-outside-open-enrollment/special-enrollment-period/'], ['HealthCare.gov on turning 26', 'https://www.healthcare.gov/young-adults/children-under-26/'], ['HealthCare.gov on losing a job plan', 'https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/'], ['Labor Department on COBRA', 'https://www.dol.gov/general/topic/health-plans/cobra'], ['Medicare: when to sign up', 'https://www.medicare.gov/basics/get-started-with-medicare/sign-up/when-does-medicare-coverage-start'], ['Medicare: joining a plan', 'https://www.medicare.gov/basics/get-started-with-medicare/get-more-coverage/joining-a-plan'], ['Medicare: late penalties', 'https://www.medicare.gov/basics/costs/medicare-costs/avoid-penalties'])}`)}

${part('year', 'What you pay in a year', `<p class="hc-intro">An example plan: you pay the first $1,955, then 20% of the rest, and never more than $6,000 in a year.</p>
${yearSum}
${defs([
  ['Premium', 'The price of having the plan, paid every month whether or not you use it. It is not part of the sums above.'],
  ['Deductible', 'What you pay for covered care each year before the plan pays for most things.'],
  ['Copay or coinsurance', 'After the deductible, a flat fee or a percentage for each service.'],
  ['Out-of-pocket maximum', 'The yearly ceiling on your share for covered, in-network care. Marketplace plans may set it no higher than $12,000 for one person in 2027.'],
])}
<p>A plan's <b>network</b> is the list of providers that agreed to its prices. An HMO generally covers only the network. A PPO also pays something outside it.</p>
${src(['KFF employer survey 2026', 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/'], ['HealthCare.gov out-of-pocket limit', 'https://www.healthcare.gov/glossary/out-of-pocket-maximum-limit/'], ['HealthCare.gov plan types', 'https://www.healthcare.gov/choose-a-plan/plan-types/'])}`)}

${part('bill', 'From a visit to a paid bill', `<p class="hc-intro">Six things happen between seeing a doctor and owing money.</p>
${steps([
  ['Checking your coverage', 'The office checks your coverage. Some services need the plan to approve them first, which is called prior authorization. Since 2026, Medicare Advantage, Medicaid and CHIP plans must answer urgent requests within 72 hours and others within 7 days.'],
  ['Care and the record of it', 'The clinician records what was done and why. The record is what justifies the bill.'],
  ['Coding', 'Staff turn the record into standard codes. Diagnoses become ICD-10-CM codes. Services become CPT or HCPCS codes. Hospital inpatient stays are grouped into a DRG, one payment for the whole stay.'],
  ['Claim', 'The provider sends the claim to the payer, often through a clearinghouse that catches errors.'],
  ['The plan\'s decision', 'Called adjudication. The payer checks coverage, network, coding rules and medical necessity, then pays, adjusts or denies. A denial can be appealed, first to the plan and then to an outside reviewer.'],
  ['Statement and bill', 'The plan sends an explanation of benefits, which is not a bill. The provider then bills you for your share.'],
])}
<p>The No Surprises Act stops most surprise out-of-network bills for emergency care and for out-of-network clinicians at in-network facilities. Ground ambulances are not covered by it.</p>
${src(['CMS No Surprises Act rules', 'https://www.cms.gov/nosurprises/Policies-and-Resources/Overview-of-rules-fact-sheets'], ['CMS prior authorization rule', 'https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-prior-authorization-final-rule-cms-0057-f'], ['CMS 2027 fee schedule', 'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule'], ['CMS code sets', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/coding/overview-coding-classification-systems'], ['CMS hospital payment', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/ipps'], ['CMS hospital price transparency', 'https://cms.gov/priorities/key-initiatives/hospital-price-transparency/hospitals'], ['CMS on ground ambulances', 'https://www.cms.gov/files/document/nsa-keyprotections.pdf'])}`)}

${part('price', 'How a price is set', `<p class="hc-intro">Medicare sets its own prices by formula. Private plans bargain for theirs.</p>
${steps([
  ['The service gets a code', 'Diagnoses use ICD-10-CM codes. Services and supplies use CPT and other HCPCS codes.'],
  ['Medicare gives the service a weight', 'A hospital stay is put in a diagnosis-related group, weighted by the usual resources it needs and adjusted for local wages. Hospital outpatient care is grouped into ambulatory payment classifications. A physician service has relative value units.'],
  ['The weight becomes dollars', 'For physicians, the units are multiplied by one dollar amount that Medicare sets each year, the conversion factor: $32.63 in 2027 for most, $32.95 for those in qualifying alternative payment models.'],
  ['Private plans negotiate', 'Each insurer and provider group agree their own prices, often using Medicare as a yardstick.'],
])}
<p>Most licensed hospitals must publish their prices, including what each insurer negotiated.</p>
${src(['CMS hospital inpatient payment', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/ipps'], ['CMS outpatient payment', 'https://cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/opps'], ['CMS physician fee schedule', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/physician-fee-schedule'], ['CMS 2027 final rule', 'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule'], ['CMS price transparency', 'https://cms.gov/priorities/key-initiatives/hospital-price-transparency/hospitals'])}`)}

${part('appeal', 'If a claim is denied', `<p class="hc-intro">A denial is not always final. Read the notice: it says why and how to appeal.</p>
${steps([
  ['Internal appeal', 'For private and Marketplace plans, ask within 180 days. The plan decides in 30 days for care not yet given, 60 for care already given, and faster if waiting is dangerous.'],
  ['External review', 'If the plan says no, ask an independent reviewer within 4 months. A standard review takes up to 45 days, an urgent one 72 hours or less.'],
  ['Medicare', 'Has five levels: the plan or contractor, an independent reviewer, a judge at the Office of Medicare Hearings and Appeals, the Medicare Appeals Council, then federal court.'],
])}
${src(['HealthCare.gov internal appeals', 'https://www.healthcare.gov/appeal-insurance-company-decision/internal-appeals'], ['HealthCare.gov external review', 'https://healthcare.gov/appeal-insurance-company-decision/external-review/'], ['HHS on Medicare appeals', 'https://www.hhs.gov/about/agencies/omha/the-appeals-process/index.html'])}`)}

${part('changing', 'What changes in 2027', `<p class="hc-intro">As of December 24, 2026. Court cases and state choices can still change these.</p>
${defs([
  ['Signing up', 'You have longer this winter: HealthCare.gov takes sign-ups for 2027 until January 31, instead of the usual January 15. States that run their own marketplace set their own dates.'],
  ['Medicaid work requirement', 'From January 1, 2027 many adults aged 19 to 64 on Medicaid must show 80 hours a month of work, study or service, unless exempt. States may hold off removing people for missing it until June 30, 2027; 31 (counting DC) had chosen to by December 11. Someone who loses Medicaid this way can still buy a Marketplace plan, but without the savings.'],
  ['Medicare costs', 'Part B, which pays for doctors, has a standard premium of $209.40 a month and a $292 deductible. Part A, which pays for hospital stays, has a $1,776 deductible.'],
  ['The most you can be asked to pay', 'The most a Marketplace plan can make you pay in a year rises to $12,000 for one person, from $10,600.'],
  ['What Medicare pays doctors', 'Medicare multiplies a score for each service by one dollar amount, the conversion factor. It falls about 2% (2.31% for most clinicians) as a temporary increase ends.'],
  ['Student loans', 'New federal limits on borrowing for medical, dental and nursing school are already in force. See <a href="/training/#cost">training costs</a>.'],
])}
${src(['HealthCare.gov dates', 'https://www.healthcare.gov/quick-guide/dates-and-deadlines/'], ['HealthCare.gov on Medicaid', 'https://www.healthcare.gov/medicaid-chip/getting-medicaid-chip/'], ['CMS on the hold harmless period', 'https://www.cms.gov/newsroom/press-releases/cms-announces-hold-harmless-period-strengthen-medicaid-work-requirement-systems-improve-beneficiary'], ['KFF state count, Dec 2026', 'https://www.kff.org/quick-insights/31-states-have-elected-to-delay-enforcing-medicaid-work-requirements-until-june-30-2027'], ['Federal Register, 2027 Part B', 'https://public-inspection.federalregister.gov/2026-23601.pdf'], ['Federal Register, 2027 Part A', 'https://public-inspection.federalregister.gov/2026-23603.pdf'], ['HealthCare.gov limit', 'https://www.healthcare.gov/glossary/out-of-pocket-maximum-limit/'], ['CMS 2027 fee schedule', 'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule'])}`)}
</main>`,
};
