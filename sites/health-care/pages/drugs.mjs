import { src, part, top, defs, steps, table } from './kit.mjs';

export default {
  file: 'drugs/index.html', path: '/drugs/',
  title: 'How drugs and medical devices reach patients in the United States',
  description: 'Trials, FDA review, device classes, the supply chain, pharmacy benefit managers and prices.',
  main: `<main id="main" class="hc">
${top('pills', 'How a drug reaches patients in the United States', 'It is tested on larger and larger groups of people, reviewed by the Food and Drug Administration (FDA), and only then sold.')}

${part('trials', 'Testing on people', `<p class="hc-intro">Before a drug is first tried on people, the FDA has 30 days to object. Then come three rounds of trials, and a fourth after it is on sale.</p>
${steps([
  ['Phase 1: 20 to 100 people', 'Is it safe, and at what dose?'],
  ['Phase 2: up to several hundred', 'Does it work, and what are the side effects?'],
  ['Phase 3: 300 to 3,000', 'Confirms the benefit and keeps track of harm.'],
  ['Phase 4: several thousand, after approval', 'Watches safety in wider use.'],
])}
${src(['FDA on clinical research', 'https://www.fda.gov/patients/drug-development-process/step-3-clinical-research'])}`)}

${part('approval', 'Approval', `${defs([
  ['New drugs', 'The maker files a new drug application. If it is complete, the FDA team has 6 to 10 months to decide, inspects trial sites, and writes the label with the maker.'],
  ['Biosimilars', 'Highly similar versions of an approved biologic, with no clinically meaningful difference. Some are "interchangeable", which a pharmacist may substitute where state law allows.'],
  ['After approval', 'The FDA keeps watching safety, and phase 4 studies may continue.'],
])}
${src(['FDA drug review', 'https://www.fda.gov/patients/drug-development-process/step-4-fda-drug-review'], ['FDA biosimilars', 'https://fda.gov/drugs/biosimilars/review-and-approval'])}`)}

${part('devices', 'Medical devices', `<p class="hc-intro">Sorted by how much control is needed to keep them safe and effective.</p>
${table(['Class', 'Usual route', 'Examples'], [
  ['I', 'Most need no premarket submission', 'Latex gloves'],
  ['II', '510(k): show it is substantially equivalent to a device already sold', 'X-ray machines, dialysis machines'],
  ['III', 'Premarket approval: show benefits outweigh risks', 'Implanted defibrillators'],
], 'Device classes')}
<p>A new kind of low or moderate risk device can ask for "De Novo" classification.</p>
${src(['FDA device pathways', 'https://www.fda.gov/patients/device-development-process/step-3-pathway-approval'])}`)}

${part('money', 'Who handles the money', `<p class="hc-intro">Four parties stand between the factory and you.</p>
${steps([
  ['Maker', 'Sets a list price.'],
  ['Wholesaler and pharmacy', 'Move the drug. Drugs given by infusion are often bought by the clinic and billed as medical care.'],
  ['Pharmacy benefit manager', 'Runs the drug benefit for a plan: the covered list (formulary), payments to pharmacies and rebates from makers. The three largest managed 79% of claims in 2023.'],
  ['You', 'Pay what your plan sets for that drug.'],
])}
<h3>What is changing</h3>
${defs([
  ['Medicare negotiates', 'Ten drugs got negotiated prices in January 2026. Fifteen more, including Ozempic and Wegovy, follow on January 1, 2027.'],
  ['A cap for people on Medicare', 'Medicare drug plans (Part D) stop charging you once you have spent $2,400 on covered drugs in 2027.'],
  ['New rules for benefit managers', 'Under a February 2026 law, pharmacy benefit managers (PBMs) must pass all rebates on to employer plans covered by ERISA. In Medicare Part D they move to flat service fees from 2028.'],
  ['Discounts for clinics (340B)', 'Certain clinics and hospitals that serve many low-income patients can buy outpatient drugs at a discount.'],
])}
${src(['KFF on PBMs', 'https://www.kff.org/medicare/issue-brief/what-to-know-about-pharmacy-benefit-managers-pbms-and-federal-efforts-at-regulation/'], ['KFF on Medicare drug negotiation', 'https://www.kff.org/medicare/key-facts-about-medicare-drug-price-negotiation/'], ['CMS 2027 Part D limits', 'https://www.cms.gov/files/document/cy2027-lis-resource-limits-memo-g-pdf.pdf'], ['HRSA 340B', 'https://hrsa.gov/opa/eligibility-and-registration'])}`)}

${part('watch', 'Who else watches', `${defs([
  ['Drug Enforcement Administration (DEA)', 'Prescribers need DEA registration to prescribe controlled substances.'],
  ['State boards of pharmacy', 'License pharmacists and pharmacies.'],
])}
${src(['ADA on DEA registration', 'https://www.ada.org/en/resources/practice/legal-and-regulatory/18_registering-with-the-dea'])}`)}
</main>`,
};
