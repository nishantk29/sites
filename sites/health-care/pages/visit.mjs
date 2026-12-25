import { src, part, top, defs, deep, steps } from './kit.mjs';

// One invented person, so the arithmetic of a bill can be followed. The prices are made up; the deductible is the 2026 average.
export const DEDUCTIBLE = 1955;
export const COINSURANCE = 0.2;
const STOPS = [
  ['Day 1', 'Emergency room', 'Maya falls off a bike and hurts a wrist. The emergency department screens and treats, whatever the insurance.', [['Emergency room, from the hospital', 3200, 1400], ['Emergency doctor, billed separately', 780, 350], ['Wrist X-ray', 400, 150], ['Splint', 450, 200]]],
  ['Day 4', 'Orthopedist', 'A bone specialist confirms a break that will heal without surgery and puts on a cast.', [['Specialist visit', 380, 220], ['Cast', 520, 260]]],
  ['Week 6', 'Follow-up', 'A second X-ray shows the bone has healed.', [['Follow-up X-ray', 400, 150]]],
];
// What Maya owes on each line in each situation. "met" is after this year's deductible is already used up.
export function settle(scenario) {
  let left = scenario === 'new' ? DEDUCTIBLE : 0;
  return STOPS.flatMap(([, , , lines]) => lines).map(([, billed, allowed]) => {
    if (scenario === 'none') return { billed, allowed: billed, you: billed, plan: 0, off: 0, ded: 0 };
    const ded = Math.min(left, allowed); left -= ded;
    const you = ded + Math.round((allowed - ded) * COINSURANCE);
    return { billed, allowed, you, plan: allowed - you, off: billed - allowed, ded };
  });
}
export const SCENARIOS = [['new', 'Insured, early in the year'], ['met', 'Deductible already paid'], ['none', 'No insurance']];
const money = (n) => `$${n.toLocaleString('en-US')}`;
const results = Object.fromEntries(SCENARIOS.map(([k]) => [k, settle(k)]));
export const totals = (k) => results[k].reduce((a, r) => ({ billed: a.billed + r.billed, you: a.you + r.you, plan: a.plan + r.plan, off: a.off + r.off }), { billed: 0, you: 0, plan: 0, off: 0 });
const each = (fn) => SCENARIOS.map(([k]) => `<span data-v="${k}">${fn(k)}</span>`).join('');

let n = 0;
const rows = STOPS.map(([when, where, , lines]) => `<tbody><tr><th colspan="4" scope="rowgroup">${when}, ${where.toLowerCase()}</th></tr>${lines.map(([name, billed]) => { const i = n++; return `<tr><td>${name}</td><td>${money(billed)}</td><td>${each((k) => (k === 'none' ? 'none' : money(results[k][i].allowed)))}</td><td>${each((k) => money(results[k][i].you))}</td></tr>`; }).join('')}</tbody>`).join('');
const sum = (k) => { const t = totals(k); return { ...t, allowed: t.you + t.plan }; };
const SAY = {
  new: (t) => `The ${money(DEDUCTIBLE)} deductible comes first. After that Maya pays 20% of the other ${money(t.allowed - DEDUCTIBLE)}, which is ${money(t.you - DEDUCTIBLE)}. The plan pays ${money(t.plan)}.`,
  met: (t) => `Maya has already paid the year's deductible on earlier care, so only the 20% share is left. The plan pays ${money(t.plan)}.`,
  none: () => 'With no plan there is no agreed price, so Maya is asked for all of it. Hospitals often lower a bill like this for people who ask.',
};
const bill = `<div data-example data-scn="new">
<div class="hc-pick" role="group" aria-label="Maya's situation" hidden data-scnpick>${SCENARIOS.map(([k, name], i) => `<button type="button" data-set="${k}" aria-pressed="${!i}">${name}</button>`).join('')}</div>
<div class="hc-total" aria-live="polite">${each((k) => `<b>Maya pays ${money(totals(k).you)}</b> ${SAY[k](sum(k))}`)}</div>
<table class="hc-bill"><caption class="hc-sr">Maya's bill, line by line</caption><thead><tr><th scope="col">For</th><th scope="col">Full price</th><th scope="col">Plan's price</th><th scope="col">Maya pays</th></tr></thead>
${rows}
<tfoot><tr><th scope="row">Total</th><td>${money(totals('new').billed)}</td><td>${each((k) => (k === 'none' ? 'none' : money(sum(k).allowed)))}</td><td>${each((k) => money(totals(k).you))}</td></tr></tfoot></table></div>`;

