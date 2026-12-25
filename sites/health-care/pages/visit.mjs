import { src, band, defs, deep, table } from './kit.mjs';

// One invented person, so the arithmetic of a bill can be followed. The prices are made up; the deductible is the 2026 average.
export const DEDUCTIBLE = 1955;
export const COINSURANCE = 0.2;
const STOPS = [
  ['Day 1', 'Emergency room', 'oth', 'Maya falls off a bike and hurts a wrist. The emergency department screens and treats, whatever the insurance.', [['Emergency room (hospital bill)', 3200, 1400], ['Emergency physician (separate bill)', 780, 350], ['Wrist X-ray', 400, 150], ['Splint', 450, 200]]],
  ['Day 4', 'Orthopedist', 'priv', 'A specialist confirms a break that will heal without surgery and puts on a cast.', [['Specialist visit', 380, 220], ['Cast', 520, 260]]],
  ['Week 6', 'Follow-up', 'caid', 'A second X-ray shows the bone has healed.', [['Follow-up X-ray', 400, 150]]],
];
// What Maya owes on each line in each situation. "met" is after this year's deductible is already used up.
export function settle(scenario) {
  let left = scenario === 'new' ? DEDUCTIBLE : 0;
  return STOPS.flatMap(([, , , , lines]) => lines).map(([, billed, allowed]) => {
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
const split = (r, max) => `<div class="hc-split" aria-hidden="true">${[['you', r.you], ['plan', r.plan], ['off', r.off]].map(([k, v]) => (v ? `<i class="s-${k}" style="--w:${(v / max * 100).toFixed(2)}"></i>` : '')).join('')}</div>`;
const each = (fn) => SCENARIOS.map(([k]) => `<span data-v="${k}">${fn(k)}</span>`).join('');

let n = 0;
const story = `<ol class="hc-route">${STOPS.map(([when, where, c, what, lines]) => `<li style="--c:var(--c-${c})"><h2><small>${when}</small> ${where}</h2><p>${what}</p><ul class="hc-lines">${lines.map(([name, billed, allowed]) => { const i = n++; return `<li><p><b>${name}</b></p>${each((k) => { const r = results[k][i]; return `${split(r, 3200)}<p class="hc-sum">${k === 'none' ? `List price ${money(billed)}. <strong>Maya is billed ${money(billed)}.</strong>` : `List price ${money(billed)}, plan's price ${money(allowed)}. <strong>Maya pays ${money(r.you)}</strong>, plan pays ${money(r.plan)}.`}</p>${k === 'none' ? '' : `<p class="hc-math">${r.ded ? `${money(r.ded)} goes to the deductible${allowed > r.ded ? `, then 20% of the other ${money(allowed - r.ded)}` : ''}.` : `Deductible is used up: 20% of ${money(allowed)}.`}</p>`}`; })}</li>`; }).join('')}</ul></li>`).join('')}</ol>`;

const hero = `<div class="hc-ex" data-example data-scn="new">
<div class="hc-pick" role="group" aria-label="Maya's situation" hidden data-scnpick>${SCENARIOS.map(([k, name], i) => `<button type="button" data-set="${k}" aria-pressed="${!i}">${name}</button>`).join('')}</div>
<div class="hc-total" aria-live="polite">${each((k) => { const t = totals(k); return `<p><b>${money(t.you)}</b> is what Maya owes${k === 'none' ? '' : `, the plan pays ${money(t.plan)}, and ${money(t.off)} of the list price is written off`}${k === 'none' ? ', before any discount or financial help' : ''}.</p>${split(t, totals('none').billed)}`; })}
<ul class="hc-key"><li class="s-you">Maya</li><li class="s-plan">Plan</li><li class="s-off">Written off by contract</li></ul></div>
${story}
</div>`;

export default {
  file: 'visit/index.html', path: '/visit/', script: '/js/app.js',
  title: 'One broken wrist, from visit to bill',
  description: 'An invented example that follows one injury through the emergency room, a specialist and the bill, with every sum shown.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<h1>One broken wrist in the US, from visit to bill</h1>
<p class="hc-lede">Maya is invented, and so are the prices. They are round numbers to show how a bill is worked out. Change the situation and watch the sums move.</p>
${hero}
<p>Plan used: a ${money(DEDUCTIBLE)} deductible (the 2026 average for workers with a single plan that has one), then 20% coinsurance. All providers are in the network.</p>
${src(['KFF employer survey 2026', 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/'])}
</div></section>

${band('plain', 'after', 'What happens after each visit', `${defs([
  ['Claim', 'The hospital, the doctor and the orthopedist each send their own claim with codes for what was done.'],
  ['Adjudication', 'The plan checks each claim and applies its price and your deductible and coinsurance.'],
  ['Explanation of benefits', 'The plan tells you what it paid and what you may owe. It is not a bill.'],
  ['Bills', 'Each provider bills you for your share. Expect more than one for one trip to the emergency room.'],
])}
${deep('Why the list price is rarely what gets paid', `<p>A hospital keeps a list of full charges. A network contract replaces them with an agreed price, and the difference is written off. Most licensed hospitals must publish their charges, cash prices and each insurer's negotiated rates.</p>
<p>Medicare does not negotiate this way: it pays hospitals by diagnosis-related group for inpatient stays and by ambulatory payment classification for outpatient care.</p>
${src(['CMS price transparency', 'https://cms.gov/priorities/key-initiatives/hospital-price-transparency/hospitals'], ['CMS outpatient payment', 'https://cms.gov/cms-guide-medical-technology-companies-and-other-interested-parties/payment/opps'])}`)}`)}

${band('sky', 'emergency', 'If this is you', `${defs([
  ['An emergency', 'Call 911. A hospital in Medicare must screen anyone who asks and give stabilizing care or arrange a transfer. You can still be billed.'],
  ['A surprise bill', 'The No Surprises Act protects insured patients from most out-of-network bills for emergency care and air ambulances. It does not cover ground ambulances.'],
  ['No insurance', 'Ask the hospital for its financial assistance policy. Nonprofit hospitals must have one, and must take applications for at least 240 days after the first bill. For care booked at least 3 business days ahead, you can also get a good faith estimate of the price.'],
  ['A wrong or denied bill', '<a href="/paying/#appeal">You can appeal</a>.'],
])}
${src(['IRS on hospital financial assistance', 'https://www.irs.gov/charities-non-profits/financial-assistance-policy-and-emergency-medical-care-policy-section-501r4'], ['IRS on hospital billing', 'https://www.irs.gov/charities-non-profits/billing-and-collections-section-501r6'], ['CMS on good faith estimates', 'https://www.cms.gov/medical-bill-rights/help/guides/good-faith-estimate'], ['CMS on EMTALA', 'https://www.cms.gov/medicare/regulations-guidance/legislation/emergency-medical-treatment-labor-act'], ['CMS surprise billing', 'https://www.cms.gov/files/document/nsa-keyprotections.pdf'], ['CMS No Surprises overview', 'https://www.cms.gov/nosurprises/Policies-and-Resources/Overview-of-rules-fact-sheets'])}`)}

${band('plain', 'who', 'Who Maya met', `${defs([
  ['Emergency room', 'Emergency physician, nurses, imaging technologist, registration staff.'],
  ['Orthopedist', 'Orthopedic surgeon, sometimes a physician assistant or nurse practitioner, cast technician, billing staff.'],
])}
<p>The <a href="/care/">care page</a> shows the other places care happens.</p>`)}
</main>`,
};
