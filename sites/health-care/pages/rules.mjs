import { src, band, defs, opens, bars, deep } from './kit.mjs';

const HL = ['CMS 2025 spending highlights', 'https://www.cms.gov/files/document/highlights.pdf'];

const HISTORY = [
  ['1929', 'A hospital sells coverage to teachers', 'Baylor University Hospital signs an agreement with public school employees in Dallas. It is usually called the first Blue Cross plan.'],
  ['1943', 'Benefits get around a wage freeze', 'Wages are capped during the war, and the War Labor Board rules that insurance does not count as wages. Employers compete with health plans instead. By the end of the war, coverage has tripled.'],
  ['1954', 'The tax code settles it', 'Employer payments for health plans are left out of workers\' taxable income. That makes a health plan worth more to a worker than the same money in pay, and job coverage gets another push.'],
  ['1962', 'Drugs must be shown to work', 'After thalidomide causes birth defects in thousands of babies in Europe, US drug makers have to prove a drug is effective before selling it.'],
  ['1965', 'Medicare and Medicaid', 'Job plans leave out retired and poor people. Congress covers people 65 and older and helps states cover people on cash assistance.'],
  ['1986', 'Emergency rooms must take everyone', 'EMTALA requires hospitals in Medicare to screen and stabilize whoever arrives.'],
  ['1997', 'CHIP', 'Coverage for children in working families that earn too much for Medicaid.'],
  ['2003', 'Medicare adds drugs', 'The law creates Part D, sold through private plans.'],
  ['2010', 'The Affordable Care Act', 'It creates the Marketplace, keeps young adults on a parent\'s plan to 26, and stops plans refusing people for conditions they already have.'],
  ['2026', 'Medicare\'s first negotiated prices', 'They start with 10 drugs. Another 15 follow in January 2027.'],
];

