import { src, band, defs, steps, table } from './kit.mjs';

// One route through the system, drawn as a line with stops.
const STOPS = [
  ['Home', 'Something is wrong, or it is time for a checkup.'],
  ['Primary care', 'A doctor, nurse practitioner or PA examines, treats or refers. Urgent care takes what cannot wait.'],
  ['Specialist and tests', 'Imaging, labs and a specialist. The plan may require a referral or approval first.'],
  ['Hospital', 'Through the emergency department or a planned admission. An attending physician leads the team.'],
  ['Recovery', 'Home health, a skilled nursing facility, rehabilitation, or hospice.'],
  ['The bill', 'Claims go to the payer. You get an explanation of benefits, then a bill for your share.'],
];
const route = `<ol class="hc-route">${STOPS.map(([t, d], i) => `<li style="--c:var(--c-${['oth', 'priv', 'caid', 'care', 'oop', 'oth'][i]})"><h2>${t}</h2><p>${d}</p></li>`).join('')}</ol>`;

export default {
  file: 'visit/index.html', path: '/visit/',
  title: 'How a patient moves through US health care',
  description: 'From home to primary care, specialists, hospital, recovery and the bill, with who you meet at each stop.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<div class="hc-lead"><div class="hc-words"><h1>Follow a patient</h1>
<p class="hc-lede">One common path. Real ones skip stops, go backwards, or start at the emergency department.</p></div>
${route}</div>
</div></section>

${band('plain', 'who', 'Who you meet', `${table(['Where', 'Who'], [
  ['Clinic', 'Physician, nurse practitioner or physician assistant, nurses, medical assistants, front desk and billing staff'],
  ['Tests', 'Laboratory technologists, imaging technologists, sonographers, radiologists, pathologists'],
  ['Hospital', 'Attending physician, residents, nurses, nursing assistants, pharmacists, respiratory and other therapists, case managers'],
  ['Operating room', 'Surgeon, anesthesiologist or nurse anesthetist, nurses, surgical technologists'],
  ['Recovery', 'Physical, occupational and speech therapists, home health nurses and aides'],
], 'The team at each stop')}
<p>A hospital's medical staff decides what each physician may do there. Physicians are often not the hospital's employees.</p>`)}

${band('sky', 'emergency', 'If it is an emergency', `<p class="hc-intro">Call 911. An emergency department at a hospital in Medicare must screen anyone who asks, including someone in active labor, and give stabilizing care or arrange a transfer, whatever they can pay. You can still be billed.</p>
<p>The No Surprises Act protects insured patients from most surprise out-of-network bills for emergency care and air ambulances. It does not cover ground ambulances, though some states do.</p>
${src(['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['CMS surprise billing protections', 'https://www.cms.gov/files/document/nsa-keyprotections.pdf'])}`)}

${band('mint', 'safety', 'If you cannot pay', `${defs([
  ['Community health centers', 'HRSA-funded centers served more than 32.7 million patients in 2025, with fees that slide by income.'],
  ['Public hospitals and free clinics', 'Serve people whatever their ability to pay, though bills may follow.'],
  ['Coverage you may not know about', 'Medicaid and CHIP cover many people with low incomes and many children. Marketplace tax credits depend on income.'],
])}
${src(['HHS on health centers', 'https://www.hhs.gov/press-room/hrsa-health-centers-serve-record-32-million-patients.html'], ['HRSA sliding fee rules', 'https://bphc.hrsa.gov/compliance/site-visits/site-visit-protocol/sliding-fee-discount-program'])}`)}

${band('plain', 'rights', 'Your records and your say', `${defs([
  ['See your records', 'Under HIPAA you can see and get copies of your health information, usually within 30 days. A fee can be charged, but an unpaid bill is no reason to refuse.'],
  ['Appeal a denial', 'You can ask the plan to reconsider, then ask an outside reviewer. <a href="/paying/#appeal">How appeals work</a>.'],
  ['Say what you want', 'Informed consent, an advance directive and a health care proxy put your choices on record. See <a href="/words/">the words</a>.'],
])}
${src(['HHS on your right of access', 'https://www.hhs.gov/hipaa/for-individuals/right-to-access/index.html'])}
<p>This site explains the system. It is not medical, legal or insurance advice.</p>`)}
</main>`,
};
