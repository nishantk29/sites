import { src, band, defs, steps, table, deep, opens } from './kit.mjs';

// Years after high school, typical full-time route. Each bar is a list of [stage, years].
const PATHS = [
  ['Doctor', [['college', 4], ['school', 4], ['train', 3], ['more', 4]], '11 to 15 years', 11, 15],
  ['Dentist', [['college', 4], ['school', 4], ['more', 6]], '8 years, more to specialize', 8, ''],
  ['Nurse anesthetist', [['school', 4], ['work', 1], ['train', 3]], 'about 8 years', 8, ''],
  ['Nurse practitioner', [['school', 4], ['train', 2]], 'about 6 years or more', 6, ''],
  ['Registered nurse', [['school', 2], ['more', 2]], '2 to 4 years', 2, 4],
  ['Practical nurse', [['school', 1]], 'about 1 year', 1, 1],
];
const chart = `<figure class="hc-time" data-time><p class="hc-slider" data-age hidden><label for="age">Starting at age <b>18</b></label><input id="age" type="range" min="17" max="50" value="18"></p><ul>${PATHS.map(([name, parts, total, min, max]) => `<li data-min="${min}" data-max="${max}"><p><b>${name}</b><span data-total>${total}</span></p><div class="hc-track" aria-hidden="true">${parts.map(([k, y]) => `<i class="t-${k}" style="--y:${y}"></i>`).join('')}</div></li>`).join('')}</ul>
<figcaption><ul class="hc-key"><li class="t-college">College first</li><li class="t-school">Professional or nursing school</li><li class="t-work">Required work</li><li class="t-train">Residency or graduate training</li><li class="t-more">Added years for longer routes</li></ul>Years after high school, on the usual full-time route.</figcaption></figure>`;

const ROUTES = [
  { id: 'md', name: 'Doctor', years: [13, '11 to 15'], pub: 42668, priv: 72689, pay: 275930, exams: 'MCAT, then USMLE or COMLEX', license: 'State license after at least part of residency' },
  { id: 'dds', name: 'Dentist', years: [8, '8 or more'], pub: 46845, priv: 90090, pay: 176110, exams: 'DAT, then the INBDE and usually a clinical exam', license: 'State license; residency optional for most' },
  { id: 'rn', name: 'Registered nurse', years: [3, '2 to 4'], pay: 97550, exams: 'NCLEX-RN', license: 'State license, portable across compact states' },
  { id: 'np', name: 'Nurse practitioner', years: [6, '6 or more'], pay: 132300, exams: 'NCLEX-RN, then national certification', license: 'State rules differ on working without a physician' },
];
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const measure = (title, rows) => `<h3>${title}</h3><ul class="hc-bars">${rows.map(([r, v, text, max]) => `<li data-route="${r.id}"><span>${r.name}</span><b>${text}</b>${v ? `<i style="--w:${(v / max * 100).toFixed(1)}" aria-hidden="true"></i>` : ''}</li>`).join('')}</ul>`;
const compare = `<div class="hc-cmp" data-cmp>
<div class="hc-pick hc-pick-band" role="group" aria-label="Bring one route forward" hidden data-cmppick>${[['', 'All four'], ...ROUTES.map((r) => [r.id, r.name])].map(([id, n], i) => `<button type="button" data-route-set="${id}" aria-pressed="${!i}">${n}</button>`).join('')}</div>
${measure('Years after high school', ROUTES.map((r) => [r, r.years[0], `${r.years[1]} years`, 15]))}
${measure('First-year tuition, public school (residents)', ROUTES.map((r) => [r, r.pub, r.pub ? usd(r.pub) : 'varies widely', 90090]))}
${measure('First-year tuition, private school', ROUTES.map((r) => [r, r.priv, r.priv ? usd(r.priv) : 'varies widely', 90090]))}
${measure('Median pay a year, May 2025', ROUTES.map((r) => [r, r.pay, usd(r.pay), 275930]))}
<h3>Exams and license</h3>
<dl class="hc-defs">${ROUTES.map((r) => `<div data-route="${r.id}"><dt>${r.name}</dt><dd>${r.exams}. ${r.license}.</dd></div>`).join('')}</dl></div>`;

