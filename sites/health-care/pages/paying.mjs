import { src, band, defs, steps, table } from './kit.mjs';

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
<div class="hc-lead"><div class="hc-words"><h1>Follow a bill</h1>
<p class="hc-lede">Money mostly moves in a loop: premiums and taxes go to a payer, and the payer pays whoever gave the care.</p></div>
${loop}</div>
</div></section>

${band('plain', 'programs', 'The public programs', `${table(['Program', 'Who it is for', 'Who runs and pays'], [
  ['Medicare', 'People 65 and older, and some younger people with certain disabilities or conditions', 'Federal. Part A hospital, Part B doctors, Part D drugs; Part C is the private-plan alternative'],
  ['Medicaid', 'Eligible people with low incomes, including children, pregnant people, older people and people with disabilities', 'States run it; the federal government pays 50% to 83% of most costs'],
  ['CHIP', 'Children in families that earn too much for Medicaid but need help', 'States, with federal funding'],
  ['VA', 'Veterans who qualify and enroll (more than 9.1 million)', 'Federal, with its own hospitals and clinics'],
  ['TRICARE', 'Service members, retirees and their families', 'Department of Defense'],
  ['Indian Health Service', 'American Indians and Alaska Natives', 'Federal (HHS)'],
], 'US public health programs')}
<p>Medicare does not generally cover long-term help with daily living. Part A may cover up to 100 days of skilled care in a nursing home after a hospital stay. Medigap is private insurance that helps with Original Medicare's cost sharing.</p>
${src(['Medicare: parts', 'https://www.medicare.gov/basics/get-started-with-medicare/medicare-basics/parts-of-medicare'], ['Medicare: nursing home care', 'https://www.medicare.gov/coverage/nursing-home-care'], ['MACPAC Medicaid 101', 'https://www.macpac.gov/medicaid-101'], ['VA health system', 'https://department.va.gov/vha/about-us/'], ['TRICARE', 'https://tricare.mil/about'], ['Indian Health Service', 'https://www.ihs.gov/aboutihs'])}`)}

${band('mint', 'price', 'How a price is set', `${steps([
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
${src(['HealthCare.gov internal appeals', 'https://www.healthcare.gov/appeal-insurance-company-decision/internal-appeals'], ['HealthCare.gov external review', 'https://healthcare.gov/appeal-insurance-company-decision/external-review/'], ['HHS on Medicare appeals', 'https://www.hhs.gov/about/agencies/omha/the-appeals-process/index.html'])}
<p>This site explains the system. It is not medical, legal or insurance advice.</p>`)}
</main>`,
};
