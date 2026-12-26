// The picture on the cost page: where the 2024 health dollar came from and where it went, drawn as ribbons whose width is money.
// Figures: CMS National Health Expenditure Accounts, 2024, as tabled in MACPAC MACStats exhibit 3 (billions).
// Payer columns: private insurance, Medicare, Medicaid + CHIP, out of pocket, everything else.
const FROM = [['priv', 'Private insurance'], ['care', 'Medicare'], ['caid', 'Medicaid and CHIP'], ['oop', 'Patients directly'], ['oth', 'Other programs']];
export const TO = [
  ['Hospitals', [558.9, 439.8, 326.7, 40.6, 268.7]],
  ['Doctors and clinics', [505.1, 251.2, 119.4, 94.3, 139.8]],
  ['Prescription drugs', [172.1, 162.8, 57.7, 55.0, 19.4]],
  ['Running the plans', [176.5, 72.6, 90.6, 0, 32.5]],
  ['Nursing homes', [19.3, 47.3, 79.0, 48.7, 25.7]],
  ['Dental care', [78.2, 12.6, 18.7, 72.5, 7.1]],
  ['Home health', [37.3, 55.7, 38.3, 30.4, 7.7]],
  ['Research, buildings, public health', [0, 0, 0, 0, 396.2]],
  ['Other care and products', [97.3, 76.0, 232.3, 215.0, 99.8]],
];
export const total = TO.reduce((a, [, v]) => a + v.reduce((x, y) => x + y, 0), 0);
export const fromTotals = FROM.map((_, i) => TO.reduce((a, [, v]) => a + v[i], 0));
// The picture draws six ends instead of nine; the table under it keeps all nine.
const ENDS = [['Hospitals', [0]], ['Doctors and clinics', [1]], ['Prescription drugs', [2]], ['Running the plans', [3]], ['Nursing homes and home care', [4, 6]], ['Everything else', [5, 7, 8]]]
  .map(([name, rows]) => [name, FROM.map((_, i) => rows.reduce((a, r) => a + TO[r][1][i], 0))]);
const all = (v) => v.reduce((a, b) => a + b, 0);
const share = (b) => `$${Math.round((b / total) * 100)}`;
export const per100 = `Of every $100 spent in 2024, ${share(fromTotals[0])} came from private insurance, ${share(fromTotals[1])} from Medicare, ${share(fromTotals[2])} from Medicaid and CHIP, and ${share(fromTotals[3])} straight from patients. The other ${share(fromTotals[4])} came from other programs, such as those for veterans and public health. Hospitals got ${share(all(TO[0][1]))} of it, and doctors and clinics ${share(all(TO[1][1]))}.`;
const short = (b) => (b >= 1000 ? `$${(b / 1000).toFixed(1)}T` : `$${Math.round(b)}B`);

// Stacks one side. Labels need room even when a bar is thin, so each slot is at least `min` tall.
function stack(values, top, height, gap, min) {
  const sum = values.reduce((a, b) => a + b, 0);
  let lo = 0; let hi = (height - gap * (values.length - 1)) / sum;
  for (let i = 0; i < 40; i++) {
    const k = (lo + hi) / 2;
    const used = values.reduce((a, v) => a + Math.max(v * k, min), gap * (values.length - 1));
    if (used > height) hi = k; else lo = k;
  }
  let y = top;
  return { k: lo, at: values.map((v) => { const h = v * lo; const slot = Math.max(h, min); const r = { y: y + (slot - h) / 2, h, mid: y + slot / 2 }; y += slot + gap; return r; }) };
}

