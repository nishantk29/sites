import { src, part, top, opens } from './kit.mjs';
import { moneyPicture, moneyTable, per100 } from './money.mjs';

const HL = ['CMS 2025 spending highlights', 'https://www.cms.gov/files/document/highlights.pdf'];

export default {
  file: 'cost/index.html', path: '/cost/',
  title: 'What health care costs in the United States, and why',
  description: 'What the United States spends on health care, who pays it, where it goes, and why it is more than in other wealthy countries.',
  main: `<main id="main" class="hc">
${top('piggybank', 'What health care costs in the United States, and why', 'Americans spent $5.7 trillion on health care in 2025. That is $16,667 for each person, and 18.5% of the whole economy.')}

${part('others', 'About twice what similar countries spend', `<p class="hc-intro">In 2024 the US spent $14,775 a person. Eleven other wealthy countries spent $7,860 on average, about half as much.</p>
<p>As a share of the economy, that was 17.2% in the US and 11.2% in the others.</p>
${src(['Peterson-KFF Health System Tracker', 'https://www.healthsystemtracker.org/chart-collection/health-spending-u-s-compare-countries/'], ['CMS national health spending', 'https://cms.gov/data-research/statistics-trends-and-reports/national-health-expenditure-data/nhe-fact-sheet'], HL)}`)}

${part('cost', 'Why it costs so much', `<p class="hc-intro">Higher prices are the best-supported explanation: the US generally uses less care than its peers, but pays more for it. Open one to read more.</p>
${opens([
  ['Higher prices', '<p>The same kinds of visits, procedures and drugs cost more than in other wealthy countries.</p>'],
  ['Administration', '<p>In 2021 the US spent $925 a person running its health system, against $245 in comparable countries.</p>'],
  ['Market power', '<p>Consolidation among providers, insurers and drug makers has raised prices.</p>'],
  ['Chronic disease and aging', '<p>In 2022 the 5% of people with the highest spending accounted for about half of it.</p>'],
])}
<p>In 2025 spending grew 7.6%. The agency that runs Medicare (CMS) says growth from 2023 to 2025 was driven mainly by things other than price: demand and the mix of goods and services used.</p>
${src(['KFF on cost drivers', 'https://www.kff.org/health-costs/health-policy-101-health-care-costs-and-affordability/'], ['Health System Tracker on what drives spending', 'https://www.healthsystemtracker.org/spending/what-drives-health-spending-in-the-u-s-compared-to-other-countries/'], HL, ['KFF on prices and use', 'https://www.kff.org/health-costs/how-do-healthcare-prices-and-use-in-the-u-s-compare-to-other-countries/'], ['AHRQ on who accounts for spending', 'https://meps.ahrq.gov/data_files/publications/st560/stat560.shtml'])}`)}

${part('money', 'Who pays, and where it goes', `<p class="hc-intro">${per100}</p>
${moneyPicture()}
${moneyTable()}
<p>2024 is the latest year with both sides published. All of the money starts with households, employers and taxpayers, whoever hands it over.</p>
${src(['MACPAC spending by service and payer, Dec 2026', 'https://www.macpac.gov/wp-content/uploads/2026/12/EXHIBIT-3.-National-Health-Expenditures-by-Type-and-Payer-2024.pdf'])}`)}
</main>`,
};
