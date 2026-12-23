const GROUPS = [
  ['Paying and insurance', `Allowed amount|The most a plan counts as the price of a covered service
Balance billing|A provider billing you for the gap between its charge and what the plan allowed
Capitation|A fixed monthly payment for each enrolled patient, whatever care is used
Claim|The request to a payer to be paid for a service
COBRA|A way to keep a job's health plan for a while after leaving, usually at full price
Coinsurance|Your percentage of the allowed amount
Coordination of benefits|The rules for which plan pays first when you have two
Copay|A flat fee for a visit or prescription
Deductible|What you pay each year before the plan pays for most care
EOB (explanation of benefits)|The plan's statement of what it paid and what you may owe. Not a bill
Exclusion|Something a plan does not cover
FSA|Flexible spending account: untaxed money through your employer for health costs. Unused money is mostly lost, unless the employer allows a short grace period or a limited carry-over
HDHP|High-deductible health plan
HMO|A plan that generally covers only its network and often requires referrals
HSA|Health savings account: tax-favored money that carries over, paired with certain high-deductible plans
In network|Under contract with your plan at agreed prices
Medical necessity|The payer's test of whether a service was clinically justified
Medigap|Private insurance that covers Original Medicare's cost sharing
Out-of-pocket maximum|The yearly ceiling on your share of covered in-network care
PPO|A plan that pays in and out of network, at different rates
Premium|The price of the coverage
Prior authorization|Approval a plan requires before it will pay
Referral|One clinician sending you to another, sometimes required by the plan
Self-funded plan|An employer pays claims itself and hires an administrator
Special enrollment period|A window to change plans after an event such as a job loss or a birth
Subsidy (premium tax credit)|Federal help with a Marketplace premium`],
  ['Billing and money inside the system', `ACO|Accountable care organization: providers who share responsibility for a group's cost and quality
CPT|The codes for medical services and procedures, kept by the American Medical Association
Chargemaster|A hospital's list of every item and service it has set a charge for
Clearinghouse|A go-between that turns health data into the standard format, such as for claims
DRG|Diagnosis-related group: one payment for an inpatient stay
DSH|Disproportionate share hospital: extra Medicare and Medicaid payments to hospitals serving many low-income or uninsured patients
GME|Graduate medical education: residency, funded largely through Medicare
HCPCS|Medicare's code set for services, supplies and drugs
ICD-10-CM|The diagnosis codes
MLR|Medical loss ratio: the share of premiums an insurer spends on care and quality
PBM|Pharmacy benefit manager
RVU|Relative value unit, the measure of a physician service
340B|Discounted outpatient drugs for safety-net providers
Value-based care|Payment linked to quality and total cost`],
  ['Places and people', `Observation status|Outpatient care while a doctor decides whether to admit you, even overnight. It changes what you pay
Ambulatory surgery center|A place for operations without an overnight stay
Attending|The one physician ultimately responsible for a patient's care
Credentialing|Checking a clinician's qualifications before they join a medical staff or a plan
Critical access hospital|A small rural hospital paid differently by Medicare
Fellow|A doctor in subspecialty training who has finished a residency
FQHC|Federally qualified health center, a community clinic with sliding fees
Hospitalist|A physician who specializes in looking after hospital inpatients
Intern|The common name for a first-year resident
PCP|Primary care provider
Privileges|A hospital's permission for a clinician to do particular things there
Resident|A doctor enrolled in a residency program
SNF|Skilled nursing facility
Telehealth|Seeing a provider without going to the office, by computer, tablet or phone
Trauma center level|Level I is the most complete; Level V stabilizes and transfers. States designate them`],
  ['Rules, records and safety', `Advance directive|Written wishes for care if you cannot speak for yourself
EHR|Electronic health record
EMTALA|The law requiring emergency screening and stabilizing care
ERISA|The federal law over employer benefit plans
Formulary|A plan's list of covered drugs
Generic and biosimilar|Approved copies of a drug or biologic
Health care proxy|The person you choose to make health decisions when you cannot. Also called a health care agent
HIPAA|The health privacy and security law
Informed consent|Agreement to treatment after its risks and choices are explained
IRB|Institutional review board: a group that reviews research to protect the people in it
NPI|National Provider Identifier: a provider's 10-digit ID number
Off-label|Using an approved drug for a purpose not on its label
Scope of practice|What a license allows someone to do
Sentinel event|A serious, unexpected harm to a patient that triggers review`],
];

export default {
  file: 'words/index.html', path: '/words/', script: '/js/app.js',
  title: 'US health care terms, explained',
  description: 'Plain definitions of insurance, billing, hospital and legal terms used in American health care.',
  main: `<main id="main" class="hc">
<section class="hc-hero"><div class="hc-in">
<h1>The words</h1>
<p class="hc-lede">What the terms on a bill, a plan and a ward round mean. Tap one to open it.</p>
<p class="hc-find" data-find hidden><label for="q">Find a term</label><input id="q" type="search" autocomplete="off" placeholder="deductible, DRG, fellow"></p>
<p data-count role="status"></p>
<nav class="hc-jump" aria-label="Groups">${GROUPS.map(([title, text], i) => `<a href="#g${i}" style="--c:var(--c-${['priv', 'care', 'caid', 'oop'][i]})">${title}<span>${text.split('\n').length} terms</span></a>`).join('')}</nav>
</div></section>
${GROUPS.map(([title, text], i) => `<section class="hc-band hc-${['plain', 'sky', 'mint', 'plain'][i]}" data-group id="g${i}" aria-labelledby="h${i}"><div class="hc-in"><h2 id="h${i}">${title}</h2>
<div class="hc-terms">${text.split('\n').map((l) => { const [t, d] = l.split('|'); return `<details data-term><summary>${t}</summary><p>${d}.</p></details>`; }).join('')}</div></div></section>`).join('\n')}
</main>`,
};