function svg({ cls, w, h, x0, x1, labelL, labelR, wrap }) {
  const L = stack(fromTotals, 0, h, 8, 46);
  const toVals = ENDS.map(([, v]) => all(v));
  const R = stack(toVals, 0, h, 8, 46);
  const k = Math.min(L.k, R.k);
  const usedL = L.at.map((r) => ({ ...r, h: r.h * (k / L.k), y: r.mid - (r.h * (k / L.k)) / 2 }));
  const usedR = R.at.map((r) => ({ ...r, h: r.h * (k / R.k), y: r.mid - (r.h * (k / R.k)) / 2 }));
  const oL = usedL.map((r) => r.y); const oR = usedR.map((r) => r.y);
  const mx = (x0 + x1) / 2;
  let ribbons = '';
  ENDS.forEach(([, vals], j) => vals.forEach((v, i) => {
    if (!v) return;
    const t = v * k; const a = oL[i]; const b = oR[j]; oL[i] += t; oR[j] += t;
    const f = (n) => +n.toFixed(1);
    ribbons += `<path class="f-${FROM[i][0]}" d="M${x0} ${f(a)}C${mx} ${f(a)} ${mx} ${f(b)} ${x1} ${f(b)}V${f(b + t)}C${mx} ${f(b + t)} ${mx} ${f(a + t)} ${x0} ${f(a + t)}Z"/>`;
  }));
  const bar = (r, x, c) => `<rect class="${c}" x="${x}" y="${r.y.toFixed(1)}" width="10" height="${Math.max(r.h, 2).toFixed(1)}"/>`;
  const text = (x, mid, anchor, name, value) => {
    const lines = wrap(name);
    const y0 = mid - (lines.length * 17) / 2 + 5;
    return `<text text-anchor="${anchor}" x="${x}">${lines.map((l, n) => `<tspan class="hc-name" x="${x}" y="${(y0 + n * 17).toFixed(1)}">${l}</tspan>`).join('')}<tspan x="${x}" y="${(y0 + lines.length * 17 + 1).toFixed(1)}">${value}</tspan></text>`;
  };
  const left = usedL.map((r, i) => bar(r, x0 - 10, `f-${FROM[i][0]}`) + text(labelL, r.mid, 'end', FROM[i][1], short(fromTotals[i]))).join('');
  const right = usedR.map((r, j) => bar(r, x1, 'hc-end') + text(labelR, r.mid, 'start', ENDS[j][0], short(toVals[j]))).join('');
  return `<svg class="${cls}" viewBox="0 -12 ${w} ${h + 24}" aria-hidden="true" focusable="false"><g class="hc-ribbons">${ribbons}</g>${left}${right}</svg>`;
}

const narrowWrap = (s) => ({ 'Private insurance': ['Private', 'insurance'], 'Medicaid and CHIP': ['Medicaid', 'and CHIP'], 'Patients directly': ['Patients', 'directly'], 'Other programs': ['Other', 'programs'], 'Doctors and clinics': ['Doctors and', 'clinics'], 'Prescription drugs': ['Drugs'], 'Running the plans': ['Running', 'the plans'], 'Nursing homes and home care': ['Nursing homes,', 'home care'], 'Everything else': ['Everything', 'else'] }[s] || [s]);
const wideWrap = (s) => (s.startsWith('Nursing') ? ['Nursing homes', 'and home care'] : [s]);

export function moneyPicture() {
  return `<figure class="hc-money" data-money>
<figcaption>Payers are on the left, and what they paid for is on the right. A wider band is more money. Pick a payer to follow it.</figcaption>
<div class="hc-pick hc-pick-short" role="group" aria-label="Show one payer">${[['', 'Everyone'], ['priv', 'Private'], ['care', 'Medicare'], ['caid', 'Medicaid'], ['oop', 'Patients'], ['oth', 'Other']].map(([id, name]) => `<button type="button" data-from="${id}" aria-pressed="${id ? 'false' : 'true'}">${name}</button>`).join('')}</div>
${svg({ cls: 'hc-wide', w: 820, h: 480, x0: 170, x1: 600, labelL: 148, labelR: 626, wrap: wideWrap })}
${svg({ cls: 'hc-narrow', w: 360, h: 500, x0: 104, x1: 240, labelL: 88, labelR: 256, wrap: narrowWrap })}
</figure>`;
}

// Every figure behind the picture, and what the words in it cover.
export const moneyTable = () => `<details class="hc-deep"><summary>Every figure, in billions of dollars</summary><div>
<div class="hc-scroll" tabindex="0" role="region" aria-label="Spending by service and payer, 2024"><table class="hc-figures"><caption class="hc-sr">Spending by service and payer, 2024, in billions of dollars</caption><thead><tr><th scope="col">Paid for</th>${FROM.map(([, name]) => `<th scope="col">${name}</th>`).join('')}<th scope="col">Total</th></tr></thead>
<tbody>${TO.map(([name, v]) => `<tr><th scope="row">${name}</th>${v.map((b) => `<td>${b ? b.toFixed(1) : '0'}</td>`).join('')}<td>${all(v).toFixed(1)}</td></tr>`).join('')}</tbody>
<tfoot><tr><th scope="row">Total</th>${fromTotals.map((b) => `<td>${b.toFixed(1)}</td>`).join('')}<td>${total.toFixed(1)}</td></tr></tfoot></table></div>
<p>"Other programs" covers the military, veterans, public health, research and building.</p></div></details>`;