export default {
  file: 'training/index.html', path: '/training/',
  title: 'How to become a doctor, dentist or nurse',
  description: 'The routes into medicine, dentistry and nursing in the US: years, exams, licenses, costs and loan limits.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<h1>Becoming a doctor, dentist or nurse in the US</h1>
<p class="hc-lede">Each route ends the same way: an accredited program, a national exam, and a license from a state.</p>
${chart}
</div></section>

${band('plain', 'doctor', 'Doctor (MD or DO)', `${steps([
  ['College, usually 4 years', 'Any major, with biology, chemistry, physics and related courses. Then the MCAT, scored 472 to 528.'],
  ['Medical school, 4 years', 'MD schools and DO (osteopathic) schools both make fully licensed physicians. DO training adds hands-on manipulation. Roughly the first half is classroom science, the second half clinical rotations.'],
  ['Exams during school', 'MD students take USMLE Step 1 (pass or fail) and Step 2 CK. DO students take COMLEX-USA Levels 1 and 2, and some take both sets.'],
  ['The Match', 'In the fourth year, students apply to residencies and both sides rank each other. An algorithm pairs them, and the result is binding.'],
  ['Residency, 3 years or more', 'Paid, supervised practice in one specialty. The first year is the intern year. Step 3 (or Level 3) is taken here. Every state wants at least one year of residency before a full license, and some want two or three. Total residency length runs from 3 to 9 years.'],
  ['Board certification and fellowship', 'Boards certify specialists after residency. A fellowship adds 1 to 3 years for a subspecialty.'],
])}
<h3>The 2026 Match</h3>
${table(['Applicants', 'Matched to a first-year position'], [['US MD seniors', '93.5%'], ['US DO seniors', '93.2%'], ['US citizens from schools abroad', '70.0%'], ['Other international graduates', '56.4%']], 'Match rates, 2026')}
<p><b>Trained abroad?</b> International graduates, who since July 2025 include new graduates of Canadian schools, need certification by ECFMG (now part of Intealth), USMLE passes, usually a US residency even if they have practiced for years, and a visa if they are not citizens or residents. As of October 2025, 18 states had passed laws letting some qualifying doctors get a full license without US or Canadian residency.</p>
${src(['NRMP 2026 Match', 'https://www.nrmp.org/about/news/2026/05/new-reports-2026-main-residency-match-outcome-and-demographic-reports'], ['BLS on physicians', 'https://www.bls.gov/ooh/healthcare/physicians-and-surgeons.htm'], ['USMLE', 'https://www.usmle.org/scores-transcripts/examination-results-and-scoring'], ['AAMC on MCAT scores', 'https://students-residents.aamc.org/mcat-scores/mcat-exam-score-scale'], ['AMA on DO training', 'https://ama-assn.org/medical-students/preparing-medical-school/what-osteopathic-medicine'], ['NBOME on COMLEX', 'https://www.nbome.org/assessments/comlex-usa/'], ['FSMB on licensing', 'https://www.fsmb.org/guide-to-medical-regulation-in-the-united-states/about-physician-licensure'], ['ECFMG certification', 'https://www.ecfmg.org/certification/'], ['FSMB state chart', 'https://inte.fsmb.org/siteassets/advocacy/policies/states-with-enacted-and-proposed-additional-img-licensure-pathways-key-issue-chart.pdf'])}`)}

${band('mint', 'dentist', 'Dentist (DDS or DMD)', `${steps([
  ['College, usually 4 years', 'Science prerequisites and the Dental Admission Test (DAT).'],
  ['Dental school, 4 years', 'There are 79 accredited US schools. DDS and DMD are the same training under two names. Students treat patients in school clinics in the later years.'],
  ['National board and clinical exam', 'Every state requires the Integrated National Board Dental Examination (INBDE). Most also require a clinical skills exam from a testing agency.'],
  ['State license', 'Many go straight into practice. Some do a 1-year general practice or advanced general dentistry residency first.'],
  ['Specialty, optional', '2 to 6 more years in one of 12 recognized specialties. See <a href="/fields/#dental">dental specialties</a>.'],
])}
<p><b>Around the chair:</b> dental hygienists typically train about 3 years and are licensed in every state; dental assistants and laboratory technicians have shorter routes that vary by state.</p>
${src(['ADA on licensure', 'https://www.ada.org/resources/careers/licensure'], ['ADA dental education', 'https://www.ada.org/resources/research/health-policy-institute/dental-education'], ['ADA on the DAT', 'https://www.ada.org/en/education-careers/dental-admission-test'], ['BLS on dental hygienists', 'https://www.bls.gov/ooh/healthcare/dental-hygienists.htm'])}`)}

${band('plain', 'nurse', 'Nurse', `<p class="hc-intro">"Nurse" covers several licenses that build on each other.</p>
${opens([
  ['Nursing assistant (CNA)', '<p>Bathing, moving, feeding, vital signs. Not a licensed nurse.</p><p><b>Training:</b> State-approved program. <b>Exam:</b> State test.</p>'],
  ['Licensed practical nurse (LPN or LVN)', '<p>Basic nursing care under an RN or physician.</p><p><b>Training:</b> About 1 year. <b>Exam:</b> NCLEX-PN.</p>'],
  ['Registered nurse (RN)', '<p>Assesses patients, plans and gives care, gives medicines.</p><p><b>Training:</b> Associate degree, bachelor\'s (BSN, 4 years) or hospital diploma (2 to 3). A bachelor\'s is now the typical way in. <b>Exam:</b> NCLEX-RN.</p>'],
  ['Nurse practitioner', '<p>Diagnoses, treats and prescribes, in primary or specialty care.</p><p><b>Training:</b> RN, then a master\'s or doctorate. <b>Exam:</b> National certification.</p>'],
  ['Nurse anesthetist (CRNA)', '<p>Gives anesthesia.</p><p><b>Training:</b> RN with a bachelor\'s, at least 1 year in critical care, then a program of at least 3 years. Everyone who started since 2022 finishes with a doctorate. <b>Exam:</b> National certification.</p>'],
  ['Nurse midwife (CNM)', '<p>Pregnancy, birth and women\'s health.</p><p><b>Training:</b> RN, then a graduate degree. <b>Exam:</b> National certification.</p>'],
  ['Clinical nurse specialist', '<p>Expert practice and improving care on a unit or for a group of patients.</p><p><b>Training:</b> RN, then a graduate degree. <b>Exam:</b> National certification.</p>'],
])}
<p>In 2025, 86.7% of US-trained first-time candidates passed the NCLEX-RN. Accelerated bachelor's programs take 12 to 18 months (including prerequisites) for people who already hold a degree, and RN-to-BSN programs let working nurses finish one. Under the <b>Nurse Licensure Compact</b>, with 43 member jurisdictions in the 2025 annual report, one license can work across member states. How much nurse practitioners may do without a physician's agreement differs by state.</p>
${src(['Accreditation standards for nurse anesthesia', 'https://www.coacrna.org/about-coa/requirements-to-practice-as-a-nurse-anesthetist-in-the-united-states'], ['NACNS on clinical nurse specialists', 'https://nacns.org/wp-content/uploads/2022/05/NACNS-CNS-Job-Template-2022.pdf'], ['NCSBN 2025 exam statistics', 'https://www.ncsbn.org/public-files/2025_NCLEXExamStats_Final.pdf'], ['BLS on registered nurses', 'https://www.bls.gov/ooh/healthcare/registered-nurses.htm'], ['BLS on practical nurses', 'https://www.bls.gov/ooh/healthcare/licensed-practical-and-licensed-vocational-nurses.htm'], ['BLS on advanced practice nurses', 'https://www.bls.gov/ooh/healthcare/nurse-anesthetists-nurse-midwives-and-nurse-practitioners.htm'], ['BLS on nursing assistants', 'https://www.bls.gov/ooh/healthcare/nursing-assistants.htm'], ['AACN on accelerated programs', 'https://www.aacnnursing.org/Portals/0/PDFs/Fact-Sheets/Accelerated-Programs-Fact-Sheet.pdf'], ['NCSBN compact report', 'https://www.ncsbn.org/public-files/fy25-nlc-annualreport.pdf'], ['AANP on practice laws', 'https://www.aanp.org/advocacy/state/state-practice-environment'])}`)}

${band('sky', 'cost', 'Side by side: years, exams, cost, pay', `<p class="hc-intro">Four routes compared. Pick one to bring it forward.</p>
${compare}
<p>Tuition is one year (first year) and leaves out living costs. Medicine is the 2023-24 median; dentistry the 2025-26 average. There is no single national figure for nursing school. The median debt of indebted medical graduates in 2024 was $205,000.</p>
${deep('Pay for more nursing roles', `<p>May 2025 median pay: nurse anesthetists $236,590, nurse midwives $134,040, practical nurses $64,400.</p>`)}
<h3>Federal loan limits since July 1, 2026</h3>
${defs([
  ['Medicine, dentistry and other professional degrees', 'Up to $50,000 a year and $200,000 in total for new borrowers. Grad PLUS loans, which could cover the rest of the cost, ended for them. Students enrolled before then who had already borrowed keep the old limits for up to 3 years.'],
  ['Graduate nursing', 'The law sets $20,500 a year and $100,000 in total for graduate programs that are not "professional". Whether advanced nursing degrees count as professional is in court: a judge set aside the Education Department\'s definition in June 2026, and more rulings are pending. Ask the school what applies now.'],
])}
${src(['AAMC tuition and debt', 'https://students-residents.aamc.org/media/12846/download'], ['BLS occupational outlook', 'https://www.bls.gov/ooh/healthcare/'], ['ADA dental education', 'https://www.ada.org/resources/research/health-policy-institute/dental-education'], ['Education Department loan rule', 'https://www.ed.gov/media/document/rise-final-rule-fact-sheet-113947.pdf'], ['Thompson Coburn litigation summary, Nov 2026', 'https://www.thompsoncoburn.com/insights/higher-education-litigation-summary-november-2026/'])}`)}
</main>`,
};
