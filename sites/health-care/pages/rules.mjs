import { src, part, top, defs, opens } from './kit.mjs';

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
  title: 'Who makes the rules in US health care',
  description: 'The agencies, laws, licenses and malpractice rules behind health care in the United States, and how they came to be',
  main: `<main id="main" class="hc">
${top('padlock', 'Who makes the rules in US health care', 'No single body runs it. Congress writes the big laws, federal agencies and 50 states carry them out, and courts settle disputes.', '<p>Why it costs so much <a href="/cost/">has its own page</a>.</p>')}

${part('rules', 'Who does what', `<p class="hc-intro">Open one to see what it decides.</p>
${opens([
  ['Centers for Medicare &amp; Medicaid Services (CMS)', '<p>Part of the Department of Health and Human Services (HHS). Medicare, federal Medicaid rules, Marketplaces, conditions hospitals must meet to be paid.</p>', 'Public insurance'],
  ['Food and Drug Administration (FDA)', '<p>Drugs, biologics, medical devices.</p>', 'Drugs and devices'],
  ['CDC and state or local health departments', '<p>Protecting against infectious and other diseases. States hold the main responsibility for public health.</p>', 'Outbreaks and prevention'],
  ['National Institutes of Health (NIH)', '<p>The largest public funder of biomedical research in the world.</p>', 'Research money'],
  ['Drug Enforcement Administration (DEA)', '<p>Prescribing and handling of controlled drugs.</p>', 'Controlled drugs'],
  ['State licensing boards', '<p>Who may practice medicine, nursing, dentistry and pharmacy, and what each may do.</p>', 'Who may practice'],
  ['State insurance departments', '<p>Insurers and the plans they sell. Self-funded employer plans are generally exempt and fall under federal law (ERISA), enforced by the Labor Department.</p>', 'Insurance companies'],
  ['The Joint Commission and other accreditors', '<p>Private quality and safety surveys that can stand in for government inspection.</p>', 'Hospital inspections'],
  ['Courts', '<p>Malpractice claims, and challenges to federal rules.</p>', 'Lawsuits'],
])}
${src(['CDC', 'https://www.cdc.gov/about/cdc/index.html'], ['NIH funding', 'https://www.nih.gov/grants-funding'], ['NAIC on ERISA', 'https://content.naic.org/insurance-topics/employee-retirement-income-security-act'], ['CMS on accreditation', 'https://www.cms.gov/medicare/health-safety-standards/quality-safety-oversight-general-information/accreditation'])}`)}

${part('laws', 'Laws clinicians work under', `${opens([
  ['HIPAA', '<p>Privacy and security of health information, and a patient\'s right to see their records.</p>', 'Privacy of health records'],
  ['EMTALA', '<p>Emergency screening and stabilizing care at hospitals in Medicare, whatever the patient can pay.</p>', 'Emergency care for anyone'],
  ['Anti-Kickback Statute', '<p>No paying or receiving anything of value for referrals of federally funded care.</p>', 'No paying for referrals'],
  ['Stark law', '<p>Bars physicians from referring certain services to businesses they or their family have a financial tie to, unless an exception applies.</p>', 'No referring to your own business'],
  ['False Claims Act', '<p>Large penalties for false bills to the government. Whistleblowers can share in what is recovered.</p>', 'No false bills to the government'],
  ['Certificate of need', '<p>35 states and DC require approval for some new facilities or services.</p>', 'Permission to build or expand'],
])}
${src(['HHS on HIPAA', 'https://www.hhs.gov/hipaa/index.html'], ['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['HHS OIG on fraud and abuse laws', 'https://oig.hhs.gov/compliance/physician-education/fraud-abuse-laws/'], ['HFMA on certificate of need', 'https://www.hfma.org/fast-finance/certificate-of-need-legislation-2026-states/'])}`)}

${part('license', 'Licenses and discipline', `<p class="hc-intro">A state, not the federal government, decides who may practice there.</p>
${defs([
  ['License', 'Each state board issues its own for medicine, nursing, dentistry and pharmacy.'],
  ['Board certification', 'A separate credential in a specialty, from a private board. It is not the license.'],
  ['Privileges', 'A hospital\'s own permission, after checking credentials, to do particular things there.'],
  ['Complaints', 'A medical board investigates, and can reprimand, fine, restrict, suspend or revoke a license.'],
])}
${src(['FSMB on physician discipline', 'https://www.fsmb.org/guide-to-medical-regulation-in-the-united-states/about-physician-discipline/'], ['Federal hospital rule on medical staff', 'https://www.govinfo.gov/content/pkg/CFR-2020-title42-vol5/pdf/CFR-2020-title42-vol5-sec482-22.pdf'])}`)}

${part('malpractice', 'Malpractice', `<p class="hc-intro">Patients can sue over harmful care. A bad result or a simple mistake is not enough. A patient must show all four.</p>
${defs([
  ['Duty', 'The clinician owed you care.'],
  ['Breach', 'The care fell below the accepted standard.'],
  ['Causation', 'That failure caused the harm.'],
  ['Damages', 'There was real harm to compensate.'],
])}
${src(['StatPearls on medical malpractice', 'https://www.ncbi.nlm.nih.gov/books/NBK470573/'])}`)}

${part('history', 'How it got this way', `<p class="hc-intro">By the years after the Second World War, most rich countries had moved to cover nearly everyone. The US added one program at a time.</p>
<ol class="hc-years">${HISTORY.map(([y, t, d]) => `<li><b>${y}</b><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>
${src(['National Academies, history of job-based coverage', 'https://www.ncbi.nlm.nih.gov/books/NBK235989/'], ['CMS program history', 'https://www.cms.gov/about-cms/who-we-are/history'], ['Social Security history', 'https://www.ssa.gov/history/briefhistory3.html'], ['FDA milestones', 'https://www.fda.gov/about-fda/fda-history/milestones-us-food-and-drug-law'], ['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['Labor Department on the ACA', 'https://www.dol.gov/agencies/ebsa/laws-and-regulations/laws/affordable-care-act/for-workers-and-families'], ['KFF on Medicare drug negotiation', 'https://www.kff.org/medicare/key-facts-about-medicare-drug-price-negotiation/'])}`)}
</main>`,
};
