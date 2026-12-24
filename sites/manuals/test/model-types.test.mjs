import test from 'node:test';
import assert from 'node:assert/strict';
import { typeFromEvidence, deviceFor } from '../import/model-types.mjs';
import { clean } from '../import/clean.mjs';

// Hand-checked: each is what the maker really sold.
const SORTED = [
  ['Sony', 'KDL-32S2000', 'TVs and video'], ['Sony', 'SLV-SE70EN', 'TVs and video'], ['Sony', 'SSC-DC80P', 'Cameras'],
  ['Sony', 'MHC-GNX880', 'Audio and DJ'], ['Sony', 'VAIO VGNFE48G', 'Computers and printers'], ['Sony', 'CECH-2012A', 'Games consoles'],
  ['Samsung', 'SGH-A800', 'Phones and tablets'], ['Samsung', 'SMX-F500SN', 'Cameras'], ['Samsung', 'AW0503M', 'Heating, cooling and cleaning'],
  ['Samsung', '2243NWX', 'TVs and video'], ['Samsung', 'CE102KT', 'Kitchen and laundry'], ['Samsung', '1066MHZ', null],
  ['LG', '23LS7D', 'TVs and video'], ['LG', 'WD-10131F', 'Kitchen and laundry'], ['Whirlpool', 'ADG6966IX', 'Kitchen and laundry'],
  ['Whirlpool', 'BHAC0500BS0', 'Heating, cooling and cleaning'], ['Marantz', 'PM7200N1G', 'Audio and DJ'], ['Lenovo', '3629', 'Computers and printers'],
  ['Amana', 'AGR3311WDW', 'Kitchen and laundry'], ['Amana', 'AAC051SRA', null],
  // Thin evidence stays unsorted.
  ['Kenmore', '153.336751', null], ['GE', '27933', null], ['Garmin', '2509', null], ['Sony', 'D33', null],
];

test('a model line or a one-sort-of-thing brand decides the type; thin evidence decides nothing', () => {
  for (const [brand, model, want] of SORTED) assert.equal(typeFromEvidence({ brand, model }), want, `${brand} ${model}`);
});

test('archive subjects count only when they name one sort of thing', () => {
  assert.equal(typeFromEvidence({ brand: 'GE', model: '27933', subjects: ['manuals', 'Televisions'] }), 'TVs and video');
  assert.equal(typeFromEvidence({ brand: 'GE', model: '27933', subjects: ['Televisions', 'Refrigerators'] }), null);
  assert.equal(typeFromEvidence({ brand: 'GE', model: '27933', subjects: [] }), null);
});

test('clean() uses it when the title does not say', () => {
  assert.equal(clean({ title: 'Sony KDL-32S2000 user manual' }).type, 'TVs and video');
  assert.equal(clean({ title: 'Garmin 2509 user manual' })?.type ?? 'Everything else', 'Everything else');
});

test('the kind of device follows the type, the brand and the model line', () => {
  assert.equal(deviceFor('Heating, cooling and cleaning', 'Dyson', 'DC28'), 'vacuums');
  assert.equal(deviceFor('Heating, cooling and cleaning', 'Carrier', 'CST2'), 'air-conditioners');
  assert.equal(deviceFor('Computers and printers', 'Epson', '4600'), 'printers');
  assert.equal(deviceFor('Computers and printers', 'Cisco', '2950-12'), 'network');
  assert.equal(deviceFor('Kitchen and laundry', 'Whirlpool', 'ADG6966IX'), 'dishwashers');
  assert.equal(deviceFor('Kitchen and laundry', 'LG', 'WD-10131F'), 'laundry');
  assert.equal(deviceFor('Furniture', 'IKEA', 'BILLY'), null);
});
