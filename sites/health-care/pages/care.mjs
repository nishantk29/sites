import { src, band, defs, opens, bars, deep } from './kit.mjs';

// From the lightest care to the most intensive; each step down is wider.
const LADDER = [
  ['Primary care', 'Checkups, chronic conditions and referrals', 'The person you see first for checkups and health problems: a doctor in family medicine, internal medicine or pediatrics, an OB/GYN, a nurse practitioner or a physician assistant. They may refer you to specialists.'],
  ['Specialists and outpatient centers', 'Specialist visits and day surgery', 'Specialists such as cardiologists, dermatologists and orthopedists, and ambulatory surgery centers for operations that need no hospital stay.'],
  ['Urgent care', 'Minor problems that cannot wait', 'For problems that are not life-threatening when your own provider cannot see you soon enough: colds, earaches, sprains, minor cuts and minor broken bones. If someone could die or be permanently disabled, call 911.'],
  ['Emergency department', 'Anyone who arrives', 'Hospitals in Medicare must screen anyone who asks and stabilize or transfer them, under a 1986 law called EMTALA. Trauma centers range from Level I, the most complete, to Level V, which stabilizes and transfers.'],
  ['Hospital', 'A night or more', 'About 6,100 hospitals in 2024, with 907,000 staffed beds and 35.7 million admissions. Of the 5,121 community hospitals, 2,984 were nonprofit, 1,224 for-profit and 913 state or local government. A critical access hospital is a small rural one with 25 or fewer inpatient beds.'],
  ['After the hospital', 'Recovery and long-term help', 'Skilled nursing facilities, inpatient rehabilitation, long-term acute care, home health and hospice. Medicare covers limited skilled care, not open-ended help with daily living.'],
];
const ladder = `<div class="hc-ladder">${LADDER.map(([n, short, more], i) => `<details style="--i:${i}"><summary><b>${n}</b><span>${short}</span></summary><p>${more}</p></details>`).join('')}</div>`;