export default {
  file: 'visit/index.html', path: '/visit/', script: '/js/app.js',
  title: 'One broken wrist in the United States, from visit to bill',
  description: 'An invented example that follows one injury through the emergency room, a specialist and the bill, with every sum shown.',
  main: `<main id="main" class="hc">
${top('bill', 'One broken wrist in the United States, from the fall to the bill', 'Maya falls off a bike. This page follows the care, then every line of the bill.')}

${part('story', 'What happens', `${steps(STOPS.map(([when, where, what]) => [`${when}: ${where.toLowerCase()}`, what]))}
<p>Maya and the prices are invented. They are round numbers, so you can follow the sums.</p>`)}

${part('sums', 'What Maya pays', `${bill}
<p>Each line has a full price, which the hospital or doctor asks for. Maya's insurance plan has agreed a lower price with them, and the difference is never paid by anyone.</p>
<p>The plan starts to pay once Maya has paid the <b>deductible</b> for the year. Here it is ${money(DEDUCTIBLE)}, the 2026 average for workers with a single plan that has one. After that Maya pays 20% of each price, called <b>coinsurance</b>. Everyone who treats Maya is in the plan's network, the group that has agreed to its prices.</p>
${src(['KFF employer survey 2026', 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/'])}`)}

${part('after', 'How a visit becomes a bill', `${defs([
  ['Claim', 'The hospital, the doctor and the orthopedist each send their own claim with codes for what was done.'],
  ['The plan\'s decision', 'The plan checks each claim and applies its price and your deductible and coinsurance. Billers call this adjudication.'],
  ['Explanation of benefits', 'The plan tells you what it paid and what you may owe. It is not a bill.'],
  ['Bills', 'Each provider bills you for your share. Expect more than one for one trip to the emergency room.'],
])}
${deep('Why the list price is rarely what gets paid', `<p>A hospital keeps a list of full charges. A network contract replaces them with an agreed price, and the difference is written off. Most licensed hospitals must publish their charges, cash prices and each insurer's negotiated rates.</p>
<p>Medicare does not negotiate this way: it pays hospitals by diagnosis-related group for inpatient stays and by ambulatory payment classification for outpatient care.</p>
${src(['CMS price transparency', 'https://cms.gov/priorities/key-initiatives/hospital-price-transparency/hospitals'], ['CMS outpatient payment', 'https://cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/opps'])}`)}`)}

${part('emergency', 'What to do if it happens to you', `${defs([
  ['An emergency', 'Call 911. A hospital in Medicare must screen anyone who asks and give stabilizing care or arrange a transfer. You can still be billed.'],
  ['A surprise bill', 'The No Surprises Act protects insured patients from most out-of-network bills for emergency care and air ambulances. It does not cover ground ambulances.'],
  ['No insurance', 'Ask the hospital for its financial assistance policy. Nonprofit hospitals must have one, and must take applications for at least 240 days after the first bill. For care booked at least 3 business days ahead, you can also get a good faith estimate of the price.'],
  ['A wrong or denied bill', '<a href="/paying/#appeal">You can appeal</a>.'],
])}
${src(['IRS on hospital financial assistance', 'https://www.irs.gov/charities-non-profits/financial-assistance-policy-and-emergency-medical-care-policy-section-501r4'], ['IRS on hospital billing', 'https://www.irs.gov/charities-non-profits/billing-and-collections-section-501r6'], ['CMS on good faith estimates', 'https://www.cms.gov/medical-bill-rights/help/guides/good-faith-estimate'], ['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['CMS surprise billing', 'https://www.cms.gov/files/document/nsa-keyprotections.pdf'], ['CMS No Surprises overview', 'https://www.cms.gov/nosurprises/Policies-and-Resources/Overview-of-rules-fact-sheets'])}`)}

${part('who', 'Who Maya met', `${defs([
  ['Emergency room', 'Emergency physician, nurses, imaging technologist, registration staff.'],
  ['Orthopedist', 'Orthopedic surgeon, sometimes a physician assistant or nurse practitioner, cast technician, billing staff.'],
])}
<p>See the <a href="/care/">other places people get care</a>.</p>`)}
</main>`,
};