export default {
  file: 'rules/index.html', path: '/rules/',
  title: 'Who makes the rules in US health care, and why it costs so much',
  description: 'The agencies and laws, licensing and malpractice, how residency is paid for, and why the US spends so much.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<div class="hc-lead"><div class="hc-words"><h1>US health care rules and costs</h1>
<p class="hc-lede">The US spends far more per person than similar countries. Below: why, how it came to be, and who sets the rules.</p></div>
<div class="hc-compare"><h2>Health spending per person, 2024</h2>
${bars([['United States', 14775, '$14,775', 'hc-us'], ['Average of 11 wealthy countries', 7860, '$7,860']])}
<h2>Share of the economy</h2>
${bars([['United States', 17.2, '17.2%', 'hc-us'], ['Average of 11 wealthy countries', 11.2, '11.2%']])}</div></div>
${src(['Peterson-KFF Health System Tracker', 'https://www.healthsystemtracker.org/chart-collection/health-spending-u-s-compare-countries/'])}
</div></section>

${band('amber', 'cost', 'Why it costs so much', `<p class="hc-intro">Higher prices are the best-supported explanation: the US generally uses less care than its peers, but pays more for it. Open each part.</p>
${opens([
  ['Higher prices', '<p>The same kinds of visits, procedures and drugs cost more than in other wealthy countries.</p>'],
  ['Administration', '<p>In 2021 the US spent $925 a person running its health system, against $245 in comparable countries.</p>'],
  ['Market power', '<p>Consolidation among providers, insurers and drug makers has raised prices.</p>'],
  ['Chronic disease and aging', '<p>In 2022 the 5% of people with the highest spending accounted for about half of it.</p>'],
])}
<p>In 2025 spending grew 7.6%. CMS says growth from 2023 to 2025 was driven mainly by things other than price: demand and the mix of goods and services used.</p>
${src(['KFF on cost drivers', 'https://www.kff.org/health-costs/health-policy-101-health-care-costs-and-affordability/'], ['Health System Tracker on what drives spending', 'https://www.healthsystemtracker.org/spending/what-drives-health-spending-in-the-u-s-compared-to-other-countries/'], HL, ['KFF on prices and use', 'https://www.kff.org/health-costs/how-do-healthcare-prices-and-use-in-the-u-s-compare-to-other-countries/'], ['AHRQ on who accounts for spending', 'https://meps.ahrq.gov/data_files/publications/st560/stat560.shtml'])}`)}

${band('sky', 'history', 'How it got this way', `<p class="hc-intro">By the years after the Second World War, most rich countries had moved to cover nearly everyone. The US added one program at a time.</p>
<ol class="hc-years">${HISTORY.map(([y, t, d]) => `<li><b>${y}</b><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>
${src(['National Academies, history of job-based coverage', 'https://www.ncbi.nlm.nih.gov/books/NBK235989/'], ['CMS program history', 'https://www.cms.gov/about-cms/who-we-are/history'], ['Social Security history', 'https://www.ssa.gov/history/briefhistory3.html'], ['FDA milestones', 'https://www.fda.gov/about-fda/fda-history/milestones-us-food-and-drug-law'], ['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['Labor Department on the ACA', 'https://www.dol.gov/agencies/ebsa/laws-and-regulations/laws/affordable-care-act/for-workers-and-families'], ['KFF on Medicare drug negotiation', 'https://www.kff.org/medicare/key-facts-about-medicare-drug-price-negotiation/'])}`)}

${band('plain', 'rules', 'Who makes the rules', `${opens([
  ['CMS (in HHS)', '<p>Medicare, federal Medicaid rules, Marketplaces, conditions hospitals must meet to be paid.</p>'],
  ['FDA', '<p>Drugs, biologics, medical devices.</p>'],
  ['CDC and state or local health departments', '<p>Protecting against infectious and other diseases. States hold the main responsibility for public health.</p>'],
  ['NIH', '<p>The largest public funder of biomedical research in the world.</p>'],
  ['DEA', '<p>Prescribing and handling of controlled drugs.</p>'],
  ['State licensing boards', '<p>Who may practice medicine, nursing, dentistry and pharmacy, and what each may do.</p>'],
  ['State insurance departments', '<p>Insurers and the plans they sell. Self-funded employer plans are generally exempt and fall under federal law (ERISA), enforced by the Labor Department.</p>'],
  ['The Joint Commission and other accreditors', '<p>Private quality and safety surveys that can stand in for government inspection.</p>'],
  ['Courts', '<p>Malpractice claims, and challenges to federal rules.</p>'],
])}
${src(['CDC', 'https://www.cdc.gov/about/cdc/index.html'], ['NIH funding', 'https://www.nih.gov/grants-funding'], ['NAIC on ERISA', 'https://content.naic.org/insurance-topics/employee-retirement-income-security-act'], ['CMS on accreditation', 'https://www.cms.gov/medicare/health-safety-standards/quality-safety-oversight-general-information/accreditation'])}`)}

${band('mint', 'laws', 'Laws clinicians work under', `${opens([
  ['HIPAA', '<p>Privacy and security of health information, and a patient\'s right to see their records.</p>'],
  ['EMTALA', '<p>Emergency screening and stabilizing care at hospitals in Medicare, whatever the patient can pay.</p>'],
  ['Anti-Kickback Statute', '<p>No paying or receiving anything of value for referrals of federally funded care.</p>'],
  ['Stark law', '<p>Bars physicians from referring certain services to businesses they or their family have a financial tie to, unless an exception applies.</p>'],
  ['False Claims Act', '<p>Large penalties for false bills to the government. Whistleblowers can share in what is recovered.</p>'],
  ['Certificate of need', '<p>35 states and DC require approval for some new facilities or services.</p>'],
])}
${src(['HHS on HIPAA', 'https://www.hhs.gov/hipaa/index.html'], ['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['HHS OIG on fraud and abuse laws', 'https://oig.hhs.gov/compliance/physician-education/fraud-abuse-laws/'], ['HFMA on certificate of need', 'https://www.hfma.org/fast-finance/certificate-of-need-legislation-2026-states/'])}`)}

${band('plain', 'license', 'Licenses and discipline', `<p class="hc-intro">A state, not the federal government, decides who may practice there.</p>
${defs([
  ['License', 'Each state board issues its own for medicine, nursing, dentistry and pharmacy.'],
  ['Board certification', 'A separate credential in a specialty, from a private board. It is not the license.'],
  ['Privileges', 'A hospital\'s own permission, after checking credentials, to do particular things there.'],
  ['Complaints', 'A medical board investigates, and can reprimand, fine, restrict, suspend or revoke a license.'],
])}
${src(['FSMB on physician discipline', 'https://www.fsmb.org/guide-to-medical-regulation-in-the-united-states/about-physician-discipline/'], ['Federal hospital rule on medical staff', 'https://www.govinfo.gov/content/pkg/CFR-2020-title42-vol5/pdf/CFR-2020-title42-vol5-sec482-22.pdf'])}`)}

${band('coral', 'malpractice', 'Malpractice', `<p class="hc-intro">A bad result or a simple mistake is not enough. A patient must show all four.</p>
<ol class="hc-four"><li><b>Duty</b><span>The clinician owed you care.</span></li><li><b>Breach</b><span>The care fell below the accepted standard.</span></li><li><b>Causation</b><span>That failure caused the harm.</span></li><li><b>Damages</b><span>There was real harm to compensate.</span></li></ol>
${src(['StatPearls on medical malpractice', 'https://www.ncbi.nlm.nih.gov/books/NBK470573/'])}`)}

${band('plain', 'gme', 'Who pays for residency', `<p class="hc-intro">Mostly Medicare. It paid about $21.2 billion for graduate medical education in fiscal 2023.</p>
${bars([['Indirect costs of teaching (IME)', 15, '$15.0B'], ['Direct costs, such as resident salaries (DGME)', 6.1, '$6.1B']])}
<p>Medicaid, the Department of Defense, the VA and programs for children\'s hospitals and teaching health centers also pay.</p>
${deep('The formula and the cap', `<p>Direct payment is an amount per resident, usually built on a 1984 base, times the number of residents, times Medicare's share of the hospital's inpatient days.</p>
<p>A hospital's funded positions are largely capped at its 1996 count. Congress added 1,000 slots from fiscal 2023 and 200 from 2026, at least 100 of those for psychiatry.</p>`)}
${src(['Congressional Research Service on GME', 'https://www.congress.gov/crs_external_products/IF/PDF/IF13088/IF13088.3.pdf'], ['CMS direct GME', 'https://www.cms.gov/medicare/payment/prospective-payment-systems/acute-inpatient-pps/direct-graduate-medical-education-dgme'])}`)}
</main>`,
};