export default {
  file: 'care/index.html', path: '/care/',
  title: 'Where Americans get health care',
  description: 'From primary care to the emergency room, hospitals, mental health, long-term care and public health.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<h1>Where care happens</h1>
<p class="hc-lede">Six steps, from the lightest care to the heaviest. Open one.</p>
${ladder}
${src(['AHA Fast Facts on US Hospitals, 2026', 'https://www.aha.org/statistics/fast-facts-us-hospitals'], ['MedlinePlus on care providers', 'https://medlineplus.gov/ency/article/001933.htm'], ['MedlinePlus on urgent and emergency care', 'https://medlineplus.gov/ency/patientinstructions/000593.htm'], ['CMS surgery center rule', 'https://www.ecfr.gov/current/title-42/chapter-IV/subchapter-B/part-416/subpart-A/section-416.2'], ['Medicare Part A settings', 'https://www.medicare.gov/providers-services/original-medicare/part-a'], ['Medicare inpatient rehabilitation', 'https://www.medicare.gov/coverage/inpatient-rehabilitation-care'], ['Medicare long-term care hospitals', 'https://www.medicare.gov/coverage/long-term-care-hospital-services'], ['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['CMS critical access hospitals', 'https://www.cms.gov/medicare/health-safety-standards/certification-compliance/critical-access-hospitals'], ['American Trauma Society levels', 'https://www.amtrauma.org/page/TraumaLevels'])}
</div></section>

${band('plain', 'inside', 'Inside a hospital', `<p class="hc-intro">The people around one bed.</p>
${defs([
  ['Attending physician', 'The one physician ultimately responsible for your care. Residents and fellows train under attendings at teaching hospitals.'],
  ['Hospitalist', 'A physician who specializes in looking after hospital inpatients.'],
  ['Nurses', 'Licensed practical nurses, registered nurses and advanced practice nurses.'],
  ['Everyone else', 'Pharmacists, therapists, technologists and case managers.'],
])}
<p>Doctors often are not employees of the hospital. The medical staff checks their credentials and the hospital grants privileges.</p>
${deep('Inpatient or only observed?', `<p>You are an inpatient only once a doctor orders admission. Observation is outpatient care, even overnight, and Medicare Part B pays for it instead of Part A, which changes what you owe. If observation lasts more than 24 hours, the hospital must give you a written notice.</p>${src(['Medicare on hospital status', 'https://medicare.gov/coverage/inpatient-hospital-care/inpatient-outpatient-status'])}`)}
${src(['ACGME glossary', 'https://prod.acgme.org/globalassets/PDFs/ab_ACGMEglossary.pdf'], ['Society of Hospital Medicine', 'https://www.hospitalmedicine.org/about/what-is-a-hospitalist/'])}`)}

${band('sky', 'mental', 'Mental health and addiction', `<p class="hc-intro">Many people who need care do not get it. Share who got treatment in the past year, 2025.</p>
${bars([['Adults with serious mental illness', 67.7, '67.7%'], ['Adults with any mental illness', 50.9, '50.9%'], ['People 12 and up needing substance use treatment', 16, '16.0%']], 100)}
<p><b>In crisis, call or text 988.</b> It is free, confidential and open all day, every day.</p>
<p>Care comes from psychiatrists, psychologists, psychiatric nurse practitioners, counselors and social workers, in offices, clinics, hospital units and online.</p>
${deep('Parity and addiction medicines', `<p>Plans that cover mental health or substance use care may not set stricter limits on it than on medical and surgical care, and ACA plans for individuals and small groups must cover it.</p><p>Opioid treatment programs are certified under federal rules (42 CFR Part 8). Since 2023, clinicians no longer need a special waiver to prescribe buprenorphine.</p>${src(['CMS on mental health parity', 'https://www.cms.gov/marketplace/private-health-insurance/mental-health-parity-addiction-equity'], ['SAMHSA treatment rules', 'https://www.samhsa.gov/substance-use/treatment/statutes-regulations-guidelines'])}`)}
${src(['SAMHSA 2025 national survey', 'https://www.samhsa.gov/newsroom/press-announcements/20260727/samhsa-releases-annual-national-survey-on-drug-use-and-health'], ['988 Lifeline', 'https://www.samhsa.gov/find-help/988'])}`)}

${band('mint', 'longterm', 'Long-term care', `<p class="hc-intro">Help with bathing, dressing, eating and the rest of daily life. Medicare generally does not cover it.</p>
<h3>Who paid $415 billion in 2022</h3>
${bars([['Medicaid', 61, '61%'], ['People themselves', 17, '17%'], ['All other sources', 21, '21%']], 100)}
<p>More went to care at home and in the community ($284 billion) than to institutions ($131 billion). About 38 million family members were caregivers in 2021, and more than 692,000 people were on waiting lists for home care in 2023.</p>
${src(['KFF on long-term services and supports', 'https://www.kff.org/medicaid/issue-brief/10-things-about-long-term-services-and-supports-ltss/'])}`)}

${band('plain', 'public', 'Public health and the safety net', `<p class="hc-intro">Work for whole communities: tracking outbreaks, vaccination, clean water and food, health education. States hold the main responsibility, with more than 3,300 local health agencies.</p>
<h3>Public health's share of health spending, 2024</h3>
<p class="hc-slice" role="img" aria-label="About 3 percent: 158 billion of 5.28 trillion dollars"><i></i></p>
<p>$158 billion of $5.28 trillion, about 3%.</p>
${opens([
  ['Where state health departments get money', '<p>In fiscal 2021: 53% federal, 36% state, 11% other.</p>'],
  ['Community health centers', '<p>Federally funded nonprofit clinics (FQHCs) that charge on a sliding scale.</p>'],
  ['Public hospitals and free clinics', '<p>They serve people whatever their ability to pay.</p>'],
])}
${src(['KFF on US public health', 'https://www.kff.org/other-health/health-policy-101-u-s-public-health/'], ['HealthCare.gov on health centers', 'https://www.healthcare.gov/glossary/federally-qualified-health-center-fqhc/'])}
<p>This site explains the system. It is not medical, legal or insurance advice.</p>`)}
</main>`,
};
