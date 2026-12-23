import { src, band, defs, steps, table } from './kit.mjs';
import { moneyPicture } from './money.mjs';

const CMS_NHE = ['CMS national health spending, 2024', 'https://cms.gov/data-research/statistics-trends-and-reports/national-health-expenditure-data/nhe-fact-sheet'];
const MACPAC = ['MACPAC spending by service and payer, Dec 2026', 'https://www.macpac.gov/wp-content/uploads/2026/12/EXHIBIT-3.-National-Health-Expenditures-by-Type-and-Payer-2024.pdf'];
const HL = ['CMS 2025 spending highlights', 'https://www.cms.gov/files/document/highlights.pdf'];
const CENSUS = ['Census Bureau coverage report, Sep 2026', 'https://www.census.gov/library/publications/2026/demo/p60-291.html'];
const KFF_EHBS = ['KFF employer benefits survey, Oct 2026', 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey'];

const COVER = [['Through a job', 53.5], ['Medicare', 20.1], ['Medicaid', 17.1], ['Bought directly', 10.5], ['No insurance all year', 7.9], ['TRICARE (military)', 2.8], ['VA care', 1.2]];
const bars = `<ul class="hc-bars">${COVER.map(([n, v]) => `<li${n.startsWith('No') ? ' class="hc-none"' : ''}><span>${n}</span><b>${v}%</b><i style="--w:${(v / 53.5 * 100).toFixed(1)}"></i></li>`).join('')}</ul>`;

export default {
  file: 'index.html', path: '/', script: '/js/app.js',
  title: 'How the US health care system works',
  description: 'Who pays, who provides care, how a bill gets paid, who makes the rules, and what is changing: the whole US medical system on one path.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<div class="hc-lead"><div class="hc-words"><h1>How American health care works</h1>
<p class="hc-lede">In 2025 the United States spent $5.7 trillion on health, 18.5% of the economy, or $16,667 for each person. Follow that money and you have followed the system. The picture shows 2024, the latest year for which this site has the split by both payer and service.</p></div>
${moneyPicture()}</div>
${src(CMS_NHE, HL, MACPAC)}
</div></section>

${band('plain', 'players', 'Five players', `<p class="hc-intro">There is no single American system. There are several, sharing the same hospitals and doctors.</p>
${defs([
  ['Patients', 'Receive care and pay part of it: premiums, deductibles, copays, and taxes.'],
  ['Providers', 'Clinicians and the places they work: practices, hospitals, pharmacies, labs, nursing homes. Most are private businesses, many of them nonprofit.'],
  ['Payers', 'Whoever pays the provider: a private insurer, Medicare, a state Medicaid program, or the patient.'],
  ['Sponsors', 'Whoever funds the coverage: employers, households, the federal government and states.'],
  ['Rule makers', 'Congress, federal agencies, state boards and insurance departments, and private accreditors.'],
])}
<p>Makers of drugs and devices sell into all of this, with their own middlemen. To go deeper: <a href="/visit/">follow a patient</a>, <a href="/paying/">follow a bill</a> or <a href="/drugs/">follow a drug</a>.</p>`)}

${band('sky', 'coverage', 'Who is covered, and by what', `<p class="hc-intro">Share of people with each kind of coverage at some point in 2025. People can hold more than one, so the bars add up to more than 100%.</p>
${bars}
${defs([
  ['Employer plans', 'The usual way to be insured. In 2026 a family plan averaged $28,303 a year, with workers paying $7,471 of it. A single plan averaged $9,804, and the average single deductible was $1,955 among workers who have one. 71% of covered workers are in "self-funded" plans: the employer pays the claims and hires an insurer to run them.'],
  ['Medicare', 'Federal insurance from age 65, and for some younger people with disabilities or kidney failure. Part A covers hospital stays, Part B doctors and outpatient care, Part D drugs. Part C, Medicare Advantage, is a private plan that replaces A and B; 55% of eligible people chose one in 2026.'],
  ['Medicaid and CHIP', 'Joint federal and state coverage for people with low incomes, and for many children. Each state runs its own, mostly through private managed care plans (78% of enrollees in 2024). About 72.8 million people were enrolled in August 2026. It is the main payer for long nursing home stays.'],
  ['Marketplace plans', 'Plans people buy for themselves on HealthCare.gov or a state exchange, under the Affordable Care Act. Tax credits lower the premium for incomes from 100% to 400% of the poverty level. The larger temporary credits ended after 2025.'],
  ['Military, veterans, tribes', 'TRICARE insures military families. The Veterans Health Administration runs its own system, with 170 medical centers and 1,193 outpatient sites. The Indian Health Service provides care to American Indians and Alaska Natives, rooted in the federal government\'s relationship with federally recognized tribes.'],
  ['Uninsured', 'About 26.7 million people had no coverage for all of 2025. They can still get emergency screening and stabilizing care, but they are billed for it. Community health centers charge on a sliding scale.'],
])}
${src(CENSUS, KFF_EHBS, ['KFF Medicare Advantage 2026', 'https://www.kff.org/medicare/medicare-advantage-in-2026-enrollment-update-and-key-trends/'], ['KFF Medicaid enrollment tracker', 'https://kff.org/medicaid/medicaid-enrollment-tracker'], ['KFF on Medicaid managed care', 'https://www.kff.org/medicaid/issue-brief/10-things-to-know-about-medicaid-managed-care/'], ['KFF on Marketplace tax credits', 'https://www.kff.org/facade/7eff4ca'], ['VA health system', 'https://department.va.gov/vha/about-us/'], ['Indian Health Service', 'https://www.ihs.gov/aboutihs'], ['TRICARE', 'https://tricare.mil/about'])}`)}

${band('plain', 'paying', 'What you pay, in order', `${steps([
  ['Premium', 'The price of having the plan, paid every month whether or not you use it.'],
  ['Deductible', 'What you pay for covered care each year before the plan starts paying for most things.'],
  ['Copay or coinsurance', 'After the deductible, a flat fee (a copay) or a percentage (coinsurance) for each service.'],
  ['Out-of-pocket maximum', 'The yearly ceiling on your share for covered, in-network care. Marketplace plans may set it no higher than $12,000 for one person and $24,000 for a family in 2027.'],
])}
<p>A plan's <b>network</b> is the list of providers that agreed to its prices. An HMO generally covers only the network and may require a referral from a primary care doctor to see a specialist. A PPO also pays something outside it.</p>
${src(['HealthCare.gov out-of-pocket limit', 'https://www.healthcare.gov/glossary/out-of-pocket-maximum-limit/'])}`)}

${band('mint', 'bill', 'From a visit to a paid bill', `<p class="hc-intro">Nobody pays the price on the chart. A claim is coded, priced by a contract or a fee schedule, checked, and split between the payer and the patient.</p>
${steps([
  ['Eligibility and prior authorization', 'The office checks your coverage. Some services need the plan to approve them first. Since 2026, Medicare Advantage, Medicaid and CHIP plans must answer urgent requests within 72 hours and others within 7 days.'],
  ['Care and documentation', 'The clinician records what was done and why. The record is what justifies the bill.'],
  ['Coding', 'Diagnoses become ICD-10-CM codes. Services become CPT or HCPCS codes. Hospital inpatient stays are grouped into a DRG, one payment for the whole stay.'],
  ['Claim', 'The provider sends the claim to the payer, often through a clearinghouse that catches errors.'],
  ['Adjudication', 'The payer checks coverage, network, coding rules and medical necessity, then pays, adjusts or denies. A denial can be appealed, first to the plan and then to an outside reviewer.'],
  ['Statement and bill', 'The plan sends an explanation of benefits, which is not a bill. The provider then bills you for your share.'],
])}
<h3>How prices are set</h3>
${defs([
  ['Fee for service', 'A payment for each service. Medicare values physician work in relative value units (RVUs) and multiplies them by a conversion factor, $32.63 in 2027 for most clinicians. Many private contracts are pegged to the same scale.'],
  ['Bundled by stay or visit', 'Medicare pays hospitals by DRG for inpatient stays and by ambulatory payment classification for outpatient services.'],
  ['Capitation', 'A fixed amount per member per month, whatever care is used.'],
  ['Value-based arrangements', 'Payment tied to quality and total cost, such as accountable care organizations that share in savings, or lose money if costs run over.'],
  ['Private contracts', 'Each insurer negotiates with each provider group, so the same scan can have many prices in one city. Hospitals must publish their prices, though the files are hard to compare.'],
])}
<p>The No Surprises Act stops most surprise out-of-network bills for emergency care and for out-of-network clinicians at in-network facilities. Ground ambulances are not covered by it.</p>
${src(['CMS No Surprises Act rules', 'https://www.cms.gov/nosurprises/Policies-and-Resources/Overview-of-rules-fact-sheets'], ['CMS prior authorization rule', 'https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-prior-authorization-final-rule-cms-0057-f'], ['CMS 2027 fee schedule', 'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule'], ['CMS code sets', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/coding/overview-coding-classification-systems'], ['CMS hospital payment', 'https://www.cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/ipps'], ['CMS hospital price transparency', 'https://cms.gov/priorities/key-initiatives/hospital-price-transparency/hospitals'], ['CMS on ground ambulances', 'https://www.cms.gov/files/document/nsa-keyprotections.pdf'])}`)}

${band('plain', 'places', 'Where care happens', `${defs([
  ['Primary care', 'Family doctors, internists, pediatricians, nurse practitioners and physician assistants. Checkups, chronic conditions, referrals.'],
  ['Specialists and outpatient centers', 'Office visits, imaging, labs, dialysis and ambulatory surgery centers, where many operations no longer need an overnight stay.'],
  ['Urgent care and emergency departments', 'Urgent care handles minor problems that cannot wait. Emergency departments at hospitals in Medicare must screen and stabilize anyone who arrives, under a 1986 law called EMTALA.'],
  ['Hospitals', 'About 6,100 in 2024, with 907,000 staffed beds and 35.7 million admissions. Of the 5,121 community hospitals, 2,984 were nonprofit, 1,224 for-profit and 913 state or local government. Most belong to a larger system.'],
  ['After the hospital', 'Skilled nursing facilities, inpatient rehabilitation, long-term acute care, home health and hospice. Medicare covers limited skilled care, not open-ended custodial care.'],
  ['Behavioral health', 'Psychiatric hospitals and units, outpatient therapy, substance use treatment, and the 988 crisis line.'],
  ['Safety net', 'Public hospitals, federally qualified health centers and free clinics serve people whatever their ability to pay.'],
])}
<h3>Inside a hospital</h3>
<p>Physicians often are not the hospital's employees; the <b>medical staff</b> grants them privileges after checking credentials. Nursing has its own leadership. An attending physician leads each patient's care, with residents and fellows training under them at teaching hospitals. Pharmacists, therapists, technologists and case managers make up much of the rest, and planning for discharge begins early in the stay.</p>
${src(['AHA Fast Facts on US Hospitals, 2026', 'https://www.aha.org/statistics/fast-facts-us-hospitals'])}`)}

${band('coral', 'drugs', 'How a drug gets to you', `${steps([
  ['Discovery and testing', 'Lab and animal work, then an application to the FDA to test in people. Phase 1 looks at safety and dose, phase 2 at whether it works and at side effects, phase 3 confirms both in larger groups.'],
  ['FDA review', 'The maker files a new drug application (or a biologics license application). The FDA approves the drug and its label, and keeps watching after it is sold. Generics and biosimilars show they match an approved original.'],
  ['Supply', 'Manufacturer to wholesaler to pharmacy. Drugs given by infusion are often bought by the clinic and billed as medical care.'],
  ['The pharmacy benefit manager', 'A PBM runs the drug benefit for a plan: it sets the covered list (formulary), pays pharmacies and negotiates rebates from makers. The three largest handled 79% of claims in 2023.'],
  ['At the counter', 'You pay the share your plan sets for that drug. <a href="/drugs/">More on drugs and devices</a>.'],
])}
<p>A February 2026 law makes PBMs in Medicare Part D charge flat service fees, starting in 2028, and requires them to pass all rebates to employer plans under ERISA. Medicare now negotiates the price of some high-spending drugs, and caps what a Part D member pays out of pocket for covered drugs each year ($2,400 in 2027). The <b>340B program</b> lets safety-net providers buy outpatient drugs at a discount.</p>
${src(['KFF on pharmacy benefit managers, Feb 2026', 'https://www.kff.org/medicare/issue-brief/what-to-know-about-pharmacy-benefit-managers-pbms-and-federal-efforts-at-regulation/'], ['CMS 2027 Part D limits', 'https://www.cms.gov/files/document/cy2027-lis-resource-limits-memo-g-pdf.pdf'], ['FDA drug review', 'https://www.fda.gov/patients/drug-development-process/step-4-fda-drug-review'])}`)}

${band('plain', 'rules', 'Who makes the rules', `${table(['Who', 'What it controls'], [
  ['CMS (in HHS)', 'Medicare, federal Medicaid rules, Marketplaces, conditions hospitals must meet to be paid'],
  ['FDA', 'Drugs, biologics, medical devices'],
  ['CDC and state or local health departments', 'Outbreaks, vaccination, disease tracking, public health'],
  ['NIH', 'Funds much of the country\'s biomedical research'],
  ['DEA', 'Prescribing and handling of controlled drugs'],
  ['State licensing boards', 'Who may practice medicine, nursing, dentistry and pharmacy, and what each may do'],
  ['State insurance departments', 'Insured health plans. Self-funded employer plans fall mainly under federal law (ERISA) and the Labor Department'],
  ['The Joint Commission and other accreditors', 'Private quality and safety surveys that can stand in for government inspection'],
  ['Courts', 'Malpractice claims, which run on state law, and challenges to federal rules'],
], 'Agencies and bodies')}
<h3>Laws clinicians work under</h3>
${defs([
  ['HIPAA', 'Privacy and security of health information, and a patient\'s right to see their records.'],
  ['EMTALA', 'Emergency screening and stabilizing care at hospitals in Medicare, whatever the patient can pay.'],
  ['Anti-Kickback Statute', 'No paying or receiving anything of value for referrals of federally funded care.'],
  ['Stark law', 'Bars physicians from referring certain services to businesses they or their family have a financial tie to, unless an exception applies.'],
  ['False Claims Act', 'Large penalties for false bills to the government. Whistleblowers can share in what is recovered.'],
  ['Certificate of need', '35 states and DC require approval for some new facilities or services.'],
])}
${src(['HHS on HIPAA', 'https://www.hhs.gov/hipaa/index.html'], ['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['HHS OIG on fraud and abuse laws', 'https://oig.hhs.gov/compliance/physician-education/fraud-abuse-laws/'], ['CMS on accreditation', 'https://www.cms.gov/medicare/health-safety-standards/quality-safety-oversight-general-information/accreditation'], ['HFMA on certificate of need', 'https://www.hfma.org/fast-finance/certificate-of-need-legislation-2026-states/'])}`)}

${band('amber', 'cost', 'Why it costs so much', `<p class="hc-intro">Prices are the best-supported explanation for why the US spends more than similar countries: nearly twice as much per person, while using generally less care. These also play a part.</p>
${defs([
  ['Higher prices', 'The same kinds of visits, procedures and drugs cost more than in other wealthy countries.'],
  ['Administration', 'Many payers with different rules mean a lot of billing, approval and appeal work on both sides.'],
  ['Market power', 'Large hospital systems, insurers and PBMs can bargain prices their way.'],
  ['More intensive care', 'Fee for service pays for each thing done.'],
  ['Chronic disease and aging', 'In 2022 the 5% of people with the highest spending accounted for about half of it.'],
])}
<p>In 2025 spending grew 7.6%. CMS says growth from 2023 to 2025 was driven mainly by things other than price: demand and the mix of goods and services used.</p>
${src(HL, ['KFF on prices and use', 'https://www.kff.org/health-costs/how-do-healthcare-prices-and-use-in-the-u-s-compare-to-other-countries/'], ['AHRQ on who accounts for spending', 'https://meps.ahrq.gov/data_files/publications/st560/stat560.shtml'])}`)}

${band('plain', 'changing', 'What changes in 2027', `<p class="hc-intro">As of December 23, 2026. Court cases and state choices can still move these.</p>
${defs([
  ['Medicaid work requirement', 'From January 1, 2027 many adults aged 19 to 64 on Medicaid must show 80 hours a month of work, study or service, unless exempt. States may hold off removing people for missing it until June 30, 2027; 31 (counting DC) had chosen to by December 11.'],
  ['Medicare costs', 'The standard Part B premium is $209.40 a month with a $292 deductible. The Part A hospital deductible is $1,776.'],
  ['Marketplace', 'The most a plan can make you pay rises to $12,000 for one person, from $10,600.'],
  ['Physician payment', 'Medicare\'s conversion factor falls about 2% (2.31% for most clinicians) as a temporary increase ends.'],
  ['Student loans', 'New federal limits on borrowing for medical, dental and nursing school are already in force. See <a href="/training/#cost">training costs</a>.'],
])}
${src(['CMS on the hold harmless period', 'https://www.cms.gov/newsroom/press-releases/cms-announces-hold-harmless-period-strengthen-medicaid-work-requirement-systems-improve-beneficiary'], ['KFF state count, Dec 2026', 'https://www.kff.org/quick-insights/31-states-have-elected-to-delay-enforcing-medicaid-work-requirements-until-june-30-2027'], ['Federal Register, 2027 Part B', 'https://public-inspection.federalregister.gov/2026-23601.pdf'], ['Federal Register, 2027 Part A', 'https://public-inspection.federalregister.gov/2026-23603.pdf'], ['HealthCare.gov limit', 'https://www.healthcare.gov/glossary/out-of-pocket-maximum-limit/'], ['CMS 2027 fee schedule', 'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule'])}
<p>This site explains the system. It is not medical, legal or insurance advice.</p>`)}
</main>`,
};
