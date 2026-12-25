import { src, band } from './kit.mjs';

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
EPO|A plan that covers only its network, except in an emergency
Exclusion|Something a plan does not cover
FSA|Flexible spending account: untaxed money through your employer for health costs. Unused money is mostly lost, unless the employer allows a short grace period or a limited carry-over
HDHP|High-deductible health plan: a lower premium, but you pay more before the plan does
HMO|A plan that generally covers only its network and often requires referrals
HSA|Health savings account: tax-favored money that carries over, paired with certain high-deductible plans
In network|Under contract with your plan at agreed prices
Medical necessity|The payer's test of whether a service was clinically justified
Medigap|Private insurance that covers Original Medicare's cost sharing
Open enrollment|The weeks each year when anyone can pick or change a plan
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
ICD-10-CM|The set of codes for diagnoses
MLR|Medical loss ratio: the share of premiums an insurer spends on care and quality
PBM|Pharmacy benefit manager: the company that runs the drug side of a health plan
RVU|Relative value unit, the measure of a physician service
340B|A program that sells outpatient drugs at a discount to certain providers serving many low-income patients
Value-based care|Payment linked to quality and total cost`],
  ['Places and people', `Observation status|Outpatient care while a doctor decides whether to admit you, even overnight. It changes what you pay
Ambulatory surgery center|A place for operations without an overnight stay
Attending|The one physician ultimately responsible for a patient's care
Credentialing|Checking a clinician's qualifications before they join a medical staff or a plan
Critical access hospital|A small rural hospital paid differently by Medicare
Fellow|A doctor in subspecialty training who has finished a residency
FQHC|Federally qualified health center, a community clinic with sliding fees
Hospice|Comfort care for someone near the end of life, instead of treatment to cure
Hospitalist|A physician who specializes in looking after hospital inpatients
ICU|Intensive care unit, for patients who need constant watching or life support
Intern|The common name for a first-year resident
Palliative care|Care to ease symptoms and stress in a serious illness. It can go alongside treatment
PCP|Primary care provider: the clinician you see first for most things
Privileges|A hospital's permission for a clinician to do particular things there
Resident|A doctor enrolled in a residency program
SNF|Skilled nursing facility: a nursing home that gives daily nursing or therapy, often after a hospital stay
Telehealth|Seeing a provider without going to the office, by computer, tablet or phone
Triage|Sorting patients so the most urgent are seen first
Trauma center level|Level I is the most complete; Level V stabilizes and transfers. States designate them`],
  ['Rules, records and safety', `Advance directive|Written wishes for care if you cannot speak for yourself
EHR|Electronic health record: your chart, kept on a computer
EMTALA|The 1986 law that makes hospitals in Medicare screen and stabilize anyone with an emergency
ERISA|The federal law over employer benefit plans
Formulary|A plan's list of covered drugs
Generic and biosimilar|Approved copies of a drug or biologic
Health care proxy|The person you choose to make health decisions when you cannot. Also called a health care agent
HIPAA|The federal law on the privacy and security of health information. It also gives you the right to see your records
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
<h1>US health care words</h1>
<p class="hc-lede">What the terms on a bill, a plan and a ward round mean. Search, or read down the list.</p>
<p class="hc-find" data-find hidden><label for="q">Find a term</label><input id="q" type="search" autocomplete="off" placeholder="deductible, DRG, fellow"></p>
<p data-count role="status"></p>
<nav class="hc-jump" aria-label="Groups">${GROUPS.map(([title, text], i) => `<a href="#g${i}" style="--c:var(--c-${['priv', 'care', 'caid', 'oop'][i]})">${title}<span>${text.split('\n').length} terms</span></a>`).join('')}</nav>
</div></section>
${GROUPS.map(([title, text], i) => `<section class="hc-band hc-${['plain', 'sky', 'mint', 'plain'][i]}" data-group id="g${i}" aria-labelledby="h${i}"><div class="hc-in"><h2 id="h${i}">${title}</h2>
<dl class="hc-terms">${text.split('\n').sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })).map((l) => { const [t, d] = l.split('|'); return `<div data-term><dt>${t}</dt><dd>${d}.</dd></div>`; }).join('')}</dl></div></section>`).join('\n')}
${band('plain', 'from', 'Where these come from', src(['HealthCare.gov glossary', 'https://www.healthcare.gov/glossary/'], ['Medicare glossary', 'https://www.medicare.gov/glossary'], ['MedlinePlus', 'https://medlineplus.gov/']))}
</main>`,
};
