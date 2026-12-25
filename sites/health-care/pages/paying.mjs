import { src, band, defs, steps, opens, bars } from './kit.mjs';

const COVER = [['Through a job', 53.5], ['Medicare', 20.1], ['Medicaid', 17.1], ['Bought directly', 10.5], ['No insurance all year', 7.9], ['TRICARE (military)', 2.8], ['VA care', 1.2]];
const CENSUS = ['Census Bureau coverage report, Sep 2026', 'https://www.census.gov/library/publications/2026/demo/p60-291.html'];
const KFF_EHBS = ['KFF employer benefits survey, Oct 2026', 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey'];
const coverBars = bars(COVER.map(([n, v]) => [n, v, `${v}%`, n.startsWith('No') ? 'hc-none' : '']));

// The example plan in "A year of care".
export const youPay = (care, ded = 1955, rate = 0.2, max = 6000) => Math.round(Math.min(max, Math.min(care, ded) + Math.max(0, care - ded) * rate));
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const yearChart = `<div class="hc-year" data-year>
<p class="hc-slider" data-slider hidden><label for="care">Care used in the year, at the plan's prices</label><input id="care" type="range" min="0" max="40000" step="500" value="6000"></p>
<ul>${[1000, 6000, 40000].map((c, i) => `<li${i === 1 ? ' data-live' : ''}><p><b data-care>${usd(c)}</b> of care: you pay <b data-you>${usd(youPay(c))}</b>, the plan pays <b data-plan>${usd(c - youPay(c))}</b></p><div class="hc-split" aria-hidden="true"><i class="s-you" style="--w:${(youPay(c) / c * 100).toFixed(2)}"></i><i class="s-plan" style="--w:${((c - youPay(c)) / c * 100).toFixed(2)}"></i></div></li>`).join('')}</ul></div>`;

// Sign-up windows on one line of months, October to September. [name, dates, first month (0 is October), months long]
const WINDOWS = [['Medicare plans', 'October 15 to December 7', 0.5, 1.72], ['Marketplace plans', 'November 1 to January 15 (January 31 this winter)', 1, 3], ['Medicaid and CHIP', 'any day of the year', 0, 12]];
const calendar = `<div class="hc-cal"><ol aria-hidden="true">${[...'ONDJFMAMJJAS'].map((m) => `<li>${m}</li>`).join('')}</ol><ul>${WINDOWS.map(([n, when, from, len]) => `<li><p><b>${n}</b> <span>${when}</span></p><div aria-hidden="true"><i style="--x:${(from / 12 * 100).toFixed(2)};--w:${(len / 12 * 100).toFixed(2)}"></i></div></li>`).join('')}</ul></div>`;

// The loop a claim makes, as three stops and the money between them.
const node = (x, y, c, t, s) => `<g><circle cx="${x}" cy="${y}" r="52" class="${c}"/><text x="${x}" y="${y - 2}" text-anchor="middle" class="hc-nodet">${t}</text><text x="${x}" y="${y + 18}" text-anchor="middle" class="hc-nodes">${s}</text></g>`;
const arrow = (d, label, x, y) => `<path d="${d}" class="hc-arrow" marker-end="url(#tip)"/><text x="${x}" y="${y}" text-anchor="middle" class="hc-arrowt">${label}</text>`;
const loop = `<figure class="hc-loop"><svg viewBox="0 0 360 330" role="img" aria-label="You pay a premium to the plan. You visit a provider and pay your share. The provider sends a claim to the plan, and the plan pays the provider.">
<defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" class="hc-tip"/></marker></defs>
${arrow('M90 92Q120 40 190 40Q250 40 272 82', 'you visit, pay your share', 180, 26)}
${arrow('M282 186Q270 250 232 266', 'claim', 292, 238)}
${arrow('M128 268Q78 250 66 192', 'premium', 40, 250)}
${arrow('M192 240Q230 206 240 160', 'payment', 185, 190)}
${node(66, 132, 'f-oop', 'You', 'patient')}
${node(284, 132, 'f-caid', 'Provider', 'care')}
${node(180, 274, 'f-priv', 'Plan', 'payer')}
</svg></figure>`;

export default {
  file: 'paying/index.html', path: '/paying/',
  title: 'How US health care is paid for and billed',
  description: 'Public programs, private insurance, how a claim is priced and paid, and how to appeal a denial.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<div class="hc-lead"><div class="hc-words"><h1>Who pays for US health care</h1>
<p class="hc-lede">Most people pay into a plan, and the plan pays the doctor. The plan can be private or public, and the money comes from workers, employers and taxes.</p></div>
${loop}</div>
</div></section>

${band('plain', 'coverage', 'Who is covered, and by what', `<p class="hc-intro">Share of people with each kind of coverage at some point in 2025. Some people have two, so the bars add up to more than 100%.</p>
${coverBars}
${opens([
  ['Through a job', '<p>The usual way to be insured. In 2026 a family plan cost $28,303 a year on average, and workers paid $7,471 of it. A plan for one person averaged $9,804.</p><p>71% of covered workers are in self-funded plans. The employer pays the claims itself and hires an insurer to run the paperwork.</p>'],
  ['Medicare', '<p>Federal insurance from age 65, and for some younger people with disabilities or kidney failure. Its four parts are below. Private Medigap policies help with the costs that Parts A and B leave to you.</p><p>Medicare does not generally cover long-term help with daily living. Part A may cover up to 100 days of skilled care in a nursing home after a hospital stay.</p>'],
  ['Medicaid and CHIP', '<p>For people with low incomes, and for many children. About 72.8 million people were enrolled in August 2026. Each state runs its own program, mostly through private plans, and the federal government pays 50% to 83% of most costs. CHIP covers children whose families earn too much for Medicaid.</p><p>Medicaid is the main payer for long nursing home stays.</p>'],
  ['Marketplace plans', '<p>Plans people buy for themselves on HealthCare.gov or a state marketplace, under the Affordable Care Act. Tax credits lower the premium for incomes from 100% to 400% of the poverty level. The larger temporary credits ended after 2025.</p>'],
  ['Military, veterans and tribes', '<p>TRICARE insures service members, retirees and their families. The Veterans Health Administration runs its own hospitals: 170 medical centers and 1,193 outpatient sites, for more than 9.1 million enrolled veterans. The Indian Health Service cares for American Indians and Alaska Natives.</p>'],
  ['No insurance', '<p>About 26.7 million people had none for all of 2025. An emergency room must still screen and stabilize them, and can still bill them. Community health centers charge on a sliding scale.</p>'],
])}
<h3>The four parts of Medicare</h3>
<ul class="hc-four hc-parts"><li><b>A</b><span>Hospital stays</span></li><li><b>B</b><span>Doctors and outpatient care</span></li><li><b>C</b><span>Medicare Advantage: a private plan in place of A and B. 55% of eligible people chose one in 2026.</span></li><li><b>D</b><span>Drugs from the pharmacy</span></li></ul>
${src(CENSUS, KFF_EHBS, ['Medicare: parts', 'https://www.medicare.gov/basics/get-started-with-medicare/medicare-basics/parts-of-medicare'], ['Medicare: nursing home care', 'https://www.medicare.gov/coverage/nursing-home-care'], ['KFF Medicare Advantage 2026', 'https://www.kff.org/medicare/medicare-advantage-in-2026-enrollment-update-and-key-trends/'], ['MACPAC Medicaid 101', 'https://www.macpac.gov/medicaid-101'], ['KFF Medicaid enrollment tracker', 'https://kff.org/medicaid/medicaid-enrollment-tracker'], ['KFF on Medicaid managed care', 'https://www.kff.org/medicaid/issue-brief/10-things-to-know-about-medicaid-managed-care/'], ['KFF on Marketplace tax credits', 'https://www.kff.org/facade/7eff4ca'], ['VA health system', 'https://department.va.gov/vha/about-us/'], ['Indian Health Service', 'https://www.ihs.gov/aboutihs'], ['TRICARE', 'https://tricare.mil/about'])}`)}

${band('amber', 'enroll', 'When you can sign up', `<p class="hc-intro">Miss the window and you usually wait for the next one, unless something in your life changes.</p>
${calendar}
${defs([
  ['You lose a job', 'You have 60 days to pick a Marketplace plan. Or keep the old plan through COBRA, usually for up to 18 months, at up to 102% of its full cost. COBRA generally applies to employers with 20 or more workers.'],
  ['You turn 26', 'You can stay on a parent\'s plan until then. Losing that coverage opens a 60-day window. If the parent\'s plan came from the Marketplace, you stay on it until December 31.'],
  ['You marry or have a baby', 'Each opens a 60-day window for a Marketplace plan. A baby\'s coverage can start on the day of birth.'],
  ['Your income is low', 'Apply for Medicaid or CHIP on any day of the year.'],
  ['You turn 65', 'Medicare gives you 7 months: the 3 before your birthday month, that month, and the 3 after. Sign up late for Part B without other qualifying coverage and you pay 10% more for each full year you waited, for as long as you have it.'],
  ['You start a job with a plan', 'Your employer sets the dates. Ask when you are hired, because the next chance may be a year away.'],
])}
${src(['HealthCare.gov dates', 'https://www.healthcare.gov/quick-guide/dates-and-deadlines/'], ['HealthCare.gov on life changes', 'https://www.healthcare.gov/coverage-outside-open-enrollment/special-enrollment-period/'], ['HealthCare.gov on turning 26', 'https://www.healthcare.gov/young-adults/children-under-26/'], ['HealthCare.gov on losing a job plan', 'https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/'], ['Labor Department on COBRA', 'https://www.dol.gov/general/topic/health-plans/cobra'], ['Medicare: when to sign up', 'https://www.medicare.gov/basics/get-started-with-medicare/sign-up/when-does-medicare-coverage-start'], ['Medicare: joining a plan', 'https://www.medicare.gov/basics/get-started-with-medicare/get-more-coverage/joining-a-plan'], ['Medicare: late penalties', 'https://www.medicare.gov/basics/costs/medicare-costs/avoid-penalties'])}`)}

${band('sky', 'year', 'A year of care: who pays what', `<p class="hc-intro">Example plan: a $1,955 deductible, then 20% coinsurance, with your share capped at $6,000. Slide to change how much care you use.</p>
${yearChart}
${defs([
  ['Premium', 'The price of having the plan, paid every month whether or not you use it. It is not in the chart.'],
  ['Deductible', 'What you pay for covered care each year before the plan pays for most things.'],
  ['Copay or coinsurance', 'After the deductible, a flat fee or a percentage for each service.'],
  ['Out-of-pocket maximum', 'The yearly ceiling on your share for covered, in-network care. Marketplace plans may set it no higher than $12,000 for one person in 2027.'],
])}
<p>A plan's <b>network</b> is the list of providers that agreed to its prices. An HMO generally covers only the network. A PPO also pays something outside it.</p>
${src(['KFF employer survey 2026', 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/'], ['HealthCare.gov out-of-pocket limit', 'https://www.healthcare.gov/glossary/out-of-pocket-maximum-limit/'], ['HealthCare.gov plan types', 'https://www.healthcare.gov/choose-a-plan/plan-types/'])}`)}

${band('mint', 'bill', 'From a visit to a paid bill', `<p class="hc-intro">Six things happen between seeing a doctor and owing money.</p>
${steps([
  ['Eligibility and prior authorization', 'The office checks your coverage. Some services need the plan to approve them first. Since 2026, Medicare Advantage, Medicaid and CHIP plans must answer urgent requests within 72 hours and others within 7 days.'],
  ['Care and documentation', 'The clinician records what was done and why. The record is what justifies the bill.'],
  ['Coding', 'Diagnoses become ICD-10-CM codes. Services become CPT or HCPCS codes. Hospital inpatient stays are grouped into a DRG, one payment for the whole stay.'],
  ['Claim', 'The provider sends the claim to the payer, often through a clearinghouse that catches errors.'],
  ['Adjudication', 'The payer checks coverage, network, coding rules and medical necessity, then pays, adjusts or denies. A denial can be appealed, first to the plan and then to an outside reviewer.'],
  ['Statement and bill', 'The plan sends an explanation of benefits, which is not a bill. The provider then bills you for your share.'],
])}
<p>The No Surprises Act stops most surprise out-of-network bills for emergency care and for out-of-network clinicians at in-network facilities. Ground ambulances are not covered by it.</p>
${src(['CMS No Surprises Act rules', 'https://www.cms.gov/nosurprises/Policies-and-Resources/Overview-of-rules-fact-sheets'], ['CMS prior authorization rule', 'https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-prior-authorization-final-rule-cms-0057-f'], ['CMS 2027 fee schedule', 'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule'], ['CMS code sets', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/coding/overview-coding-classification-systems'], ['CMS hospital payment', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/ipps'], ['CMS hospital price transparency', 'https://cms.gov/priorities/key-initiatives/hospital-price-transparency/hospitals'], ['CMS on ground ambulances', 'https://www.cms.gov/files/document/nsa-keyprotections.pdf'])}`)}

${band('coral', 'price', 'How a price is set', `${steps([
  ['The service gets a code', 'Diagnoses use ICD-10-CM codes. Services and supplies use CPT and other HCPCS codes.'],
  ['Medicare groups or weighs it', 'A hospital stay is put in a diagnosis-related group, weighted by the usual resources it needs and adjusted for local wages. Hospital outpatient care is grouped into ambulatory payment classifications. A physician service has relative value units.'],
  ['A rate is applied', 'For physicians, the units times the conversion factor: $32.63 in 2027 for most, $32.95 for those in qualifying alternative payment models.'],
  ['Private plans negotiate', 'Each insurer and provider group agree their own prices, often using Medicare as a yardstick.'],
])}
<p>Most licensed hospitals must publish their prices, including what each insurer negotiated.</p>
${src(['CMS hospital inpatient payment', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/ipps'], ['CMS outpatient payment', 'https://cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/opps'], ['CMS physician fee schedule', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/physician-fee-schedule'], ['CMS 2027 final rule', 'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule'], ['CMS price transparency', 'https://cms.gov/priorities/key-initiatives/hospital-price-transparency/hospitals'])}`)}

${band('plain', 'appeal', 'If a claim is denied', `<p class="hc-intro">A denial is not always final. Read the notice: it says why and how to appeal.</p>
${steps([
  ['Internal appeal', 'For private and Marketplace plans, ask within 180 days. The plan decides in 30 days for care not yet given, 60 for care already given, and faster if waiting is dangerous.'],
  ['External review', 'If the plan says no, ask an independent reviewer within 4 months. A standard review takes up to 45 days, an urgent one 72 hours or less.'],
  ['Medicare', 'Has five levels: the plan or contractor, an independent reviewer, a judge at the Office of Medicare Hearings and Appeals, the Medicare Appeals Council, then federal court.'],
])}
${src(['HealthCare.gov internal appeals', 'https://www.healthcare.gov/appeal-insurance-company-decision/internal-appeals'], ['HealthCare.gov external review', 'https://healthcare.gov/appeal-insurance-company-decision/external-review/'], ['HHS on Medicare appeals', 'https://www.hhs.gov/about/agencies/omha/the-appeals-process/index.html'])}`)}
</main>`,
};
